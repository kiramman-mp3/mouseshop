import type { Payload } from 'payload'

import {
  clientTransactionId,
  interpretConfirm,
  payphoneConfirm,
  payphonePrepare,
  type ConfirmResponse,
  type PaymentOutcome,
  type PrepareResponse,
} from '../payphone'
import { getOrderForCustomer } from './order'

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')

/** Las llamadas a PayPhone, reemplazables en las pruebas. */
export type PayphoneApi = {
  prepare: (input: Parameters<typeof payphonePrepare>[0]) => Promise<PrepareResponse>
  confirm: (id: number, clientTxId: string) => Promise<ConfirmResponse>
}

export function payphoneApi(): PayphoneApi | null {
  const token = process.env.PAYPHONE_TOKEN
  if (!token) return null
  const opts = { token, site: siteUrl() }
  return {
    prepare: (input) => payphonePrepare({ ...input, storeId: process.env.PAYPHONE_STORE_ID || undefined }, opts),
    confirm: (id, clientTxId) => payphoneConfirm(id, clientTxId, opts),
  }
}

export type StartResult = { ok: true; url: string } | { ok: false; error: string }

/** Pide a PayPhone un enlace de pago para un pedido con tarjeta que todavía no está pagado. */
export async function startCardPayment(payload: Payload, orderNumber: string, token: string, api = payphoneApi()): Promise<StartResult> {
  if (!api) return { ok: false, error: 'El pago con tarjeta no está disponible por ahora. Escríbenos por WhatsApp.' }
  const order = await getOrderForCustomer(payload, orderNumber, token)
  if (!order) return { ok: false, error: 'No encontramos tu pedido.' }
  if (order.paymentMethod !== 'tarjeta') return { ok: false, error: 'Este pedido no se paga con tarjeta.' }
  if (order.status !== 'pendiente') return { ok: false, error: 'Este pedido ya no está pendiente de pago.' }

  const txId = clientTransactionId(order.orderNumber!)
  const customer = typeof order.customer === 'object' ? order.customer : null
  try {
    const res = await api.prepare({
      orderNumber: order.orderNumber!,
      total: order.total ?? 0,
      clientTransactionId: txId,
      responseUrl: `${siteUrl()}/pago/payphone`,
      cancellationUrl: `${siteUrl()}/pedido/${order.orderNumber}?t=${token}&pago=cancelado`,
      email: customer?.email,
      phone: customer?.phone,
      documentId: customer?.idNumber,
    })
    await payload.update({
      collection: 'orders',
      id: order.id,
      data: { card: { ...order.card, clientTransactionId: txId } },
      overrideAccess: true,
      depth: 0,
      context: { skipNotify: true },
    })
    return { ok: true, url: res.payWithCard }
  } catch (err) {
    payload.logger.error({ err }, `PayPhone no preparó el pago del pedido ${order.orderNumber}`)
    return { ok: false, error: 'No pudimos abrir el pago con tarjeta. Intenta en un momento o escríbenos por WhatsApp.' }
  }
}

export type ConfirmResult = {
  outcome: PaymentOutcome | { status: 'no-encontrado' }
  orderNumber?: string
  accessToken?: string
}

/**
 * Confirma el pago cuando PayPhone devuelve al cliente. Se llama de inmediato: si pasan 5 minutos sin
 * confirmar, PayPhone reversa el cobro. Si el pedido ya estaba pagado con esa transacción, no repite nada.
 */
export async function confirmCardPayment(payload: Payload, id: number, clientTxId: string, api = payphoneApi()): Promise<ConfirmResult> {
  const { docs } = await payload.find({
    collection: 'orders',
    where: { 'card.clientTransactionId': { equals: clientTxId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const order = docs[0]
  if (!order) return { outcome: { status: 'no-encontrado' } }
  const ref = { orderNumber: order.orderNumber!, accessToken: order.accessToken ?? undefined }

  if (order.card?.transactionId && order.card.transactionId === String(id)) {
    return { ...ref, outcome: { status: 'aprobado', transactionId: id } }
  }
  if (!api) return { ...ref, outcome: { status: 'error', reason: 'El pago con tarjeta no está configurado.' } }

  let outcome: PaymentOutcome
  try {
    outcome = interpretConfirm(await api.confirm(id, clientTxId), { total: order.total ?? 0, clientTransactionId: clientTxId })
  } catch (err) {
    payload.logger.error({ err }, `PayPhone no confirmó el pago ${id} del pedido ${order.orderNumber}`)
    outcome = { status: 'error', reason: 'No pudimos confirmar el pago con PayPhone.' }
  }

  if (outcome.status === 'aprobado') {
    await payload.update({
      collection: 'orders',
      id: order.id,
      data: {
        status: order.status === 'pendiente' ? 'pagado' : order.status,
        card: {
          ...order.card,
          transactionId: String(outcome.transactionId),
          authorizationCode: outcome.authorizationCode,
          brand: outcome.cardBrand,
          lastDigits: outcome.lastDigits,
          paidAt: new Date().toISOString(),
        },
      },
      overrideAccess: true,
      depth: 0,
    })
  } else if (outcome.status === 'error') {
    payload.logger.warn(`Pago con tarjeta no aprobado (pedido ${order.orderNumber}): ${outcome.reason}`)
  }
  return { ...ref, outcome }
}
