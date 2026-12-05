/** Reglas de envío y cupones del checkout. Funciones puras: el servidor las usa con datos de la base. */

export type ShippingZone = { name: string; price: number; days?: string | null; provinces?: string[] | null }

export type ShippingQuote = { cost: number; zone: string | null; days: string | null; free: boolean }

/**
 * Costo de envío: retiro en el local es gratis; Servientrega cobra según la zona de la provincia,
 * y es gratis desde el monto configurado. Devuelve null si la provincia no tiene zona (se coordina por WhatsApp).
 */
export function quoteShipping(
  method: 'servientrega' | 'retiro',
  province: string | null | undefined,
  subtotal: number,
  zones: ShippingZone[],
  freeFrom?: number | null,
): ShippingQuote | null {
  if (method === 'retiro') return { cost: 0, zone: 'Retiro en Quero', days: null, free: true }
  if (!province) return null
  const zone = zones.find((z) => z.provinces?.includes(province))
  if (!zone) return null
  const free = freeFrom != null && freeFrom > 0 && subtotal >= freeFrom
  return { cost: free ? 0 : zone.price, zone: zone.name, days: zone.days ?? null, free }
}

export type CouponRule = {
  code: string
  type: 'porcentaje' | 'monto'
  value: number
  minPurchase?: number | null
  validFrom?: string | null
  validUntil?: string | null
  excludedCategoryIds?: number[]
  active?: boolean | null
}

export type CouponLine = { categoryId: number | null; parentCategoryId: number | null; total: number }

export type CouponResult = { ok: true; discount: number; eligibleSubtotal: number } | { ok: false; reason: string }

const round2 = (n: number) => Math.round(n * 100) / 100

/** Fecha AAAA-MM-DD en la hora de Ecuador continental. */
export const ecuadorDay = (date: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)

export function applyCoupon(coupon: CouponRule | null, lines: CouponLine[], now = new Date()): CouponResult {
  if (!coupon || coupon.active === false) return { ok: false, reason: 'Ese cupón no existe o ya no está activo.' }
  // Las vigencias se comparan por día calendario en Ecuador (el cupón vale todo el último día).
  const today = ecuadorDay(now)
  if (coupon.validFrom && today < coupon.validFrom.slice(0, 10)) return { ok: false, reason: 'Ese cupón todavía no está vigente.' }
  if (coupon.validUntil && today > coupon.validUntil.slice(0, 10)) return { ok: false, reason: 'Ese cupón ya venció.' }
  const excluded = new Set(coupon.excludedCategoryIds ?? [])
  const subtotal = round2(lines.reduce((s, l) => s + l.total, 0))
  if (coupon.minPurchase && subtotal < coupon.minPurchase) {
    return { ok: false, reason: `Este cupón aplica en compras desde $${coupon.minPurchase}.` }
  }
  const eligibleSubtotal = round2(
    lines
      .filter((l) => !(l.categoryId != null && excluded.has(l.categoryId)) && !(l.parentCategoryId != null && excluded.has(l.parentCategoryId)))
      .reduce((s, l) => s + l.total, 0),
  )
  if (eligibleSubtotal <= 0) return { ok: false, reason: 'Este cupón no aplica a los productos de tu carrito.' }
  const raw = coupon.type === 'porcentaje' ? (eligibleSubtotal * Math.min(coupon.value, 100)) / 100 : coupon.value
  return { ok: true, discount: round2(Math.min(raw, eligibleSubtotal)), eligibleSubtotal }
}

/** Celular de Ecuador: 10 dígitos empezando por 09 (acepta espacios y +593). */
export function normalizeEcuadorMobile(input: string): string | null {
  let d = input.replace(/\D/g, '')
  if (d.startsWith('593')) d = `0${d.slice(3)}`
  return /^09\d{8}$/.test(d) ? d : null
}
