import type { MetadataRoute } from 'next'

import { getPayloadClient } from '@/lib/store/payload'
import { getCategoryTree, PUBLIC_STATUSES } from '@/lib/store/queries'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const payload = await getPayloadClient()
  const [tree, products] = await Promise.all([
    getCategoryTree(),
    payload.find({
      collection: 'products',
      where: { status: { in: PUBLIC_STATUSES } },
      pagination: false,
      depth: 0,
      select: { slug: true, updatedAt: true },
      overrideAccess: false,
    }),
  ])

  const pages = ['', '/catalogo', '/bajo-pedido', '/miami', '/tienda', '/envios'].map((path) => ({
    url: `${site}${path}`,
    changeFrequency: 'weekly' as const,
    priority: path === '' ? 1 : 0.8,
  }))
  const categories = tree.flatMap((c) => [c, ...c.children]).map((c) => ({ url: `${site}/catalogo/${c.slug}`, priority: 0.7 }))
  const items = products.docs.map((p) => ({ url: `${site}/producto/${p.slug}`, lastModified: p.updatedAt, priority: 0.6 }))
  return [...pages, ...categories, ...items]
}
