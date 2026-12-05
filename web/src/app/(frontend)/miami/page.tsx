import type { Metadata } from 'next'
import Link from 'next/link'

import { MIAMI_STEPS } from '@/lib/miamiSteps'
import { getSettings } from '@/lib/store/queries'
import { whatsappLink } from '@/lib/whatsapp'

import { Estimator } from './Estimator'
import { MiamiForm } from './MiamiForm'

export const metadata: Metadata = {
  title: 'Pedidos desde Miami',
  description: 'Te traemos lo que quieras de tiendas de EE. UU. a Quero y a todo el Ecuador. Cotización con flete y entrega incluidos.',
}

export default async function MiamiPage() {
  const settings = await getSettings()
  const m = settings.miami ?? {}
  const enabled = m.enabled !== false

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6">
      <header className="mb-10 grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
        <div>
          <h1 className="text-5xl sm:text-7xl">Pedidos desde Miami</h1>
          <p className="mt-4 max-w-2xl text-lg text-raton">
            Si lo venden en una tienda de Estados Unidos, te lo traemos. Mándanos el enlace y te respondemos con el precio final,
            con flete y entrega incluidos{m.deliveryTime ? `. Llega en ${m.deliveryTime}` : ''}.
          </p>
        </div>
        <p className="text-raton lg:text-right">
          ¿Ya hiciste un pedido?{' '}
          <Link href="/miami/seguimiento" className="font-semibold text-tinta underline decoration-queso decoration-4 underline-offset-4">
            Mira cómo va
          </Link>
        </p>
      </header>

      <ol className="mb-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {MIAMI_STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-4 border-t-2 border-tinta pt-4">
            <span className="font-display text-4xl leading-none text-queso [-webkit-text-stroke:2px_var(--color-tinta)]">{i + 1}</span>
            <span>
              <b className="block">{s.title}</b>
              <span className="text-sm text-raton">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
        {enabled ? (
          <MiamiForm />
        ) : (
          <div className="flex flex-col items-start gap-4 rounded-tarjeta bg-blanco p-8">
            <h2 className="text-2xl">Por ahora no estamos recibiendo pedidos en línea</h2>
            <p className="text-raton">Escríbenos por WhatsApp y te ayudamos.</p>
            <a href={whatsappLink(settings.whatsapp || '0996440430', 'Hola, quiero traer un producto desde Miami')} className="font-semibold underline">
              Escribir por WhatsApp
            </a>
          </div>
        )}
        <div className="flex flex-col gap-6 lg:sticky lg:top-24">
          <Estimator
            defaults={{
              usTaxPct: m.usTaxPct ?? 7,
              courierRatePerLb: m.courierRatePerLb ?? 0,
              importTaxPct: m.importTaxPct ?? 0,
              marginPct: m.marginPct ?? 0,
              minMargin: m.minMargin ?? 0,
              depositPct: m.depositPct ?? 50,
            }}
          />
          {m.terms && (
            <details className="rounded-tarjeta bg-blanco p-6">
              <summary className="cursor-pointer font-semibold">Condiciones del servicio</summary>
              <p className="mt-3 whitespace-pre-line text-sm text-raton">{m.terms}</p>
            </details>
          )}
        </div>
      </div>
    </div>
  )
}
