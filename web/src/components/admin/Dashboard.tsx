import Link from 'next/link'
import type { ServerProps } from 'payload'

import { ecuadorDay } from '@/lib/checkout'
import { formatUSD } from '@/lib/format'
import { lowStock } from '@/lib/stockAlerts'
import type { Customer } from '@/payload-types'

const PAYMENT: Record<string, string> = {
  'contra-entrega': 'Contra entrega',
  deuna: 'DeUna!',
  transferencia: 'Transferencia',
  local: 'En el local',
  tarjeta: 'Tarjeta',
}

const q = (where: Record<string, string>) =>
  '?' + Object.entries(where).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')

/** Panel de inicio del administrador: lo que hay que atender hoy, en una sola pantalla. */
export async function Dashboard({ payload, user }: ServerProps) {
  const today = ecuadorDay(new Date())
  const startOfDay = `${today}T05:00:00.000Z` // 00:00 en Ecuador (UTC−5)
  const startOfMonth = `${today.slice(0, 8)}01T05:00:00.000Z`

  const [toAttend, todays, month, localToday, localMonth, miami, products, settings, mostViewed] = await Promise.all([
    payload.find({
      collection: 'orders',
      where: { status: { in: ['pendiente', 'por-confirmar'] } },
      sort: '-createdAt',
      limit: 6,
      depth: 1,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'orders',
      where: { and: [{ createdAt: { greater_than_equal: startOfDay } }, { status: { not_equals: 'cancelado' } }] },
      pagination: false,
      depth: 0,
      select: { total: true },
      overrideAccess: true,
    }),
    payload.find({
      collection: 'orders',
      where: { and: [{ createdAt: { greater_than_equal: startOfMonth } }, { status: { not_equals: 'cancelado' } }] },
      pagination: false,
      depth: 0,
      select: { total: true },
      overrideAccess: true,
    }),
    payload.find({
      collection: 'in-store-sales',
      where: { and: [{ soldAt: { greater_than_equal: startOfDay } }, { status: { equals: 'completada' } }] },
      pagination: false,
      depth: 0,
      select: { total: true },
      overrideAccess: true,
    }),
    payload.find({
      collection: 'in-store-sales',
      where: { and: [{ soldAt: { greater_than_equal: startOfMonth } }, { status: { equals: 'completada' } }] },
      pagination: false,
      depth: 0,
      select: { total: true },
      overrideAccess: true,
    }),
    payload.count({ collection: 'miami-requests', where: { status: { equals: 'solicitado' } }, overrideAccess: true }),
    payload.find({
      collection: 'products',
      where: { status: { equals: 'publicado' } },
      pagination: false,
      depth: 0,
      select: { name: true, price: true, variants: true },
      overrideAccess: true,
    }),
    payload.findGlobal({ slug: 'settings', depth: 0, overrideAccess: true }),
    payload.find({
      collection: 'products',
      where: { and: [{ status: { in: ['publicado', 'agotado'] } }, { views: { greater_than: 0 } }] },
      sort: '-views',
      limit: 5,
      depth: 0,
      select: { name: true, views: true, price: true },
      overrideAccess: true,
    }),
  ])

  const sum = (docs: { total?: number | null }[]) => docs.reduce((s, d) => s + (d.total ?? 0), 0)
  const webTodayTotal = sum(todays.docs)
  const localTodayTotal = sum(localToday.docs)
  const totalToday = webTodayTotal + localTodayTotal
  const totalMonth = sum(month.docs) + sum(localMonth.docs)
  const noPrice = products.docs.filter((p) => p.price == null).length
  const threshold = settings.lowStockThreshold ?? 1
  const alerts = lowStock(products.docs, threshold)
  const soldOut = alerts.filter((a) => a.soldOut).length
  const withProof = toAttend.docs.filter((o) => o.status === 'por-confirmar').length
  const firstName = (user as { name?: string } | undefined)?.name?.split(' ')[0]

  const cards = [
    {
      label: 'Vendido hoy (Web + Local)',
      value: formatUSD(totalToday),
      hint: `Local ${formatUSD(localTodayTotal)} (${localToday.docs.length}) · Web ${formatUSD(webTodayTotal)} (${todays.docs.length}) · Mes: ${formatUSD(totalMonth)}`,
      href: '/admin/caja',
    },
    {
      label: 'Pedidos por atender',
      value: String(toAttend.totalDocs),
      hint: withProof ? `${withProof} con comprobante por revisar` : 'Pendientes de confirmar',
      href: `/admin/collections/orders${q({ 'where[status][in]': 'pendiente,por-confirmar' })}`,
      alert: toAttend.totalDocs > 0,
    },
    {
      label: 'Miami por cotizar',
      value: String(miami.totalDocs),
      hint: 'Solicitudes nuevas',
      href: `/admin/collections/miami-requests${q({ 'where[status][equals]': 'solicitado' })}`,
      alert: miami.totalDocs > 0,
    },
    {
      label: 'Productos sin precio',
      value: String(noPrice),
      hint: soldOut ? `${soldOut} publicados sin stock` : 'Se muestran como "Consultar precio"',
      href: '/admin/revision',
    },
  ]

  return (
    <section className="ms-dash">
      <header className="ms-dash__head">
        <div>
          <h2 className="ms-dash__title">{firstName ? `Hola, ${firstName}` : 'Hola'}</h2>
          <p className="ms-dash__sub">Esto es lo que necesita tu atención hoy.</p>
        </div>
        <nav className="ms-dash__actions" aria-label="Acciones rápidas">
          <Link className="ms-btn ms-btn--primary" href="/admin/caja">Caja y ventas en local</Link>
          <Link className="ms-btn" href="/admin/collections/products/create">Agregar producto</Link>
          <Link className="ms-btn" href="/admin/revision">Revisión rápida</Link>
          <Link className="ms-btn" href="/admin/estudio">Estudio de fotos</Link>
          <Link className="ms-btn" href="/admin/collections/coupons/create">Crear cupón</Link>
          <Link className="ms-btn" href="/admin/globals/settings">Configuración</Link>
          <a className="ms-btn" href="/" target="_blank" rel="noopener noreferrer">Ver la tienda</a>
        </nav>
      </header>

      <ul className="ms-dash__cards">
        {cards.map((c) => (
          <li key={c.label}>
            <Link href={c.href} className={`ms-card${c.alert ? ' ms-card--alert' : ''}`}>
              <span className="ms-card__label">{c.label}</span>
              <span className="ms-card__value">{c.value}</span>
              <span className="ms-card__hint">{c.hint}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="ms-dash__panel">
        <h3>Pedidos para atender</h3>
        {toAttend.docs.length === 0 ? (
          <p className="ms-dash__empty">No hay pedidos pendientes. Cuando alguien compre en la web, aparecerá aquí.</p>
        ) : (
          <table className="ms-table">
            <thead>
              <tr>
                <th scope="col">Pedido</th>
                <th scope="col">Cliente</th>
                <th scope="col">Pago</th>
                <th scope="col">Estado</th>
                <th scope="col" className="ms-num">Total</th>
              </tr>
            </thead>
            <tbody>
              {toAttend.docs.map((o) => {
                const c = o.customer as Customer | number
                return (
                  <tr key={o.id}>
                    <td><Link href={`/admin/collections/orders/${o.id}`}>{o.orderNumber}</Link></td>
                    <td>{typeof c === 'object' ? `${c.name} · ${c.phone}` : '—'}</td>
                    <td>{PAYMENT[o.paymentMethod] ?? o.paymentMethod}</td>
                    <td>
                      <span className={`ms-pill${o.status === 'por-confirmar' ? ' ms-pill--warn' : ''}`}>
                        {o.status === 'por-confirmar' ? 'Revisar comprobante' : 'Confirmar pedido'}
                      </span>
                    </td>
                    <td className="ms-num">{formatUSD(o.total ?? 0)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="ms-dash__panel">
        <div className="ms-dash__panel-head">
          <h3>Stock bajo</h3>
          <span className="ms-dash__muted">
            {alerts.length} producto(s) con {threshold} unidad(es) o menos · <Link href="/admin/globals/settings">cambiar el límite</Link>
          </span>
        </div>
        {alerts.length === 0 ? (
          <p className="ms-dash__empty">Todo bien: ningún producto publicado está por agotarse.</p>
        ) : (
          <ul className="ms-stock">
            {alerts.slice(0, 8).map((a) => (
              <li key={a.id}>
                <Link href={`/admin/collections/products/${a.id}`}>{a.name}</Link>
                <span className={`ms-pill${a.soldOut ? ' ms-pill--danger' : ' ms-pill--warn'}`}>
                  {a.soldOut ? 'Sin stock: márcalo agotado o repón' : `Queda ${a.total}: ${a.sizesLeft.join(', ')}`}
                </span>
              </li>
            ))}
          </ul>
        )}
        {alerts.length > 8 && <p className="ms-dash__muted">Y {alerts.length - 8} más. Ordena la lista de productos para revisarlos.</p>}
      </div>

      <div className="ms-dash__panel">
        <h3>Lo más visto en la web</h3>
        {mostViewed.docs.length === 0 ? (
          <p className="ms-dash__empty">Todavía no hay visitas. Se cuentan cuando alguien abre la ficha de un producto.</p>
        ) : (
          <ol className="ms-stock">
            {mostViewed.docs.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/collections/products/${p.id}`}>{p.name}</Link>
                <span className="ms-dash__muted">
                  {p.views} visita(s)
                  {p.price == null && <span className="ms-pill ms-pill--warn" style={{ marginLeft: 8 }}>Ponle precio: se está mirando</span>}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}
