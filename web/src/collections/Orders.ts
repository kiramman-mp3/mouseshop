import type { CollectionConfig } from 'payload'

import { isOwner, isStaff, isStaffField, neverField } from '../access/roles'
import { orderNumber } from '../lib/codes'
import { provinciaOptions } from '../lib/ecuador'
import { notifyOrderChange } from '../lib/notify'
import { adjustStock } from '../lib/stock'

export const ORDER_STATUSES = [
  { label: 'Pendiente de pago', value: 'pendiente' },
  { label: 'Pago por confirmar', value: 'por-confirmar' },
  { label: 'Pagado', value: 'pagado' },
  { label: 'Preparando', value: 'preparando' },
  { label: 'Enviado', value: 'enviado' },
  { label: 'Entregado', value: 'entregado' },
  { label: 'Cancelado', value: 'cancelado' },
] as const

export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: { singular: 'Pedido', plural: 'Pedidos' },
  admin: {
    useAsTitle: 'orderNumber',
    defaultColumns: ['orderNumber', 'customer', 'total', 'paymentMethod', 'status', 'createdAt'],
    group: 'Ventas',
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isOwner },
  hooks: {
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        if (operation === 'create' && !data.orderNumber) data.orderNumber = orderNumber()

        // Al cancelar un pedido que tenía stock reservado, se devuelve el stock de los ítems en inventario (no los de bajo pedido).
        if (operation === 'update' && data.status === 'cancelado' && originalDoc?.status !== 'cancelado' && originalDoc?.stockReserved) {
          const lines = (originalDoc.items ?? [])
            .filter((i: { madeToOrder?: boolean | null; variantId?: string | null }) => !i.madeToOrder && Boolean(i.variantId))
            .map((i: { product: number | { id: number }; variantId?: string; quantity: number }) => ({
              productId: typeof i.product === 'object' ? i.product.id : i.product,
              variantId: i.variantId,
              quantity: i.quantity,
            }))
          const changes = lines.length ? await adjustStock(req.payload, req, lines, 1) : []
          for (const c of changes) {
            await req.payload.create({
              collection: 'inventory-movements',
              data: {
                product: c.productId,
                variantLabel: c.variantLabel,
                variantId: c.variantId ?? undefined,
                type: 'cancelacion-web',
                quantityDelta: c.quantityDelta,
                previousStock: c.previousStock,
                newStock: c.newStock,
                reference: originalDoc.orderNumber ?? undefined,
                notes: 'Stock restaurado al cancelar pedido web.',
                performedBy: req.user?.id,
              },
              req,
              overrideAccess: true,
              depth: 0,
            })
          }
          data.stockReserved = false
        }

        const subtotal = (data.items ?? []).reduce(
          (sum: number, i: { quantity?: number; unitPrice?: number }) => sum + (i.quantity ?? 0) * (i.unitPrice ?? 0),
          0,
        )
        data.subtotal = Math.round(subtotal * 100) / 100
        data.total = Math.max(0, Math.round((data.subtotal + (data.shippingCost ?? 0) - (data.discount ?? 0)) * 100) / 100)
        return data
      },
    ],
    afterChange: [notifyOrderChange],
  },
  fields: [
    { name: 'orderNumber', label: 'N.º de pedido', type: 'text', unique: true, index: true, access: { update: neverField }, admin: { readOnly: true } },
    { name: 'customer', label: 'Cliente', type: 'relationship', relationTo: 'customers', required: true },
    {
      name: 'items',
      label: 'Productos',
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
            { name: 'unitPrice', label: 'Precio unitario', type: 'number', required: true, min: 0 },
            { name: 'madeToOrder', label: 'Bajo pedido', type: 'checkbox', defaultValue: false, admin: { readOnly: true } },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'subtotal', label: 'Subtotal', type: 'number', access: { update: neverField }, admin: { readOnly: true } },
        { name: 'shippingCost', label: 'Envío', type: 'number', min: 0, defaultValue: 0 },
        { name: 'discount', label: 'Descuento', type: 'number', min: 0, defaultValue: 0 },
        { name: 'total', label: 'Total', type: 'number', access: { update: neverField }, admin: { readOnly: true } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'coupon', label: 'Cupón', type: 'relationship', relationTo: 'coupons' },
        { name: 'couponCode', label: 'Código usado', type: 'text', access: { update: neverField }, admin: { readOnly: true } },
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
          options: [
            { label: 'Contra entrega', value: 'contra-entrega' },
            { label: 'DeUna!', value: 'deuna' },
            { label: 'Transferencia', value: 'transferencia' },
            { label: 'Efectivo en el local', value: 'local' },
            { label: 'Tarjeta (pasarela)', value: 'tarjeta' },
          ],
        },
        { name: 'paymentProof', label: 'Comprobante', type: 'upload', relationTo: 'payment-proofs' },
      ],
    },
    {
      name: 'card',
      label: 'Pago con tarjeta (PayPhone)',
      type: 'group',
      admin: {
        condition: (data) => data?.paymentMethod === 'tarjeta',
        description: 'Lo llena la web al confirmar el pago con PayPhone. Para devolver un pago, usa PayPhone Business.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'transactionId', label: 'N.º de transacción', type: 'text', access: { update: neverField }, admin: { readOnly: true } },
            { name: 'authorizationCode', label: 'Autorización', type: 'text', access: { update: neverField }, admin: { readOnly: true } },
            { name: 'brand', label: 'Tarjeta', type: 'text', access: { update: neverField }, admin: { readOnly: true } },
            { name: 'lastDigits', label: 'Últimos 4', type: 'text', access: { update: neverField }, admin: { readOnly: true } },
          ],
        },
        {
          name: 'clientTransactionId',
          label: 'Id del último intento de pago',
          type: 'text',
          index: true,
          access: { update: neverField },
          admin: { readOnly: true },
        },
        { name: 'paidAt', label: 'Pagado el', type: 'date', access: { update: neverField }, admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
      ],
    },
    {
      name: 'deunaPay',
      label: 'Cobro con DeUna! (API)',
      type: 'group',
      admin: {
        condition: (data) => data?.paymentMethod === 'deuna' && Boolean(data?.deunaPay?.transactionId),
        description: 'Lo llena la web cuando el cliente paga desde el botón de DeUna!. Las devoluciones se hacen en DeUna Negocios.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'transactionId', label: 'Id de DeUna', type: 'text', index: true, access: { update: neverField }, admin: { readOnly: true } },
            { name: 'reference', label: 'Referencia', type: 'text', index: true, access: { update: neverField }, admin: { readOnly: true } },
            { name: 'transferNumber', label: 'N.º de transferencia', type: 'text', access: { update: neverField }, admin: { readOnly: true } },
          ],
        },
        { name: 'deeplink', label: 'Enlace de pago', type: 'text', access: { update: neverField }, admin: { readOnly: true } },
        { name: 'qr', type: 'textarea', access: { update: neverField }, admin: { hidden: true } },
        { name: 'numericCode', label: 'Código numérico', type: 'text', access: { update: neverField }, admin: { readOnly: true } },
        {
          type: 'row',
          fields: [
            { name: 'expiresAt', label: 'Vence', type: 'date', access: { update: neverField }, admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
            { name: 'paidAt', label: 'Pagado el', type: 'date', access: { update: neverField }, admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
          ],
        },
      ],
    },
    {
      name: 'shipping',
      label: 'Entrega',
      type: 'group',
      fields: [
        {
          name: 'method',
          label: 'Forma de entrega',
          type: 'select',
          required: true,
          defaultValue: 'servientrega',
          options: [
            { label: 'Servientrega', value: 'servientrega' },
            { label: 'Retiro en el local (Quero)', value: 'retiro' },
          ],
        },
        {
          type: 'row',
          admin: { condition: (_, siblingData) => siblingData?.method === 'servientrega' },
          fields: [
            { name: 'province', label: 'Provincia', type: 'select', options: provinciaOptions },
            { name: 'city', label: 'Ciudad', type: 'text' },
            { name: 'trackingNumber', label: 'Guía de Servientrega', type: 'text' },
          ],
        },
        {
          name: 'address',
          label: 'Dirección de entrega',
          type: 'textarea',
          admin: { condition: (_, siblingData) => siblingData?.method === 'servientrega' },
        },
      ],
    },
    {
      name: 'notifyWhatsApp',
      label: 'Avisar al cliente',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '/components/admin/NotifyWhatsApp#NotifyWhatsApp' } },
    },
    {
      name: 'status',
      label: 'Estado',
      type: 'select',
      required: true,
      defaultValue: 'pendiente',
      index: true,
      options: [...ORDER_STATUSES],
      admin: { position: 'sidebar' },
    },
    { name: 'notes', label: 'Notas', type: 'textarea', admin: { position: 'sidebar' } },
    {
      name: 'stockReserved',
      label: 'Stock reservado',
      type: 'checkbox',
      defaultValue: false,
      access: { update: neverField },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Se marca al comprar en la web. Si cancelas el pedido, el stock vuelve solo.',
      },
    },
    {
      name: 'accessToken',
      type: 'text',
      index: true,
      access: { read: isStaffField, update: neverField },
      admin: { hidden: true },
    },
  ],
}
