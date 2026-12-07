import type { CollectionConfig } from 'payload'

import { isOwner, isStaff, neverField } from '../access/roles'
import { miamiTrackingCode } from '../lib/codes'
import { calculateMiamiQuote } from '../lib/miamiQuote'
import { notifyMiamiChange } from '../lib/notify'

export const MIAMI_STATUSES = [
  { label: 'Solicitado', value: 'solicitado' },
  { label: 'Cotizado', value: 'cotizado' },
  { label: 'Aceptado', value: 'aceptado' },
  { label: 'Anticipo pagado', value: 'anticipo-pagado' },
  { label: 'Comprado en EE. UU.', value: 'comprado' },
  { label: 'En tránsito', value: 'en-transito' },
  { label: 'En Ecuador', value: 'en-ecuador' },
  { label: 'Listo para entrega', value: 'listo' },
  { label: 'Entregado', value: 'entregado' },
  { label: 'Rechazado', value: 'rechazado' },
  { label: 'Cancelado', value: 'cancelado' },
] as const

const money = (name: string, label: string) => ({
  name,
  label,
  type: 'number' as const,
  access: { update: neverField },
  admin: { readOnly: true },
})

export const MiamiRequests: CollectionConfig = {
  slug: 'miami-requests',
  labels: { singular: 'Pedido desde Miami', plural: 'Pedidos desde Miami' },
  admin: {
    useAsTitle: 'trackingCode',
    defaultColumns: ['trackingCode', 'customerName', 'productDescription', 'status', 'createdAt'],
    group: 'Ventas',
    listSearchableFields: ['trackingCode', 'customerName', 'phone'],
  },
  // La solicitud pública (formulario) llega en la Fase 6, por un endpoint propio con validación.
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isOwner },
  hooks: {
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        if (operation === 'create' && !data.trackingCode) data.trackingCode = miamiTrackingCode()

        // Recalcula la cotización si hay precio y peso cargados.
        const q = data.quote
        if (q?.usPrice != null && q?.weightLb != null) {
          const settings = await req.payload.findGlobal({ slug: 'settings', req, overrideAccess: true })
          const d = settings?.miami ?? {}
          const result = calculateMiamiQuote({
            usPrice: q.usPrice,
            quantity: data.quantity ?? 1,
            usTaxPct: q.usTaxPct ?? d.usTaxPct ?? 0,
            shippingToMiami: q.shippingToMiami ?? 0,
            weightLb: q.weightLb,
            courierRatePerLb: q.courierRatePerLb ?? d.courierRatePerLb ?? 0,
            importTaxPct: q.importTaxPct ?? d.importTaxPct ?? 0,
            marginPct: q.marginPct ?? d.marginPct ?? 0,
            minMargin: d.minMargin ?? 0,
            depositPct: q.depositPct ?? d.depositPct ?? 0,
          })
          data.quote = { ...q, ...result }
        }

        // Guarda cada cambio de estado en el historial.
        if (operation === 'create' || data.status !== originalDoc?.status) {
          data.statusHistory = [
            ...(data.statusHistory ?? originalDoc?.statusHistory ?? []),
            { status: data.status, changedAt: new Date().toISOString(), by: req.user?.email ?? 'cliente' },
          ]
        }
        return data
      },
    ],
    afterChange: [notifyMiamiChange],
  },
  fields: [
    { name: 'trackingCode', label: 'Código de seguimiento', type: 'text', unique: true, index: true, access: { update: neverField }, admin: { readOnly: true } },
    {
      type: 'collapsible',
      label: 'Cliente',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'customerName', label: 'Nombre', type: 'text', required: true },
            { name: 'phone', label: 'WhatsApp', type: 'text', required: true, index: true },
            { name: 'email', label: 'Correo', type: 'email' },
            { name: 'city', label: 'Ciudad', type: 'text' },
          ],
        },
        { name: 'customer', label: 'Cliente registrado', type: 'relationship', relationTo: 'customers' },
      ],
    },
    {
      type: 'collapsible',
      label: 'Producto solicitado',
      fields: [
        { name: 'productUrl', label: 'Enlace del producto', type: 'text' },
        { name: 'productDescription', label: 'Descripción', type: 'textarea', required: true },
        { name: 'productPhoto', label: 'Foto de referencia', type: 'upload', relationTo: 'payment-proofs' },
        {
          type: 'row',
          fields: [
            { name: 'store', label: 'Tienda', type: 'text', admin: { placeholder: 'Amazon, Nike…' } },
            { name: 'size', label: 'Talla', type: 'text' },
            { name: 'color', label: 'Color', type: 'text' },
            { name: 'quantity', label: 'Cantidad', type: 'number', min: 1, defaultValue: 1, required: true },
          ],
        },
        { name: 'customerNotes', label: 'Notas del cliente', type: 'textarea' },
      ],
    },
    {
      name: 'quote',
      label: 'Cotización',
      type: 'group',
      admin: {
        description:
          'Carga precio y peso; lo demás toma los valores de Configuración si lo dejas vacío. Los totales se calculan al guardar.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'usPrice', label: 'Precio en EE. UU. (unidad)', type: 'number', min: 0 },
            { name: 'usTaxPct', label: 'Impuesto EE. UU. (%)', type: 'number', min: 0 },
            { name: 'shippingToMiami', label: 'Envío a Miami', type: 'number', min: 0 },
            { name: 'weightLb', label: 'Peso (lb)', type: 'number', min: 0 },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'courierRatePerLb', label: 'Flete por lb', type: 'number', min: 0 },
            { name: 'importTaxPct', label: 'Impuestos importación (%)', type: 'number', min: 0 },
            { name: 'marginPct', label: 'Margen (%)', type: 'number', min: 0 },
            { name: 'depositPct', label: 'Anticipo (%)', type: 'number', min: 0, max: 100 },
          ],
        },
        {
          type: 'row',
          fields: [
            money('productCost', 'Productos'),
            money('usTax', 'Impuesto EE. UU.'),
            money('freight', 'Flete'),
            money('importTax', 'Impuestos importación'),
          ],
        },
        {
          type: 'row',
          fields: [
            money('cost', 'Costo'),
            money('margin', 'Margen'),
            money('total', 'TOTAL'),
            money('deposit', 'Anticipo'),
            money('balance', 'Saldo'),
          ],
        },
        { name: 'validUntil', label: 'Cotización válida hasta', type: 'date' },
      ],
    },
    {
      name: 'payments',
      label: 'Pagos',
      type: 'array',
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'concept',
              label: 'Concepto',
              type: 'select',
              required: true,
              options: [
                { label: 'Anticipo', value: 'anticipo' },
                { label: 'Saldo', value: 'saldo' },
              ],
            },
            { name: 'amount', label: 'Monto', type: 'number', required: true, min: 0 },
            { name: 'proof', label: 'Comprobante', type: 'upload', relationTo: 'payment-proofs' },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Compra y envío',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'usOrderNumber', label: 'N.º de orden en la tienda', type: 'text' },
            { name: 'courierTracking', label: 'Guía del courier', type: 'text' },
            { name: 'servientregaTracking', label: 'Guía de Servientrega', type: 'text' },
          ],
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
      defaultValue: 'solicitado',
      index: true,
      options: [...MIAMI_STATUSES],
      admin: { position: 'sidebar' },
    },
    { name: 'statusReason', label: 'Motivo (si se rechaza o cancela)', type: 'text', admin: { position: 'sidebar' } },
    {
      name: 'statusHistory',
      label: 'Historial',
      type: 'array',
      access: { update: neverField },
      admin: { position: 'sidebar', readOnly: true, initCollapsed: true },
      fields: [
        { name: 'status', type: 'text' },
        { name: 'changedAt', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
        { name: 'by', type: 'text' },
      ],
    },
  ],
}
