import 'server-only'

import type { Where } from 'payload'
import { cache } from 'react'

import type { Category } from '@/payload-types'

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

export async function getProducts(filters: ProductFilters = {}) {
  const payload = await getPayloadClient()
  const and: Where[] = [{ status: { in: PUBLIC_STATUSES } }]

  if (filters.category) {
    const tree = await getCategoryTree()
    const main = tree.find((c) => c.slug === filters.category)
    const ids = main
      ? [main.id, ...main.children.map((c) => c.id)]
      : tree.flatMap((c) => c.children).filter((c) => c.slug === filters.category).map((c) => c.id)
    and.push({ category: { in: ids.length ? ids : [-1] } })
  }
  if (filters.brand) and.push({ 'brand.slug': { equals: filters.brand } })
  if (filters.audience) and.push({ audience: { equals: filters.audience } })
  if (filters.priced) and.push({ price: { exists: true } })
  if (filters.featured) and.push({ featured: { equals: true } })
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
