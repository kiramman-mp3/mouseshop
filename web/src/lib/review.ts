/**
 * Revisión rápida del catálogo: valida lo que el dueño escribe en cada fila
 * (precio, oferta, stock por talla y estado) antes de guardarlo.
 */

export const REVIEW_STATUSES = ['borrador', 'publicado', 'agotado', 'archivado'] as const
export type ReviewStatus = (typeof REVIEW_STATUSES)[number]

export const REVIEW_FILTERS = [
  { value: 'sin-precio', label: 'Sin precio' },
  { value: 'sin-stock', label: 'Con tallas agotadas' },
  { value: 'bajo-pedido', label: 'Bajo pedido' },
  { value: 'borradores', label: 'Borradores' },
  { value: 'todos', label: 'Todos' },
] as const
export type ReviewFilter = (typeof REVIEW_FILTERS)[number]['value']

export const parseReviewFilter = (v: unknown): ReviewFilter =>
  REVIEW_FILTERS.some((f) => f.value === v) ? (v as ReviewFilter) : 'sin-precio'

export type ReviewInput = {
  price: string
  salePrice: string
  status: string
  stocks: Record<string, string>
  branchIds?: number[]
  madeToOrder?: boolean
  leadTime?: string
}

export type ReviewData = {
  price: number | null
  salePrice: number | null
  status: ReviewStatus
  stocks: Record<string, number>
  branchIds?: number[]
  madeToOrder?: boolean
  leadTime?: string | null
}

export type ReviewResult = { ok: true; data: ReviewData } | { ok: false; errors: Record<string, string> }

const MAX_PRICE = 100000
const MAX_STOCK = 9999

/** "12,50" o "12.5" → 12.5; vacío → null; texto o negativo → NaN. */
export function parseMoney(raw: string): number | null {
  const s = raw.trim().replace(/^\$/, '').replace(',', '.')
  if (s === '') return null
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return Number.NaN
  return Math.round(Number(s) * 100) / 100
}

export function parseReviewInput(input: ReviewInput): ReviewResult {
  const errors: Record<string, string> = {}

  const price = parseMoney(input.price)
  if (Number.isNaN(price) || (price != null && price > MAX_PRICE)) errors.price = 'Escribe el precio con números, por ejemplo 35 o 35,50.'

  const salePrice = parseMoney(input.salePrice)
  if (Number.isNaN(salePrice) || (salePrice != null && salePrice > MAX_PRICE)) errors.salePrice = 'Revisa el precio de oferta.'
  else if (salePrice != null && (price == null || Number.isNaN(price))) errors.salePrice = 'Pon primero el precio normal.'
  else if (salePrice != null && price != null && salePrice >= price) errors.salePrice = 'La oferta tiene que ser menor que el precio.'

  if (!(REVIEW_STATUSES as readonly string[]).includes(input.status)) errors.status = 'Elige un estado.'

  const stocks: Record<string, number> = {}
  for (const [id, raw] of Object.entries(input.stocks)) {
    const s = raw.trim()
    const n = s === '' ? 0 : Number(s)
    if (!Number.isInteger(n) || n < 0 || n > MAX_STOCK) errors[`stock-${id}`] = 'El stock es un número entero.'
    else stocks[id] = n
  }

  if (Object.keys(errors).length) return { ok: false, errors }
  const branchIds = Array.isArray(input.branchIds)
    ? [...new Set(input.branchIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))]
    : undefined
  const madeToOrder = typeof input.madeToOrder === 'boolean' ? input.madeToOrder : undefined
  const leadTime =
    typeof input.leadTime === 'string' ? input.leadTime.trim().slice(0, 80) || null : undefined
  return {
    ok: true,
    data: {
      price,
      salePrice,
      status: input.status as ReviewStatus,
      stocks,
      ...(branchIds !== undefined ? { branchIds } : {}),
      ...(madeToOrder !== undefined ? { madeToOrder } : {}),
      ...(leadTime !== undefined ? { leadTime } : {}),
    },
  }
}

/** Aplica el stock nuevo a las variantes, sin perder talla, color ni SKU. */
export function applyStocks<V extends { id?: string | null; stock?: number | null }>(variants: V[], stocks: Record<string, number>): V[] {
  return variants.map((v) => (v.id && v.id in stocks ? { ...v, stock: stocks[v.id] } : v))
}
