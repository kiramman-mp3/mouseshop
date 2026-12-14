import type { ProductFilters } from './queries'

export type RawParams = Record<string, string | string[] | undefined>

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? undefined

const SORT_VALUES = ['nuevos', 'precio-asc', 'precio-desc', 'nombre'] as const

const positiveNum = (v: string | undefined): number | undefined => {
  if (!v) return undefined
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : undefined
}

/** Traduce los parámetros de la URL del catálogo (en español) a filtros de consulta. */
export function parseCatalogParams(params: RawParams): Omit<ProductFilters, 'category'> {
  const sort = one(params.orden)
  const page = Number(one(params.pagina))
  const minPrice = positiveNum(one(params.min))
  const maxPrice = positiveNum(one(params.max))
  return {
    q: one(params.q)?.slice(0, 80),
    brand: one(params.marca),
    branch: one(params.sucursal),
    audience: one(params.publico),
    priced: one(params.conprecio) === '1',
    onSale: one(params.oferta) === '1',
    madeToOrder: one(params.bajopedido) === '1',
    minPrice,
    maxPrice: maxPrice != null && minPrice != null && maxPrice < minPrice ? undefined : maxPrice,
    size: one(params.talla)?.slice(0, 30) || undefined,
    sort: (SORT_VALUES as readonly string[]).includes(sort ?? '') ? (sort as ProductFilters['sort']) : 'nuevos',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  }
}

/** Arma una URL del catálogo cambiando solo algunos parámetros (y volviendo a la página 1). */
export function catalogHref(base: string, current: RawParams, changes: Record<string, string | null>): string {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(current)) {
    const value = one(v)
    if (value && k !== 'pagina') sp.set(k, value)
  }
  for (const [k, v] of Object.entries(changes)) {
    if (v == null || v === '') sp.delete(k)
    else sp.set(k, v)
  }
  const qs = sp.toString()
  return qs ? `${base}?${qs}` : base
}
