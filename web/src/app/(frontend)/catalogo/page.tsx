import type { Metadata } from 'next'

import { CatalogView } from '@/components/catalog/CatalogView'
import type { RawParams } from '@/lib/store/searchParams'

export const metadata: Metadata = {
  title: 'Catálogo',
  description: 'Zapatillas, ropa, accesorios, perfumes y tecnología originales. Envíos a todo el Ecuador.',
}

export default async function CatalogoPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const params = await searchParams
  return (
    <CatalogView
      base="/catalogo"
      params={params}
      title={params.q ? `Resultados para “${String(params.q).slice(0, 40)}”` : 'Todo el catálogo'}
      intro={params.q ? undefined : 'Marcas originales que llegan cada semana a la tienda de Quero.'}
    />
  )
}
