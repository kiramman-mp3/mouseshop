import type { CollectionConfig } from 'payload'

import { isOwner, isStaff, neverField } from '../access/roles'
import { saleNumber } from '../lib/codes'
import { calculateInStoreSale, IN_STORE_PAYMENTS } from '../lib/pos'
import { CACHE_TAGS, revalidateStore } from '../lib/store/cache'
import { adjustStock } from '../lib/stock'

/**
 * Ventas realizadas directamente en el local físico.
 * Colección estrictamente interna (solo dueño y vendedores): nunca visible al público.
 */
export const InStoreSales: CollectionConfig = {
  slug: 'in-store-sales',
  labels: { singular: 'Venta en local', plural: 'Ventas en local' },
  admin: {
    useAsTitle: 'saleNumber',
    defaultColumns: ['saleNumber', 'soldAt', 'customerName', 'listSubtotal', 'totalDiscount', 'total', 'paymentMethod', 'status'],
    group: 'Caja e inventario',
    description: 'Registro privado de ventas en tienda física, descuentos otorgados en mostrador y flujo de caja.',
  },
  access: {
    read: isStaff,
    create: isStaff,
    update: isStaff,
    delete: isOwner,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        if (operation === 'create') {
          if (!data.saleNumber) data.saleNumber = saleNumber()
          if (!data.soldAt) data.soldAt = new Date().toISOString()
          if (!data.soldBy && req.user) data.soldBy = req.user.id
        }

        const rawItems = Array.isArray(data.items) ? data.items : []
        const totals = calculateInStoreSale(
          rawItems.map((i: { quantity?: number; listPrice?: number; soldPrice?: number }) => ({
            quantity: i.quantity ?? 1,
            listPrice: i.listPrice ?? i.soldPrice ?? 0,
            soldPrice: i.soldPrice ?? i.listPrice ?? 0,
          })),
          data.extraDiscount ?? 0,
        )

        data.items = rawItems.map((item: Record<string, unknown>, idx: number) => ({
          ...item,
          quantity: totals.items[idx].quantity,
          listPrice: totals.items[idx].listPrice,
          soldPrice: totals.items[idx].soldPrice,
          lineDiscount: totals.items[idx].lineDiscount,
          lineTotal: totals.items[idx].lineTotal,
        }))
        data.listSubtotal = totals.listSubtotal
        data.extraDiscount = totals.extraDiscount
        data.totalDiscount = totals.totalDiscount
        data.total = totals.total

        // Si se anula una venta que ya descontó stock, se devuelve automáticamente y se registra en Kardex.
        if (
          operation === 'update' &&
          data.status === 'anulada' &&
          originalDoc?.status !== 'anulada' &&
          originalDoc?.stockDeducted
        ) {
          const lines = (originalDoc.items ?? [])
            .filter((i: { product?: number | { id: number }; variantId?: string | null }) => Boolean(i.product && i.variantId))
            .map((i: { product: number | { id: number }; variantId?: string | null; quantity: number }) => ({
              productId: typeof i.product === 'object' ? i.product.id : i.product,
              variantId: i.variantId,
              quantity: i.quantity,
            }))
          if (lines.length) {
            const changes = await adjustStock(req.payload, req, lines, 1)
            for (const c of changes) {
              await req.payload.create({
                collection: 'inventory-movements',
                data: {
                  product: c.productId,
                  variantLabel: c.variantLabel,
                  variantId: c.variantId ?? undefined,
                  type: 'anulacion-local',
                  quantityDelta: c.quantityDelta,
                  previousStock: c.previousStock,
                  newStock: c.newStock,
                  reference: originalDoc.saleNumber ?? undefined,
                  notes: 'Stock restaurado al anular venta en local.',
                  performedBy: req.user?.id,
                },
                req,
                overrideAccess: true,
                depth: 0,
              })
            }
            revalidateStore(CACHE_TAGS.products)
          }
          data.stockDeducted = false
        }

        return data
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'saleNumber', label: 'N.º de venta', type: 'text', unique: true, index: true, access: { update: neverField }, admin: { readOnly: true } },
        { name: 'soldAt', label: 'Fecha y hora', type: 'date', required: true, index: true, admin: { date: { pickerAppearance: 'dayAndTime' } } },
        {
          name: 'status',
          label: 'Estado',
          type: 'select',
          required: true,
          defaultValue: 'completada',
          index: true,
          options: [
            { label: 'Completada', value: 'completada' },
            { label: 'Anulada', value: 'anulada' },
          ],
        },
      ],
    },
    {
      name: 'items',
      label: 'Productos vendidos',
      type: 'array',
      minRows: 1,
      required: true,
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'product', label: 'Producto', type: 'relationship', relationTo: 'products', required: true },
            { name: 'variant', label: 'Talla / color', type: 'text' },
            { name: 'variantId', type: 'text', admin: { hidden: true } },
            { name: 'quantity', label: 'Cantidad', type: 'number', required: true, min: 1, defaultValue: 1 },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'listPrice', label: 'Precio catálogo (USD)', type: 'number', required: true, min: 0 },
            { name: 'soldPrice', label: 'Precio cobrado (USD)', type: 'number', required: true, min: 0 },
            { name: 'lineDiscount', label: 'Descuento ítem', type: 'number', admin: { readOnly: true } },
            { name: 'lineTotal', label: 'Total ítem', type: 'number', admin: { readOnly: true } },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'listSubtotal', label: 'Subtotal catálogo', type: 'number', access: { update: neverField }, admin: { readOnly: true } },
        { name: 'extraDiscount', label: 'Descuento adicional (USD)', type: 'number', min: 0, defaultValue: 0 },
        { name: 'totalDiscount', label: 'Descuento total otorgado', type: 'number', access: { update: neverField }, admin: { readOnly: true } },
        { name: 'total', label: 'Valor real cobrado (USD)', type: 'number', access: { update: neverField }, admin: { readOnly: true } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'paymentMethod',
          label: 'Método de pago',
          type: 'select',
          required: true,
          defaultValue: 'efectivo',
          options: IN_STORE_PAYMENTS.map((p) => ({ label: p.label, value: p.value })),
        },
        { name: 'customerName', label: 'Cliente (opcional)', type: 'text', defaultValue: 'Consumidor final' },
        { name: 'branch', label: 'Sucursal', type: 'relationship', relationTo: 'branches', index: true },
        { name: 'soldBy', label: 'Registrado por', type: 'relationship', relationTo: 'users', admin: { readOnly: true } },
      ],
    },
    { name: 'notes', label: 'Notas internas (motivo de descuento, observaciones)', type: 'textarea' },
    {
      name: 'stockDeducted',
      label: 'Stock descontado',
      type: 'checkbox',
      defaultValue: false,
      access: { update: neverField },
      admin: { position: 'sidebar', readOnly: true },
    },
  ],
}
