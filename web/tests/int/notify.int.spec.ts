// @vitest-environment node
import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createTestProduct, getTestPayload } from '../helpers/testProduct'

let payload: Payload
type Mail = { to: string; subject: string; text: string }
let send: ReturnType<typeof vi.fn<(m: Mail) => Promise<void>>>
let product: Awaited<ReturnType<typeof createTestProduct>>
let previousNotifyEmail: string | null | undefined
const PHONE = '0990004455'
const sentTo = (): Mail[] => send.mock.calls.map((c) => c[0])

describe('avisos automáticos', () => {
  beforeAll(async () => {
    payload = await getTestPayload()
    product = await createTestProduct(payload, 'Zapatilla Avisos')
    const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
    previousNotifyEmail = settings.notifyEmail
    await payload.updateGlobal({ slug: 'settings', data: { notifyEmail: 'tienda@ejemplo.test' } })
    send = vi.fn<(m: Mail) => Promise<void>>().mockResolvedValue(undefined)
    vi.spyOn(payload, 'sendEmail').mockImplementation(send as unknown as Payload["sendEmail"])
  })

  beforeEach(() => send.mockClear())

  afterAll(async () => {
    vi.restoreAllMocks()
    await payload.updateGlobal({ slug: 'settings', data: { notifyEmail: previousNotifyEmail ?? null } })
    const orders = await payload.find({ collection: 'orders', where: { 'items.product': { equals: product.product.id } }, depth: 0 })
    for (const o of orders.docs) await payload.delete({ collection: 'orders', id: o.id })
    const customers = await payload.find({ collection: 'customers', where: { phone: { equals: PHONE } }, depth: 0 })
    for (const c of customers.docs) await payload.delete({ collection: 'customers', id: c.id })
    const miami = await payload.find({ collection: 'miami-requests', where: { phone: { equals: PHONE } }, depth: 0 })
    for (const m of miami.docs) await payload.delete({ collection: 'miami-requests', id: m.id })
    await product.cleanup()
  })

  it('avisa a la tienda y al cliente del pedido nuevo, y al cliente cuando se envía', async () => {
    const customer = await payload.create({ collection: 'customers', data: { name: 'Ana Avisos', phone: PHONE, email: 'ana@ejemplo.test' } })
    const order = await payload.create({
      collection: 'orders',
      data: {
        customer: customer.id,
        items: [{ product: product.product.id, quantity: 1, unitPrice: 40 }],
        paymentMethod: 'local',
        shipping: { method: 'retiro' },
        status: 'pendiente',
        accessToken: 'a'.repeat(32),
      },
    })
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2))
    expect(sentTo().map((m) => m.to).sort()).toEqual(['ana@ejemplo.test', 'tienda@ejemplo.test'])
    expect(sentTo().find((m) => m.to === 'tienda@ejemplo.test')?.subject).toBe(`Nuevo pedido ${order.orderNumber}`)

    send.mockClear()
    await payload.update({ collection: 'orders', id: order.id, data: { status: 'enviado', shipping: { method: 'retiro', trackingNumber: '777' } } })
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    const mail = sentTo()[0]
    expect(mail.to).toBe('ana@ejemplo.test')
    expect(mail.subject).toContain('en camino')
    expect(mail.text).toContain('Guía de Servientrega: 777.')
    expect(mail.text).toContain(`/pedido/${order.orderNumber}?t=${'a'.repeat(32)}`)

    // Editar sin cambiar el estado no manda nada.
    send.mockClear()
    await payload.update({ collection: 'orders', id: order.id, data: { notes: 'nota interna' } })
    await new Promise((r) => setTimeout(r, 300))
    expect(send).not.toHaveBeenCalled()
  })

  it('una solicitud de Miami sin correo del cliente solo avisa a la tienda', async () => {
    await payload.create({
      collection: 'miami-requests',
      data: { customerName: 'Luis Avisos', phone: PHONE, productDescription: 'Audífonos', quantity: 1, status: 'solicitado' },
    })
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(sentTo()[0].to).toBe('tienda@ejemplo.test')
  })
})
