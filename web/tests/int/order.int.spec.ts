// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { placeOrder, priceCart, type CheckoutInput } from '@/lib/store/order'
import config from '@/payload.config'

let payload: Payload
const cleanup: { collection: 'orders' | 'customers' | 'products' | 'categories' | 'media' | 'coupons'; id: number }[] = []
let productId: number
let variantId: string

const base = (over: Partial<CheckoutInput> = {}): CheckoutInput => ({
  name: 'Cliente Prueba Checkout',
  phone: '0990001122',
  method: 'retiro',
  paymentMethod: 'local',
  lines: [{ productId, variantId, quantity: 1 }],
  ...over,
})

describe('checkout', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#121212' } }).png().toBuffer()
    const cat = await payload.create({ collection: 'categories', data: { name: 'Prueba Checkout' } })
    cleanup.push({ collection: 'categories', id: cat.id })
    const media = await payload.create({
      collection: 'media',
      data: { alt: 'x' },
      file: { data: png, mimetype: 'image/png', name: 'checkout.png', size: png.length },
    })
    cleanup.push({ collection: 'media', id: media.id })
    const product = await payload.create({
      collection: 'products',
      data: {
        name: 'Zapatilla Checkout',
        category: cat.id,
        images: [media.id],
        price: 50,
        kind: 'general',
        status: 'publicado',
        variants: [{ size: '40 EUR', stock: 1 }],
      },
    })
    cleanup.push({ collection: 'products', id: product.id })
    productId = product.id
    variantId = product.variants![0].id!
    const coupon = await payload.create({ collection: 'coupons', data: { code: 'prueba10', type: 'porcentaje', value: 10, active: true } })
    cleanup.push({ collection: 'coupons', id: coupon.id })
  })

  afterAll(async () => {
    const orders = await payload.find({ collection: 'orders', where: { 'items.product': { equals: productId } }, depth: 0 })
    for (const o of orders.docs) await payload.delete({ collection: 'orders', id: o.id })
    const customers = await payload.find({ collection: 'customers', where: { phone: { equals: '0990001122' } }, depth: 0 })
    for (const c of customers.docs) await payload.delete({ collection: 'customers', id: c.id })
    for (const { collection, id } of cleanup.reverse()) await payload.delete({ collection, id }).catch(() => undefined)
  })

  it('calcula el carrito con precio de la base, cupón y envío', async () => {
    const priced = await priceCart(payload, [{ productId, variantId, quantity: 1 }], { method: 'retiro', couponCode: 'PRUEBA10' })
    expect(priced.subtotal).toBe(50)
    expect(priced.discount).toBe(5)
    expect(priced.total).toBe(45)
    expect(priced.problems).toEqual([])
  })

  it('valida los datos antes de tocar la base y restringe contra entrega a Tungurahua', async () => {
    const r = await placeOrder(payload, base({ phone: '123', method: 'servientrega', paymentMethod: 'local' }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.keys(r.fieldErrors ?? {})).toEqual(expect.arrayContaining(['phone', 'province', 'address', 'paymentMethod']))

    const outsideCod = await placeOrder(
      payload,
      base({
        method: 'servientrega',
        province: 'Pichincha',
        city: 'Quito',
        address: 'Av. Amazonas y Naciones Unidas 123',
        paymentMethod: 'contra-entrega',
      }),
    )
    expect(outsideCod.ok).toBe(false)
    if (!outsideCod.ok) expect(outsideCod.fieldErrors?.paymentMethod).toMatch(/Tungurahua/)

    const banos = await priceCart(payload, [{ productId, variantId, quantity: 1 }], {
      method: 'servientrega',
      province: 'Tungurahua',
      city: 'Baños de Agua Santa',
    })
    expect(banos.shipping.cost).toBe(5)
    expect(banos.total).toBe(55)

    const ambato = await priceCart(payload, [{ productId, variantId, quantity: 1 }], {
      method: 'servientrega',
      province: 'Tungurahua',
      city: 'Ambato',
    })
    expect(ambato.shipping.cost).toBe(0)
    expect(ambato.total).toBe(50)
  })

  it('crea el pedido, reserva la última unidad y no la vende dos veces', async () => {
    const first = await placeOrder(payload, base({ couponCode: 'prueba10' }))
    expect(first.ok).toBe(true)
    const after = await payload.findByID({ collection: 'products', id: productId, depth: 0 })
    expect(after.variants![0].stock).toBe(0)

    const second = await placeOrder(payload, base())
    expect(second).toMatchObject({ ok: false })
    if (!second.ok) expect(second.error).toMatch(/agotó|no está disponible|solo quedan/)

    if (first.ok) {
      const { docs } = await payload.find({ collection: 'orders', where: { orderNumber: { equals: first.orderNumber } }, depth: 0 })
      expect(docs[0].total).toBe(45)
      expect(docs[0].stockReserved).toBe(true)
      await payload.update({ collection: 'orders', id: docs[0].id, data: { status: 'cancelado' } })
      const restored = await payload.findByID({ collection: 'products', id: productId, depth: 0 })
      expect(restored.variants![0].stock).toBe(1)
    }
  })
})
