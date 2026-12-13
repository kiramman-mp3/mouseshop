import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps, Where } from 'payload'

import { hasRole, type Role } from '@/access/roles'
import { ecuadorDay } from '@/lib/checkout'
import {
  MOVEMENT_TYPES,
  parsePosPeriod,
  summarizeCashFlow,
  type CashFlowLedgerRow,
  type PosPeriod,
} from '@/lib/pos'
import { mediaUrl } from '@/lib/store/media'
import { effectivePrice } from '@/lib/store/products'
import type { Branch, Brand, Category, Customer, Media, Product, User } from '@/payload-types'

import { CajaClient, type PosMovementRow, type PosProduct, type PosRecentSale } from './CajaClient'

const MOVEMENT_LABEL: Record<string, string> = Object.fromEntries(MOVEMENT_TYPES.map((t) => [t.value, t.label]))

function periodStartIso(period: PosPeriod): string | null {
  if (period === 'todo') return null
  const now = new Date()
  const today = ecuadorDay(now)
  if (period === 'hoy') return `${today}T05:00:00.000Z`
  if (period === 'mes') return `${today.slice(0, 8)}01T05:00:00.000Z`
  const sevenDaysAgo = new Date(now.getTime() - 6 * 86_400_000)
  return `${ecuadorDay(sevenDaysAgo)}T05:00:00.000Z`
}

