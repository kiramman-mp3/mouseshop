import Link from 'next/link'

import { ProductCard } from '@/components/ui'
import { audienceLabels, toCard } from '@/lib/store/products'
import { getBrandsWithCount, getProducts, getSizeOptions, type CategoryNode } from '@/lib/store/queries'
import { catalogHref, parseCatalogParams, type RawParams } from '@/lib/store/searchParams'

import { FilterBar } from './FilterBar'

type Props = {
  base: string
  params: RawParams
  title: string
  intro?: string
  categorySlug?: string
  main?: CategoryNode
  activeSub?: string
}

export async function CatalogView({ base, params, title, intro, categorySlug, main, activeSub }: Props) {
  const filters = parseCatalogParams(params)
  const [result, brands, sizes] = await Promise.all([
    getProducts({ ...filters, category: categorySlug }),
    getBrandsWithCount(),
    getSizeOptions(categorySlug),
  ])
  const products = result.docs

  const pages = Array.from({ length: result.totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === result.totalPages || Math.abs(p - result.page!) <= 1,
  )

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
      <nav aria-label="Ruta" className="mb-4 text-sm text-raton">
        <Link href="/" className="hover:text-tinta">Inicio</Link>
        <span className="mx-2">/</span>
        <Link href="/catalogo" className="hover:text-tinta">Catálogo</Link>
        {main && (
          <>
            <span className="mx-2">/</span>
            <Link href={`/catalogo/${main.slug}`} className="hover:text-tinta">{main.name}</Link>
          </>
        )}
      </nav>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-6xl">{title}</h1>
          {intro && <p className="mt-3 max-w-2xl text-lg text-raton">{intro}</p>}
        </div>
        <p className="text-raton tabular-nums" aria-live="polite">
          {result.totalDocs} {result.totalDocs === 1 ? 'producto' : 'productos'}
        </p>
      </header>

      {main && main.children.length > 1 && (
        <ul className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Subcategorías">
          <li>
            <Link
              href={`/catalogo/${main.slug}`}
              aria-current={!activeSub ? 'page' : undefined}
              className="block whitespace-nowrap rounded-full border-2 border-tinta px-4 py-2 text-sm font-semibold aria-[current=page]:bg-tinta aria-[current=page]:text-hueso hover:bg-tinta hover:text-hueso"
            >
              Todo {main.name.toLowerCase()}
            </Link>
          </li>
          {main.children.map((s) => (
            <li key={s.id}>
              <Link
                href={`/catalogo/${s.slug}`}
                aria-current={activeSub === s.slug ? 'page' : undefined}
                className="block whitespace-nowrap rounded-full border-2 border-tinta px-4 py-2 text-sm font-semibold aria-[current=page]:bg-tinta aria-[current=page]:text-hueso hover:bg-tinta hover:text-hueso"
              >
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <FilterBar
        brands={brands.map((b) => ({ value: b.slug, label: `${b.name} (${b.count})` }))}
        audiences={Object.entries(audienceLabels).map(([value, label]) => ({ value, label }))}
        sizes={sizes}
        current={{
          q: filters.q ?? '',
          marca: filters.brand ?? '',
          publico: filters.audience ?? '',
          talla: filters.size ?? '',
          orden: filters.sort ?? 'nuevos',
          conprecio: filters.priced ? '1' : '',
        }}
      />

      {products.length === 0 ? (
        <div className="mt-10 flex flex-col items-start gap-4 rounded-tarjeta bg-blanco p-8">
          <h2 className="text-2xl">No encontramos productos con esos filtros</h2>
          <p className="text-raton">Prueba quitando algún filtro, o escríbenos: si no lo tenemos, podemos traerlo desde Miami.</p>
          <div className="flex flex-wrap gap-3">
            <Link href={base} className="rounded-full bg-tinta px-5 py-2.5 font-semibold text-hueso">Quitar filtros</Link>
            <Link href="/miami" className="rounded-full border-2 border-tinta px-5 py-2.5 font-semibold">Pedir desde Miami</Link>
          </div>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <li key={p.id}>
              <ProductCard {...toCard(p)} />
            </li>
          ))}
        </ul>
      )}

      {result.totalPages > 1 && (
        <nav aria-label="Páginas" className="mt-12 flex flex-wrap items-center justify-center gap-2">
          {pages.map((p, i) => (
            <span key={p} className="flex items-center gap-2">
              {i > 0 && pages[i - 1] !== p - 1 && <span className="text-raton">…</span>}
              <Link
                href={catalogHref(base, params, { pagina: p === 1 ? null : String(p) })}
                aria-current={p === result.page ? 'page' : undefined}
                className="grid size-11 place-items-center rounded-full font-semibold hover:bg-hueso-oscuro aria-[current=page]:bg-tinta aria-[current=page]:text-hueso"
              >
                {p}
              </Link>
            </span>
          ))}
        </nav>
      )}
    </div>
  )
}
