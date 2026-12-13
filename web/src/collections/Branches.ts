import type { CollectionConfig } from 'payload'

import { anyone, isOwner } from '../access/roles'
import { slugField } from '../fields/slug'
import { provinciaOptions } from '../lib/ecuador'
import { CACHE_TAGS, revalidateStore } from '../lib/store/cache'

/**
 * Sucursales / locales físicos de Mouse Shop (Quero Matriz y futuras sucursales).
 * Lectura pública para mostrar disponibilidad en tienda; administración exclusiva del dueño.
 */
export const Branches: CollectionConfig = {
  slug: 'branches',
  labels: { singular: 'Sucursal', plural: 'Sucursales' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'city', 'province', 'isPrimary', 'active', 'order'],
    group: 'Administración',
    description: 'Locales físicos de la tienda. Se usan para mostrar en qué sucursal está disponible cada producto y separar caja e inventario.',
  },
  access: {
    read: anyone,
    create: isOwner,
    update: isOwner,
    delete: isOwner,
  },
  hooks: {
    afterChange: [
      () => {
        revalidateStore(CACHE_TAGS.settings)
        revalidateStore(CACHE_TAGS.products)
      },
    ],
    afterDelete: [
      () => {
        revalidateStore(CACHE_TAGS.settings)
        revalidateStore(CACHE_TAGS.products)
      },
    ],
  },
  fields: [
    { name: 'name', label: 'Nombre del local', type: 'text', required: true, unique: true, admin: { placeholder: 'Quero, Ambato, Pelileo…' } },
    slugField(),
    {
      type: 'row',
      fields: [
        { name: 'city', label: 'Ciudad / Cantón', type: 'text', required: true, admin: { placeholder: 'Quero' } },
        { name: 'province', label: 'Provincia', type: 'select', required: true, defaultValue: 'Tungurahua', options: provinciaOptions },
      ],
    },
    { name: 'address', label: 'Dirección', type: 'text', admin: { placeholder: 'Av. Eloy Alfaro y Montalvo…' } },
    {
      type: 'row',
      fields: [
        { name: 'phone', label: 'WhatsApp / teléfono', type: 'text', admin: { placeholder: '0996440430' } },
        { name: 'hours', label: 'Horario de atención', type: 'text', admin: { placeholder: 'Lunes a sábado, 9:00 a 19:00' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'isPrimary', label: 'Sucursal matriz', type: 'checkbox', defaultValue: false },
        { name: 'active', label: 'Activa (visible en la web)', type: 'checkbox', defaultValue: true, index: true },
        { name: 'order', label: 'Orden', type: 'number', defaultValue: 0 },
      ],
    },
  ],
}
