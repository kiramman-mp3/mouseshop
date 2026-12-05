import type { Payload, Where } from 'payload'

import {
  DEUNA_MINUTES,
  deunaEnabled,
  deunaPaymentInfo,
  deunaReference,
  deunaRequestPayment,
  interpretDeunaInfo,
  type DeunaInfoResponse,
  type DeunaOutcome,
  type DeunaRequestInput,
  type DeunaRequestResponse,
} from '../deuna'
import type { Order } from '@/payload-types'

import { getOrderForCustomer } from './order'

/** Las llamadas a DeUna, reemplazables en las pruebas. */
export type DeunaApi = {
  pointOfSale: string
  request: (input: DeunaRequestInput) => Promise<DeunaRequestResponse>
  info: (transactionId: string) => Promise<DeunaInfoResponse>
}

export function deunaApi(): DeunaApi | null {
  if (!deunaEnabled()) return null
  const opts = { apiKey: process.env.DEUNA_API_KEY!, apiSecret: process.env.DEUNA_API_SECRET! }
  return {
    pointOfSale: process.env.DEUNA_POS_ID!,
    request: (input) => deunaRequestPayment(input, opts),
    info: (id) => deunaPaymentInfo(id, opts),
  }
}

/** Lo que la página del pedido necesita para cobrar: enlace a la app, QR y código. */
export type DeunaCharge = { deeplink: string | null; qr: string | null; numericCode: string | null; expiresAt: string }

export type StartDeunaResult = { ok: true; charge: DeunaCharge } | { ok: false; error: string }

const chargeOf = (d: NonNullable<Order['deunaPay']>): DeunaCharge => ({
  deeplink: d.deeplink ?? null,
  qr: d.qr ?? null,
  numericCode: d.numericCode ?? null,
  expiresAt: d.expiresAt!,
})

/**
 * Crea el cobro en DeUna para un pedido pendiente. Si ya hay uno vigente, devuelve ese:
 * así recargar la página no genera cobros repetidos.
 */
export async function startDeunaPayment(payload: Payload, orderNumber: string, token: string, api = deunaApi(), now = Date.now()): Promise<StartDeunaResult> {
  if (!api) return { ok: false, error: 'El pago directo con DeUna! no está disponible. Usa el QR de la tienda y súbenos el comprobante.' }
  const order = await getOrderForCustomer(payload, orderNumber, token)
  if (!order) return { ok: false, error: 'No encontramos tu pedido.' }
  if (order.paymentMethod !== 'deuna') return { ok: false, error: 'Este pedido no se paga con DeUna!.' }
  if (order.status !== 'pendiente') return { ok: false, error: 'Este pedido ya no está pendiente de pago.' }

  const current = order.deunaPay
  // Un minuto de margen: no se entrega un cobro que vence mientras el cliente abre la app.
  if (current?.transactionId && current.expiresAt && new Date(current.expiresAt).getTime() - now > 60_000) {
    return { ok: true, charge: chargeOf(current) }
  }

  const reference = deunaReference(order.orderNumber!)
  try {
    const res = await api.request({ pointOfSale: api.pointOfSale, orderNumber: order.orderNumber!, total: order.total ?? 0, reference, minutes: DEUNA_MINUTES })
    if (!res.transactionId || (!res.deeplink && !res.qr)) throw new Error(res.message ?? 'DeUna no devolvió el cobro.')
    const deunaPay = {
      transactionId: res.transactionId,
      reference,
      deeplink: res.deeplink ?? null,
      qr: res.qr ?? null,
      numericCode: res.numericCode ?? null,
      expiresAt: new Date(now + DEUNA_MINUTES * 60_000).toISOString(),
      transferNumber: null,
      paidAt: null,
    }
    await payload.update({ collection: 'orders', id: order.id, data: { deunaPay }, overrideAccess: true, depth: 0, context: { skipNotify: true } })
    return { ok: true, charge: chargeOf(deunaPay) }
  } catch (err) {
    payload.logger.error({ err }, `DeUna no creó el cobro del pedido ${order.orderNumber}`)
    return { ok: false, error: 'No pudimos abrir el pago con DeUna!. Intenta en un momento o usa el QR de la tienda.' }
  }
}

