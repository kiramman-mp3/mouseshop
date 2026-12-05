import type { CollectionConfig } from 'payload'

import { isOwner, isStaff } from '../access/roles'

export const Coupons: CollectionConfig = {
  slug: 'coupons',
  labels: { singular: 'Cupón', plural: 'Cupones' },
  admin: { useAsTitle: 'code', defaultColumns: ['code', 'type', 'value', 'active', 'validUntil'], group: 'Ventas' },
  access: { read: isStaff, create: isOwner, update: isOwner, delete: isOwner },
  fields: [
    {
      name: 'code',
      label: 'Código',
      type: 'text',
      required: true,
      unique: true,
      hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value)] },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          label: 'Tipo',
          type: 'select',
          required: true,
          defaultValue: 'porcentaje',
          options: [
            { label: 'Porcentaje (%)', value: 'porcentaje' },
            { label: 'Monto fijo (USD)', value: 'monto' },
          ],
        },
        {
          name: 'value',
          label: 'Valor',
          type: 'number',
          required: true,
          min: 0,
          validate: (value: number | null | undefined, { siblingData }: { siblingData: { type?: string } }) =>
            siblingData.type === 'porcentaje' && (value ?? 0) > 100 ? 'Un porcentaje no puede pasar de 100.' : true,
        },
        { name: 'minPurchase', label: 'Compra mínima (USD)', type: 'number', min: 0 },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'validFrom', label: 'Desde', type: 'date' },
        { name: 'validUntil', label: 'Hasta', type: 'date' },
      ],
    },
    {
      name: 'excludedCategories',
      label: 'No aplica en',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      admin: { description: 'Por ejemplo, Tecnología (como en Black Friday).' },
    },
    { name: 'active', label: 'Activo', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
  ],
}
