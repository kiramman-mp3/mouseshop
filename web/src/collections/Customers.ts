import type { CollectionConfig } from 'payload'

import { isOwner, isStaff } from '../access/roles'
import { provinciaOptions } from '../lib/ecuador'

export const Customers: CollectionConfig = {
  slug: 'customers',
  labels: { singular: 'Cliente', plural: 'Clientes' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'city', 'province'],
    group: 'Ventas',
    listSearchableFields: ['name', 'phone', 'email', 'idNumber'],
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isOwner },
  fields: [
    { name: 'name', label: 'Nombre completo', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        { name: 'phone', label: 'WhatsApp / teléfono', type: 'text', required: true, index: true },
        { name: 'email', label: 'Correo', type: 'email' },
        { name: 'idNumber', label: 'Cédula o RUC', type: 'text', admin: { description: 'Para la factura.' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'province', label: 'Provincia', type: 'select', options: provinciaOptions },
        { name: 'city', label: 'Ciudad', type: 'text' },
      ],
    },
    { name: 'address', label: 'Dirección', type: 'textarea' },
    { name: 'notes', label: 'Notas internas', type: 'textarea' },
  ],
}
