import type { CollectionConfig } from 'payload'

import { isOwner, isStaff } from '../access/roles'
import { MOVEMENT_TYPES } from '../lib/pos'

/**
 * Kardex / historial inmutable de movimientos de inventario.
 * Solo accesible para el personal del negocio (dueño y vendedores).
 */
export const InventoryMovements: CollectionConfig = {
  slug: 'inventory-movements',
  labels: { singular: 'Movimiento de inventario', plural: 'Movimientos de inventario' },
  admin: {
    useAsTitle: 'reference',
    defaultColumns: ['createdAt', 'product', 'variantLabel', 'type', 'quantityDelta', 'previousStock', 'newStock', 'reference'],
    group: 'Caja e inventario',
    description: 'Historial interno de entradas, salidas, ventas en local, ventas web y ajustes de stock.',
  },
  access: {
    read: isStaff,
    create: isStaff,
    update: () => false,
    delete: isOwner,
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'product', label: 'Producto', type: 'relationship', relationTo: 'products', required: true, index: true },
        { name: 'variantLabel', label: 'Talla / variante', type: 'text' },
        { name: 'variantId', type: 'text', admin: { hidden: true } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          label: 'Tipo de movimiento',
          type: 'select',
          required: true,
          index: true,
          options: MOVEMENT_TYPES.map((t) => ({ label: t.label, value: t.value })),
        },
        { name: 'quantityDelta', label: 'Cambio (+/-)', type: 'number', required: true },
        { name: 'previousStock', label: 'Stock anterior', type: 'number', required: true },
        { name: 'newStock', label: 'Stock nuevo', type: 'number', required: true },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'unitValue', label: 'Valor unitario (USD)', type: 'number', min: 0 },
        { name: 'reference', label: 'Referencia', type: 'text', index: true },
        { name: 'branch', label: 'Sucursal', type: 'relationship', relationTo: 'branches', index: true },
        { name: 'performedBy', label: 'Usuario', type: 'relationship', relationTo: 'users' },
      ],
    },
    { name: 'notes', label: 'Notas internas', type: 'textarea' },
  ],
}
