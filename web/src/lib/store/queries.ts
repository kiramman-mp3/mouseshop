import 'server-only'

import type { Where } from 'payload'
import { cache } from 'react'

import type { Category, Media } from '@/payload-types'

import { compareSizes, hasSizeInStock, SIZE_GROUP_ORDER, sizeGroup, sizeTokens } from '../sizes'
import { CACHE_TAGS, cachedQuery } from './cache'
import { firstImage, mediaUrl } from './media'
import { getPayloadClient } from './payload'

export const PUBLIC_STATUSES = ['publicado', 'agotado']

const fetchSettings = cachedQuery(
  async () => {
    const payload = await getPayloadClient()
    return payload.findGlobal({ slug: 'settings', depth: 1 })
  },
  ['store-settings'],
  { revalidate: 300, tags: [CACHE_TAGS.settings] },
)

export const getSettings = cache(fetchSettings)

const fetchBranches = cachedQuery(
  async () => {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'branches',
      where: { active: { equals: true } },
      pagination: false,
      depth: 0,
      sort: ['order', 'name'],
    })
    return docs
  },
  ['store-branches'],
  { revalidate: 300, tags: [CACHE_TAGS.settings] },
)

/** Sucursales activas visibles en la tienda. */
export const getBranches = cache(fetchBranches)

export type CategoryNode = Category & { children: Category[] }

const fetchCategoryTree = cachedQuery(
  async (): Promise<CategoryNode[]> => {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({ collection: 'categories', pagination: false, depth: 1, sort: 'order' })
    const mains = docs.filter((c) => !c.parent)
    return mains.map((m) => ({
      ...m,
      children: docs
        .filter((c) => (typeof c.parent === 'object' ? c.parent?.id : c.parent) === m.id)
        .sort((a, b) => a.name.localeCompare(b.name, 'es')),
    }))
  },
  ['store-categories'],
  { revalidate: 300, tags: [CACHE_TAGS.categories] },
)

/** Categorías principales con sus subcategorías, en el orden del panel. */
export const getCategoryTree = cache(fetchCategoryTree)

export type ProductFilters = {
  category?: string // slug de categoría principal o subcategoría
  categoryId?: number // id directo cuando ya se conoce la categoría
  brand?: string // slug de marca
  branch?: string // slug de sucursal
  audience?: string
  q?: string
  priced?: boolean
  onSale?: boolean
  madeToOrder?: boolean
  minPrice?: number
  maxPrice?: number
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

/** Campos necesarios para pintar tarjetas del catálogo sin hidratar descripción ni ficha técnica. */
const CARD_SELECT = {
  name: true,
  slug: true,
  brand: true,
  images: true,
  price: true,
  salePrice: true,
  status: true,
  variants: true,
  branches: true,
  madeToOrder: true,
  leadTime: true,
  createdAt: true,
  source: { publishedAt: true },
} as const

/** Ids de la categoría y, si es principal, de sus subcategorías. */
async function categoryIds(slug: string): Promise<number[]> {
  const tree = await getCategoryTree()
  const main = tree.find((c) => c.slug === slug)
  return main
    ? [main.id, ...main.children.map((c) => c.id)]
    : tree.flatMap((c) => c.children).filter((c) => c.slug === slug).map((c) => c.id)
}

const fetchPublicVariants = cachedQuery(
  async (categorySlug: string) => {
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
      select: { variants: true, madeToOrder: true },
      overrideAccess: false,
    })
    return docs
  },
  ['store-public-variants'],
  { revalidate: 120, tags: [CACHE_TAGS.products, CACHE_TAGS.categories] },
)

/** Variantes de los productos públicos (de una categoría, si se indica). Liviano: solo trae las tallas. */
const publicVariants = cache((categorySlug?: string) => fetchPublicVariants(categorySlug ?? ''))

async function idsWithSizeInStock(size: string, categorySlug?: string) {
  const docs = await publicVariants(categorySlug)
  return docs
    .filter((p) =>
      p.madeToOrder
        ? (p.variants ?? []).some((v) => sizeTokens(v.size).includes(size))
        : hasSizeInStock(p.variants, size),
    )
    .map((p) => p.id)
}

const fetchSizeOptions = cachedQuery(
  async (categorySlug: string) => {
    const docs = await fetchPublicVariants(categorySlug)
    const counts = new Map<string, number>()
    for (const p of docs) {
      const tokens = new Set(
        (p.variants ?? [])
          .filter((v) => p.madeToOrder || (v.stock ?? 0) > 0)
          .flatMap((v) => sizeTokens(v.size)),
      )
      for (const t of tokens) counts.set(t, (counts.get(t) ?? 0) + 1)
    }
    const sorted = [...counts.entries()].sort(([a], [b]) => compareSizes(a, b))
    return SIZE_GROUP_ORDER.map((group) => ({
      group,
      sizes: sorted.filter(([t]) => sizeGroup(t) === group).map(([value, count]) => ({ value, count })),
    })).filter((g) => g.sizes.length > 0)
  },
  ['store-size-options'],
  { revalidate: 120, tags: [CACHE_TAGS.products, CACHE_TAGS.categories] },
)

