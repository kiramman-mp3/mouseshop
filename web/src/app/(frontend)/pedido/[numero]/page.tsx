import { CheckCircle2, Circle } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ServientregaTracking } from '@/components/store/ServientregaTracking'
import { buttonClasses } from '@/components/ui/Button'
import { deunaEnabled } from '@/lib/deuna'
import { formatUSD } from '@/lib/format'
import { mediaUrl } from '@/lib/store/media'
import { getOrderForCustomer } from '@/lib/store/order'
import { getPayloadClient } from '@/lib/store/payload'
import { getSettings } from '@/lib/store/queries'
import { whatsappLink } from '@/lib/whatsapp'
import type { Customer, Media, Product } from '@/payload-types'

import { CardPayForm } from './CardPayForm'
import { DeunaPay } from './DeunaPay'
import { ProofForm } from './ProofForm'

export const metadata: Metadata = { title: 'Tu pedido', robots: { index: false } }

const STEPS = [
  { value: 'pendiente', label: 'Pedido recibido' },
  { value: 'por-confirmar', label: 'Pago por confirmar' },
  { value: 'pagado', label: 'Pago confirmado' },
  { value: 'preparando', label: 'Preparando' },
  { value: 'enviado', label: 'En camino' },
  { value: 'entregado', label: 'Entregado' },
]

const PAYMENT_LABELS: Record<string, string> = {
  'contra-entrega': 'Contra entrega',
  deuna: 'DeUna!',
  transferencia: 'Transferencia',
  local: 'En el local',
  tarjeta: 'Tarjeta',
}

type Props = { params: Promise<{ numero: string }>; searchParams: Promise<{ t?: string; pago?: string }> }

const PAYMENT_RESULT: Record<string, { text: string; tone: 'ok' | 'warn' }> = {
  aprobado: { text: '¡Pago aprobado! Ya estamos preparando tu pedido.', tone: 'ok' },
  cancelado: { text: 'Cancelaste el pago. Tu pedido sigue reservado: puedes pagar otra vez cuando quieras.', tone: 'warn' },
  error: { text: 'No pudimos confirmar el pago. Si te cobraron, escríbenos por WhatsApp y lo revisamos.', tone: 'warn' },
}

