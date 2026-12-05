'use server'

import { createMiamiRequest } from '@/lib/store/miami'
import { getPayloadClient } from '@/lib/store/payload'

export type MiamiFormState =
  | null
  | { ok: true; trackingCode: string; phone: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string>; values?: Record<string, string> }

const text = (f: FormData, k: string, max: number) => (f.get(k)?.toString() ?? '').slice(0, max)

export async function requestMiami(_: MiamiFormState, f: FormData): Promise<MiamiFormState> {
  if (text(f, 'website', 10)) return { ok: false, error: 'No pudimos registrar tu solicitud.' }
  const file = f.get('photo')
  const photo =
    file instanceof File && file.size > 0
      ? { data: Buffer.from(await file.arrayBuffer()), mimetype: file.type, name: file.name.slice(-80) || 'referencia.jpg', size: file.size }
      : null
  const values = {
    name: text(f, 'name', 120),
    phone: text(f, 'phone', 30),
    email: text(f, 'email', 120),
    city: text(f, 'city', 80),
    productUrl: text(f, 'productUrl', 1000),
    productDescription: text(f, 'productDescription', 1000),
    store: text(f, 'store', 80),
    size: text(f, 'size', 40),
    color: text(f, 'color', 40),
    quantity: text(f, 'quantity', 3) || '1',
    notes: text(f, 'notes', 600),
  }
  const payload = await getPayloadClient()
  const result = await createMiamiRequest(payload, { ...values, quantity: Number(values.quantity), photo })
  return result.ok ? result : { ...result, values }
}
