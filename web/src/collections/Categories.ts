import type { CollectionConfig } from 'payload'

import { anyone, isOwner, isStaff } from '../access/roles'
import { slugField } from '../fields/slug'
import { CACHE_TAGS, revalidateStore } from '../lib/store/cache'

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Categoría', plural: 'Categorías' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'parent', 'order'], group: 'Catálogo' },
  access: { read: anyone, create: isStaff, update: isStaff, delete: isOwner },
  hooks: {
    afterChange: [() => revalidateStore(CACHE_TAGS.categories)],
    afterDelete: [() => revalidateStore(CACHE_TAGS.categories)],
  },
  defaultSort: 'order',
  fields: [
    { name: 'name', label: 'Nombre', type: 'text', required: true },
    slugField(),
    {
      name: 'parent',
      label: 'Categoría padre',
      type: 'relationship',
      relationTo: 'categories',
      admin: { description: 'Vacío = categoría principal (Ropa, Calzado…). Con valor = subcategoría.' },
    },
    { name: 'image', label: 'Imagen', type: 'upload', relationTo: 'media' },
    { name: 'order', label: 'Orden', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
  ],
}
