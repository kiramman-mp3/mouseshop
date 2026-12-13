import type { CollectionConfig } from 'payload'

import { isOwner, isStaff } from '../access/roles'
import { CASHFLOW_CATEGORIES, IN_STORE_PAYMENTS } from '../lib/pos'

/**
 * Movimientos manuales de flujo de caja (egresos/gastos del local e ingresos manuales).
 * Estrictamente privado para el personal del negocio.
 */
export const CashflowEntries: CollectionConfig = {
  slug: 'cashflow-entries',
  labels: { singular: 'Movimiento de caja', plural: 'Flujo de caja' },
  admin: {
    useAsTitle: 'description',
    defaultColumns: ['entryDate', 'type', 'category', 'description', 'paymentMethod', 'amount'],
    group: 'Caja e inventario',
    description: 'Ingresos y egresos manuales de caja (gastos del local, reposiciones, fletes y retiros).',
  },
  access: {
    read: isStaff,
    create: isStaff,
    update: isOwner,
    delete: isOwner,
  },
  hooks: {
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create') {
          if (!data.entryDate) data.entryDate = new Date().toISOString()
          if (!data.recordedBy && req.user) data.recordedBy = req.user.id
        }
        return data
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'entryDate', label: 'Fecha y hora', type: 'date', required: true, index: true, admin: { date: { pickerAppearance: 'dayAndTime' } } },
        {
          name: 'type',
          label: 'Tipo',
          type: 'select',
          required: true,
          defaultValue: 'egreso',
          index: true,
          options: [
            { label: 'Ingreso (entra dinero)', value: 'ingreso' },
            { label: 'Egreso / gasto (sale dinero)', value: 'egreso' },
          ],
        },
        {
          name: 'category',
          label: 'Categoría',
          type: 'select',
          required: true,
          defaultValue: 'gasto-local',
          options: CASHFLOW_CATEGORIES.map((c) => ({ label: c.label, value: c.value })),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'amount', label: 'Monto (USD)', type: 'number', required: true, min: 0.01 },
        {
          name: 'paymentMethod',
          label: 'Medio',
          type: 'select',
          required: true,
          defaultValue: 'efectivo',
          options: IN_STORE_PAYMENTS.map((p) => ({ label: p.label, value: p.value })),
        },
        { name: 'reference', label: 'Referencia / comprobante', type: 'text' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'description', label: 'Descripción', type: 'text', required: true },
        { name: 'branch', label: 'Sucursal', type: 'relationship', relationTo: 'branches', index: true },
      ],
    },
    { name: 'recordedBy', label: 'Registrado por', type: 'relationship', relationTo: 'users', admin: { readOnly: true } },
  ],
}
