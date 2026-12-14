import { randomBytes } from 'crypto'
import { createLocalReq, type Payload, type PayloadRequest } from 'payload'

import type { Order, Product } from '@/payload-types'

import { applyCoupon, isContraEntregaAllowed, normalizeEcuadorMobile, quoteShipping, type ShippingZone } from '../checkout'
import { payphoneEnabled } from '../payphone'
import { PROVINCIAS } from '../ecuador'
import { adjustStock, StockError } from '../stock'
import { effectivePrice } from './products'

export type CartLineInput = { productId: number; variantId: string | null; quantity: number }

export type PricedLine = {
  product: Product
  variantId: string | null
  variantLabel: string | null
  quantity: number
  unitPrice: number
  total: number
  madeToOrder: boolean
  leadTime: string | null
}

export type PricedCart = {
  lines: PricedLine[]
  problems: string[]
  subtotal: number
  discount: number
  couponId: number | null
  couponCode: string | null
  couponMessage: string | null
  shipping: { cost: number; zone: string | null; days: string | null; free: boolean; toCoordinate: boolean }
  total: number
}

const round2 = (n: number) => Math.round(n * 100) / 100
const MAX_LINES = 30
const MAX_QTY = 10

/** Limpia las líneas que manda el navegador: ids numéricos, cantidades enteras y con tope. */
export function sanitizeLines(raw: unknown): CartLineInput[] {
  if (!Array.isArray(raw)) return []
  return raw
    .slice(0, MAX_LINES)
    .map((l) => ({
      productId: Number(l?.productId),
      variantId: typeof l?.variantId === 'string' ? l.variantId.slice(0, 64) : null,
      quantity: Math.min(MAX_QTY, Math.max(0, Math.floor(Number(l?.quantity)))),
    }))
    .filter((l) => Number.isInteger(l.productId) && l.productId > 0 && l.quantity > 0)
}

/**
 * Calcula el carrito con los datos de la base (nunca con los precios del navegador):
 * precios vigentes, stock, cupón y envío.
 */
export async function priceCart(
  payload: Payload,
  input: CartLineInput[],
  opts: { couponCode?: string | null; method: 'servientrega' | 'retiro'; province?: string | null; city?: string | null; req?: PayloadRequest },
): Promise<PricedCart> {
  const problems: string[] = []
  const ids = [...new Set(input.map((l) => l.productId))]
  const { docs } = ids.length
    ? await payload.find({
        collection: 'products',
        where: { id: { in: ids } },
        pagination: false,
        depth: 1,
        req: opts.req,
        overrideAccess: true,
      })
    : { docs: [] as Product[] }

  const lines: PricedLine[] = []
  for (const l of input) {
    const product = docs.find((p) => p.id === l.productId)
    if (!product || product.status !== 'publicado') {
      problems.push('Un producto de tu carrito ya no está disponible.')
      continue
    }
    const price = effectivePrice(product)
    if (price == null) {
      problems.push(`"${product.name}" no tiene precio en línea: pregúntalo por WhatsApp.`)
      continue
    }
    const madeToOrder = Boolean(product.madeToOrder)
    const variants = product.variants ?? []
    const variant = variants.find((v) => v.id === l.variantId)
    if (!variant) {
      if (madeToOrder && variants.length === 0 && l.variantId == null) {
        lines.push({
          product,
          variantId: null,
          variantLabel: null,
          quantity: l.quantity,
          unitPrice: price,
          total: round2(price * l.quantity),
          madeToOrder: true,
          leadTime: product.leadTime?.trim() || null,
        })
        continue
      }
      problems.push(`La talla elegida de "${product.name}" ya no existe.`)
      continue
    }
    if (!madeToOrder && (variant.stock ?? 0) < l.quantity) {
      problems.push(variant.stock ? `De "${product.name}" solo quedan ${variant.stock} en esa talla.` : `"${product.name}" se agotó en esa talla.`)
      continue
    }
    lines.push({
      product,
      variantId: variant.id ?? null,
      variantLabel: [variant.size, variant.color].filter(Boolean).join(' · ') || null,
      quantity: l.quantity,
      unitPrice: price,
      total: round2(price * l.quantity),
      madeToOrder,
      leadTime: madeToOrder ? product.leadTime?.trim() || null : null,
    })
  }

  const subtotal = round2(lines.reduce((s, l) => s + l.total, 0))

  // Cupón
  let discount = 0
  let couponId: number | null = null
  let couponMessage: string | null = null
  const code = opts.couponCode?.trim().toUpperCase()
  if (code) {
    const { docs: coupons } = await payload.find({
      collection: 'coupons',
      where: { code: { equals: code } },
      limit: 1,
      depth: 0,
      req: opts.req,
      overrideAccess: true,
    })
    const c = coupons[0]
    const result = applyCoupon(
      c
        ? {
            code: c.code,
            type: c.type,
            value: c.value,
            minPurchase: c.minPurchase,
            validFrom: c.validFrom,
            validUntil: c.validUntil,
            active: c.active,
            excludedCategoryIds: (c.excludedCategories ?? []).map((x) => (typeof x === 'object' ? x.id : x)),
          }
        : null,
      lines.map((l) => {
        const cat = typeof l.product.category === 'object' ? l.product.category : null
        const parent = cat?.parent
        return {
          categoryId: cat?.id ?? (typeof l.product.category === 'number' ? l.product.category : null),
          parentCategoryId: parent ? (typeof parent === 'object' ? parent.id : parent) : null,
          total: l.total,
        }
      }),
    )
    if (result.ok) {
      discount = result.discount
      couponId = c!.id
      couponMessage = `Cupón ${code} aplicado.`
    } else {
      couponMessage = result.reason
    }
  }

  // Envío
  const settings = await payload.findGlobal({ slug: 'settings', depth: 0, req: opts.req, overrideAccess: true })
  const zones = (settings.shippingZones ?? []) as ShippingZone[]
  const quote = quoteShipping(opts.method, opts.province, subtotal - discount, zones, settings.freeShippingFrom, opts.city)
  const shipping = quote
    ? { ...quote, toCoordinate: false }
    : { cost: 0, zone: null, days: null, free: false, toCoordinate: opts.method === 'servientrega' && Boolean(opts.province) }

  return {
    lines,
    problems,
    subtotal,
    discount,
    couponId,
    couponCode: couponId ? code! : null,
    couponMessage,
    shipping,
    total: round2(Math.max(0, subtotal - discount + shipping.cost)),
  }
}

