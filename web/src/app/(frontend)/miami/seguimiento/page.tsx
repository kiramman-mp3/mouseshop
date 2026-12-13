import { CheckCircle2, Circle, Search } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { MIAMI_STATUSES } from '@/collections/MiamiRequests'
import { ServientregaTracking } from '@/components/store/ServientregaTracking'
import { buttonClasses } from '@/components/ui/Button'
import { formatUSD } from '@/lib/format'
import { findMiamiRequest } from '@/lib/store/miami'
import { getPayloadClient } from '@/lib/store/payload'
import { getSettings } from '@/lib/store/queries'
import { whatsappLink } from '@/lib/whatsapp'

export const metadata: Metadata = { title: 'Seguir mi pedido de Miami', robots: { index: false } }

/** Lo que ve el cliente: los estados internos se agrupan en pasos simples. */
const STEPS = [
  { label: 'Solicitado', statuses: ['solicitado'] },
  { label: 'Cotizado', statuses: ['cotizado'] },
  { label: 'Comprado', statuses: ['aceptado', 'anticipo-pagado', 'comprado'] },
  { label: 'En camino', statuses: ['en-transito', 'en-ecuador'] },
  { label: 'Listo', statuses: ['listo'] },
  { label: 'Entregado', statuses: ['entregado'] },
]

const statusLabel = (v: string) => MIAMI_STATUSES.find((s) => s.value === v)?.label ?? v
const input = 'h-12 w-full rounded-xl border-2 border-hueso-oscuro bg-blanco px-4 outline-none focus:border-tinta'

type Props = { searchParams: Promise<{ codigo?: string; celular?: string }> }

export default async function SeguimientoPage({ searchParams }: Props) {
  const { codigo = '', celular = '' } = await searchParams
  const searched = Boolean(codigo || celular)
  const payload = await getPayloadClient()
  const req = searched ? await findMiamiRequest(payload, codigo, celular) : null
  const settings = await getSettings()
  const phone = settings.whatsapp || '0996440430'

  const stepIndex = req ? STEPS.findIndex((s) => s.statuses.includes(req.status)) : -1
  const closed = req && ['rechazado', 'cancelado'].includes(req.status)
  const q = req?.quote
  const showQuote = req && q?.total != null && !['solicitado', 'rechazado', 'cancelado'].includes(req.status)

  return (
    <div className="mx-auto max-w-4xl px-4 pb-20 pt-10 sm:px-6">
      <nav aria-label="Ruta" className="mb-4 text-sm text-raton">
        <Link href="/miami" className="hover:text-tinta">Pedidos desde Miami</Link>
      </nav>
      <h1 className="mb-6 text-4xl sm:text-5xl">Sigue tu pedido</h1>

      <form method="get" className="mb-10 grid gap-3 rounded-tarjeta bg-blanco p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Código del pedido</span>
          <input name="codigo" defaultValue={codigo} placeholder="MIA-ABC123" required className={`${input} uppercase placeholder:normal-case`} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Celular con el que pediste</span>
          <input name="celular" type="tel" inputMode="tel" defaultValue={celular} placeholder="0991234567" required className={input} />
        </label>
        <button type="submit" className={buttonClasses({ variant: 'secundario', className: 'h-12' })}>
          <Search className="size-4" /> Buscar
        </button>
      </form>

      {searched && !req && (
        <div role="alert" className="rounded-tarjeta border-2 border-oferta bg-blanco p-6">
          <p className="font-semibold">No encontramos un pedido con ese código y ese celular.</p>
          <p className="text-raton">Revisa que el código empiece con MIA- y que el celular sea el mismo que usaste al pedir.</p>
        </div>
      )}

      {req && (
        <div className="flex flex-col gap-6">
          <section className="rounded-tarjeta bg-blanco p-6">
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl">{req.trackingCode}</h2>
              <p className="font-semibold">{statusLabel(req.status)}</p>
            </div>
            {closed ? (
              <p className="text-raton">
                Este pedido está {req.status === 'rechazado' ? 'rechazado' : 'cancelado'}
                {req.statusReason ? `: ${req.statusReason}` : '.'}
              </p>
            ) : (
              <ol className="grid grid-cols-3 gap-3 sm:grid-cols-6" aria-label="Estado del pedido">
                {STEPS.map((s, i) => {
                  const done = i <= stepIndex
                  return (
                    <li key={s.label} aria-current={i === stepIndex ? 'step' : undefined} className={`flex flex-col gap-2 text-sm ${done ? 'font-semibold' : 'text-raton'}`}>
                      <span className={`h-1.5 rounded-full ${done ? 'bg-queso' : 'bg-hueso-oscuro'}`} />
                      <span className="flex items-center gap-1.5">
                        {done ? <CheckCircle2 className="size-4 shrink-0" /> : <Circle className="size-4 shrink-0" />}
                        {s.label}
                      </span>
                    </li>
                  )
                })}
              </ol>
            )}
            <dl className="mt-6 grid gap-3 border-t border-hueso-oscuro pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-raton">Producto</dt>
                <dd className="font-semibold">{req.productDescription}</dd>
              </div>
              <div>
                <dt className="text-raton">Detalles</dt>
                <dd>{[req.size && `Talla ${req.size}`, req.color, `Cantidad ${req.quantity ?? 1}`].filter(Boolean).join(', ')}</dd>
              </div>
            </dl>
          </section>

          {req.servientregaTracking && (
            <ServientregaTracking trackingNumber={req.servientregaTracking} />
          )}

          {showQuote && (
            <section className="rounded-tarjeta bg-tinta p-6 text-hueso">
              <h2 className="mb-4 text-2xl">Tu cotización</h2>
              <dl className="flex flex-col gap-2 text-sm">
                <div className="flex items-baseline justify-between"><dt className="text-hueso/70">Total</dt><dd className="text-3xl font-bold text-queso">{formatUSD(q!.total!)}</dd></div>
                {q!.deposit != null && <div className="flex justify-between"><dt className="text-hueso/70">Anticipo</dt><dd>{formatUSD(q!.deposit)}</dd></div>}
                {q!.balance != null && <div className="flex justify-between"><dt className="text-hueso/70">Saldo al recibir</dt><dd>{formatUSD(q!.balance)}</dd></div>}
                {q!.validUntil && req.status === 'cotizado' && (
                  <p className="text-hueso/60">Válida hasta el {new Date(q!.validUntil).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', timeZone: 'America/Guayaquil' })}.</p>
                )}
              </dl>
              {req.status === 'cotizado' && (
                <a
                  href={whatsappLink(phone, `Hola Mouse Shop, acepto la cotización del pedido ${req.trackingCode} por ${formatUSD(q!.total!)}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses({ variant: 'whatsapp', className: 'mt-5' })}
                >
                  Aceptar por WhatsApp
                </a>
              )}
            </section>
          )}

          {(req.statusHistory ?? []).length > 0 && (
            <section className="rounded-tarjeta bg-blanco p-6">
              <h2 className="mb-3 text-xl">Historial</h2>
              <ul className="flex flex-col gap-2 text-sm">
                {[...(req.statusHistory ?? [])].reverse().map((h) => (
                  <li key={h.id} className="flex justify-between gap-4">
                    <span className="font-semibold">{statusLabel(h.status ?? '')}</span>
                    <span className="text-raton">
                      {h.changedAt && new Date(h.changedAt).toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Guayaquil' })}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