export default async function PedidoPage({ params, searchParams }: Props) {
  const [{ numero }, { t, pago }] = await Promise.all([params, searchParams])
  const payload = await getPayloadClient()
  const order = await getOrderForCustomer(payload, numero, t)
  if (!order) notFound()
  const settings = await getSettings()
  const customer = order.customer as Customer
  const cancelled = order.status === 'cancelado'
  const stepIndex = STEPS.findIndex((s) => s.value === order.status)
  const needsCard = order.paymentMethod === 'tarjeta' && order.status === 'pendiente'
  const paymentResult = pago ? PAYMENT_RESULT[pago] : undefined
  // Con la API de DeUna! activa, el cobro se confirma solo; el comprobante queda para transferencias
  // (y para un pedido de DeUna que ya mandó comprobante antes de activar la API).
  const deunaApi = order.paymentMethod === 'deuna' && deunaEnabled()
  const needsDeuna = deunaApi && order.status === 'pendiente'
  const paidWithDeuna = order.paymentMethod === 'deuna' && Boolean(order.deunaPay?.paidAt)
  const needsProof =
    ((order.paymentMethod === 'transferencia' || (order.paymentMethod === 'deuna' && !deunaApi)) && ['pendiente', 'por-confirmar'].includes(order.status)) ||
    (order.paymentMethod === 'deuna' && order.status === 'por-confirmar')
  const deunaCharge =
    order.deunaPay?.transactionId && order.deunaPay.expiresAt && !order.deunaPay.paidAt
      ? { deeplink: order.deunaPay.deeplink ?? null, qr: order.deunaPay.qr ?? null, numericCode: order.deunaPay.numericCode ?? null, expiresAt: order.deunaPay.expiresAt }
      : null
  const qr = mediaUrl(settings.deuna?.qr as Media | undefined, 'card')
  const phone = settings.whatsapp || '0996440430'

  const summary = [
    `Hola Mouse Shop, hice el pedido ${order.orderNumber} por ${formatUSD(order.total ?? 0)}.`,
    ...(order.items ?? []).map(
      (i) =>
        `- ${(i.product as Product)?.name ?? 'Producto'}${i.variant ? ` (${i.variant})` : ''}${i.madeToOrder ? ' [Bajo pedido]' : ''} x${i.quantity}`,
    ),
    `Pago: ${PAYMENT_LABELS[order.paymentMethod]}.`,
    order.shipping?.method === 'retiro' ? 'Retiro en la tienda.' : `Envío a ${order.shipping?.city ?? ''}, ${order.shipping?.province ?? ''}.`,
  ].join('\n')

  return (
    <div className="mx-auto max-w-4xl px-4 pb-20 pt-10 sm:px-6">
      <div className="mb-8 flex flex-col gap-3">
        <p className="font-semibold text-raton">Pedido {order.orderNumber}</p>
        <h1 className="text-4xl sm:text-5xl">{cancelled ? 'Este pedido fue cancelado' : `¡Gracias, ${customer?.name?.split(' ')[0] ?? ''}!`}</h1>
        {!cancelled && <p className="text-lg text-raton">Reservamos tus productos. Guarda esta página para ver cómo va tu pedido.</p>}
        {paymentResult && (
          <p role="status" className={`rounded-xl p-4 font-semibold ${paymentResult.tone === 'ok' ? 'bg-queso text-tinta' : 'bg-hueso-oscuro text-tinta'}`}>
            {paymentResult.text}
          </p>
        )}
      </div>

      {!cancelled && (
        <ol className="mb-10 grid grid-cols-3 gap-3 sm:grid-cols-6" aria-label="Estado del pedido">
          {STEPS.map((s, i) => {
            const done = i <= stepIndex
            return (
              <li key={s.value} className={`flex flex-col gap-2 text-sm ${done ? 'font-semibold' : 'text-raton'}`} aria-current={i === stepIndex ? 'step' : undefined}>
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

      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          {needsCard && (
            <section className="rounded-tarjeta bg-blanco p-6">
              <h2 className="mb-2 text-2xl">Paga con tarjeta</h2>
              <p className="mb-5 text-raton">Tu pedido queda confirmado apenas PayPhone aprueba el pago.</p>
              <CardPayForm orderNumber={order.orderNumber!} token={t!} total={formatUSD(order.total ?? 0)} />
            </section>
          )}
          {order.paymentMethod === 'tarjeta' && order.card?.lastDigits && !needsCard && (
            <section className="rounded-tarjeta bg-blanco p-6">
              <h2 className="mb-2 text-2xl">Pagado con tarjeta</h2>
              <p className="text-raton">
                {order.card.brand ?? 'Tarjeta'} terminada en {order.card.lastDigits}
                {order.card.authorizationCode ? ` · Autorización ${order.card.authorizationCode}` : ''}
              </p>
            </section>
          )}

          {needsDeuna && (
            <section className="rounded-tarjeta bg-blanco p-6">
              <h2 className="mb-2 text-2xl">Paga con DeUna!</h2>
              <p className="mb-5 text-raton">Tu pedido queda confirmado apenas DeUna! aprueba el pago.</p>
              <DeunaPay orderNumber={order.orderNumber!} token={t!} total={formatUSD(order.total ?? 0)} initialCharge={deunaCharge} />
            </section>
          )}
          {paidWithDeuna && !needsDeuna && (
            <section className="rounded-tarjeta bg-blanco p-6">
              <h2 className="mb-2 text-2xl">Pagado con DeUna!</h2>
              <p className="text-raton">{order.deunaPay?.transferNumber ? `Transferencia ${order.deunaPay.transferNumber}` : 'DeUna! aprobó el pago.'}</p>
            </section>
          )}

          {needsProof && (
            <section className="rounded-tarjeta bg-blanco p-6">
              <h2 className="mb-4 text-2xl">Cómo pagar</h2>
              {order.paymentMethod === 'deuna' ? (
                <div className="mb-5 flex flex-wrap items-center gap-5">
                  {qr ? (
                    <Image src={qr} alt="Código QR de DeUna!" width={160} height={160} className="rounded-xl" />
                  ) : null}
                  <div>
                    <p className="text-raton">Paga {formatUSD(order.total ?? 0)} con DeUna! a:</p>
                    <p className="text-lg font-semibold">{settings.deuna?.holder}</p>
                    <p>{settings.deuna?.phone}</p>
                  </div>
                </div>
              ) : (
                <ul className="mb-5 flex flex-col gap-3">
                  {(settings.bankAccounts ?? []).map((a) => (
                    <li key={a.id} className="rounded-xl bg-hueso p-4">
                      <p className="font-semibold">{a.bank}</p>
                      <p>Cuenta {a.type === 'corriente' ? 'corriente' : 'de ahorros'} {a.number}</p>
                      <p className="text-sm text-raton">{a.holder}{a.idNumber ? `, ${a.idNumber}` : ''}</p>
                    </li>
                  ))}
                  <li className="text-sm text-raton">Transfiere {formatUSD(order.total ?? 0)} y envíanos el comprobante.</li>
                </ul>
              )}
              {order.status === 'por-confirmar' ? (
                <p className="rounded-xl bg-queso p-4 font-semibold">Recibimos tu comprobante. Te confirmamos el pago por WhatsApp.</p>
              ) : (
                <ProofForm orderNumber={order.orderNumber!} token={t!} />
              )}
            </section>
          )}

          {order.shipping?.trackingNumber && (
            <ServientregaTracking trackingNumber={order.shipping.trackingNumber} />
          )}

          {order.paymentMethod === 'contra-entrega' && !cancelled && (
            <section className="rounded-tarjeta bg-blanco p-6">
              <h2 className="mb-2 text-2xl">Pagas al recibir</h2>
              <p className="text-raton">Ten listos {formatUSD(order.total ?? 0)} en efectivo al recibir tu pedido en Tungurahua. Te escribimos por WhatsApp para coordinar la entrega.</p>
            </section>
          )}
          {order.paymentMethod === 'local' && !cancelled && (
            <section className="rounded-tarjeta bg-blanco p-6">
              <h2 className="mb-2 text-2xl">Te esperamos en la tienda</h2>
              <p className="text-raton">{settings.address}. {settings.hours}</p>
            </section>
          )}

          <section className="rounded-tarjeta bg-tinta p-6 text-hueso">
            <h2 className="mb-2 text-2xl">Avísanos por WhatsApp</h2>
            <p className="mb-4 text-hueso/70">Te respondemos más rápido si nos escribes con el número de pedido.</p>
            <a href={whatsappLink(phone, summary)} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: 'whatsapp' })}>
              Enviar mi pedido por WhatsApp
            </a>
          </section>
        </div>

        <aside className="flex flex-col gap-4 self-start rounded-tarjeta bg-blanco p-6">
          <h2 className="text-xl">Resumen</h2>
          <ul className="flex flex-col gap-3 text-sm">
            {(order.items ?? []).map((i) => {
              const p = i.product as Product
              return (
                <li key={i.id} className="flex justify-between gap-3">
                  <span>
                    {p?.slug ? <Link href={`/producto/${p.slug}`} className="font-semibold hover:underline">{p.name}</Link> : 'Producto'}
                    {i.madeToOrder && (
                      <span className="mt-1 inline-block rounded-full bg-tinta px-2 py-0.5 text-[11px] font-bold text-queso">
                        Bajo pedido{p?.leadTime ? ` · ${p.leadTime}` : ''}
                      </span>
                    )}
                    {i.variant && <span className="block text-raton">Talla {i.variant}</span>}
                    <span className="block text-raton">Cantidad: {i.quantity}</span>
                  </span>
                  <span className="font-semibold">{formatUSD(i.unitPrice * i.quantity)}</span>
                </li>
              )
            })}
          </ul>
          <dl className="flex flex-col gap-1.5 border-t border-hueso-oscuro pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-raton">Subtotal</dt><dd>{formatUSD(order.subtotal ?? 0)}</dd></div>
            {(order.discount ?? 0) > 0 && <div className="flex justify-between"><dt className="text-raton">Descuento {order.couponCode}</dt><dd>−{formatUSD(order.discount!)}</dd></div>}
            <div className="flex justify-between">
              <dt className="text-raton">
                Envío {order.shipping?.method === 'servientrega' && order.shipping?.province ? `(${order.shipping.province})` : ''}
              </dt>
              <dd className="tabular-nums">
                {order.shipping?.method === 'retiro'
                  ? 'Retiro en tienda (Gratis)'
                  : (order.shippingCost ?? 0) > 0
                    ? formatUSD(order.shippingCost!)
                    : order.notes?.includes('Envío a coordinar')
                      ? 'A coordinar'
                      : 'Gratis'}
              </dd>
            </div>
            <div className="mt-1 flex justify-between border-t border-hueso-oscuro pt-2 text-base font-bold"><dt>Total</dt><dd>{formatUSD(order.total ?? 0)}</dd></div>
          </dl>
          <p className="text-sm text-raton">Pago: {PAYMENT_LABELS[order.paymentMethod]}</p>
          {order.shipping?.trackingNumber && <p className="text-sm">Guía Servientrega: <b>{order.shipping.trackingNumber}</b></p>}
        </aside>
      </div>
    </div>
  )
}
