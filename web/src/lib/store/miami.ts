import type { Payload } from 'payload'

import { normalizeEcuadorMobile } from '../checkout'
import { validateCustomerImage } from '../image/validateUpload'

export type MiamiRequestInput = {
  name: string
  phone: string
  email?: string
  city?: string
  productUrl?: string
  productDescription: string
  store?: string
  size?: string
  color?: string
  quantity?: number
  notes?: string
  photo?: { data: Buffer; mimetype: string; name: string; size: number } | null
}

export type MiamiRequestResult =
  | { ok: true; trackingCode: string; phone: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }

export const MAX_PHOTO_BYTES = 6 * 1024 * 1024

export function validateMiamiRequest(input: MiamiRequestInput): Record<string, string> {
  const e: Record<string, string> = {}
  if (input.name.trim().length < 3) e.name = 'Escribe tu nombre y apellido.'
  if (!normalizeEcuadorMobile(input.phone)) e.phone = 'Escribe un celular de 10 dígitos, por ejemplo 0991234567.'
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) e.email = 'Revisa el correo.'
  if (input.productUrl && !/^https?:\/\/\S+\.\S+/i.test(input.productUrl.trim())) e.productUrl = 'Pega el enlace completo, empezando con https://'
  if (input.productDescription.trim().length < 4) e.productDescription = 'Cuéntanos qué producto quieres.'
  const q = input.quantity ?? 1
  if (!Number.isInteger(q) || q < 1 || q > 20) e.quantity = 'La cantidad va de 1 a 20.'
  if (input.photo) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(input.photo.mimetype)) {
      e.photo = 'Usa una foto o captura en formato JPG, PNG o WebP.'
    } else if (input.photo.size > MAX_PHOTO_BYTES) {
      e.photo = 'La foto pesa más de 6 MB.'
    }
  }
  return e
}

/** Crea la solicitud pública de un pedido desde Miami (sin cuenta). */
export async function createMiamiRequest(payload: Payload, input: MiamiRequestInput): Promise<MiamiRequestResult> {
  const fieldErrors = validateMiamiRequest(input)
  if (Object.keys(fieldErrors).length) return { ok: false, error: 'Revisa los datos marcados.', fieldErrors }

  let validPhoto: { data: Buffer; mimetype: string; name: string; size: number } | null = null
  if (input.photo) {
    const checked = await validateCustomerImage(input.photo.data, 'miami-ref', MAX_PHOTO_BYTES)
    if (!checked.ok) return { ok: false, error: 'Revisa los datos marcados.', fieldErrors: { photo: checked.error } }
    validPhoto = checked.file
  }

  const settings = await payload.findGlobal({ slug: 'settings', depth: 0, overrideAccess: true })
  if (settings.miami?.enabled === false) {
    return { ok: false, error: 'Por ahora no estamos recibiendo pedidos desde Miami. Escríbenos por WhatsApp.' }
  }

  const phone = normalizeEcuadorMobile(input.phone)!
  let photoId: number | undefined
  try {
    if (validPhoto) {
      const proof = await payload.create({
        collection: 'payment-proofs',
        data: { alt: `Referencia de pedido Miami: ${input.productDescription.slice(0, 60)}` },
        file: validPhoto,
        overrideAccess: true,
      })
      photoId = proof.id
    }
    const doc = await payload.create({
      collection: 'miami-requests',
      data: {
        customerName: input.name.trim(),
        phone,
        email: input.email?.trim() || undefined,
        city: input.city?.trim() || undefined,
        productUrl: input.productUrl?.trim() || undefined,
        productDescription: input.productDescription.trim(),
        productPhoto: photoId,
        store: input.store?.trim() || undefined,
        size: input.size?.trim() || undefined,
        color: input.color?.trim() || undefined,
        quantity: input.quantity ?? 1,
        customerNotes: input.notes?.trim() || undefined,
        status: 'solicitado',
      },
      overrideAccess: true,
    })
    return { ok: true, trackingCode: doc.trackingCode!, phone }
  } catch (error) {
    if (photoId) await payload.delete({ collection: 'payment-proofs', id: photoId, overrideAccess: true }).catch(() => undefined)
    payload.logger.error({ err: error }, 'Error al crear pedido desde Miami')
    return { ok: false, error: 'No pudimos registrar tu solicitud. Intenta otra vez o escríbenos por WhatsApp.' }
  }
}

/** Busca un pedido de Miami por código y celular: hacen falta los dos para verlo. */
export async function findMiamiRequest(payload: Payload, code: string, phoneInput: string) {
  const phone = normalizeEcuadorMobile(phoneInput)
  const trackingCode = code.trim().toUpperCase()
  if (!phone || !/^MIA-[A-Z0-9]{4,10}$/.test(trackingCode)) return null
  const { docs } = await payload.find({
    collection: 'miami-requests',
    where: { and: [{ trackingCode: { equals: trackingCode } }, { phone: { equals: phone } }] },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  return docs[0] ?? null
}
