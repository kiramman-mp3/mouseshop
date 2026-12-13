import { getCurrentCustomer } from '@/lib/store/customerSession'
import { getCategoryTree } from '@/lib/store/queries'

import { HeaderClient } from './HeaderClient'

export async function Header() {
  const [tree, customer] = await Promise.all([getCategoryTree(), getCurrentCustomer()])
  const categories = tree.map((c) => ({
    name: c.name,
    slug: c.slug ?? '',
    children: c.children.map((s) => ({ name: s.name, slug: s.slug ?? '' })),
  }))
  const customerFirstName = customer ? customer.name.trim().split(/\s+/)[0] : null
  return <HeaderClient categories={categories} customerFirstName={customerFirstName} />
}
