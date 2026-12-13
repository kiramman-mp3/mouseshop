// @vitest-environment node
import type { Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { checkDeunaPayment, handleDeunaNotice, startDeunaPayment, type DeunaApi } from '@/lib/store/deunaPayment'

import { createTestProduct, getTestPayload } from '../helpers/testProduct'

let payload: Payload
let product: Awaited<ReturnType<typeof createTestProduct>>
const PHONE = '0990007799'

async function newOrder(paymentMethod: 'deuna' | 'transferencia' = 'deuna') {
  const customers = await payload.find({ collection: 'customers', where: { phone: { equals: PHONE } }, limit: 1 })
  const customer = customers.docs[0] ?? (await payload.create({ collection: 'customers', data: { name: 'Pago DeUna', phone: PHONE } }))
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
      accessToken: 'd'.repeat(31) + String(Math.floor(Math.random() * 10)),
    },
  })
}

let seq = 0
function fakeApi(info: DeunaApi['info']) {
  const request = vi.fn(async () => ({ status: '1', transactionId: `tx-${++seq}`, deeplink: 'https://deuna.test/pagar', qr: 'data:image/png;base64,AAA', numericCode: '123456' }))
  return { pointOfSale: '462', request, info } satisfies DeunaApi
}

// Cada prueba usa un "ahora" distinto y lejano para no chocar con la espera de 20 s entre consultas.
let clock = Date.now()
const later = () => (clock += 60_000)

describe('pago con DeUna! (API simulada)', () => {
  beforeAll(async () => {
    payload = await getTestPayload()
    product = await createTestProduct(payload, 'Zapatilla DeUna')
  })

  afterAll(async () => {
    const orders = await payload.find({ collection: 'orders', where: { 'items.product': { equals: product.product.id } }, depth: 0 })
    for (const o of orders.docs) await payload.delete({ collection: 'orders', id: o.id, context: { skipNotify: true } })
    await payload.delete({ collection: 'customers', where: { phone: { equals: PHONE } } })
    await product.cleanup()
  })

  it('crea el cobro con el total y lo reutiliza mientras sigue vigente', async () => {
    const order = await newOrder()
    const api = fakeApi(async () => ({}))
    const now = later()
    const first = await startDeunaPayment(payload, order.orderNumber!, order.accessToken!, api, now)
    expect(first).toMatchObject({ ok: true, charge: { deeplink: 'https://deuna.test/pagar', numericCode: '123456' } })
    const [input] = api.request.mock.calls[0] as unknown as [{ total: number; pointOfSale: string }]
    expect(input.total).toBe(45.9)
    expect(input.pointOfSale).toBe('462')

    const again = await startDeunaPayment(payload, order.orderNumber!, order.accessToken!, api, now + 60_000)
    expect(again.ok).toBe(true)
    expect(api.request).toHaveBeenCalledTimes(1)

    // Vencido: se pide uno nuevo.
    await startDeunaPayment(payload, order.orderNumber!, order.accessToken!, api, now + 20 * 60_000)
    expect(api.request).toHaveBeenCalledTimes(2)
  })

  it('no cobra pedidos de otro método ni con el enlace equivocado', async () => {
    const api = fakeApi(async () => ({}))
    const other = await newOrder('transferencia')
    expect(await startDeunaPayment(payload, other.orderNumber!, other.accessToken!, api)).toMatchObject({ ok: false })
    const order = await newOrder()
    expect(await startDeunaPayment(payload, order.orderNumber!, 'x'.repeat(32), api)).toMatchObject({ ok: false })
    expect(await startDeunaPayment(payload, order.orderNumber!, order.accessToken!, null)).toMatchObject({ ok: false })
    expect(api.request).not.toHaveBeenCalled()
  })

  it('marca el pedido como pagado cuando DeUna aprueba el monto correcto', async () => {
    const order = await newOrder()
    let state = 'PENDING'
    let ref = ''
    const api = fakeApi(async () => ({ status: state, amount: 45.9, transferNumber: 'TR-77', internalTransactionReference: ref }))
    const now = later()
    await startDeunaPayment(payload, order.orderNumber!, order.accessToken!, api, now)
    ref = (await payload.findByID({ collection: 'orders', id: order.id })).deunaPay!.reference!

    expect(await checkDeunaPayment(payload, order.orderNumber!, order.accessToken!, api, now)).toEqual({ status: 'pendiente' })
    state = 'APPROVED'
    // Antes de 20 segundos no se vuelve a consultar.
    expect(await checkDeunaPayment(payload, order.orderNumber!, order.accessToken!, api, now + 5_000)).toEqual({ status: 'pendiente' })
    expect(await checkDeunaPayment(payload, order.orderNumber!, order.accessToken!, api, now + 21_000)).toEqual({ status: 'pagado' })

    const paid = await payload.findByID({ collection: 'orders', id: order.id })
    expect(paid.status).toBe('pagado')
    expect(paid.deunaPay?.transferNumber).toBe('TR-77')
    expect(paid.deunaPay?.paidAt).toBeTruthy()
  })

  it('no aprueba si el monto no coincide', async () => {
    const order = await newOrder()
    const api = fakeApi(async () => ({ status: 'APPROVED', amount: 1 }))
    const now = later()
    await startDeunaPayment(payload, order.orderNumber!, order.accessToken!, api, now)
    expect(await checkDeunaPayment(payload, order.orderNumber!, order.accessToken!, api, now)).toMatchObject({ status: 'error' })
    expect((await payload.findByID({ collection: 'orders', id: order.id })).status).toBe('pendiente')
  })

  it('el aviso de DeUna solo dispara una consulta: no se cree lo que trae', async () => {
    const order = await newOrder()
    const info = vi.fn(async () => ({ status: 'PENDING' }))
    const api = fakeApi(info)
    const now = later()
    await startDeunaPayment(payload, order.orderNumber!, order.accessToken!, api, now)
    const { transactionId } = (await payload.findByID({ collection: 'orders', id: order.id })).deunaPay!

    const res = await handleDeunaNotice(payload, { idTransaction: transactionId, status: 'SUCCESS', amount: 45.9 }, api, now)
    expect(res).toEqual({ status: 'pendiente' })
    expect(info).toHaveBeenCalledWith(transactionId)
    expect((await payload.findByID({ collection: 'orders', id: order.id })).status).toBe('pendiente')

    expect(await handleDeunaNotice(payload, { idTransaction: 'no-existe' }, api, now)).toEqual({ status: 'ignorado' })
    expect(await handleDeunaNotice(payload, {}, api, now)).toEqual({ status: 'ignorado' })
  })
})