export type CheckoutInput = {
  customerId?: number
  name: string
  phone: string
  email?: string
  idNumber?: string
  method: 'servientrega' | 'retiro'
  province?: string
  city?: string
  address?: string
  paymentMethod: 'contra-entrega' | 'deuna' | 'transferencia' | 'local' | 'tarjeta'
  couponCode?: string
  notes?: string
  lines: CartLineInput[]
}

export type CheckoutResult =
  | { ok: true; orderNumber: string; accessToken: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }

const PAYMENT_METHODS = ['contra-entrega', 'deuna', 'transferencia', 'local', 'tarjeta'] as const

export function validateCheckout(input: CheckoutInput): Record<string, string> {
  const e: Record<string, string> = {}
  if (input.name.trim().length < 3) e.name = 'Escribe tu nombre y apellido.'
  if (!normalizeEcuadorMobile(input.phone)) e.phone = 'Escribe un celular de 10 dígitos, por ejemplo 0991234567.'
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) e.email = 'Revisa el correo.'
  if (input.idNumber && !/^\d{10}(\d{3})?$/.test(input.idNumber.replace(/\D/g, ''))) e.idNumber = 'La cédula tiene 10 dígitos y el RUC 13.'
  if (input.method === 'servientrega') {
    if (!input.province || !(PROVINCIAS as readonly string[]).includes(input.province)) e.province = 'Elige tu provincia.'
    if (!input.city?.trim()) e.city = 'Escribe tu ciudad.'
    if (!input.address || input.address.trim().length < 8) e.address = 'Escribe la dirección completa, con referencias.'
  }
  if (!(PAYMENT_METHODS as readonly string[]).includes(input.paymentMethod)) e.paymentMethod = 'Elige cómo vas a pagar.'
  if (input.paymentMethod === 'local' && input.method !== 'retiro') e.paymentMethod = 'El pago en el local es solo para retiro en la tienda.'
  if (input.paymentMethod === 'contra-entrega' && !isContraEntregaAllowed(input.method, input.province)) {
    e.paymentMethod = 'El pago contra entrega está disponible solo en Tungurahua.'
  }
  if (input.paymentMethod === 'tarjeta' && !payphoneEnabled()) e.paymentMethod = 'El pago con tarjeta no está disponible por ahora.'
  return e
}

