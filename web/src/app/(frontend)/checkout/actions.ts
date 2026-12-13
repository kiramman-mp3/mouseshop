'use server'

import { CACHE_TAGS, revalidateStore } from '@/lib/store/cache'
import { getPayloadClient } from '@/lib/store/payload'
import { type CheckoutInput, placeOrder, priceCart, sanitizeLines } from '@/lib/store/order'

export type CartPreview = {
  lines: { key: string; name: string; variant: string | null; quantity: number; total: number }[]
  problems: string[]
  subtotal: number
  discount: number
  couponMessage: string | null
  couponApplied: boolean
  shippingCost: number
  shippingZone: string | null
  shippingDays: string | null
  shippingFree: boolean
  shippingToCoordinate: boolean
  total: number
}

export async function previewCart(raw: {
  lines: unknown
  couponCode?: string
  method: 'servientrega' | 'retiro'
  province?: string
}): Promise<CartPreview> {
  const payload = await getPayloadClient()
  const priced = await priceCart(payload, sanitizeLines(raw.lines), {
    couponCode: raw.couponCode?.slice(0, 40),
    method: raw.method === 'retiro' ? 'retiro' : 'servientrega',
    province: raw.province,
  })
  return {
    lines: priced.lines.map((l) => ({
      key: `${l.product.id}:${l.variantId ?? '-'}`,
      name: l.product.name,
      variant: l.variantLabel,
      quantity: l.quantity,
      total: l.total,
    })),
    problems: priced.problems,
    subtotal: priced.subtotal,
    discount: priced.discount,
    couponMessage: priced.couponMessage,
    couponApplied: priced.couponId != null,
    shippingCost: priced.shipping.cost,
    shippingZone: priced.shipping.zone,
    shippingDays: priced.shipping.days,
    shippingFree: priced.shipping.free,
    shippingToCoordinate: priced.shipping.toCoordinate,
    total: priced.total,
  }
}

export async function submitOrder(raw: Omit<CheckoutInput, 'lines'> & { lines: unknown; website?: string }) {
  // Campo trampa para bots: una persona no lo ve ni lo llena.
  if (raw.website) return { ok: false as const, error: 'No pudimos registrar tu pedido.' }
  const payload = await getPayloadClient()
  const clip = (s: string | undefined, n: number) => (typeof s === 'string' ? s.slice(0, n) : undefined)
  const result = await placeOrder(payload, {
    name: clip(raw.name, 120) ?? '',
    phone: clip(raw.phone, 30) ?? '',
    email: clip(raw.email, 120),
    idNumber: clip(raw.idNumber, 20),
    method: raw.method === 'retiro' ? 'retiro' : 'servientrega',
    province: clip(raw.province, 60),
    city: clip(raw.city, 80),
    address: clip(raw.address, 400),
    paymentMethod: raw.paymentMethod,
    couponCode: clip(raw.couponCode, 40),
    notes: clip(raw.notes, 500),
    lines: sanitizeLines(raw.lines),
  })
  if (result.ok) revalidateStore(CACHE_TAGS.products)
  return result
}
