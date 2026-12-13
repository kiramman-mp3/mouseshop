import type { CollectionConfig } from 'payload'

import { anyone, isStaff } from '../access/roles'
import { CACHE_TAGS, revalidateStore } from '../lib/store/cache'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Foto', plural: 'Fotos' },
  admin: { group: 'Catálogo' },
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: {
    afterChange: [() => revalidateStore(CACHE_TAGS.products, CACHE_TAGS.categories, CACHE_TAGS.settings)],
    afterDelete: [() => revalidateStore(CACHE_TAGS.products, CACHE_TAGS.categories, CACHE_TAGS.settings)],
  },
  fields: [{ name: 'alt', label: 'Texto alternativo', type: 'text', required: true }],
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    imageSizes: [
      { name: 'thumb', width: 400, height: 400, position: 'centre' },
      { name: 'card', width: 800, height: 800, position: 'centre' },
      { name: 'full', width: 1600 },
    ],
    adminThumbnail: 'thumb',
  },
}
