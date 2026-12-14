import { RichText } from '@payloadcms/richtext-lexical/react'
import { MapPin, Package, RefreshCcw, Store, Truck } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Gallery } from '@/components/product/Gallery'
import { Purchase } from '@/components/product/Purchase'
import { ViewTracker } from '@/components/product/ViewTracker'
import { Badge, Price, ProductCard } from '@/components/ui'
import { mediaUrl } from '@/lib/store/media'
import {
  audienceLabels,
  brandName,
  categoryOf,
  conditionLabels,
  effectivePrice,
  isSoldOut,
  simLabels,
  toCard,
} from '@/lib/store/products'
import { getProductBySlug, getProducts, getSettings } from '@/lib/store/queries'
import type { Branch, Media } from '@/payload-types'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug)
  if (!p) return {}
  const image = mediaUrl(p.images?.[0] as Media, 'card')
  const brand = brandName(p.brand)
  return {
    title: p.name,
    description: `${p.name}${brand ? ` de ${brand}` : ''}, original. Envíos a todo el Ecuador desde Mouse Shop, Quero.`,
    openGraph: { images: image ? [{ url: image }] : undefined, type: 'website' },
  }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const [p, settings] = await Promise.all([getProductBySlug(slug), getSettings()])
  if (!p) notFound()

  const brand = brandName(p.brand)
  const category = categoryOf(p.category)
  const parent = category?.parent && typeof category.parent === 'object' ? category.parent : null
  const soldOut = isSoldOut(p)
  const madeToOrder = Boolean(p.madeToOrder)
  const leadTime = p.leadTime?.trim() || null
  const price = effectivePrice(p)
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

  const images = (p.images ?? [])
    .filter((m): m is Media => typeof m === 'object')
    .map((m) => ({ src: mediaUrl(m, 'thumb')!, full: mediaUrl(m, 'full') ?? mediaUrl(m, 'card')!, alt: m.alt || p.name }))

  const related = category
    ? (await getProducts({ categoryId: category.id, limit: 9 })).docs.filter((r) => r.id !== p.id).slice(0, 4)
    : []

  const tech = p.kind === 'tecnologia' ? p.tech : null
  const techRows = tech
    ? ([
        ['Condición', tech.condition ? conditionLabels[tech.condition] : null],
        ['Capacidad', tech.storage],
        ['Batería', tech.batteryHealth != null ? `${tech.batteryHealth} %` : null],
        ['Ciclos de carga', tech.chargeCycles != null ? String(tech.chargeCycles) : null],
        ['Chip', tech.sim ? simLabels[tech.sim] : null],
        ['Estado físico', tech.cosmetic],
        ['Incluye', tech.includes],
        ['Garantía', tech.warranty],
      ].filter(([, v]) => v) as [string, string][])
    : []

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    image: images.map((i) => `${site}${i.full}`),
    brand: brand ? { '@type': 'Brand', name: brand } : undefined,
    offers:
      price != null
        ? {
            '@type': 'Offer',
            priceCurrency: 'USD',
            price,
            availability: soldOut
              ? 'https://schema.org/OutOfStock'
              : madeToOrder
                ? 'https://schema.org/PreOrder'
                : 'https://schema.org/InStock',
            url: `${site}/producto/${p.slug}`,
          }
        : undefined,
  }

  const availableBranches = (p.branches ?? []).filter(
    (b): b is Branch => Boolean(b && typeof b === 'object' && b.active !== false),
  )

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
      <ViewTracker productId={p.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <nav aria-label="Ruta" className="mb-6 text-sm text-raton">
        <Link href="/catalogo" className="hover:text-tinta">Catálogo</Link>
        {parent && (
          <>
            <span className="mx-2">/</span>
            <Link href={`/catalogo/${parent.slug}`} className="hover:text-tinta">{parent.name}</Link>
          </>
        )}
        {category && (
          <>
            <span className="mx-2">/</span>
            <Link href={`/catalogo/${category.slug}`} className="hover:text-tinta">{category.name}</Link>
          </>
        )}
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <Gallery images={images} soldOut={soldOut} />

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {brand && p.brand && typeof p.brand === 'object' && (
                <Link href={`/catalogo?marca=${p.brand.slug}`} className="font-semibold text-raton hover:text-tinta">
                  {brand}
                </Link>
              )}
              {madeToOrder && !soldOut && <Badge tone="pedido">Bajo pedido</Badge>}
              {tech?.condition && <Badge tone={tech.condition === 'usado' ? 'neutro' : 'nuevo'}>{conditionLabels[tech.condition]}</Badge>}
              {p.audience && <Badge>{audienceLabels[p.audience]}</Badge>}
            </div>
            <h1 className="text-3xl leading-tight sm:text-5xl">{p.name}</h1>
            <Price price={p.price} salePrice={p.salePrice} size="lg" />
          </div>

          <Purchase
            product={{ id: p.id, slug: p.slug ?? '', name: p.name, brand, image: images[0]?.src ?? '/brand/mouseshop-sello.svg', url: `${site}/producto/${p.slug}` }}
            price={price}
            variants={(p.variants ?? []).map((v) => ({ id: v.id ?? '', size: v.size ?? null, color: v.color ?? null, stock: v.stock ?? 0 }))}
            whatsapp={settings.whatsapp || '0996440430'}
            soldOut={soldOut}
            madeToOrder={madeToOrder}
            leadTime={leadTime}
          />

          {!soldOut && !madeToOrder && availableBranches.length > 0 && (
            <section aria-labelledby="disponibilidad-local" className="rounded-tarjeta bg-blanco p-4 ring-1 ring-tinta/8">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h2 id="disponibilidad-local" className="flex items-center gap-2 font-sans text-sm font-bold text-tinta">
                  <MapPin className="size-4 text-tinta" aria-hidden="true" />
                  Disponibilidad en locales físicos
                </h2>
                <Link href="/tienda" className="text-xs font-semibold text-raton underline decoration-queso decoration-2 underline-offset-4 hover:text-tinta">
                  Ver direcciones
                </Link>
              </div>
              <ul className="flex flex-col gap-2">
                {availableBranches.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-hueso px-3.5 py-2.5 text-sm">
                    <span className="flex items-center gap-2 font-semibold text-tinta">
                      <span className="size-2 rounded-full bg-[#1E8E3E]" aria-hidden="true" />
                      Disponible en {b.name}
                      {b.isPrimary && <span className="rounded-full bg-queso px-2 py-0.5 text-[11px] font-bold">Matriz</span>}
                    </span>
                    <span className="text-xs text-raton">{b.address || `${b.city}, ${b.province}`}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {techRows.length > 0 && (
            <section aria-labelledby="ficha" className="rounded-tarjeta bg-tinta p-6 text-hueso">
              <h2 id="ficha" className="mb-4 text-2xl">Ficha técnica</h2>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
                {techRows.map(([k, v]) => (
                  <div key={k} className="pr-4">
                    <dt className="text-sm text-hueso/60">{k}</dt>
                    <dd className="font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
              {tech?.specs && <p className="mt-4 border-t border-white/10 pt-4 text-sm text-hueso/80">{tech.specs}</p>}
            </section>
          )}

          {p.description && (
            <section aria-label="Descripción" className="max-w-none text-tinta [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5">
              <RichText data={p.description} />
            </section>
          )}

          <ul className="grid gap-3 sm:grid-cols-2">
            <li className="flex gap-3 rounded-tarjeta bg-blanco p-4">
              <Truck className="mt-0.5 size-5 shrink-0" />
              <span className="text-sm">
                <b className="block">{madeToOrder ? 'Entrega bajo pedido' : 'Envío a todo el Ecuador'}</b>
                {madeToOrder
                  ? `Llegada estimada en ${leadTime || '7 a 12 días hábiles'} y envío por Servientrega o retiro en Quero.`
                  : 'Por Servientrega, en 1 a 4 días hábiles.'}
              </span>
            </li>
            <li className="flex gap-3 rounded-tarjeta bg-blanco p-4">
              <Store className="mt-0.5 size-5 shrink-0" />
              <span className="text-sm"><b className="block">Retiro gratis en Quero</b>Pruébatelo antes de llevarlo.</span>
            </li>
            <li className="flex gap-3 rounded-tarjeta bg-blanco p-4">
              <Package className="mt-0.5 size-5 shrink-0" />
              <span className="text-sm"><b className="block">Paga como prefieras</b>DeUna!, transferencia, tarjeta o contra entrega en Tungurahua.</span>
            </li>
            <li className="flex gap-3 rounded-tarjeta bg-blanco p-4">
              <RefreshCcw className="mt-0.5 size-5 shrink-0" />
              <span className="text-sm"><b className="block">Producto original</b>Traído de tiendas de EE. UU.</span>
            </li>
          </ul>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="relacionados" className="mt-20">
          <h2 id="relacionados" className="mb-6 text-3xl">También te puede gustar</h2>
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {related.map((r) => (
              <li key={r.id}>
                <ProductCard {...toCard(r)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
