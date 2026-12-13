import { Banknote, CreditCard, Smartphone, Store, Truck, Wallet } from 'lucide-react'
import type { Metadata } from 'next'

import { formatUSD } from '@/lib/format'
import { getSettings } from '@/lib/store/queries'
import { whatsappLink } from '@/lib/whatsapp'

export const metadata: Metadata = {
  title: 'Envíos y pagos',
  description: 'Envíos por Servientrega a todo el Ecuador. Pago contra entrega, DeUna!, transferencia o en la tienda de Quero.',
}

const PAYMENTS = [
  { icon: CreditCard, title: 'Tarjeta (PayPhone)', text: 'Visa, Mastercard, Diners o Discover en la página segura de PayPhone, con confirmación inmediata.' },
  { icon: Smartphone, title: 'DeUna!', text: 'Pagas desde la app DeUna! o escaneando el QR dinámico con confirmación automática (o subiendo comprobante).' },
  { icon: Banknote, title: 'Contra entrega (solo Tungurahua)', text: 'Pagas en efectivo al recibir tu pedido. Gratis en toda la provincia de Tungurahua; en Baños de Agua Santa tiene un recargo de $5,00.' },
  { icon: Wallet, title: 'Transferencia', text: 'Te damos los datos de la cuenta al hacer el pedido. Subes la foto del comprobante y listo.' },
  { icon: Store, title: 'En la tienda', text: 'Si retiras en Quero, pagas ahí en efectivo, tarjeta o DeUna!.' },
]

const FAQ = [
  { q: '¿Los productos son originales?', a: 'Sí. Los traemos de tiendas de Estados Unidos. Si tienes una duda sobre un producto, pídenos más fotos por WhatsApp.' },
  { q: '¿Cuándo envían mi pedido?', a: 'Cuando confirmamos el pago (o el pedido, si es contra entrega). Te enviamos el número de guía de Servientrega por WhatsApp.' },
  { q: '¿Puedo cambiar la talla?', a: 'Escríbenos dentro de los primeros días y con el producto sin uso y con etiquetas. Si hay otra talla disponible, la cambiamos; el envío del cambio lo cubre el cliente.' },
  { q: '¿Qué pasa si el producto se agota?', a: 'Al hacer el pedido reservamos tu unidad. Si algo falla, te devolvemos el dinero completo o te ofrecemos otro producto.' },
]

export default async function EnviosPage() {
  const settings = await getSettings()
  const zones = settings.shippingZones ?? []
  const phone = settings.whatsapp || '0996440430'

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6">
      <h1 className="text-5xl sm:text-7xl">Envíos y pagos</h1>
      <p className="mt-4 max-w-2xl text-lg text-raton">
        Enviamos a todo el Ecuador por Servientrega. El costo depende de tu provincia y se calcula solo al hacer el pedido.
      </p>

      <section aria-labelledby="tarifas" className="mt-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2 id="tarifas" className="flex items-center gap-3 text-3xl"><Truck className="size-7" /> Tarifas de envío</h2>
          {settings.freeShippingFrom ? (
            <p className="rounded-full bg-queso px-4 py-1.5 font-semibold">Gratis desde {formatUSD(settings.freeShippingFrom)}</p>
          ) : null}
        </div>
        {zones.length ? (
          <div className="overflow-x-auto rounded-tarjeta bg-blanco">
            <table className="w-full min-w-[34rem] text-left">
              <thead className="border-b-2 border-tinta text-sm">
                <tr>
                  <th scope="col" className="p-4">Zona</th>
                  <th scope="col" className="p-4">Provincias</th>
                  <th scope="col" className="p-4">Llega en</th>
                  <th scope="col" className="p-4 text-right">Costo</th>
                </tr>
              </thead>
              <tbody>
                {zones.map((z) => (
                  <tr key={z.id} className="border-b border-hueso-oscuro last:border-0">
                    <th scope="row" className="p-4 font-semibold">{z.name}</th>
                    <td className="p-4 text-sm text-raton">{(z.provinces ?? []).join(', ')}</td>
                    <td className="p-4 text-sm">{z.days ? `${z.days} hábiles` : 'A confirmar'}</td>
                    <td className="p-4 text-right font-semibold tabular-nums">
                      {z.name === 'Tungurahua' || z.price === 0 ? 'Gratis (Baños $5,00)' : formatUSD(z.price)}
                    </td>
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="p-4 font-semibold">Retiro en Quero</th>
                  <td className="p-4 text-sm text-raton">En la tienda</td>
                  <td className="p-4 text-sm">Cuando te avisemos</td>
                  <td className="p-4 text-right font-semibold">Gratis</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-tarjeta bg-blanco p-6 text-raton">Escríbenos por WhatsApp y te decimos el costo a tu ciudad.</p>
        )}
      </section>

      <section aria-labelledby="pagos" className="mt-16">
        <h2 id="pagos" className="mb-5 text-3xl">Formas de pago</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {PAYMENTS.map((p) => (
            <li key={p.title} className="flex gap-4 rounded-tarjeta bg-blanco p-6">
              <p.icon className="mt-0.5 size-6 shrink-0" />
              <span>
                <b className="block text-lg">{p.title}</b>
                <span className="text-raton">{p.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="preguntas" className="mt-16">
        <h2 id="preguntas" className="mb-5 text-3xl">Preguntas frecuentes</h2>
        <div className="flex flex-col gap-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-tarjeta bg-blanco p-5">
              <summary className="cursor-pointer list-none font-semibold after:float-right after:content-['+'] group-open:after:content-['−']">{f.q}</summary>
              <p className="mt-3 text-raton">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-raton">
          ¿Otra pregunta?{' '}
          <a href={whatsappLink(phone, 'Hola Mouse Shop, tengo una pregunta sobre envíos')} target="_blank" rel="noopener noreferrer" className="font-semibold text-tinta underline decoration-queso decoration-4 underline-offset-4">
            Escríbenos por WhatsApp
          </a>
        </p>
      </section>
    </div>
  )
}
