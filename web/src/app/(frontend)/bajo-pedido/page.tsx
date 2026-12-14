import { Clock, PackageCheck, ShieldCheck } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { CatalogView } from '@/components/catalog/CatalogView'
import type { RawParams } from '@/lib/store/searchParams'

export const metadata: Metadata = {
  title: 'Productos bajo pedido',
  description:
    'Equipos, tecnología y productos originales vendidos directamente por Mouse Shop bajo pedido, con precio fijo y entrega estimada.',
}

export default async function BajoPedidoPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const params = await searchParams
  return (
    <>
      <section className="bg-tinta text-hueso">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <nav aria-label="Ruta" className="mb-5 text-sm text-hueso/60">
            <Link href="/" className="hover:text-hueso">Inicio</Link>
            <span className="mx-2">/</span>
            <span className="text-queso">Bajo pedido</span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] lg:items-end">
            <div className="flex flex-col gap-4">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-queso px-3 py-1 text-xs font-bold text-tinta">
                <Clock className="size-3.5" aria-hidden="true" />
                Catálogo directo Mouse Shop
              </span>
              <h1 className="text-4xl leading-none sm:text-6xl">Productos bajo pedido</h1>
              <p className="max-w-2xl text-base text-hueso/80 sm:text-lg">
                Tecnología, cámaras, drones y equipos especiales que vendemos directamente bajo reserva. Compras hoy con
                precio claro y te lo entregamos en el plazo indicado, sin esperar a que haya stock en vitrina.
              </p>
            </div>

            <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              <li className="flex items-start gap-3 rounded-tarjeta bg-white/6 p-4 ring-1 ring-white/10">
                <PackageCheck className="mt-0.5 size-5 shrink-0 text-queso" aria-hidden="true" />
                <span className="text-sm">
                  <b className="block text-hueso">Reserva directa en la web</b>
                  <span className="text-hueso/70">Agrégalo al carrito y finaliza tu compra normalmente.</span>
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-tarjeta bg-white/6 p-4 ring-1 ring-white/10">
                <Clock className="mt-0.5 size-5 shrink-0 text-queso" aria-hidden="true" />
                <span className="text-sm">
                  <b className="block text-hueso">Plazo estimado a la vista</b>
                  <span className="text-hueso/70">Cada ficha indica el tiempo aproximado de llegada antes de pagar.</span>
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-tarjeta bg-white/6 p-4 ring-1 ring-white/10">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-queso" aria-hidden="true" />
                <span className="text-sm">
                  <b className="block text-hueso">Garantía y respaldo local</b>
                  <span className="text-hueso/70">
                    ¿Buscas algo fuera de esta lista?{' '}
                    <Link href="/miami" className="font-semibold text-queso underline underline-offset-4 hover:text-hueso">
                      Cotízalo por Encargos Miami
                    </Link>
                    .
                  </span>
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <CatalogView
        base="/bajo-pedido"
        params={params}
        title="Productos bajo pedido"
        forceMadeToOrder
        hideHeader
      />
    </>
  )
}
