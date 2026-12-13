'use client'
/* eslint-disable @next/next/no-img-element -- las vistas internas del panel de Payload usan img directo */

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useMemo, useState, useTransition } from 'react'

import { formatUSD } from '@/lib/format'
import {
  buildCashFlowCsv,
  calculateInStoreSale,
  CASHFLOW_CATEGORIES,
  IN_STORE_PAYMENTS,
  POS_PERIODS,
  type CashflowCategory,
  type CashFlowLedgerRow,
  type CashFlowSummary,
  type InStorePaymentMethod,
  type PosPeriod,
} from '@/lib/pos'

import { adjustInventoryAction, recordCashflowEntry, registerInStoreSale, voidInStoreSale } from './actions'

export type PosBranchOption = { id: number; name: string; isPrimary: boolean }

export type PosProduct = {
  id: number
  name: string
  brand: string | null
  category: string | null
  branches?: string[]
  thumb: string | null
  listPrice: number | null
  status: string
  variants: { id: string; label: string; sku: string | null; stock: number }[]
}

export type PosRecentSale = {
  id: number
  saleNumber: string
  soldAt: string
  customerName: string
  paymentMethod: string
  status: 'completada' | 'anulada'
  listSubtotal: number
  totalDiscount: number
  total: number
  notes: string | null
  branchName?: string | null
  soldBy: string | null
  itemsSummary: string
}

export type PosMovementRow = {
  id: number
  createdAt: string
  productName: string
  variantLabel: string
  type: string
  typeLabel: string
  quantityDelta: number
  previousStock: number
  newStock: number
  unitValue: number | null
  reference: string | null
  notes: string | null
  performedBy: string | null
}

type TicketLine = {
  productId: number
  productName: string
  variantId: string
  variantLabel: string
  maxStock: number
  quantity: number
  listPrice: number
  soldPrice: string
}

type Props = {
  period: PosPeriod
  branches?: PosBranchOption[]
  activeBranchId?: number | null
  products: PosProduct[]
  recentSales: PosRecentSale[]
  movements: PosMovementRow[]
  summary: CashFlowSummary
  ledger: CashFlowLedgerRow[]
  inventoryStats: {
    activeProducts: number
    totalVariants: number
    totalUnits: number
    estimatedValue: number
    outOfStockVariants: number
  }
}

const PAYMENT_LABEL: Record<string, string> = {
  efectivo: 'Efectivo',
  deuna: 'DeUna!',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
  'contra-entrega': 'Contra entrega',
}

