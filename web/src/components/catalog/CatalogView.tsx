import Link from 'next/link'

import { ProductCard } from '@/components/ui'
import { audienceLabels, toCard } from '@/lib/store/products'
import {
  getBranches,
  getBrandsWithCount,
  getCategoryTree,
  getProducts,
  getSizeOptions,
  type CategoryNode,
} from '@/lib/store/queries'
import { catalogHref, parseCatalogParams, type RawParams } from '@/lib/store/searchParams'

import { CatalogShell } from './CatalogShell'

type Props = {
  base: string
  params: RawParams
  title: string
  intro?: string
  categorySlug?: string
  main?: CategoryNode
  activeSub?: string
  forceMadeToOrder?: boolean
  hideHeader?: boolean
}

export async function CatalogView({
  base,
  params,
  title,
  intro,
  categorySlug,
  main,
  activeSub,
  forceMadeToOrder = false,
  hideHeader = false,
}: Props) {
  const filters = parseCatalogParams(params)
  const effectiveMadeToOrder = forceMadeToOrder || filters.madeToOrder
  const [result, brands, sizes, categoryTree, branches] = await Promise.all([
    getProducts({ ...filters, category: categorySlug, madeToOrder: effectiveMadeToOrder }),
    getBrandsWithCount(),
    getSizeOptions(categorySlug),
    getCategoryTree(),
    getBranches(),
  ])
  const products = result.docs

  const pages = Array.from({ length: result.totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === result.totalPages || Math.abs(p - result.page!) <= 1,
  )

  const categories = categoryTree
    .filter((c) => Boolean(c.slug))
    .map((c) => ({
      slug: c.slug!,
      name: c.name,
      children: c.children
        .filter((s) => Boolean(s.slug))
        .map((s) => ({ slug: s.slug!, name: s.name })),
    }))

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
      {!hideHeader && (
        <>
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

          <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-4xl sm:text-5xl">{title}</h1>
              {intro && <p className="mt-2.5 max-w-2xl text-base text-raton sm:text-lg">{intro}</p>}
            </div>
            <p className="text-sm font-medium text-raton tabular-nums xl:hidden" aria-live="polite">
              {result.totalDocs} {result.totalDocs === 1 ? 'producto' : 'productos'}
            </p>
          </header>
        </>
      )}

      {main && main.children.length > 1 && (
        <ul className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden" aria-label="Subcategorías">
          <li>
            <Link
              href={`/catalogo/${main.slug}`}
              aria-current={!activeSub ? 'page' : undefined}
              className="block whitespace-nowrap rounded-full border-2 border-tinta px-4 py-1.5 text-sm font-semibold aria-[current=page]:bg-tinta aria-[current=page]:text-hueso"
            >
              Todo {main.name.toLowerCase()}
            </Link>
          </li>
          {main.children.map((s) => (
            <li key={s.id}>
              <Link
                href={`/catalogo/${s.slug}`}
                aria-current={activeSub === s.slug ? 'page' : undefined}
                className="block whitespace-nowrap rounded-full border-2 border-tinta px-4 py-1.5 text-sm font-semibold aria-[current=page]:bg-tinta aria-[current=page]:text-hueso"
              >
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <CatalogShell
        categories={categories}
        activeCategorySlug={categorySlug}
        activeMainSlug={main?.slug ?? undefined}
        branches={branches
          .filter((b) => Boolean(b.slug))
          .map((b) => ({ value: b.slug!, name: b.name, city: b.city, isPrimary: Boolean(b.isPrimary) }))}
        brands={brands.map((b) => ({ value: b.slug, name: b.name, count: b.count }))}
        audiences={Object.entries(audienceLabels).map(([value, label]) => ({ value, label }))}
        sizes={sizes}
        totalDocs={result.totalDocs}
        isMadeToOrderPage={forceMadeToOrder}
        current={{
          q: filters.q ?? '',
          marca: filters.brand ?? '',
          sucursal: filters.branch ?? '',
          publico: filters.audience ?? '',
          talla: filters.size ?? '',
          orden: filters.sort ?? 'nuevos',
          conprecio: filters.priced ? '1' : '',
          oferta: filters.onSale ? '1' : '',
          bajopedido: filters.madeToOrder ? '1' : '',
          min: filters.minPrice != null ? String(filters.minPrice) : '',
          max: filters.maxPrice != null ? String(filters.maxPrice) : '',
        }}
      >
        {products.length === 0 ? (
          <div className="flex flex-col items-start gap-4 rounded-tarjeta bg-blanco p-8 ring-1 ring-tinta/8 shadow-tarjeta">
            <h2 className="text-2xl">No encontramos productos con esos filtros</h2>
            <p className="text-raton">Prueba quitando algún filtro, o escríbenos: si no lo tenemos, podemos traerlo desde Miami.</p>
            <div className="flex flex-wrap gap-3">
              <Link href={base} className="rounded-full bg-tinta px-5 py-2.5 font-semibold text-hueso">Quitar filtros</Link>
              <Link href="/miami" className="rounded-full border-2 border-tinta px-5 py-2.5 font-semibold">Pedir desde Miami</Link>
            </div>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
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
      </CatalogShell>
    </div>
  )
}