/** Crea el pedido de la web: valida, reserva stock y guarda cliente y pedido en una sola transacción. */
export async function placeOrder(payload: Payload, input: CheckoutInput): Promise<CheckoutResult> {
  const fieldErrors = validateCheckout(input)
  if (Object.keys(fieldErrors).length) return { ok: false, error: 'Revisa los datos marcados.', fieldErrors }
  if (input.lines.length === 0) return { ok: false, error: 'Tu carrito está vacío.' }

  const req = await createLocalReq({}, payload)
  const transactionID = await payload.db.beginTransaction()
  if (transactionID) req.transactionID = transactionID

  try {
    const priced = await priceCart(payload, input.lines, {
      couponCode: input.couponCode,
      method: input.method,
      province: input.province,
      city: input.city,
      req,
    })
    if (priced.problems.length || priced.lines.length !== input.lines.length) {
      throw new StockError(priced.problems[0] ?? 'Revisa tu carrito: algo cambió.')
    }

    const stockLines = priced.lines.filter((l) => !l.madeToOrder && Boolean(l.variantId))
    const stockChanges = stockLines.length
      ? await adjustStock(
          payload,
          req,
          stockLines.map((l) => ({ productId: l.product.id, variantId: l.variantId, quantity: l.quantity })),
          -1,
        )
      : []

    const phone = normalizeEcuadorMobile(input.phone)!
    const customerData = {
      name: input.name.trim(),
      phone,
      email: input.email?.trim() || undefined,
      idNumber: input.idNumber?.replace(/\D/g, '') || undefined,
      province: (input.province as Order['shipping']['province']) || undefined,
      city: input.city?.trim() || undefined,
      address: input.address?.trim() || undefined,
    }
    let customer
    if (input.customerId) {
      // Cliente autenticado: conserva su correo de cuenta y vincula el pedido directamente.
      const { email: _ignoredEmail, ...profileFields } = customerData
      customer = await payload.update({
        collection: 'customers',
        id: input.customerId,
        data: profileFields,
        req,
        overrideAccess: true,
        depth: 0,
      })
    } else {
      const existing = await payload.find({ collection: 'customers', where: { phone: { equals: phone } }, limit: 1, depth: 0, req, overrideAccess: true })
      const matched = existing.docs[0]
      if (matched?.hasAccount) {
        // No sobrescribir datos de una cuenta registrada desde un checkout de invitado.
        customer = matched
      } else if (matched) {
        customer = await payload.update({ collection: 'customers', id: matched.id, data: customerData, req, overrideAccess: true, depth: 0 })
      } else {
        customer = await payload.create({ collection: 'customers', data: customerData, req, overrideAccess: true, depth: 0 })
      }
    }

    const accessToken = randomBytes(16).toString('hex')
    const madeToOrderLines = priced.lines.filter((l) => l.madeToOrder)
    const madeToOrderNote = madeToOrderLines.length
      ? `Incluye productos bajo pedido (${madeToOrderLines.map((l) => `${l.product.name}${l.leadTime ? `: ${l.leadTime}` : ''}`).join(', ')}).`
      : null
    const notes = [
      input.notes?.trim(),
      madeToOrderNote,
      priced.shipping.toCoordinate ? 'Envío a coordinar: la provincia no tiene tarifa configurada.' : null,
    ]
      .filter(Boolean)
      .join('\n')

    const order = await payload.create({
      collection: 'orders',
      data: {
        customer: customer.id,
        items: priced.lines.map((l) => ({
          product: l.product.id,
          variant: l.variantLabel ?? undefined,
          variantId: l.variantId ?? undefined,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          madeToOrder: l.madeToOrder,
        })),
        shippingCost: priced.shipping.cost,
        discount: priced.discount,
        coupon: priced.couponId ?? undefined,
        couponCode: priced.couponCode ?? undefined,
        paymentMethod: input.paymentMethod,
        shipping: {
          method: input.method,
          province: input.method === 'servientrega' ? customerData.province : undefined,
          city: input.method === 'servientrega' ? customerData.city : undefined,
          address: input.method === 'servientrega' ? customerData.address : undefined,
        },
        status: 'pendiente',
        notes: notes || undefined,
        stockReserved: stockChanges.length > 0,
        accessToken,
      },
      req,
      overrideAccess: true,
      depth: 0,
    })

    for (const c of stockChanges) {
      const matchedLine = priced.lines.find((l) => l.product.id === c.productId && l.variantId === c.variantId)
      await payload.create({
        collection: 'inventory-movements',
        data: {
          product: c.productId,
          variantLabel: c.variantLabel,
          variantId: c.variantId ?? undefined,
          type: 'venta-web',
          quantityDelta: c.quantityDelta,
          previousStock: c.previousStock,
          newStock: c.newStock,
          unitValue: matchedLine?.unitPrice,
          reference: order.orderNumber ?? undefined,
          notes: 'Reserva automática por pedido en la tienda web.',
        },
        req,
        overrideAccess: true,
        depth: 0,
      })
    }

    if (transactionID) await payload.db.commitTransaction(transactionID)
    return { ok: true, orderNumber: order.orderNumber!, accessToken }
  } catch (error) {
    if (transactionID) await payload.db.rollbackTransaction(transactionID)
    if (error instanceof StockError) return { ok: false, error: error.message }
    payload.logger.error({ err: error }, 'Error al crear pedido desde la web')
    return { ok: false, error: 'No pudimos registrar tu pedido. Intenta otra vez o escríbenos por WhatsApp.' }
  }
}

/** Busca un pedido de la web por número y token (sin token correcto no se muestra). */
export async function getOrderForCustomer(payload: Payload, orderNumber: string, token: string | undefined) {
  if (!token || !/^[a-f0-9]{32}$/.test(token)) return null
  const { docs } = await payload.find({
    collection: 'orders',
    where: { and: [{ orderNumber: { equals: orderNumber } }, { accessToken: { equals: token } }] },
    limit: 1,
    depth: 2,
    overrideAccess: true,
  })
  return docs[0] ?? null
}
