/**
 * Envío de avisos por correo. Nunca bloquea ni rompe un pedido: si el correo falla,
 * solo queda en el registro. Sin SMTP configurado, Payload escribe el correo en la consola.
 */
import type { CollectionAfterChangeHook, Payload } from 'payload'

import type { MiamiRequest, Order } from '@/payload-types'

import { miamiNotice, noticeHtml, noticeText, orderNotice, storeAlert, type Notice } from './notifications'

const site = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')

export async function sendNotice(payload: Payload, to: string | null | undefined, notice: Notice) {
  if (!to) return
  try {
    await payload.sendEmail({ to, subject: notice.subject, text: noticeText(notice), html: noticeHtml(notice) })
  } catch (err) {
    payload.logger.error({ err }, `No se pudo enviar el aviso "${notice.subject}"`)
  }
}

async function storeEmail(payload: Payload) {
  const settings = await payload.findGlobal({ slug: 'settings', depth: 0, overrideAccess: true })
  return settings.notifyEmail ?? null
}

/** Pedido nuevo → aviso a la tienda y al cliente; cambio de estado → aviso al cliente. */
export const notifyOrderChange: CollectionAfterChangeHook<Order> = async ({ doc, previousDoc, operation, req }) => {
  const statusChanged = operation === 'create' || doc.status !== previousDoc?.status
  if (!statusChanged || req.context?.skipNotify) return doc

  const customerId = typeof doc.customer === 'object' ? doc.customer.id : doc.customer
  const customer = await req.payload
    .findByID({ collection: 'customers', id: customerId, depth: 0, req, overrideAccess: true })
    .catch(() => null)
  const url = doc.accessToken ? `${site()}/pedido/${doc.orderNumber}?t=${doc.accessToken}` : null

  const jobs: Promise<void>[] = [
    sendNotice(
      req.payload,
      customer?.email,
      orderNotice({
        orderNumber: doc.orderNumber!,
        status: doc.status,
        customerName: customer?.name,
        total: doc.total,
        trackingNumber: doc.shipping?.trackingNumber,
        url,
      }),
    ),
  ]
  if (operation === 'create') {
    jobs.push(
      storeEmail(req.payload).then((to) =>
        sendNotice(
          req.payload,
          to,
          storeAlert('pedido', {
            code: doc.orderNumber!,
            customerName: customer?.name ?? 'un cliente',
            phone: customer?.phone,
            total: doc.total,
            url: `${site()}/admin/collections/orders/${doc.id}`,
          }),
        ),
      ),
    )
  }
  // No se espera el envío: el pedido se guarda aunque el correo tarde o falle.
  void Promise.allSettled(jobs)
  return doc
}

/** Solicitud de Miami nueva → aviso a la tienda y al cliente; cambio de estado → aviso al cliente. */
export const notifyMiamiChange: CollectionAfterChangeHook<MiamiRequest> = async ({ doc, previousDoc, operation, req }) => {
  const statusChanged = operation === 'create' || doc.status !== previousDoc?.status
  if (!statusChanged || req.context?.skipNotify) return doc

  const url = `${site()}/miami/seguimiento?codigo=${doc.trackingCode}&celular=${doc.phone}`
  const jobs: Promise<void>[] = [
    sendNotice(
      req.payload,
      doc.email,
      miamiNotice({
        trackingCode: doc.trackingCode!,
        status: doc.status,
        customerName: doc.customerName,
        total: doc.quote?.total,
        deposit: doc.quote?.deposit,
        reason: doc.statusReason,
        url,
      }),
    ),
  ]
  if (operation === 'create') {
    jobs.push(
      storeEmail(req.payload).then((to) =>
        sendNotice(
          req.payload,
          to,
          storeAlert('miami', {
            code: doc.trackingCode!,
            customerName: doc.customerName,
            phone: doc.phone,
            url: `${site()}/admin/collections/miami-requests/${doc.id}`,
          }),
        ),
      ),
    )
  }
  void Promise.allSettled(jobs)
  return doc
}
