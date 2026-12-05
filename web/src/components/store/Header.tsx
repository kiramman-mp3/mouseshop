import { getCategoryTree } from '@/lib/store/queries'

import { HeaderClient } from './HeaderClient'

export async function Header() {
  const tree = await getCategoryTree()
  const categories = tree.map((c) => ({
    name: c.name,
    slug: c.slug ?? '',
    children: c.children.map((s) => ({ name: s.name, slug: s.slug ?? '' })),
  }))
  return <HeaderClient categories={categories} />
}
