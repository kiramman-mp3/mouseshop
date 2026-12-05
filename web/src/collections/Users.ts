import type { CollectionConfig } from 'payload'

import { isOwner, isOwnerField, isStaff } from '../access/roles'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Usuario', plural: 'Usuarios' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['name', 'email', 'role'],
    group: 'Administración',
  },
  auth: true,
  access: {
    read: isStaff,
    create: isOwner,
    update: ({ req, id }) => req.user?.role === 'dueno' || req.user?.id === id,
    delete: isOwner,
    admin: isStaff,
  },
  fields: [
    { name: 'name', label: 'Nombre', type: 'text', required: true },
    {
      name: 'role',
      label: 'Rol',
      type: 'select',
      required: true,
      defaultValue: 'vendedor',
      saveToJWT: true,
      access: { update: isOwnerField },
      options: [
        { label: 'Dueño (todo)', value: 'dueno' },
        { label: 'Vendedor (pedidos y stock)', value: 'vendedor' },
      ],
    },
  ],
}
