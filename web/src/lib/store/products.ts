import type { Branch, Brand, Category, Product } from '@/payload-types'

import { firstImage } from './media'

export const audienceLabels: Record<NonNullable<Product['audience']>, string> = {
  hombre: 'Hombre',
  mujer: 'Mujer',
  unisex: 'Unisex',
  nino: 'Niño',
  nina: 'Niña',
  ninos: 'Niños',
  bebe: 'Bebé',
}

export const conditionLabels: Record<string, string> = {
  nuevo: 'Nuevo',
  sellado: 'Sellado',
  'open-box': 'Open box',
  usado: 'Usado',
}

export const simLabels: Record<string, string> = {
  fisico: 'Chip físico',
  esim: 'eSIM',
  ambos: 'Chip físico + eSIM',
  'no-aplica': 'No aplica',
}

export const DEFAULT_LEAD_TIME = '7 a 12 días hábiles'

export const totalStock = (p: Pick<Product, 'variants'>) => (p.variants ?? []).reduce((sum, v) => sum + (v.stock ?? 0), 0)

export const isSoldOut = (p: Pick<Product, 'variants' | 'status'> & { madeToOrder?: boolean | null }) =>
  p.status === 'agotado' || (!p.madeToOrder && totalStock(p) <= 0)

/** Precio que paga el cliente (oferta si existe). */
export const effectivePrice = (p: Pick<Product, 'price' | 'salePrice'>) =>
  p.price == null ? null : p.salePrice != null && p.salePrice < p.price ? p.salePrice : p.price

export const brandName = (b: Product['brand']) => (b && typeof b === 'object' ? (b as Brand).name : null)

export const categoryOf = (c: Product['category']) => (c && typeof c === 'object' ? (c as Category) : null)

/** Nombres de las sucursales activas donde está disponible el producto. */
export const branchNames = (branches: Product['branches']): string[] =>
  (branches ?? [])
    .filter((b): b is Branch => Boolean(b && typeof b === 'object' && b.active !== false))
    .map((b) => b.name)

export type ProductCardInput = Pick<
  Product,
  'slug' | 'name' | 'brand' | 'images' | 'price' | 'salePrice' | 'status' | 'variants'
> & { branches?: Product['branches']; madeToOrder?: boolean | null; leadTime?: string | null }

export function toCard(p: ProductCardInput) {
  const image = firstImage(p.images, 'card') ?? { src: '/brand/mouseshop-sello.svg', alt: p.name }
  return {
    href: `/producto/${p.slug}`,
    name: p.name,
    brand: brandName(p.brand),
    branches: branchNames(p.branches),
    image: { src: image.src, alt: image.alt || p.name },
    price: p.price ?? null,
    salePrice: p.salePrice ?? null,
    soldOut: isSoldOut(p),
    madeToOrder: Boolean(p.madeToOrder),
    leadTime: p.leadTime?.trim() || null,
    // El aviso de pocas unidades se muestra en la ficha, por talla; en la tarjeta sería ruido.
    stockLeft: null,
    // Evita estampar "Nuevo" sobre todo el catálogo; las novedades se destacan por sección y orden.
    isNew: false,
  }
}