/** Tallas con stock en la categoría, agrupadas por sistema y con cuántos productos tienen cada una. */
export const getSizeOptions = cache((categorySlug?: string) => fetchSizeOptions(categorySlug ?? ''))

export async function getProducts(filters: ProductFilters = {}) {
  const payload = await getPayloadClient()
  const and: Where[] = [{ status: { in: PUBLIC_STATUSES } }]

  if (filters.categoryId != null) {
    and.push({ category: { equals: filters.categoryId } })
  } else if (filters.category) {
    const ids = await categoryIds(filters.category)
    and.push({ category: { in: ids.length ? ids : [-1] } })
  }
  if (filters.brand) and.push({ 'brand.slug': { equals: filters.brand } })
  if (filters.branch) {
    const branches = await getBranches()
    const matched = branches.find((b) => b.slug === filters.branch)
    and.push({ branches: { contains: matched ? matched.id : -1 } })
  }
  if (filters.audience) and.push({ audience: { equals: filters.audience } })
  if (filters.priced) and.push({ price: { exists: true } })
  if (filters.onSale) and.push({ salePrice: { exists: true } })
  if (filters.madeToOrder) and.push({ madeToOrder: { equals: true } })
  if (filters.minPrice != null) {
    and.push({
      or: [
        { and: [{ salePrice: { exists: true } }, { salePrice: { greater_than_equal: filters.minPrice } }] },
        { and: [{ salePrice: { exists: false } }, { price: { greater_than_equal: filters.minPrice } }] },
      ],
    })
  }
  if (filters.maxPrice != null) {
    and.push({
      or: [
        { and: [{ salePrice: { exists: true } }, { salePrice: { less_than_equal: filters.maxPrice } }] },
        { and: [{ salePrice: { exists: false } }, { price: { less_than_equal: filters.maxPrice } }] },
      ],
    })
  }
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
    select: CARD_SELECT,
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

const fetchBrandsWithCount = cachedQuery(
  async () => {
    const payload = await getPayloadClient()
    const [brandsRes, productsRes] = await Promise.all([
      payload.find({ collection: 'brands', pagination: false, depth: 0, select: { name: true, slug: true } }),
      payload.find({
        collection: 'products',
        where: { status: { in: PUBLIC_STATUSES } },
        pagination: false,
        depth: 0,
        select: { brand: true },
        overrideAccess: false,
      }),
    ])
    const countsById = new Map<number, number>()
    for (const p of productsRes.docs) {
      const id = typeof p.brand === 'object' ? p.brand?.id : p.brand
      if (typeof id === 'number') countsById.set(id, (countsById.get(id) ?? 0) + 1)
    }
    return brandsRes.docs
      .filter((b) => b.slug && (countsById.get(b.id) ?? 0) > 0)
      .map((b) => ({ name: b.name, slug: b.slug!, count: countsById.get(b.id)! }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'))
  },
  ['store-brands-count'],
  { revalidate: 120, tags: [CACHE_TAGS.products, CACHE_TAGS.brands] },
)

/** Marcas que tienen productos visibles, con su cantidad. */
export const getBrandsWithCount = cache(fetchBrandsWithCount)

/** Datos del inicio (destacados, tecnología y mosaico de categorías) en caché compartida. */
export const getHomeShowcase = cache(
  cachedQuery(
    async () => {
      const payload = await getPayloadClient()
      const [tree, featured, tech, madeToOrder, brands] = await Promise.all([
        fetchCategoryTree(),
        getProducts({ featured: true, limit: 8 }),
        getProducts({ category: 'tecnologia', limit: 4 }),
        getProducts({ madeToOrder: true, limit: 4 }),
        fetchBrandsWithCount(),
      ])

      const tiles = await Promise.all(
        tree.map(async (c) => {
          const ids = [c.id, ...c.children.map((ch) => ch.id)]
          const latest = await payload.find({
            collection: 'products',
            where: { and: [{ status: { in: PUBLIC_STATUSES } }, { category: { in: ids } }] },
            sort: '-source.photoId',
            limit: 1,
            depth: 1,
            select: { images: true },
            overrideAccess: false,
          })
          const image = mediaUrl(c.image as Media | undefined, 'card') ?? firstImage(latest.docs[0]?.images, 'card')?.src ?? null
          return { name: c.name, slug: c.slug, count: latest.totalDocs, image }
        }),
      )

      return {
        featured: featured.docs,
        tech: tech.docs,
        madeToOrder: madeToOrder.docs,
        brands,
        visibleTiles: tiles.filter((t) => t.count > 0).sort((a, b) => b.count - a.count),
      }
    },
    ['store-home-showcase'],
    { revalidate: 60, tags: [CACHE_TAGS.products, CACHE_TAGS.categories, CACHE_TAGS.brands] },
  ),
)
