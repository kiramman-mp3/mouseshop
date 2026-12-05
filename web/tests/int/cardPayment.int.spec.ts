// @vitest-environment node
import type { Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { confirmCardPayment, startCardPayment, type PayphoneApi } from '@/lib/store/cardPayment'

import { createTestProduct, getTestPayload } from '../helpers/testProduct'

let payload: Payload
let product: Awaited<ReturnType<typeof createTestProduct>>
const PHONE = '0990007788'
const TOKEN = 'c'.repeat(32)

async function newOrder(paymentMethod: 'tarjeta' | 'deuna' = 'tarjeta') {
  const customers = await payload.find({ collection: 'customers', where: { phone: { equals: PHONE } }, limit: 1 })
  const customer = customers.docs[0] ?? (await payload.create({ collection: 'customers', data: { name: 'Pago Tarjeta', phone: PHONE, email: 'tarjeta@ejemplo.test' } }))
  return payload.create({
    collection: 'orders',
    context: { skipNotify: true },
    data: {
      customer: customer.id,
      items: [{ product: product.product.id, quantity: 1, unitPrice: 40 }],
      shippingCost: 5.9,
      paymentMethod,
      shipping: { method: 'retiro' },
      status: 'pendiente',
      accessToken: TOKEN.slice(0, 31) + String(Math.floor(Math.random() * 10)),
    },
  })
}

function fakeApi(confirm: PayphoneApi['confirm']): PayphoneApi & { prepare: ReturnType<typeof vi.fn> } {
  return { prepare: vi.fn(async () => ({ paymentId: 'P', payWithCard: 'https://pay.test/card', payWithPayPhone: 'https://pay.test/app' })), confirm }
}

describe('pago con tarjeta (PayPhone simulado)', () => {
  beforeAll(async () => {
    payload = await getTestPayload()
    product = await createTestProduct(payload, 'Zapatilla Tarjeta')
  })

  afterAll(async () => {
    const orders = await payload.find({ collection: 'orders', where: { 'items.product': { equals: product.product.id } }, depth: 0 })
    for (const o of orders.docs) await payload.delete({ collection: 'orders', id: o.id, context: { skipNotify: true } })
    await payload.delete({ collection: 'customers', where: { phone: { equals: PHONE } } })
    await product.cleanup()
  })

  it('prepara el pago con el total en centavos y guarda el intento', async () => {
    const order = await newOrder()
    const api = fakeApi(async () => ({}))
    const res = await startCardPayment(payload, order.orderNumber!, order.accessToken!, api)
    expect(res).toEqual({ ok: true, url: 'https://pay.test/card' })
    const input = api.prepare.mock.calls[0][0]
    expect(input.total).toBe(45.9)
    expect(input.phone).toBe(PHONE)
    expect(input.responseUrl).toMatch(/\/pago\/payphone$/)
    const saved = await payload.findByID({ collection: 'orders', id: order.id })
    expect(saved.card?.clientTransactionId).toBe(input.clientTransactionId)
  })

  it('no prepara pagos con token incorrecto, otro método o sin configurar', async () => {
    const order = await newOrder()
    const deuna = await newOrder('deuna')
    const api = fakeApi(async () => ({}))
    expect(await startCardPayment(payload, order.orderNumber!, 'f'.repeat(32), api)).toMatchObject({ ok: false })
    expect(await startCardPayment(payload, deuna.orderNumber!, deuna.accessToken!, api)).toMatchObject({ ok: false, error: 'Este pedido no se paga con tarjeta.' })
    expect(await startCardPayment(payload, order.orderNumber!, order.accessToken!, null)).toMatchObject({ ok: false })
    expect(api.prepare).not.toHaveBeenCalled()
  })

  it('marca el pedido como pagado y no repite si el cliente vuelve a la página', async () => {
    const order = await newOrder()
    let txId = ''
    const api = fakeApi(async (id, clientTxId) => ({ statusCode: 3, amount: 4590, clientTransactionId: clientTxId, transactionId: id, authorizationCode: 'AUT1', cardBrand: 'Visa', lastDigits: '4242' }))
    api.prepare.mockImplementation(async (input: { clientTransactionId: string }) => {
      txId = input.clientTransactionId
      return { paymentId: 'P', payWithCard: 'https://pay.test/card', payWithPayPhone: '' }
    })
    await startCardPayment(payload, order.orderNumber!, order.accessToken!, api)

    const first = await confirmCardPayment(payload, 9001, txId, api)
    expect(first).toMatchObject({ orderNumber: order.orderNumber, accessToken: order.accessToken, outcome: { status: 'aprobado' } })
    const paid = await payload.findByID({ collection: 'orders', id: order.id })
    expect(paid.status).toBe('pagado')
    expect(paid.card).toMatchObject({ transactionId: '9001', authorizationCode: 'AUT1', brand: 'Visa', lastDigits: '4242' })

    const confirm = vi.fn()
    const again = await confirmCardPayment(payload, 9001, txId, { ...api, confirm })
    expect(again.outcome.status).toBe('aprobado')
    expect(confirm).not.toHaveBeenCalled()
  })

  it('no marca pagado si el monto no coincide o el pago se canceló', async () => {
    for (const response of [{ statusCode: 3, amount: 100, transactionId: 1 }, { statusCode: 2 }]) {
      const order = await newOrder()
      let txId = ''
      const api = fakeApi(async (_id, clientTxId) => ({ clientTransactionId: clientTxId, ...response }))
      api.prepare.mockImplementation(async (input: { clientTransactionId: string }) => {
        txId = input.clientTransactionId
        return { paymentId: 'P', payWithCard: 'x', payWithPayPhone: '' }
      })
      await startCardPayment(payload, order.orderNumber!, order.accessToken!, api)
      const res = await confirmCardPayment(payload, 5, txId, api)
      expect(res.outcome.status).toBe(response.statusCode === 2 ? 'cancelado' : 'error')
      expect((await payload.findByID({ collection: 'orders', id: order.id })).status).toBe('pendiente')
    }
  })

  it('responde "no encontrado" con un id de intento desconocido', async () => {
    expect((await confirmCardPayment(payload, 1, 'NO-EXISTE', fakeApi(async () => ({})))).outcome.status).toBe('no-encontrado')
  })
})
