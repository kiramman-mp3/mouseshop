import 'server-only'

import type { Where } from 'payload'
import { cache } from 'react'

import type { Category } from '@/payload-types'

import { compareSizes, hasSizeInStock, SIZE_GROUP_ORDER, sizeGroup, sizeTokens } from '../sizes'
import { getPayloadClient } from './payload'

export const PUBLIC_STATUSES = ['publicado', 'agotado']

export const getSettings = cache(async () => {
  const payload = await getPayloadClient()
  return payload.findGlobal({ slug: 'settings', depth: 1 })
})

export type CategoryNode = Category & { children: Category[] }

/** Categorías principales con sus subcategorías, en el orden del panel. */
export const getCategoryTree = cache(async (): Promise<CategoryNode[]> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'categories', pagination: false, depth: 1, sort: 'order' })
  const mains = docs.filter((c) => !c.parent)
  return mains.map((m) => ({
    ...m,
    children: docs
      .filter((c) => (typeof c.parent === 'object' ? c.parent?.id : c.parent) === m.id)
      .sort((a, b) => a.name.localeCompare(b.name, 'es')),
  }))
})

export type ProductFilters = {
  category?: string // slug de categoría principal o subcategoría
  brand?: string // slug de marca
  audience?: string
  q?: string
  priced?: boolean
  featured?: boolean
  size?: string // talla, como "42.5 EUR" o "M"
  sort?: 'nuevos' | 'precio-asc' | 'precio-desc' | 'nombre'
  page?: number
  limit?: number
}

const SORTS: Record<NonNullable<ProductFilters['sort']>, string> = {
  nuevos: '-source.photoId',
  'precio-asc': 'price',
  'precio-desc': '-price',
  nombre: 'name',
}

/** Ids de la categoría y, si es principal, de sus subcategorías. */
async function categoryIds(slug: string): Promise<number[]> {
  const tree = await getCategoryTree()
  const main = tree.find((c) => c.slug === slug)
  return main
    ? [main.id, ...main.children.map((c) => c.id)]
    : tree.flatMap((c) => c.children).filter((c) => c.slug === slug).map((c) => c.id)
}

/** Variantes de los productos públicos (de una categoría, si se indica). Liviano: solo trae las tallas. */
const publicVariants = cache(async (categorySlug?: string) => {
  const payload = await getPayloadClient()
  const where: Where[] = [{ status: { in: PUBLIC_STATUSES } }]
  if (categorySlug) {
    const ids = await categoryIds(categorySlug)
    where.push({ category: { in: ids.length ? ids : [-1] } })
  }
  const { docs } = await payload.find({
    collection: 'products',
    where: { and: where },
    pagination: false,
    depth: 0,
    select: { variants: true },
    overrideAccess: false,
  })
  return docs
})

async function idsWithSizeInStock(size: string, categorySlug?: string) {
  const docs = await publicVariants(categorySlug)
  return docs.filter((p) => hasSizeInStock(p.variants, size)).map((p) => p.id)
}

/** Tallas con stock en la categoría, agrupadas por sistema y con cuántos productos tienen cada una. */
export async function getSizeOptions(categorySlug?: string) {
  const docs = await publicVariants(categorySlug)
  const counts = new Map<string, number>()
  for (const p of docs) {
    const tokens = new Set((p.variants ?? []).filter((v) => (v.stock ?? 0) > 0).flatMap((v) => sizeTokens(v.size)))
    for (const t of tokens) counts.set(t, (counts.get(t) ?? 0) + 1)
  }
  const sorted = [...counts.entries()].sort(([a], [b]) => compareSizes(a, b))
  return SIZE_GROUP_ORDER.map((group) => ({
    group,
    sizes: sorted.filter(([t]) => sizeGroup(t) === group).map(([value, count]) => ({ value, count })),
  })).filter((g) => g.sizes.length > 0)
}

export async function getProducts(filters: ProductFilters = {}) {
  const payload = await getPayloadClient()
  const and: Where[] = [{ status: { in: PUBLIC_STATUSES } }]

  if (filters.category) {
    const ids = await categoryIds(filters.category)
    and.push({ category: { in: ids.length ? ids : [-1] } })
  }
  if (filters.brand) and.push({ 'brand.slug': { equals: filters.brand } })
  if (filters.audience) and.push({ audience: { equals: filters.audience } })
  if (filters.priced) and.push({ price: { exists: true } })
  if (filters.featured) and.push({ featured: { equals: true } })
  if (filters.size) {
    // Talla y stock tienen que coincidir en la misma variante: se resuelve aquí y se filtra por id.
    const ids = await idsWithSizeInStock(filters.size, filters.category)
    and.push({ id: { in: ids.length ? ids : [-1] } })
  }
  if (filters.q?.trim()) {
    const words = filters.q.trim().split(/\s+/).slice(0, 5)
    for (const w of words) and.push({ or: [{ name: { like: w } }, { 'brand.name': { like: w } }] })
  }

  return payload.find({
    collection: 'products',
    where: { and },
    sort: SORTS[filters.sort ?? 'nuevos'],
    page: filters.page ?? 1,
    limit: filters.limit ?? 24,
    depth: 1,
    overrideAccess: false,
  })
}

export const getProductBySlug = cache(async (slug: string) => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'products',
    where: { and: [{ slug: { equals: slug } }, { status: { in: PUBLIC_STATUSES } }] },
    limit: 1,
    depth: 2,
    overrideAccess: false,
  })
  return docs[0] ?? null
})

/** Marcas que tienen productos visibles, con su cantidad. */
export const getBrandsWithCount = cache(async () => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'products',
    where: { status: { in: PUBLIC_STATUSES } },
    pagination: false,
    depth: 1,
    select: { brand: true },
    overrideAccess: false,
  })
  const counts = new Map<string, { name: string; slug: string; count: number }>()
  for (const p of docs) {
    const b = p.brand
    if (!b || typeof b !== 'object' || !b.slug) continue
    const entry = counts.get(b.slug) ?? { name: b.name, slug: b.slug, count: 0 }
    entry.count++
    counts.set(b.slug, entry)
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'))
})
