/** Reglas puras del punto de venta físico (POS), inventario (Kardex) y flujo de caja privado del negocio. */

export const IN_STORE_PAYMENTS = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'deuna', label: 'DeUna!' },
  { value: 'transferencia', label: 'Transferencia' },
  { value: 'tarjeta', label: 'Tarjeta' },
] as const

export type InStorePaymentMethod = (typeof IN_STORE_PAYMENTS)[number]['value']

export const MOVEMENT_TYPES = [
  { value: 'venta-local', label: 'Venta en local' },
  { value: 'anulacion-local', label: 'Anulación venta local' },
  { value: 'venta-web', label: 'Venta web' },
  { value: 'cancelacion-web', label: 'Cancelación web' },
  { value: 'ingreso', label: 'Ingreso de mercadería' },
  { value: 'ajuste', label: 'Ajuste de inventario' },
  { value: 'merma', label: 'Merma / pérdida' },
] as const

export type InventoryMovementType = (typeof MOVEMENT_TYPES)[number]['value']

export const CASHFLOW_CATEGORIES = [
  { value: 'venta-local', label: 'Venta en local' },
  { value: 'venta-web', label: 'Pedido web' },
  { value: 'compra-mercaderia', label: 'Compra de mercadería' },
  { value: 'envio-courier', label: 'Envíos / courier' },
  { value: 'gasto-local', label: 'Gastos del local' },
  { value: 'retiro-caja', label: 'Retiro / depósito' },
  { value: 'otro', label: 'Otro movimiento' },
] as const

export type CashflowCategory = (typeof CASHFLOW_CATEGORIES)[number]['value']

export type PosPeriod = 'hoy' | '7d' | 'mes' | 'todo'

export const POS_PERIODS: { value: PosPeriod; label: string }[] = [
  { value: 'hoy', label: 'Hoy' },
  { value: '7d', label: 'Últimos 7 días' },
  { value: 'mes', label: 'Este mes' },
  { value: 'todo', label: 'Todo' },
]

export function parsePosPeriod(raw: string | undefined): PosPeriod {
  if (raw === 'hoy' || raw === '7d' || raw === 'mes' || raw === 'todo') return raw
  return 'mes'
}

export const round2 = (n: number) => Math.round(n * 100) / 100

export type SaleItemCalcInput = {
  quantity: number
  listPrice: number
  soldPrice: number
}

export type SaleItemCalculated = {
  quantity: number
  listPrice: number
  soldPrice: number
  lineDiscount: number
  lineTotal: number
}

export type SaleTotals = {
  items: SaleItemCalculated[]
  listSubtotal: number
  soldSubtotal: number
  itemDiscount: number
  extraDiscount: number
  totalDiscount: number
  total: number
}

/**
 * Calcula los totales reales de una venta en local físico:
 * - Cada ítem conserva el precio de lista (catálogo) y el precio real cobrado en caja.
 * - Si el vendedor rebajó el precio de un artículo o aplicó un descuento adicional,
 *   se registra el descuento exacto y el monto neto real que entra al flujo de caja.
 */
export function calculateInStoreSale(items: SaleItemCalcInput[], extraDiscountInput = 0): SaleTotals {
  const calculated: SaleItemCalculated[] = items.map((item) => {
    const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1))
    const listPrice = round2(Math.max(0, Number(item.listPrice) || 0))
    const soldPrice = round2(Math.max(0, Number(item.soldPrice) || 0))
    const lineTotal = round2(soldPrice * quantity)
    const lineDiscount = round2(Math.max(0, (listPrice - soldPrice) * quantity))
    return { quantity, listPrice, soldPrice, lineDiscount, lineTotal }
  })

  const listSubtotal = round2(calculated.reduce((s, i) => s + i.listPrice * i.quantity, 0))
  const soldSubtotal = round2(calculated.reduce((s, i) => s + i.lineTotal, 0))
  const itemDiscount = round2(calculated.reduce((s, i) => s + i.lineDiscount, 0))
  const extraDiscount = round2(Math.min(soldSubtotal, Math.max(0, Number(extraDiscountInput) || 0)))
  const total = round2(Math.max(0, soldSubtotal - extraDiscount))
  const totalDiscount = round2(itemDiscount + extraDiscount)

  return {
    items: calculated,
    listSubtotal,
    soldSubtotal,
    itemDiscount,
    extraDiscount,
    totalDiscount,
    total,
  }
}

export type CashFlowSaleDoc = {
  total?: number | null
  totalDiscount?: number | null
  paymentMethod?: string | null
  status?: string | null
}

export type CashFlowOrderDoc = {
  total?: number | null
  discount?: number | null
  paymentMethod?: string | null
  status?: string | null
}

export type CashFlowManualDoc = {
  type?: 'ingreso' | 'egreso' | null
  amount?: number | null
  paymentMethod?: string | null
}

