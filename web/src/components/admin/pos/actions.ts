'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { createLocalReq, getPayload } from 'payload'

import { hasRole, type Role } from '@/access/roles'
import { saleNumber } from '@/lib/codes'
import {
  calculateInStoreSale,
  CASHFLOW_CATEGORIES,
  IN_STORE_PAYMENTS,
  type CashflowCategory,
  type InStorePaymentMethod,
} from '@/lib/pos'
import { CACHE_TAGS, revalidateStore } from '@/lib/store/cache'
import { effectivePrice } from '@/lib/store/products'
import { adjustStock, StockError } from '@/lib/stock'
import config from '@/payload.config'

export type ActionResult<T = undefined> = { ok: true; message: string; data?: T } | { ok: false; error: string }

async function requireStaff() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!hasRole(user as { role?: Role } | null, 'dueno', 'vendedor') || !user) return null
  return { payload, user }
}

const VALID_PAYMENTS = new Set<string>(IN_STORE_PAYMENTS.map((p) => p.value))
const VALID_CATEGORIES = new Set<string>(CASHFLOW_CATEGORIES.map((c) => c.value))

export type RegisterSaleInput = {
  items: { productId: number; variantId: string; quantity: number; soldPrice: number }[]
  extraDiscount?: number
  paymentMethod: InStorePaymentMethod
  branchId?: number | null
  customerName?: string
  notes?: string
}

/** Registra una venta en local físico, descuenta stock y escribe en el Kardex dentro de una transacción. */
export async function registerInStoreSale(input: RegisterSaleInput): Promise<ActionResult<{ saleNumber: string; total: number }>> {
  const ctx = await requireStaff()
  if (!ctx) return { ok: false, error: 'Tu sesión terminó. Vuelve a entrar al panel.' }
  const { payload, user } = ctx

  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, error: 'Agrega al menos un producto para registrar la venta.' }
  }
  if (!VALID_PAYMENTS.has(input.paymentMethod)) {
    return { ok: false, error: 'Elige un método de pago válido.' }
  }

  const sanitized = input.items.slice(0, 30).map((i) => ({
    productId: Number(i.productId),
    variantId: String(i.variantId ?? '').slice(0, 64),
    quantity: Math.max(1, Math.min(99, Math.floor(Number(i.quantity) || 0))),
    soldPrice: Number(i.soldPrice),
  }))

  for (const item of sanitized) {
    if (!Number.isInteger(item.productId) || item.productId <= 0 || !item.variantId) {
      return { ok: false, error: 'Uno de los productos seleccionados no es válido.' }
    }
    if (!Number.isFinite(item.soldPrice) || item.soldPrice < 0) {
      return { ok: false, error: 'Revisa el precio cobrado: debe ser 0 o mayor.' }
    }
  }

  const req = await createLocalReq({ user }, payload)
  const transactionID = await payload.db.beginTransaction()
  if (transactionID) req.transactionID = transactionID

  try {
    const ids = [...new Set(sanitized.map((i) => i.productId))]
    const { docs: products } = await payload.find({
      collection: 'products',
      where: { id: { in: ids } },
      pagination: false,
      depth: 0,
      req,
      overrideAccess: true,
    })

    const resolvedItems = sanitized.map((item) => {
      const product = products.find((p) => p.id === item.productId)
      if (!product) throw new StockError('Uno de los productos ya no existe.')
      const variant = (product.variants ?? []).find((v) => v.id === item.variantId)
      if (!variant) throw new StockError(`La talla elegida de "${product.name}" ya no existe.`)
      const catalogPrice = effectivePrice(product) ?? product.price ?? item.soldPrice
      return {
        productId: product.id,
        variantId: variant.id!,
        variantLabel: [variant.size, variant.color].filter(Boolean).join(' · ') || 'Única',
        quantity: item.quantity,
        listPrice: catalogPrice,
        soldPrice: item.soldPrice,
      }
    })

    const stockChanges = await adjustStock(
      payload,
      req,
      resolvedItems.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
      -1,
    )

    const totals = calculateInStoreSale(
      resolvedItems.map((i) => ({ quantity: i.quantity, listPrice: i.listPrice, soldPrice: i.soldPrice })),
      input.extraDiscount ?? 0,
    )

    const branchId = input.branchId != null && Number.isInteger(Number(input.branchId)) && Number(input.branchId) > 0 ? Number(input.branchId) : undefined
    const code = saleNumber()
    const sale = await payload.create({
      collection: 'in-store-sales',
      data: {
        saleNumber: code,
        soldAt: new Date().toISOString(),
        status: 'completada',
        items: resolvedItems.map((item, idx) => ({
          product: item.productId,
          variant: item.variantLabel,
          variantId: item.variantId,
          quantity: totals.items[idx].quantity,
          listPrice: totals.items[idx].listPrice,
          soldPrice: totals.items[idx].soldPrice,
          lineDiscount: totals.items[idx].lineDiscount,
          lineTotal: totals.items[idx].lineTotal,
        })),
        extraDiscount: totals.extraDiscount,
        paymentMethod: input.paymentMethod,
        branch: branchId,
        customerName: input.customerName?.trim().slice(0, 120) || 'Consumidor final',
        notes: input.notes?.trim().slice(0, 500) || undefined,
        soldBy: user.id,
        stockDeducted: true,
      },
      req,
      overrideAccess: true,
      depth: 0,
    })

    for (const c of stockChanges) {
      const matched = resolvedItems.find((i) => i.productId === c.productId && i.variantId === c.variantId)
      await payload.create({
        collection: 'inventory-movements',
        data: {
          product: c.productId,
          variantLabel: c.variantLabel,
          variantId: c.variantId ?? undefined,
          type: 'venta-local',
          quantityDelta: c.quantityDelta,
          previousStock: c.previousStock,
          newStock: c.newStock,
          unitValue: matched?.soldPrice,
          reference: sale.saleNumber ?? code,
          branch: branchId,
          notes: input.notes?.trim().slice(0, 200) || 'Venta en local físico.',
          performedBy: user.id,
        },
        req,
        overrideAccess: true,
        depth: 0,
      })
    }

    if (transactionID) await payload.db.commitTransaction(transactionID)
    revalidateStore(CACHE_TAGS.products)
    revalidatePath('/admin/caja')
    revalidatePath('/admin')

    return {
      ok: true,
      message: `Venta ${sale.saleNumber} registrada (${totals.totalDiscount > 0 ? `descuento aplicado $${totals.totalDiscount.toFixed(2)}` : 'sin descuento'}).`,
      data: { saleNumber: sale.saleNumber ?? code, total: totals.total },
    }
  } catch (err) {
    if (transactionID) await payload.db.rollbackTransaction(transactionID)
    if (err instanceof StockError) return { ok: false, error: err.message }
    payload.logger.error({ err }, 'Error al registrar venta en local')
    return { ok: false, error: 'No pudimos registrar la venta. Intenta otra vez.' }
  }
}

