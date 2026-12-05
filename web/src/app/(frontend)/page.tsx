import { BatteryFull, Clock, MapPin, ShieldCheck } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

import { BrandMarquee } from '@/components/home/BrandMarquee'
import { Hero } from '@/components/home/Hero'
import { ButtonLink, ProductCard } from '@/components/ui'
import { MIAMI_STEPS } from '@/lib/miamiSteps'
import { firstImage, mediaUrl } from '@/lib/store/media'
import { isSoldOut, toCard } from '@/lib/store/products'
import { getBrandsWithCount, getCategoryTree, getProducts, getSettings } from '@/lib/store/queries'
import { whatsappLink } from '@/lib/whatsapp'
import type { Media } from '@/payload-types'

export const metadata: Metadata = {
  title: { absolute: 'Mouse Shop · Ropa, calzado y tecnología original en Quero' },
  description:
    'Zapatillas, ropa, accesorios y iPhone originales traídos de EE. UU. Tienda en Quero, Tungurahua, con envíos a todo el Ecuador por Servientrega.',
}

// Mosaico de categorías: la más grande ocupa 2×2, la segunda va ancha y las dos últimas llenan la fila de abajo.
const TILE_SPANS = ['col-span-2 row-span-2', 'col-span-2', '', '', 'lg:col-span-2', 'lg:col-span-2']


