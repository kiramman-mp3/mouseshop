import type { CollectionConfig } from 'payload'

import { anyone, isOwner, isStaff } from '../access/roles'
import { slugField } from '../fields/slug'

export const Brands: CollectionConfig = {
  slug: 'brands',
  labels: { singular: 'Marca', plural: 'Marcas' },
  admin: { useAsTitle: 'name', group: 'Catálogo' },
  access: { read: anyone, create: isStaff, update: isStaff, delete: isOwner },
  defaultSort: 'name',
  fields: [
    { name: 'name', label: 'Nombre', type: 'text', required: true },
    slugField(),
    { name: 'logo', label: 'Logo', type: 'upload', relationTo: 'media' },
  ],
}