function fmtDate(iso: string) {
  try {
    return new Intl.DateTimeFormat('es-EC', {
      timeZone: 'America/Guayaquil',
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso.slice(0, 16)
  }
}

export function CajaClient({ period, branches = [], activeBranchId = null, products, recentSales, movements, summary, ledger, inventoryStats }: Props) {
  const router = useRouter()
  const [tab, setTab] = useState<'pos' | 'inventario' | 'flujo'>('pos')
  const [pending, startTransition] = useTransition()
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const defaultBranch = activeBranchId ?? branches.find((b) => b.isPrimary)?.id ?? branches[0]?.id ?? null
  const [selectedBranchId, setSelectedBranchId] = useState<string>(defaultBranch ? String(defaultBranch) : '')

  // --- Estado POS (Venta en local) ---
  const [search, setSearch] = useState('')
  const [ticket, setTicket] = useState<TicketLine[]>([])
  const [extraDiscount, setExtraDiscount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<InStorePaymentMethod>('efectivo')
  const [customerName, setCustomerName] = useState('')
  const [saleNotes, setSaleNotes] = useState('')

  // --- Estado Ajuste de Inventario ---
  const [invSearch, setInvSearch] = useState('')
  const [invProductId, setInvProductId] = useState<string>('')
  const [invVariantId, setInvVariantId] = useState<string>('')
  const [invType, setInvType] = useState<'ingreso' | 'ajuste' | 'merma'>('ingreso')
  const [invQty, setInvQty] = useState('1')
  const [invUnitValue, setInvUnitValue] = useState('')
  const [invRef, setInvRef] = useState('')
  const [invNotes, setInvNotes] = useState('')

  // --- Estado Flujo de caja manual ---
  const [cfType, setCfType] = useState<'egreso' | 'ingreso'>('egreso')
  const [cfCategory, setCfCategory] = useState<CashflowCategory>('gasto-local')
  const [cfAmount, setCfAmount] = useState('')
  const [cfPayment, setCfPayment] = useState<InStorePaymentMethod>('efectivo')
  const [cfDesc, setCfDesc] = useState('')
  const [cfRef, setCfRef] = useState('')

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = q
      ? products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.brand ?? '').toLowerCase().includes(q) ||
            (p.category ?? '').toLowerCase().includes(q) ||
            p.variants.some((v) => (v.sku ?? '').toLowerCase().includes(q) || v.label.toLowerCase().includes(q)),
        )
      : products
    return list.slice(0, 24)
  }, [products, search])

  const filteredInvProducts = useMemo(() => {
    const q = invSearch.trim().toLowerCase()
    const list = q
      ? products.filter((p) => p.name.toLowerCase().includes(q) || (p.brand ?? '').toLowerCase().includes(q))
      : products
    return list.slice(0, 60)
  }, [products, invSearch])

  const selectedInvProduct = useMemo(
    () => products.find((p) => String(p.id) === invProductId) ?? null,
    [products, invProductId],
  )

  const addToTicket = (p: PosProduct, v: PosProduct['variants'][number]) => {
    if (v.stock <= 0) return
    setFeedback(null)
    setTicket((prev) => {
      const idx = prev.findIndex((l) => l.productId === p.id && l.variantId === v.id)
      if (idx >= 0) {
        const current = prev[idx]
        if (current.quantity >= v.stock) return prev
        return prev.map((l, i) => (i === idx ? { ...l, quantity: l.quantity + 1 } : l))
      }
      const price = p.listPrice ?? 0
      return [
        ...prev,
        {
          productId: p.id,
          productName: p.name,
          variantId: v.id,
          variantLabel: v.label,
          maxStock: v.stock,
          quantity: 1,
          listPrice: price,
          soldPrice: price > 0 ? String(price) : '',
        },
      ]
    })
  }

  const updateLine = (idx: number, patch: Partial<TicketLine>) => {
    setTicket((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)))
  }

  const removeLine = (idx: number) => {
    setTicket((prev) => prev.filter((_, i) => i !== idx))
  }

  const saleTotals = useMemo(
    () =>
      calculateInStoreSale(
        ticket.map((l) => ({
          quantity: l.quantity,
          listPrice: l.listPrice,
          soldPrice: Number(l.soldPrice) || 0,
        })),
        Number(extraDiscount) || 0,
      ),
    [ticket, extraDiscount],
  )

  const onSubmitSale = (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    if (ticket.length === 0) {
      setFeedback({ ok: false, text: 'Agrega al menos un producto al ticket.' })
      return
    }
    const invalid = ticket.find((l) => l.soldPrice.trim() === '' || Number(l.soldPrice) < 0 || !Number.isFinite(Number(l.soldPrice)))
    if (invalid) {
      setFeedback({ ok: false, text: `Escribe el precio real cobrado para "${invalid.productName}".` })
      return
    }
    startTransition(async () => {
      const res = await registerInStoreSale({
        items: ticket.map((l) => ({
          productId: l.productId,
          variantId: l.variantId,
          quantity: l.quantity,
          soldPrice: Number(l.soldPrice),
        })),
        extraDiscount: Number(extraDiscount) || 0,
        paymentMethod,
        branchId: selectedBranchId ? Number(selectedBranchId) : null,
        customerName,
        notes: saleNotes,
      })
      if (res.ok) {
        setTicket([])
        setExtraDiscount('')
        setCustomerName('')
        setSaleNotes('')
        setFeedback({ ok: true, text: res.message })
        router.refresh()
      } else {
        setFeedback({ ok: false, text: res.error })
      }
    })
  }

  const onVoidSale = (s: PosRecentSale) => {
    if (!window.confirm(`¿Anular la venta ${s.saleNumber} por ${formatUSD(s.total)}? Se restaurará el stock automáticamente.`)) return
    setFeedback(null)
    startTransition(async () => {
      const res = await voidInStoreSale(s.id)
      setFeedback({ ok: res.ok, text: res.ok ? res.message : res.error })
      if (res.ok) router.refresh()
    })
  }

  const onSubmitInventory = (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    startTransition(async () => {
      const res = await adjustInventoryAction({
        productId: Number(invProductId),
        variantId: invVariantId,
        type: invType,
        quantity: Number(invQty),
        branchId: selectedBranchId ? Number(selectedBranchId) : null,
        unitValue: invUnitValue.trim() ? Number(invUnitValue) : undefined,
        reference: invRef,
        notes: invNotes,
      })
      if (res.ok) {
        setInvQty('1')
        setInvUnitValue('')
        setInvRef('')
        setInvNotes('')
        setFeedback({ ok: true, text: res.message })
        router.refresh()
      } else {
        setFeedback({ ok: false, text: res.error })
      }
    })
  }

  const onSubmitCashflow = (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    startTransition(async () => {
      const res = await recordCashflowEntry({
        type: cfType,
        category: cfCategory,
        amount: Number(cfAmount),
        paymentMethod: cfPayment,
        branchId: selectedBranchId ? Number(selectedBranchId) : null,
        description: cfDesc,
        reference: cfRef,
      })
      if (res.ok) {
        setCfAmount('')
        setCfDesc('')
        setCfRef('')
        setFeedback({ ok: true, text: res.message })
        router.refresh()
      } else {
        setFeedback({ ok: false, text: res.error })
      }
    })
  }

  const downloadCsv = () => {
    const csv = buildCashFlowCsv(ledger)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `flujo-caja-mouseshop-${period}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="ms-pos" aria-busy={pending}>
      <header className="ms-pos__head">
        <div>
          <span className="ms-pill ms-pill--warn">Uso exclusivo del negocio · Privado</span>
          <h1 className="ms-dash__title" style={{ marginTop: 8 }}>Caja, ventas en local e inventario</h1>
          <p className="ms-dash__sub">
            Registra ventas presenciales con precio real o descuento, controla el stock (Kardex) y revisa el flujo de caja. Esta información nunca se muestra a clientes.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {branches.length > 0 && (
            <select
              aria-label="Filtrar caja por sucursal"
              value={activeBranchId ? String(activeBranchId) : ''}
              onChange={(e) => {
                const v = e.target.value
                router.push(v ? `/admin/caja?periodo=${period}&sucursal=${v}` : `/admin/caja?periodo=${period}`)
              }}
              className="ms-pos__input"
              style={{ width: 'auto', minWidth: '11rem' }}
            >
              <option value="">Todas las sucursales</option>
              {branches.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  Sucursal: {b.name}
                </option>
              ))}
            </select>
          )}
          <nav className="ms-review__tabs" aria-label="Periodo del resumen">
            {POS_PERIODS.map((p) => (
              <Link
                key={p.value}
                href={`/admin/caja?periodo=${p.value}${activeBranchId ? `&sucursal=${activeBranchId}` : ''}`}
                className={`ms-review__tab${p.value === period ? ' is-active' : ''}`}
                aria-current={p.value === period ? 'page' : undefined}
              >
                {p.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {/* Tarjetas de flujo de caja */}
      <ul className="ms-dash__cards">
        <li>
          <div className="ms-card ms-card--alert">
            <span className="ms-card__label">Flujo de caja neto</span>
            <span className="ms-card__value">{formatUSD(summary.netCashFlow)}</span>
            <span className="ms-card__hint">
              Ingresos {formatUSD(summary.grossIncome)} · Egresos {formatUSD(summary.manualExpenseTotal)}
            </span>
          </div>
        </li>
        <li>
          <div className="ms-card">
            <span className="ms-card__label">Ventas en local (cobrado)</span>
            <span className="ms-card__value">{formatUSD(summary.localSalesTotal)}</span>
            <span className="ms-card__hint">
              {summary.localSalesCount} venta(s) · Descuentos dados: {formatUSD(summary.localDiscountsTotal)}
            </span>
          </div>
        </li>
        <li>
          <div className="ms-card">
            <span className="ms-card__label">Ventas tienda web</span>
            <span className="ms-card__value">{formatUSD(summary.webOrdersTotal)}</span>
            <span className="ms-card__hint">{summary.webOrdersCount} pedido(s) activos</span>
          </div>
        </li>
        <li>
          <div className="ms-card">
            <span className="ms-card__label">Efectivo neto en caja</span>
            <span className="ms-card__value">{formatUSD(summary.byPaymentMethod.efectivo)}</span>
            <span className="ms-card__hint">
              DeUna! {formatUSD(summary.byPaymentMethod.deuna)} · Transf. {formatUSD(summary.byPaymentMethod.transferencia)}
            </span>
          </div>
        </li>
      </ul>

      {feedback && (
        <div role="status" className={`ms-pos__notice ${feedback.ok ? 'is-ok' : 'is-error'}`}>
          {feedback.text}
        </div>
      )}

      {/* Pestañas principales */}
      <div className="ms-review__tabs" role="tablist" aria-label="Módulos de caja e inventario">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pos'}
          onClick={() => setTab('pos')}
          className={`ms-review__tab${tab === 'pos' ? ' is-active' : ''}`}
        >
          1. Registrar venta en local
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'inventario'}
          onClick={() => setTab('inventario')}
          className={`ms-review__tab${tab === 'inventario' ? ' is-active' : ''}`}
        >
          2. Inventario y Kardex <span>{inventoryStats.totalUnits} u.</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'flujo'}
          onClick={() => setTab('flujo')}
          className={`ms-review__tab${tab === 'flujo' ? ' is-active' : ''}`}
        >
          3. Flujo de caja <span>{ledger.length}</span>
        </button>
      </div>

      {/* TAB 1: POS VENTA EN LOCAL */}
      {tab === 'pos' && (
        <div className="ms-pos__stack">
          <div className="ms-pos__grid">
            {/* Buscador de productos */}
            <div className="ms-dash__panel">
              <div className="ms-dash__panel-head">
                <h3>Buscar producto en tienda</h3>
                <span className="ms-dash__muted">Toca una talla disponible para añadirla a la venta</span>
              </div>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre, marca, talla o SKU…"
                aria-label="Buscar producto para venta en local"
                className="ms-pos__input"
              />
              <ul className="ms-pos__products">
                {filteredProducts.map((p) => (
                  <li key={p.id} className="ms-pos__product">
                    <div className="ms-pos__thumb">
                      {p.thumb ? <img src={p.thumb} alt="" width={52} height={52} /> : <span />}
                    </div>
                    <div className="ms-pos__pinfo">
                      <strong>{p.name}</strong>
                      <span className="ms-dash__muted">
                        {[p.brand, p.category].filter(Boolean).join(' · ')}{' '}
                        {p.listPrice != null ? `· Catálogo ${formatUSD(p.listPrice)}` : '· Sin precio web'}
                        {p.branches?.length ? ` · En ${p.branches.join(', ')}` : ''}
                      </span>
                      <div className="ms-pos__sizes">
                        {p.variants.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            disabled={v.stock <= 0}
                            onClick={() => addToTicket(p, v)}
                            className="ms-pos__size-btn"
                          >
                            {v.label} <span>({v.stock})</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </li>
                ))}
                {filteredProducts.length === 0 && (
                  <li className="ms-dash__empty">No hay productos con ese criterio.</li>
                )}
              </ul>
            </div>

            {/* Ticket de cobro */}
            <form onSubmit={onSubmitSale} className="ms-dash__panel ms-pos__ticket">
              <h3>Detalle de la venta física</h3>
              {ticket.length === 0 ? (
                <p className="ms-dash__empty">
                  Aún no agregas productos. Selecciona una talla de la izquierda para empezar.
                </p>
              ) : (
                <ul className="ms-pos__lines">
                  {ticket.map((l, idx) => {
                    const soldNum = Number(l.soldPrice) || 0
                    const itemDisc = Math.max(0, (l.listPrice - soldNum) * l.quantity)
                    return (
                      <li key={`${l.productId}-${l.variantId}`} className="ms-pos__line">
                        <div className="ms-pos__line-head">
                          <div>
                            <strong>{l.productName}</strong>
                            <span className="ms-dash__muted">
                              Talla {l.variantLabel} · Stock: {l.maxStock} · Catálogo: {formatUSD(l.listPrice)}
                            </span>
                          </div>
                          <button type="button" onClick={() => removeLine(idx)} className="ms-pos__remove">
                            Quitar
                          </button>
                        </div>
                        <div className="ms-pos__line-controls">
                          <label className="ms-review__field">
                            Cant.
                            <input
                              type="number"
                              min={1}
                              max={l.maxStock}
                              value={l.quantity}
                              onChange={(e) =>
                                updateLine(idx, {
                                  quantity: Math.max(1, Math.min(l.maxStock, Number(e.target.value) || 1)),
                                })
                              }
                            />
                          </label>
                          <label className="ms-review__field">
                            Precio real cobrado ($)
                            <input
                              type="number"
                              step="0.01"
                              min={0}
                              value={l.soldPrice}
                              onChange={(e) => updateLine(idx, { soldPrice: e.target.value })}
                              placeholder="0.00"
                              required
                            />
                          </label>
                          <div className="ms-pos__line-total">
                            <strong>{formatUSD(soldNum * l.quantity)}</strong>
                            {itemDisc > 0 && <span className="ms-pill ms-pill--warn">Desc. −{formatUSD(itemDisc)}</span>}
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}

              <div className="ms-pos__form-grid">
                <label className="ms-review__field">
                  Descuento extra al total ($)
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={extraDiscount}
                    onChange={(e) => setExtraDiscount(e.target.value)}
                    placeholder="0.00"
                    className="ms-pos__input"
                  />
                </label>
                {branches.length > 0 && (
                  <label className="ms-review__field">
                    Sucursal donde se vende
                    <select
                      value={selectedBranchId}
                      onChange={(e) => setSelectedBranchId(e.target.value)}
                      className="ms-pos__input"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={String(b.id)}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="ms-review__field">
                  Método de pago
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as InStorePaymentMethod)}
                    className="ms-pos__input"
                  >
                    {IN_STORE_PAYMENTS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ms-review__field">
                  Cliente (opcional)
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Consumidor final"
                    className="ms-pos__input"
                  />
                </label>
                <label className="ms-review__field">
                  Nota interna / motivo de descuento
                  <input
                    type="text"
                    value={saleNotes}
                    onChange={(e) => setSaleNotes(e.target.value)}
                    placeholder="Ej. Cliente frecuente, rebaja en mostrador"
                    className="ms-pos__input"
                  />
                </label>
              </div>

              <dl className="ms-pos__summary">
                <div>
                  <dt>Subtotal a precio catálogo</dt>
                  <dd>{formatUSD(saleTotals.listSubtotal)}</dd>
                </div>
                {saleTotals.totalDiscount > 0 && (
                  <div className="is-discount">
                    <dt>Descuento otorgado en local</dt>
                    <dd>−{formatUSD(saleTotals.totalDiscount)}</dd>
                  </div>
                )}
                <div className="is-total">
                  <dt>Total real que entra a caja</dt>
                  <dd>{formatUSD(saleTotals.total)}</dd>
                </div>
              </dl>

              <button type="submit" disabled={pending || ticket.length === 0} className="ms-btn ms-btn--primary ms-pos__submit">
                {pending ? 'Registrando…' : `Registrar venta (${formatUSD(saleTotals.total)})`}
              </button>
            </form>
          </div>

          {/* Historial de ventas en local */}
          <div className="ms-dash__panel">
            <div className="ms-dash__panel-head">
              <h3>Ventas en local ({POS_PERIODS.find((p) => p.value === period)?.label})</h3>
              <Link href="/admin/collections/in-store-sales" className="ms-dash__muted">
                Ver colección completa
              </Link>
            </div>
            {recentSales.length === 0 ? (
              <p className="ms-dash__empty">No hay ventas en local registradas en este periodo.</p>
            ) : (
              <div className="ms-pos__table-wrap">
                <table className="ms-table">
                  <thead>
                    <tr>
                      <th>Venta</th>
                      <th>Fecha</th>
                      <th>Detalle</th>
                      <th>Pago</th>
                      <th className="ms-num">Catálogo</th>
                      <th className="ms-num">Descuento</th>
                      <th className="ms-num">Cobrado</th>
                      <th>Estado</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {recentSales.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <Link href={`/admin/collections/in-store-sales/${s.id}`}>{s.saleNumber}</Link>
                        </td>
                        <td>{fmtDate(s.soldAt)}</td>
                        <td>
                          <div>{s.itemsSummary}</div>
                          <span className="ms-dash__muted">
                            {s.customerName}
                            {s.branchName ? ` · Local ${s.branchName}` : ''}
                            {s.notes ? ` · ${s.notes}` : ''}
                            {s.soldBy ? ` · Por ${s.soldBy}` : ''}
                          </span>
                        </td>
                        <td>{PAYMENT_LABEL[s.paymentMethod] ?? s.paymentMethod}</td>
                        <td className="ms-num">{formatUSD(s.listSubtotal)}</td>
                        <td className="ms-num">{s.totalDiscount > 0 ? `−${formatUSD(s.totalDiscount)}` : '—'}</td>
                        <td className="ms-num">
                          <strong>{formatUSD(s.total)}</strong>
                        </td>
                        <td>
                          <span className={`ms-pill${s.status === 'anulada' ? ' ms-pill--danger' : ''}`}>
                            {s.status === 'anulada' ? 'Anulada' : 'Completada'}
                          </span>
                        </td>
                        <td>
                          {s.status === 'completada' && (
                            <button type="button" onClick={() => onVoidSale(s)} disabled={pending} className="ms-pos__remove">
                              Anular
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: INVENTARIO Y KARDEX */}
      {tab === 'inventario' && (
        <div className="ms-pos__stack">
          <ul className="ms-dash__cards">
            <li>
              <div className="ms-card">
                <span className="ms-card__label">Unidades en inventario</span>
                <span className="ms-card__value">{inventoryStats.totalUnits}</span>
                <span className="ms-card__hint">
                  {inventoryStats.activeProducts} productos · {inventoryStats.totalVariants} variantes
                </span>
              </div>
            </li>
            <li>
              <div className="ms-card">
                <span className="ms-card__label">Valor estimado (catálogo)</span>
                <span className="ms-card__value">{formatUSD(inventoryStats.estimatedValue)}</span>
                <span className="ms-card__hint">Según stock actual y precio publicado</span>
              </div>
            </li>
            <li>
              <div className="ms-card">
                <span className="ms-card__label">Tallas agotadas</span>
                <span className="ms-card__value">{inventoryStats.outOfStockVariants}</span>
                <span className="ms-card__hint">Variantes con stock en 0</span>
              </div>
            </li>
          </ul>

          <form onSubmit={onSubmitInventory} className="ms-dash__panel">
            <h3>Registrar ingreso, ajuste o merma de stock</h3>
            <div className="ms-pos__form-grid">
              <label className="ms-review__field">
                Filtrar producto
                <input
                  type="search"
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="Escribe para filtrar la lista…"
                  className="ms-pos__input"
                />
              </label>
              <label className="ms-review__field">
                Producto
                <select
                  value={invProductId}
                  onChange={(e) => {
                    const pid = e.target.value
                    setInvProductId(pid)
                    const found = products.find((p) => String(p.id) === pid)
                    setInvVariantId(found?.variants[0]?.id ?? '')
                  }}
                  required
                  className="ms-pos__input"
                >
                  <option value="">Elige un producto</option>
                  {filteredInvProducts.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name} {p.brand ? `(${p.brand})` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ms-review__field">
                Talla / variante
                <select
                  value={invVariantId}
                  onChange={(e) => setInvVariantId(e.target.value)}
                  required
                  disabled={!selectedInvProduct}
                  className="ms-pos__input"
                >
                  <option value="">Elige talla</option>
                  {(selectedInvProduct?.variants ?? []).map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label} — Stock actual: {v.stock}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ms-review__field">
                Tipo de movimiento
                <select value={invType} onChange={(e) => setInvType(e.target.value as 'ingreso' | 'ajuste' | 'merma')} className="ms-pos__input">
                  <option value="ingreso">Ingreso de mercadería (+ sumar)</option>
                  <option value="ajuste">Ajuste directo (fijar stock exacto)</option>
                  <option value="merma">Merma / daño (− restar)</option>
                </select>
              </label>
              <label className="ms-review__field">
                {invType === 'ajuste' ? 'Nuevo stock exacto' : 'Cantidad'}
                <input type="number" min={invType === 'ajuste' ? 0 : 1} value={invQty} onChange={(e) => setInvQty(e.target.value)} required className="ms-pos__input" />
              </label>
              <label className="ms-review__field">
                Costo / valor unitario (opcional $)
                <input type="number" step="0.01" min={0} value={invUnitValue} onChange={(e) => setInvUnitValue(e.target.value)} placeholder="0.00" className="ms-pos__input" />
              </label>
              <label className="ms-review__field">
                Referencia (factura, lote, guía)
                <input type="text" value={invRef} onChange={(e) => setInvRef(e.target.value)} placeholder="Ej. Lote Miami #14" className="ms-pos__input" />
              </label>
              <label className="ms-review__field">
                Nota interna
                <input type="text" value={invNotes} onChange={(e) => setInvNotes(e.target.value)} placeholder="Motivo del movimiento" className="ms-pos__input" />
              </label>
            </div>
            <div style={{ marginTop: 14 }}>
              <button type="submit" disabled={pending || !invProductId || !invVariantId} className="ms-btn ms-btn--primary">
                {pending ? 'Guardando…' : 'Aplicar movimiento de inventario'}
              </button>
            </div>
          </form>

          <div className="ms-dash__panel">
            <div className="ms-dash__panel-head">
              <h3>Kardex · Últimos movimientos de inventario</h3>
              <Link href="/admin/collections/inventory-movements" className="ms-dash__muted">
                Ver historial completo
              </Link>
            </div>
            {movements.length === 0 ? (
              <p className="ms-dash__empty">Todavía no hay movimientos registrados. Se llenará automáticamente con cada venta web, venta en local o ajuste.</p>
            ) : (
              <div className="ms-pos__table-wrap">
                <table className="ms-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Producto</th>
                      <th>Tipo</th>
                      <th className="ms-num">Cambio</th>
                      <th className="ms-num">Stock</th>
                      <th className="ms-num">Valor u.</th>
                      <th>Referencia / notas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movements.map((m) => (
                      <tr key={m.id}>
                        <td>{fmtDate(m.createdAt)}</td>
                        <td>
                          <strong>{m.productName}</strong>
                          <div className="ms-dash__muted">{m.variantLabel}</div>
                        </td>
                        <td>
                          <span className={`ms-pill${m.quantityDelta < 0 ? ' ms-pill--warn' : ''}`}>{m.typeLabel}</span>
                        </td>
                        <td className="ms-num">
                          <strong>{m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}</strong>
                        </td>
                        <td className="ms-num">
                          {m.previousStock} → <strong>{m.newStock}</strong>
                        </td>
                        <td className="ms-num">{m.unitValue != null ? formatUSD(m.unitValue) : '—'}</td>
                        <td>
                          {m.reference ?? '—'}
                          {m.notes && <div className="ms-dash__muted">{m.notes}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: FLUJO DE CAJA */}
      {tab === 'flujo' && (
        <div className="ms-pos__stack">
          <div className="ms-dash__panel">
            <h3>Desglose por medio de pago ({POS_PERIODS.find((p) => p.value === period)?.label})</h3>
            <ul className="ms-pos__paygrid">
              {(['efectivo', 'deuna', 'transferencia', 'tarjeta', 'contra-entrega'] as const).map((k) => (
                <li key={k}>
                  <span>{PAYMENT_LABEL[k]}</span>
                  <strong>{formatUSD(summary.byPaymentMethod[k])}</strong>
                </li>
              ))}
            </ul>
          </div>

          <form onSubmit={onSubmitCashflow} className="ms-dash__panel">
            <h3>Registrar ingreso o egreso manual</h3>
            <div className="ms-pos__form-grid">
              <label className="ms-review__field">
                Tipo
                <select value={cfType} onChange={(e) => setCfType(e.target.value as 'egreso' | 'ingreso')} className="ms-pos__input">
                  <option value="egreso">Egreso / gasto (sale dinero)</option>
                  <option value="ingreso">Ingreso manual (entra dinero)</option>
                </select>
              </label>
              <label className="ms-review__field">
                Categoría
                <select value={cfCategory} onChange={(e) => setCfCategory(e.target.value as CashflowCategory)} className="ms-pos__input">
                  {CASHFLOW_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ms-review__field">
                Monto (USD)
                <input type="number" step="0.01" min="0.01" value={cfAmount} onChange={(e) => setCfAmount(e.target.value)} placeholder="0.00" required className="ms-pos__input" />
              </label>
              <label className="ms-review__field">
                Medio de pago
                <select value={cfPayment} onChange={(e) => setCfPayment(e.target.value as InStorePaymentMethod)} className="ms-pos__input">
                  {IN_STORE_PAYMENTS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ms-review__field">
                Descripción
                <input type="text" value={cfDesc} onChange={(e) => setCfDesc(e.target.value)} placeholder="Ej. Fundas, arriendo, flete, retiro de caja" required className="ms-pos__input" />
              </label>
              <label className="ms-review__field">
                Referencia (opcional)
                <input type="text" value={cfRef} onChange={(e) => setCfRef(e.target.value)} placeholder="Factura / recibo" className="ms-pos__input" />
              </label>
            </div>
            <div style={{ marginTop: 14 }}>
              <button type="submit" disabled={pending} className="ms-btn ms-btn--primary">
                {pending ? 'Guardando…' : `Registrar ${cfType === 'egreso' ? 'egreso' : 'ingreso'}`}
              </button>
            </div>
          </form>

          <div className="ms-dash__panel">
            <div className="ms-dash__panel-head">
              <h3>Libro de flujo de caja</h3>
              <button type="button" onClick={downloadCsv} className="ms-btn" disabled={ledger.length === 0}>
                Exportar CSV (Excel)
              </button>
            </div>
            {ledger.length === 0 ? (
              <p className="ms-dash__empty">No hay movimientos de caja en este periodo.</p>
            ) : (
              <div className="ms-pos__table-wrap">
                <table className="ms-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Origen</th>
                      <th>Referencia</th>
                      <th>Detalle</th>
                      <th>Medio</th>
                      <th className="ms-num">Descuento</th>
                      <th className="ms-num">Monto neto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledger.map((row) => (
                      <tr key={row.id}>
                        <td>{fmtDate(row.date)}</td>
                        <td>
                          <span className={`ms-pill${row.amount < 0 ? ' ms-pill--danger' : row.source === 'Venta local' ? ' ms-pill--warn' : ''}`}>
                            {row.source}
                          </span>
                        </td>
                        <td>{row.reference}</td>
                        <td>{row.description}</td>
                        <td>{PAYMENT_LABEL[row.paymentMethod] ?? row.paymentMethod}</td>
                        <td className="ms-num">{row.discount > 0 ? `−${formatUSD(row.discount)}` : '—'}</td>
                        <td className="ms-num">
                          <strong>{row.amount < 0 ? `−${formatUSD(Math.abs(row.amount))}` : `+${formatUSD(row.amount)}`}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
