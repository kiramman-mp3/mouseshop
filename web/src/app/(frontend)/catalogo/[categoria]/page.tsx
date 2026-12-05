import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { CatalogView } from '@/components/catalog/CatalogView'
import { getCategoryTree } from '@/lib/store/queries'
import type { RawParams } from '@/lib/store/searchParams'

const INTROS: Record<string, string> = {
  calzado: 'Zapatillas, pupos y botas de marcas originales, en tallas EUR y US.',
  ropa: 'Chompas, conjuntos, jeans y camisetas para toda la familia.',
  tecnologia: 'iPhone, Samsung, laptops y consolas. Cada equipo con su batería, capacidad y estado a la vista.',
  accesorios: 'Relojes, gorras, bolsos y billeteras para completar el look.',
  'perfumes-y-cuidado-personal': 'Perfumes originales y productos de cuidado personal.',
  deportes: 'Balones, guantes y todo para entrenar.',
}

async function findCategory(slug: string) {
  const tree = await getCategoryTree()
  const main = tree.find((c) => c.slug === slug)
  if (main) return { main, sub: undefined }
  for (const m of tree) {
    const sub = m.children.find((c) => c.slug === slug)
    if (sub) return { main: m, sub }
  }
  return null
}

type Props = { params: Promise<{ categoria: string }>; searchParams: Promise<RawParams> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await findCategory((await params).categoria)
  if (!found) return {}
  const name = found.sub?.name ?? found.main.name
  return { title: name, description: INTROS[found.main.slug ?? ''] }
}

export default async function CategoriaPage({ params, searchParams }: Props) {
  const { categoria } = await params
  const found = await findCategory(categoria)
  if (!found) notFound()
  const { main, sub } = found
  return (
    <CatalogView
      base={`/catalogo/${categoria}`}
      params={await searchParams}
      title={sub?.name ?? main.name}
      intro={sub ? undefined : INTROS[main.slug ?? '']}
      categorySlug={categoria}
      main={main}
      activeSub={sub?.slug ?? undefined}
    />
  )
}