/** Anula una venta en local y devuelve automáticamente el stock al inventario. */
export async function voidInStoreSale(saleId: number): Promise<ActionResult> {
  const ctx = await requireStaff()
  if (!ctx) return { ok: false, error: 'Tu sesión terminó. Vuelve a entrar al panel.' }
  const { payload, user } = ctx

  try {
    const existing = await payload.findByID({ collection: 'in-store-sales', id: saleId, depth: 0, user, overrideAccess: false })
    if (existing.status === 'anulada') return { ok: false, error: 'Esta venta ya estaba anulada.' }

    await payload.update({
      collection: 'in-store-sales',
      id: saleId,
      data: { status: 'anulada' },
      user,
      overrideAccess: false,
      depth: 0,
    })

    revalidateStore(CACHE_TAGS.products)
    revalidatePath('/admin/caja')
    revalidatePath('/admin')
    return { ok: true, message: `Venta ${existing.saleNumber} anulada y stock restaurado.` }
  } catch (err) {
    payload.logger.error({ err }, `Error al anular venta en local ${saleId}`)
    return { ok: false, error: 'No pudimos anular la venta.' }
  }
}

export type AdjustInventoryInput = {
  productId: number
  variantId: string
  type: 'ingreso' | 'ajuste' | 'merma'
  quantity: number
  branchId?: number | null
  unitValue?: number
  reference?: string
  notes?: string
}