/** Vista privada de Caja, Ventas en Local (POS), Inventario (Kardex) y Flujo de Caja. Solo personal del negocio. */
export async function CajaView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const { payload, user, i18n } = req
  if (!user || !hasRole(user as { role?: Role }, 'dueno', 'vendedor')) {
    redirect('/admin/login?redirect=/admin/caja')
  }

  const sp = (searchParams ?? {}) as Record<string, string | undefined>
  const period = parsePosPeriod(sp.periodo)
  const branchFilterId = sp.sucursal ? Number(sp.sucursal) : null
  const validBranchFilter = branchFilterId != null && Number.isInteger(branchFilterId) && branchFilterId > 0 ? branchFilterId : null
  const startIso = periodStartIso(period)

  const salesAnd: Where[] = []
  if (startIso) salesAnd.push({ soldAt: { greater_than_equal: startIso } })
  if (validBranchFilter) salesAnd.push({ branch: { equals: validBranchFilter } })
  const salesWhere: Where = salesAnd.length ? { and: salesAnd } : {}

  const ordersWhere: Where = startIso
    ? { and: [{ createdAt: { greater_than_equal: startIso } }, { status: { not_equals: 'cancelado' } }] }
    : { status: { not_equals: 'cancelado' } }

  const manualAnd: Where[] = []
  if (startIso) manualAnd.push({ entryDate: { greater_than_equal: startIso } })
  if (validBranchFilter) manualAnd.push({ branch: { equals: validBranchFilter } })
  const manualWhere: Where = manualAnd.length ? { and: manualAnd } : {}

  const movWhere: Where = validBranchFilter ? { branch: { equals: validBranchFilter } } : {}

  const [productsRes, branchesRes, salesRes, ordersRes, manualRes, movementsRes] = await Promise.all([
    payload.find({
      collection: 'products',
      where: { status: { not_equals: 'archivado' } },
      sort: 'name',
      pagination: false,
      depth: 1,
      select: { name: true, brand: true, category: true, branches: true, images: true, price: true, salePrice: true, status: true, variants: true },
      user,
      overrideAccess: false,
    }),
    payload.find({
      collection: 'branches',
      where: { active: { equals: true } },
      sort: ['order', 'name'],
      pagination: false,
      depth: 0,
      user,
      overrideAccess: false,
    }),
    payload.find({
      collection: 'in-store-sales',
      where: salesWhere,
      sort: '-soldAt',
      limit: 200,
      depth: 1,
      user,
      overrideAccess: false,
    }),
    payload.find({
      collection: 'orders',
      where: ordersWhere,
      sort: '-createdAt',
      limit: 200,
      depth: 1,
      user,
      overrideAccess: false,
    }),
    payload.find({
      collection: 'cashflow-entries',
      where: manualWhere,
      sort: '-entryDate',
      limit: 200,
      depth: 1,
      user,
      overrideAccess: false,
    }),
    payload.find({
      collection: 'inventory-movements',
      where: movWhere,
      sort: '-createdAt',
      limit: 80,
      depth: 1,
      user,
      overrideAccess: false,
    }),
  ])

  const branches = branchesRes.docs.map((b) => ({ id: b.id, name: b.name, isPrimary: Boolean(b.isPrimary) }))

  const products: PosProduct[] = productsRes.docs.map((p) => {
    const first = Array.isArray(p.images) ? p.images[0] : null
    const listPrice = effectivePrice(p) ?? p.price ?? null
    const variants = (p.variants ?? []).map((v, idx) => ({
      id: v.id ?? String(idx),
      label: [v.size, v.color].filter(Boolean).join(' · ') || 'Única',
      sku: v.sku ?? null,
      stock: v.stock ?? 0,
    }))
    return {
      id: p.id,
      name: p.name,
      brand: typeof p.brand === 'object' && p.brand ? (p.brand as Brand).name : null,
      category: typeof p.category === 'object' && p.category ? (p.category as Category).name : null,
      branches: (p.branches ?? [])
        .filter((b): b is Branch => Boolean(b && typeof b === 'object' && b.active !== false))
        .map((b) => b.name),
      thumb: typeof first === 'object' && first ? mediaUrl(first as Media, 'thumb') : null,
      listPrice,
      status: p.status,
      variants,
    }
  })

  const inventoryStats = products.reduce(
    (acc, p) => {
      for (const v of p.variants) {
        acc.totalVariants += 1
        acc.totalUnits += v.stock
        if (v.stock <= 0) acc.outOfStockVariants += 1
        if (p.listPrice != null && v.stock > 0) acc.estimatedValue += p.listPrice * v.stock
      }
      return acc
    },
    { activeProducts: products.length, totalVariants: 0, totalUnits: 0, estimatedValue: 0, outOfStockVariants: 0 },
  )
  inventoryStats.estimatedValue = Math.round(inventoryStats.estimatedValue * 100) / 100

  const recentSales: PosRecentSale[] = salesRes.docs.map((s) => {
    const itemsSummary = (s.items ?? [])
      .map((i) => {
        const pname = typeof i.product === 'object' && i.product ? (i.product as Product).name : 'Producto'
        return `${pname}${i.variant ? ` (${i.variant})` : ''} ×${i.quantity}`
      })
      .join(', ')
    const seller = typeof s.soldBy === 'object' && s.soldBy ? ((s.soldBy as User).name ?? (s.soldBy as User).email) : null
    return {
      id: s.id,
      saleNumber: s.saleNumber ?? `#${s.id}`,
      soldAt: s.soldAt,
      customerName: s.customerName || 'Consumidor final',
      paymentMethod: s.paymentMethod,
      status: s.status === 'anulada' ? 'anulada' : 'completada',
      listSubtotal: s.listSubtotal ?? 0,
      totalDiscount: s.totalDiscount ?? 0,
      total: s.total ?? 0,
      notes: s.notes ?? null,
      branchName: typeof s.branch === 'object' && s.branch ? (s.branch as Branch).name : null,
      soldBy: seller,
      itemsSummary,
    }
  })

  const movements: PosMovementRow[] = movementsRes.docs.map((m) => ({
    id: m.id,
    createdAt: m.createdAt,
    productName: typeof m.product === 'object' && m.product ? (m.product as Product).name : `Producto #${m.product}`,
    variantLabel: m.variantLabel || 'Única',
    type: m.type,
    typeLabel: MOVEMENT_LABEL[m.type] ?? m.type,
    quantityDelta: m.quantityDelta,
    previousStock: m.previousStock,
    newStock: m.newStock,
    unitValue: m.unitValue ?? null,
    reference: m.reference ?? null,
    notes: m.notes ?? null,
    performedBy: typeof m.performedBy === 'object' && m.performedBy ? ((m.performedBy as User).name ?? (m.performedBy as User).email) : null,
  }))

  const summary = summarizeCashFlow({
    inStoreSales: salesRes.docs,
    webOrders: ordersRes.docs,
    manualEntries: manualRes.docs,
  })

  const ledger: CashFlowLedgerRow[] = [
    ...salesRes.docs
      .filter((s) => s.status !== 'anulada')
      .map((s): CashFlowLedgerRow => ({
        id: `local-${s.id}`,
        date: s.soldAt,
        source: 'Venta local',
        reference: s.saleNumber ?? `#${s.id}`,
        description: `${s.customerName || 'Consumidor final'}${s.notes ? ` · ${s.notes}` : ''}`,
        paymentMethod: s.paymentMethod,
        discount: s.totalDiscount ?? 0,
        amount: s.total ?? 0,
      })),
    ...ordersRes.docs.map((o): CashFlowLedgerRow => {
      const cust = typeof o.customer === 'object' && o.customer ? (o.customer as Customer).name : 'Cliente web'
      return {
        id: `web-${o.id}`,
        date: o.createdAt,
        source: 'Pedido web',
        reference: o.orderNumber ?? `#${o.id}`,
        description: `${cust} (${o.status})`,
        paymentMethod: o.paymentMethod === 'local' ? 'efectivo' : o.paymentMethod,
        discount: o.discount ?? 0,
        amount: o.total ?? 0,
      }
    }),
    ...manualRes.docs.map((e): CashFlowLedgerRow => ({
      id: `cf-${e.id}`,
      date: e.entryDate,
      source: e.type === 'egreso' ? 'Egreso manual' : 'Ingreso manual',
      reference: e.reference || 'Manual',
      description: e.description,
      paymentMethod: e.paymentMethod,
      discount: 0,
      amount: e.type === 'egreso' ? -(e.amount ?? 0) : (e.amount ?? 0),
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  return (
    <DefaultTemplate
      i18n={i18n}
      locale={locale}
      params={params}
      payload={payload}
      permissions={permissions}
      searchParams={searchParams}
      user={user}
      visibleEntities={visibleEntities}
    >
      <CajaClient
        period={period}
        branches={branches}
        activeBranchId={validBranchFilter}
        products={products}
        recentSales={recentSales}
        movements={movements}
        summary={summary}
        ledger={ledger}
        inventoryStats={inventoryStats}
      />
    </DefaultTemplate>
  )
}
