// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'

let payload: Payload
const created: { collection: 'orders' | 'customers' | 'products' | 'categories' | 'media' | 'miami-requests'; id: number | string }[] = []
const track = <T extends { id: number | string }>(collection: (typeof created)[number]['collection'], doc: T) => {
  created.push({ collection, id: doc.id })
  return doc
}

let PIXEL: Buffer

describe('colecciones', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    PIXEL = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#F6C343' } }).png().toBuffer()
  })

  afterAll(async () => {
    for (const { collection, id } of created.reverse()) {
      await payload.delete({ collection, id }).catch(() => undefined)
    }
  })

  it('calcula subtotal y total del pedido y le asigna número', async () => {
    const category = track('categories', await payload.create({ collection: 'categories', data: { name: 'Prueba Zapatillas' } }))
    expect(category.slug).toBe('prueba-zapatillas')
    const media = track(
      'media',
      await payload.create({
        collection: 'media',
        data: { alt: 'prueba' },
        file: { data: PIXEL, mimetype: 'image/png', name: 'prueba.png', size: PIXEL.length },
      }),
    )
    const product = track(
      'products',
      await payload.create({
        collection: 'products',
        data: { name: 'Zapatilla de prueba', category: category.id, images: [media.id], price: 85, kind: 'general', status: 'borrador' },
      }),
    )
    const customer = track('customers', await payload.create({ collection: 'customers', data: { name: 'Cliente Prueba', phone: '0990000000' } }))
    const order = track(
      'orders',
      await payload.create({
        collection: 'orders',
        data: {
          customer: customer.id,
          items: [{ product: product.id, quantity: 2, unitPrice: 85 }],
          shippingCost: 6,
          discount: 10,
          paymentMethod: 'contra-entrega',
          status: 'pendiente',
          shipping: { method: 'retiro' },
        },
      }),
    )
    expect(order.orderNumber).toMatch(/^MS-\d{6}-[2-9A-Z]{4}$/)
    expect(order.subtotal).toBe(170)
    expect(order.total).toBe(166)
  })

  it('el público no ve productos en borrador', async () => {
    const res = await payload.find({ collection: 'products', overrideAccess: false, where: { name: { equals: 'Zapatilla de prueba' } } })
    expect(res.totalDocs).toBe(0)
  })

  it('cotiza un pedido desde Miami y guarda el historial de estados', async () => {
    const req = track(
      'miami-requests',
      await payload.create({
        collection: 'miami-requests',
        data: {
          customerName: 'Cliente Miami',
          phone: '0990000001',
          productDescription: 'Zapatillas Nike talla 42',
          status: 'solicitado',
          quantity: 1,
          quote: { usPrice: 100, usTaxPct: 7, shippingToMiami: 0, weightLb: 3, courierRatePerLb: 5, importTaxPct: 0, marginPct: 20, depositPct: 50 },
        },
      }),
    )
    expect(req.trackingCode).toMatch(/^MIA-[2-9A-Z]{6}$/)
    expect(req.quote?.total).toBe(146.4)
    expect(req.quote?.deposit).toBe(73.2)
    expect(req.statusHistory?.map((h) => h.status)).toEqual(['solicitado'])

    const updated = await payload.update({ collection: 'miami-requests', id: req.id, data: { status: 'cotizado' } })
    expect(updated.statusHistory?.map((h) => h.status)).toEqual(['solicitado', 'cotizado'])
  })
})