export default async function HomePage() {
  const [settings, tree, featured, tech, brands, priced] = await Promise.all([
    getSettings(),
    getCategoryTree(),
    getProducts({ featured: true, limit: 8 }),
    getProducts({ category: 'tecnologia', limit: 4 }),
    getBrandsWithCount(),
    getProducts({ priced: true, limit: 6 }),
  ])

  const tiles = await Promise.all(
    tree.map(async (c) => {
      const latest = await getProducts({ category: c.slug ?? undefined, limit: 1 })
      const image = mediaUrl(c.image as Media | undefined, 'card') ?? firstImage(latest.docs[0]?.images, 'card')?.src
      return { name: c.name, slug: c.slug, count: latest.totalDocs, image }
    }),
  )
  const visibleTiles = tiles.filter((t) => t.count > 0).sort((a, b) => b.count - a.count)

  const phone = settings.whatsapp || '0996440430'
  const whatsappHref = whatsappLink(phone, 'Hola Mouse Shop, quiero información de un producto')
  const floating = featured.docs
    .map((p) => ({ image: firstImage(p.images, 'card')?.src, href: `/producto/${p.slug}`, name: p.name }))
    .filter((p): p is { image: string; href: string; name: string } => Boolean(p.image))
  const spotlightDoc = priced.docs.find((p) => !isSoldOut(p) && firstImage(p.images, 'card'))
  const spotlight = spotlightDoc
    ? {
        href: `/producto/${spotlightDoc.slug}`,
        name: spotlightDoc.name,
        image: firstImage(spotlightDoc.images, 'card')!.src,
        price: spotlightDoc.price ?? null,
        salePrice: spotlightDoc.salePrice ?? null,
      }
    : null
  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Av. Eloy Alfaro y Montalvo, Quero, Tungurahua, Ecuador')}`

  return (
    <>
      <Hero products={floating} spotlight={spotlight} whatsappHref={whatsappHref} />

      <section aria-labelledby="categorias" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 id="categorias" className="text-4xl sm:text-5xl">¿Qué estás buscando?</h2>
          <Link href="/catalogo" className="font-semibold underline decoration-queso decoration-4 underline-offset-4 hover:decoration-tinta">
            Ver todo el catálogo
          </Link>
        </div>
        <ul className="grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[14rem] sm:gap-4 lg:grid-cols-4">
          {visibleTiles.map((t, i) => (
            <li key={t.slug} className={TILE_SPANS[i] ?? ''}>
              <Link
                href={`/catalogo/${t.slug}`}
                className="group relative flex h-full overflow-hidden rounded-tarjeta bg-tinta text-hueso"
              >
                {t.image && (
                  <Image
                    src={t.image}
                    alt=""
                    fill
                    sizes={i === 0 ? '(min-width:1024px) 50vw, 100vw' : '(min-width:1024px) 25vw, 50vw'}
                    className="object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-60"
                  />
                )}
                <span className="absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-tinta/90 to-transparent" />
                <span className="relative mt-auto flex w-full items-end justify-between gap-2 p-4 sm:p-5">
                  <span className={`font-display leading-none ${i === 0 ? 'text-4xl sm:text-6xl' : 'text-2xl sm:text-3xl'}`}>{t.name}</span>
                  <span className="shrink-0 rounded-full bg-hueso/15 px-2.5 py-1 text-xs font-semibold backdrop-blur">{t.count}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {featured.docs.length > 0 && (
        <section aria-labelledby="nuevos" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="nuevos" className="text-4xl sm:text-5xl">Recién llegados</h2>
              <p className="mt-2 text-raton">Lo último que llegó a la tienda. Hay pocas unidades por talla.</p>
            </div>
            <Link href="/catalogo?orden=nuevos" className="font-semibold underline decoration-queso decoration-4 underline-offset-4 hover:decoration-tinta">
              Ver más novedades
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {featured.docs.map((p) => (
              <li key={p.id}>
                <ProductCard {...toCard(p)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <BrandMarquee brands={brands.slice(0, 18)} />

      {tech.docs.length > 0 && (
        <section aria-labelledby="tecnologia" className="bg-tinta py-20 text-hueso">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-center">
            <div className="flex flex-col gap-5">
              <h2 id="tecnologia" className="text-4xl sm:text-5xl">iPhone con la batería a la vista</h2>
              <p className="text-lg text-hueso/75">
                Cada celular dice su condición, la salud de la batería y los ciclos de carga antes de que lo compres. Nuevos,
                sellados y usados en buen estado.
              </p>
              <ul className="flex flex-col gap-3 text-hueso/85">
                <li className="flex gap-3"><BatteryFull className="size-5 shrink-0 text-queso" /> Batería y ciclos revisados uno por uno</li>
                <li className="flex gap-3"><ShieldCheck className="size-5 shrink-0 text-queso" /> Estado físico descrito sin adornos</li>
              </ul>
              <div>
                <ButtonLink href="/catalogo/tecnologia" variant="primario">Ver tecnología</ButtonLink>
              </div>
            </div>
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
              {tech.docs.map((p) => (
                <li key={p.id}>
                  <ProductCard {...toCard(p)} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section aria-labelledby="miami" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-10 grid gap-4 lg:grid-cols-2 lg:items-end">
          <h2 id="miami" className="text-4xl sm:text-5xl">¿No lo encuentras? Te lo traemos desde Miami</h2>
          <p className="text-lg text-raton">
            Si lo venden en una tienda de Estados Unidos, lo podemos traer. Te decimos el precio final antes de comprar.
          </p>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MIAMI_STEPS.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-3 rounded-tarjeta border-2 border-tinta bg-blanco p-6">
              <span className="font-display text-5xl leading-none text-queso [-webkit-text-stroke:2px_var(--color-tinta)]">{i + 1}</span>
              <h3 className="text-xl">{s.title}</h3>
              <p className="text-raton">{s.text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/miami" size="lg">Cotizar mi pedido</ButtonLink>
          <ButtonLink href="/miami/seguimiento" size="lg" variant="secundario">Seguir un pedido</ButtonLink>
        </div>
      </section>

      <section aria-labelledby="visitanos" className="border-t-2 border-tinta bg-hueso-oscuro">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-16">
          <Image src="/brand/mouseshop-sello.svg" alt="" width={240} height={240} className="hidden lg:block" />
          <div className="flex flex-col gap-6">
            <h2 id="visitanos" className="text-4xl sm:text-5xl">Ven a probártelo</h2>
            <dl className="grid gap-5 sm:grid-cols-2">
              <div className="flex gap-3">
                <MapPin className="mt-1 size-5 shrink-0" />
                <div>
                  <dt className="font-semibold">Dónde estamos</dt>
                  <dd className="text-raton">{settings.address || 'Av. Eloy Alfaro y Montalvo, a 50 m de la gasolinera Más Gas, Quero'}</dd>
                </div>
              </div>
              <div className="flex gap-3">
                <Clock className="mt-1 size-5 shrink-0" />
                <div>
                  <dt className="font-semibold">Horario</dt>
                  <dd className="text-raton">{settings.hours || 'Escríbenos para confirmar el horario'}</dd>
                </div>
              </div>
            </dl>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href={mapsHref} target="_blank" rel="noopener noreferrer" variant="secundario">Cómo llegar</ButtonLink>
              <ButtonLink href={whatsappHref} target="_blank" rel="noopener noreferrer" variant="whatsapp">WhatsApp {phone}</ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
