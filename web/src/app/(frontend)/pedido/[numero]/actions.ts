'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { validateCustomerImage } from '@/lib/image/validateUpload'
import { startCardPayment } from '@/lib/store/cardPayment'
import { checkDeunaPayment, startDeunaPayment, type DeunaCheck, type StartDeunaResult } from '@/lib/store/deunaPayment'
import { getOrderForCustomer } from '@/lib/store/order'
import { getPayloadClient } from '@/lib/store/payload'

const MAX_BYTES = 6 * 1024 * 1024

export type ProofState = { ok: boolean; message: string } | null

/** El cliente sube la foto del comprobante: queda adjunta al pedido y pasa a "Pago por confirmar". */
export async function uploadProof(_: ProofState, formData: FormData): Promise<ProofState> {
  const orderNumber = String(formData.get('orderNumber') ?? '')
  const token = String(formData.get('token') ?? '')
  const file = formData.get('proof')
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: 'Elige la foto del comprobante.' }
  if (file.size > MAX_BYTES) return { ok: false, message: 'La imagen pesa más de 6 MB. Envía una captura más liviana.' }

  const payload = await getPayloadClient()
  const order = await getOrderForCustomer(payload, orderNumber, token)
  if (!order) return { ok: false, message: 'No encontramos el pedido.' }
  if (!['transferencia', 'deuna'].includes(order.paymentMethod)) {
    return { ok: false, message: 'Este pedido no requiere subir comprobante.' }
  }
  if (!['pendiente', 'por-confirmar'].includes(order.status)) return { ok: false, message: 'Este pedido ya no necesita comprobante.' }

  const checked = await validateCustomerImage(Buffer.from(await file.arrayBuffer()), `comprobante-${orderNumber}`, MAX_BYTES)
  if (!checked.ok) return { ok: false, message: checked.error }

  const previousProofId = typeof order.paymentProof === 'object' ? order.paymentProof?.id : order.paymentProof
  const proof = await payload.create({
    collection: 'payment-proofs',
    data: { alt: `Comprobante del pedido ${orderNumber}` },
    file: checked.file,
    overrideAccess: true,
  })
  await payload.update({
    collection: 'orders',
    id: order.id,
    data: { paymentProof: proof.id, status: 'por-confirmar' },
    overrideAccess: true,
  })
  if (previousProofId) {
    await payload.delete({ collection: 'payment-proofs', id: previousProofId, overrideAccess: true }).catch(() => undefined)
  }
  revalidatePath(`/pedido/${orderNumber}`)
  return { ok: true, message: 'Recibimos tu comprobante. Te confirmamos el pago por WhatsApp.' }
}

export type CardPayState = { error: string } | null

/** Abre el pago con tarjeta en PayPhone (en la misma pestaña, como pide PayPhone). */
export async function payWithCard(_: CardPayState, formData: FormData): Promise<CardPayState> {
  const orderNumber = String(formData.get('orderNumber') ?? '')
  const token = String(formData.get('token') ?? '')
  const payload = await getPayloadClient()
  const result = await startCardPayment(payload, orderNumber, token)
  if (!result.ok) return { error: result.error }
  redirect(result.url)
}

/** Crea (o reutiliza) el cobro de DeUna! del pedido y devuelve el enlace a la app, el QR y el código. */
export async function startDeuna(orderNumber: string, token: string): Promise<StartDeunaResult> {
  const payload = await getPayloadClient()
  return startDeunaPayment(payload, orderNumber, token)
}

/** Pregunta si DeUna! ya aprobó el pago. Si está pagado, la página del pedido se vuelve a generar. */
export async function checkDeuna(orderNumber: string, token: string): Promise<DeunaCheck> {
  const payload = await getPayloadClient()
  const result = await checkDeunaPayment(payload, orderNumber, token)
  if (result.status === 'pagado') revalidatePath(`/pedido/${orderNumber}`)
  return result
}
