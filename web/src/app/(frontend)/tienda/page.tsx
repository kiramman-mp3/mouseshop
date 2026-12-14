import { Car, Clock, MapPin, MessageCircle, Shirt } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'

import { ButtonLink } from '@/components/ui'
import { MOUSE_SHOP_MAPS_URL, MOUSE_SHOP_WAZE_URL } from '@/lib/store/location'
import { getBranches, getSettings } from '@/lib/store/queries'
import { whatsappLink } from '@/lib/whatsapp'

export const metadata: Metadata = {
  title: 'Visítanos en Quero',
  description: 'Mouse Shop está en la Av. Eloy Alfaro y Montalvo, a 50 m de la gasolinera Más Gas, en Quero, Tungurahua.',
}

export default async function TiendaPage() {
  const [settings, branches] = await Promise.all([getSettings(), getBranches()])
  const phone = settings.whatsapp || '0996440430'
  const address = settings.address || 'Av. Eloy Alfaro y Montalvo, a 50 m de la gasolinera Más Gas, Quero, Tungurahua'
  const mapsHref = MOUSE_SHOP_MAPS_URL
  const wazeHref = MOUSE_SHOP_WAZE_URL

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center">
        <div className="flex flex-col gap-6">
          <h1 className="text-5xl sm:text-7xl">Ven a la tienda</h1>
          <p className="max-w-xl text-lg text-raton">
            Pruébate las tallas, mira los celulares en la mano y llévate tu compra el mismo día. Si compraste en la web, también
            puedes retirar aquí sin pagar envío.
          </p>
          <dl className="grid gap-5 sm:grid-cols-2">
            <div className="flex gap-3">
              <MapPin className="mt-1 size-5 shrink-0" />
              <div>
                <dt className="font-semibold">Dirección</dt>
                <dd className="text-raton">{address}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Clock className="mt-1 size-5 shrink-0" />
              <div>
                <dt className="font-semibold">Horario</dt>
                <dd className="text-raton">{settings.hours || 'Escríbenos para confirmar el horario'}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Car className="mt-1 size-5 shrink-0" />
              <div>
                <dt className="font-semibold">Cómo llegar</dt>
                <dd className="text-raton">En Quero, sobre la Av. Eloy Alfaro, a media cuadra de la gasolinera Más Gas.</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Shirt className="mt-1 size-5 shrink-0" />
              <div>
                <dt className="font-semibold">¿Vienes por algo en especial?</dt>
                <dd className="text-raton">Escríbenos antes y te lo apartamos en tu talla.</dd>
              </div>
            </div>
          </dl>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={mapsHref} target="_blank" rel="noopener noreferrer" size="lg">Abrir en Google Maps</ButtonLink>
            <ButtonLink href={wazeHref} target="_blank" rel="noopener noreferrer" size="lg" variant="secundario">Abrir en Waze</ButtonLink>
            <ButtonLink
              href={whatsappLink(phone, 'Hola Mouse Shop, quiero visitar la tienda. ¿Me pueden apartar un producto?')}
              target="_blank"
              rel="noopener noreferrer"
              size="lg"
              variant="whatsapp"
            >
              <MessageCircle className="size-5" /> Apartar por WhatsApp
            </ButtonLink>
          </div>
        </div>
        <div className="relative mx-auto grid aspect-square w-full max-w-md place-items-center rounded-full bg-tinta">
          <Image src="/brand/mouseshop-sello-negativo-fondo.svg" alt="Sello de Mouse Shop, Quero, Tungurahua" width={360} height={360} unoptimized className="w-4/5 rounded-full" />
        </div>
      </div>

      {branches.length > 0 && (
        <section aria-labelledby="sucursales" className="mt-16">
          <h2 id="sucursales" className="mb-2 text-3xl sm:text-4xl">
            {branches.length > 1 ? 'Nuestras sucursales' : 'Nuestro local'}
          </h2>
          <p className="mb-6 text-raton">
            Filtra el catálogo por sucursal para ver qué productos están disponibles en cada local.
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {branches.map((b) => {
              const q = [b.address, b.city, b.province, 'Ecuador'].filter(Boolean).join(', ')
              const branchMapHref =
                b.isPrimary || b.slug === 'quero'
                  ? MOUSE_SHOP_MAPS_URL
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
              return (
                <li key={b.id} className="flex flex-col gap-3 rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-2xl">{b.name}</h3>
                    {b.isPrimary && <span className="rounded-full bg-queso px-2.5 py-0.5 text-xs font-bold text-tinta">Matriz</span>}
                  </div>
                  <p className="flex items-start gap-2 text-sm text-raton">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-tinta" />
                    <span>{b.address || `${b.city}, ${b.province}`}</span>
                  </p>
                  {b.hours && (
                    <p className="flex items-start gap-2 text-sm text-raton">
                      <Clock className="mt-0.5 size-4 shrink-0 text-tinta" />
                      <span>{b.hours}</span>
                    </p>
                  )}
                  <div className="mt-auto flex flex-wrap gap-2 pt-2">
                    <ButtonLink href={`/catalogo?sucursal=${b.slug}`} size="md">Ver disponibles aquí</ButtonLink>
                    <ButtonLink href={branchMapHref} target="_blank" rel="noopener noreferrer" size="md" variant="fantasma">
                      Mapa
                    </ButtonLink>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
