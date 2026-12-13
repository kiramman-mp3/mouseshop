'use server'

import { revalidatePath } from 'next/cache'

import { CACHE_TAGS, revalidateStore } from '@/lib/store/cache'
import {
  registerCustomerAccount,
  saveCustomerAddress,
  updateCustomerPreferences,
} from '@/lib/store/customerAccount'
import { getCurrentCustomer, setCustomerSessionCookie } from '@/lib/store/customerSession'
import { type CheckoutInput, placeOrder, priceCart, sanitizeLines } from '@/lib/store/order'
import { getPayloadClient } from '@/lib/store/payload'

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

export async function submitOrder(
  raw: Omit<CheckoutInput, 'lines' | 'customerId'> & {
    lines: unknown
    website?: string
    createAccount?: boolean
    accountPassword?: string
    saveAddress?: boolean
    addressLabel?: string
    savePreferences?: boolean
  },
) {
  // Campo trampa para bots: una persona no lo ve ni lo llena.
  if (raw.website) return { ok: false as const, error: 'No pudimos registrar tu pedido.' }
  const payload = await getPayloadClient()
  const clip = (s: string | undefined, n: number) => (typeof s === 'string' ? s.slice(0, n) : undefined)

  const method = raw.method === 'retiro' ? 'retiro' : 'servientrega'
  const current = await getCurrentCustomer()
  let customerId = current?.id

  // Creación opcional de cuenta durante el checkout.
  if (!customerId && raw.createAccount) {
    const reg = await registerCustomerAccount(payload, {
      name: clip(raw.name, 120) ?? '',
      email: clip(raw.email, 120) ?? '',
      phone: clip(raw.phone, 30) ?? '',
      idNumber: clip(raw.idNumber, 20),
      password: raw.accountPassword ?? '',
    })
    if (!reg.ok) {
      return { ok: false as const, error: reg.error, fieldErrors: reg.fieldErrors }
    }
    customerId = reg.customer.id
    await setCustomerSessionCookie(customerId)
    revalidatePath('/', 'layout')
  }

  const result = await placeOrder(payload, {
    customerId,
    name: clip(raw.name, 120) ?? '',
    phone: clip(raw.phone, 30) ?? '',
    email: current?.email || clip(raw.email, 120),
    idNumber: clip(raw.idNumber, 20),
    method,
    province: clip(raw.province, 60),
    city: clip(raw.city, 80),
    address: clip(raw.address, 400),
    paymentMethod: raw.paymentMethod,
    couponCode: clip(raw.couponCode, 40),
    notes: clip(raw.notes, 500),
    lines: sanitizeLines(raw.lines),
  })

  if (result.ok) {
    revalidateStore(CACHE_TAGS.products)
    if (customerId) {
      if (raw.saveAddress && method === 'servientrega' && raw.province && raw.city && raw.address) {
        await saveCustomerAddress(payload, customerId, {
          label: clip(raw.addressLabel, 40)?.trim() || 'Envío',
          recipientName: clip(raw.name, 120) ?? '',
          phone: clip(raw.phone, 30) ?? '',
          province: clip(raw.province, 60) ?? '',
          city: clip(raw.city, 80) ?? '',
          address: clip(raw.address, 300) ?? '',
          isDefault: !current?.savedAddresses.length,
        }).catch(() => undefined)
      }
      if (raw.savePreferences || raw.createAccount) {
        await updateCustomerPreferences(payload, customerId, {
          preferredDeliveryMethod: method,
          preferredPaymentMethod: raw.paymentMethod,
        }).catch(() => undefined)
      }
      revalidatePath('/cuenta')
    }
  }
  return result
}