export type DeunaCheck = DeunaOutcome | { status: 'pagado' } | { status: 'sin-cobro' }

// DeUna permite 3 consultas por minuto: entre una y otra del mismo cobro pasan al menos 20 segundos.
const MIN_GAP_MS = 20_000
const lastCheck = new Map<string, number>()

/** Consulta a DeUna el estado del cobro de un pedido y, si está aprobado, lo marca como pagado. */
export async function verifyDeunaOrder(payload: Payload, order: Order, api = deunaApi(), now = Date.now()): Promise<DeunaCheck> {
  const d = order.deunaPay
  if (order.status !== 'pendiente' && d?.paidAt) return { status: 'pagado' }
  if (!d?.transactionId || !d.reference) return { status: 'sin-cobro' }
  if (!api) return { status: 'error', reason: 'DeUna! no está configurado.' }

  const last = lastCheck.get(d.transactionId) ?? 0
  if (now - last < MIN_GAP_MS) return { status: 'pendiente' }
  lastCheck.set(d.transactionId, now)

  let outcome: DeunaOutcome
  try {
    outcome = interpretDeunaInfo(await api.info(d.transactionId), { total: order.total ?? 0, reference: d.reference })
  } catch (err) {
    payload.logger.error({ err }, `No se pudo consultar el cobro de DeUna del pedido ${order.orderNumber}`)
    return { status: 'error', reason: 'No pudimos consultar el pago con DeUna!.' }
  }

  if (outcome.status === 'aprobado') {
    await payload.update({
      collection: 'orders',
      id: order.id,
      data: {
        status: order.status === 'pendiente' ? 'pagado' : order.status,
        deunaPay: { ...d, transferNumber: outcome.transferNumber ?? null, paidAt: new Date(now).toISOString() },
      },
      overrideAccess: true,
      depth: 0,
    })
    lastCheck.delete(d.transactionId)
    return { status: 'pagado' }
  }
  if (outcome.status === 'error') payload.logger.warn(`Cobro de DeUna no aprobado (pedido ${order.orderNumber}): ${outcome.reason}`)
  return outcome
}

/** La página del pedido pregunta si ya se pagó (cada 20 segundos, o al tocar "Ya pagué"). */
export async function checkDeunaPayment(payload: Payload, orderNumber: string, token: string, api = deunaApi(), now = Date.now()): Promise<DeunaCheck> {
  const order = await getOrderForCustomer(payload, orderNumber, token)
  if (!order) return { status: 'error', reason: 'No encontramos tu pedido.' }
  return verifyDeunaOrder(payload, order, api, now)
}

/**
 * Aviso de DeUna cuando se procesa un pago. El aviso no viene firmado, así que no se le cree:
 * solo se usa para saber qué pedido revisar, y el estado se pregunta a DeUna directamente.
 */
export async function handleDeunaNotice(payload: Payload, body: Record<string, unknown>, api = deunaApi(), now = Date.now()) {
  const transactionId = typeof body.idTransaction === 'string' ? body.idTransaction : typeof body.transactionId === 'string' ? body.transactionId : null
  const reference = typeof body.internalTransactionReference === 'string' ? body.internalTransactionReference : null
  if (!transactionId && !reference) return { status: 'ignorado' as const }

  const or: Where[] = [
    ...(transactionId ? [{ 'deunaPay.transactionId': { equals: transactionId } }] : []),
    ...(reference ? [{ 'deunaPay.reference': { equals: reference } }] : []),
  ]
  const { docs } = await payload.find({ collection: 'orders', where: { or }, limit: 1, depth: 0, overrideAccess: true })
  if (!docs[0]) return { status: 'ignorado' as const }
  // El aviso pide revisar ya, sin esperar el turno de 20 segundos.
  if (docs[0].deunaPay?.transactionId) lastCheck.delete(docs[0].deunaPay.transactionId)
  return verifyDeunaOrder(payload, docs[0], api, now)
}