/** Registra un ingreso, ajuste o merma de inventario con registro automático en Kardex. */
export async function adjustInventoryAction(input: AdjustInventoryInput): Promise<ActionResult> {
  const ctx = await requireStaff()
  if (!ctx) return { ok: false, error: 'Tu sesión terminó. Vuelve a entrar al panel.' }
  const { payload, user } = ctx

  const productId = Number(input.productId)
  const variantId = String(input.variantId ?? '').slice(0, 64)
  const qty = Math.floor(Number(input.quantity))
  if (!Number.isInteger(productId) || productId <= 0 || !variantId) {
    return { ok: false, error: 'Elige un producto y una talla.' }
  }
  if (!Number.isFinite(qty) || (input.type !== 'ajuste' && qty <= 0) || (input.type === 'ajuste' && qty < 0)) {
    return { ok: false, error: input.type === 'ajuste' ? 'El nuevo stock debe ser 0 o mayor.' : 'La cantidad debe ser mayor a 0.' }
  }

  const req = await createLocalReq({ user }, payload)
  const transactionID = await payload.db.beginTransaction()
  if (transactionID) req.transactionID = transactionID

  try {
    const product = await payload.findByID({ collection: 'products', id: productId, depth: 0, req, overrideAccess: true })
    const variants = (product.variants ?? []).map((v) => ({ ...v }))
    const variant = variants.find((v) => v.id === variantId)
    if (!variant) throw new StockError('La talla elegida no existe.')

    const previousStock = variant.stock ?? 0
    const newStock =
      input.type === 'ingreso'
        ? previousStock + qty
        : input.type === 'merma'
          ? previousStock - qty
          : qty

    if (newStock < 0) {
      throw new StockError(`No puedes descontar ${qty} unidad(es): solo hay ${previousStock} en stock.`)
    }
    const delta = newStock - previousStock
    if (delta === 0) {
      throw new StockError('El stock no cambió.')
    }

    variant.stock = newStock
    await payload.update({
      collection: 'products',
      id: productId,
      data: { variants },
      req,
      overrideAccess: true,
      depth: 0,
    })

    const label = [variant.size, variant.color].filter(Boolean).join(' · ') || 'Única'
    const unitValue = input.unitValue != null && Number.isFinite(Number(input.unitValue)) && Number(input.unitValue) >= 0 ? Number(input.unitValue) : undefined

    const branchId = input.branchId != null && Number.isInteger(Number(input.branchId)) && Number(input.branchId) > 0 ? Number(input.branchId) : undefined
    await payload.create({
      collection: 'inventory-movements',
      data: {
        product: productId,
        variantLabel: label,
        variantId,
        type: input.type,
        quantityDelta: delta,
        previousStock,
        newStock,
        unitValue,
        reference: input.reference?.trim().slice(0, 80) || undefined,
        branch: branchId,
        notes: input.notes?.trim().slice(0, 400) || undefined,
        performedBy: user.id,
      },
      req,
      overrideAccess: true,
      depth: 0,
    })

    if (transactionID) await payload.db.commitTransaction(transactionID)
    revalidateStore(CACHE_TAGS.products)
    revalidatePath('/admin/caja')
    revalidatePath('/admin')
    return { ok: true, message: `Stock actualizado (${previousStock} → ${newStock}) y registrado en Kardex.` }
  } catch (err) {
    if (transactionID) await payload.db.rollbackTransaction(transactionID)
    if (err instanceof StockError) return { ok: false, error: err.message }
    payload.logger.error({ err }, 'Error al ajustar inventario')
    return { ok: false, error: 'No pudimos actualizar el stock.' }
  }
}

export type RecordCashflowInput = {
  type: 'ingreso' | 'egreso'
  category: CashflowCategory
  amount: number
  paymentMethod: InStorePaymentMethod
  branchId?: number | null
  description: string
  reference?: string
}

/** Registra un ingreso o egreso manual en el flujo de caja interno. */
export async function recordCashflowEntry(input: RecordCashflowInput): Promise<ActionResult> {
  const ctx = await requireStaff()
  if (!ctx) return { ok: false, error: 'Tu sesión terminó. Vuelve a entrar al panel.' }
  const { payload, user } = ctx

  const amount = Math.round(Number(input.amount) * 100) / 100
  const description = input.description?.trim().slice(0, 200) ?? ''
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: 'Escribe un monto mayor a 0.' }
  if (description.length < 3) return { ok: false, error: 'Describe brevemente el movimiento.' }
  if (!VALID_PAYMENTS.has(input.paymentMethod)) return { ok: false, error: 'Método de pago inválido.' }
  if (!VALID_CATEGORIES.has(input.category)) return { ok: false, error: 'Categoría inválida.' }

  try {
    const branchId = input.branchId != null && Number.isInteger(Number(input.branchId)) && Number(input.branchId) > 0 ? Number(input.branchId) : undefined
    await payload.create({
      collection: 'cashflow-entries',
      data: {
        entryDate: new Date().toISOString(),
        type: input.type === 'ingreso' ? 'ingreso' : 'egreso',
        category: input.category,
        amount,
        paymentMethod: input.paymentMethod,
        branch: branchId,
        description,
        reference: input.reference?.trim().slice(0, 80) || undefined,
        recordedBy: user.id,
      },
      user,
      overrideAccess: false,
      depth: 0,
    })
    revalidatePath('/admin/caja')
    revalidatePath('/admin')
    return { ok: true, message: `${input.type === 'ingreso' ? 'Ingreso' : 'Egreso'} de $${amount.toFixed(2)} registrado.` }
  } catch (err) {
    payload.logger.error({ err }, 'Error al registrar movimiento de caja')
    return { ok: false, error: 'No pudimos guardar el movimiento de caja.' }
  }
}