export type CashFlowSummary = {
  localSalesTotal: number
  localSalesCount: number
  localDiscountsTotal: number
  webOrdersTotal: number
  webOrdersCount: number
  manualIncomeTotal: number
  manualExpenseTotal: number
  grossIncome: number
  netCashFlow: number
  byPaymentMethod: Record<'efectivo' | 'deuna' | 'transferencia' | 'tarjeta' | 'contra-entrega', number>
}

const normalizePaymentKey = (method: string | null | undefined): keyof CashFlowSummary['byPaymentMethod'] => {
  if (method === 'efectivo' || method === 'local') return 'efectivo'
  if (method === 'deuna') return 'deuna'
  if (method === 'transferencia') return 'transferencia'
  if (method === 'tarjeta') return 'tarjeta'
  if (method === 'contra-entrega') return 'contra-entrega'
  return 'efectivo'
}

/**
 * Consolida el flujo de caja interno:
 * - Ventas en local completadas (valor real cobrado + descuentos otorgados).
 * - Pedidos web no cancelados.
 * - Ingresos y egresos manuales de caja.
 */
export function summarizeCashFlow(input: {
  inStoreSales: CashFlowSaleDoc[]
  webOrders: CashFlowOrderDoc[]
  manualEntries: CashFlowManualDoc[]
}): CashFlowSummary {
  const byPaymentMethod: CashFlowSummary['byPaymentMethod'] = {
    efectivo: 0,
    deuna: 0,
    transferencia: 0,
    tarjeta: 0,
    'contra-entrega': 0,
  }

  let localSalesTotal = 0
  let localSalesCount = 0
  let localDiscountsTotal = 0
  for (const s of input.inStoreSales) {
    if (s.status === 'anulada') continue
    const amount = Number(s.total ?? 0)
    localSalesTotal += amount
    localSalesCount += 1
    localDiscountsTotal += Number(s.totalDiscount ?? 0)
    byPaymentMethod[normalizePaymentKey(s.paymentMethod)] += amount
  }

  let webOrdersTotal = 0
  let webOrdersCount = 0
  for (const o of input.webOrders) {
    if (o.status === 'cancelado') continue
    const amount = Number(o.total ?? 0)
    webOrdersTotal += amount
    webOrdersCount += 1
    byPaymentMethod[normalizePaymentKey(o.paymentMethod)] += amount
  }

  let manualIncomeTotal = 0
  let manualExpenseTotal = 0
  for (const e of input.manualEntries) {
    const amount = Number(e.amount ?? 0)
    const key = normalizePaymentKey(e.paymentMethod)
    if (e.type === 'egreso') {
      manualExpenseTotal += amount
      byPaymentMethod[key] -= amount
    } else {
      manualIncomeTotal += amount
      byPaymentMethod[key] += amount
    }
  }

  for (const k of Object.keys(byPaymentMethod) as (keyof CashFlowSummary['byPaymentMethod'])[]) {
    byPaymentMethod[k] = round2(byPaymentMethod[k])
  }

  localSalesTotal = round2(localSalesTotal)
  localDiscountsTotal = round2(localDiscountsTotal)
  webOrdersTotal = round2(webOrdersTotal)
  manualIncomeTotal = round2(manualIncomeTotal)
  manualExpenseTotal = round2(manualExpenseTotal)
  const grossIncome = round2(localSalesTotal + webOrdersTotal + manualIncomeTotal)
  const netCashFlow = round2(grossIncome - manualExpenseTotal)

  return {
    localSalesTotal,
    localSalesCount,
    localDiscountsTotal,
    webOrdersTotal,
    webOrdersCount,
    manualIncomeTotal,
    manualExpenseTotal,
    grossIncome,
    netCashFlow,
    byPaymentMethod,
  }
}

export type CashFlowLedgerRow = {
  id: string
  date: string
  source: 'Venta local' | 'Pedido web' | 'Ingreso manual' | 'Egreso manual'
  reference: string
  description: string
  paymentMethod: string
  discount: number
  amount: number // positivo = entrada, negativo = salida
}

/** Genera un CSV compatible con Excel (con BOM UTF-8) para el flujo de caja interno. */
export function buildCashFlowCsv(rows: CashFlowLedgerRow[]): string {
  const esc = (v: string | number) => {
    const s = String(v ?? '')
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const header = ['Fecha', 'Origen', 'Referencia', 'Detalle', 'Método de pago', 'Descuento (USD)', 'Monto neto (USD)']
  const lines = [
    header.map(esc).join(','),
    ...rows.map((r) =>
      [r.date, r.source, r.reference, r.description, r.paymentMethod, r.discount.toFixed(2), r.amount.toFixed(2)]
        .map(esc)
        .join(','),
    ),
  ]
  return `\uFEFF${lines.join('\r\n')}`
}
