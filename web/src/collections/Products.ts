import type { CollectionConfig } from 'payload'

import { hasRole, isOwner, isStaff, isStaffField, neverField } from '../access/roles'
import { slugField } from '../fields/slug'
import { CACHE_TAGS, revalidateStore } from '../lib/store/cache'

const isTech = (data: Record<string, unknown> | undefined) => data?.kind === 'tecnologia'

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Producto', plural: 'Productos' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['thumbnail', 'name', 'brand', 'category', 'price', 'status'],
    pagination: { defaultLimit: 25 },
    group: 'Catálogo',
    listSearchableFields: ['name'],
  },
  access: {
    // El público solo ve productos publicados o agotados; el personal ve todo.
    read: ({ req }) => (hasRole(req.user, 'dueno', 'vendedor') ? true : { status: { in: ['publicado', 'agotado'] } }),
    create: isStaff,
    update: isStaff,
    delete: isOwner,
  },
  hooks: {
    afterChange: [() => revalidateStore(CACHE_TAGS.products)],
    afterDelete: [() => revalidateStore(CACHE_TAGS.products)],
  },
  fields: [
    {
      // Solo para la lista del panel: muestra la primera foto.
      name: 'thumbnail',
      label: 'Foto',
      type: 'ui',
      admin: { components: { Cell: '/components/admin/ProductThumbCell#ProductThumbCell', Field: false } },
    },
    { name: 'name', label: 'Nombre', type: 'text', required: true },
    slugField(),
    {
      type: 'row',
      fields: [
        { name: 'brand', label: 'Marca', type: 'relationship', relationTo: 'brands' },
        {
          name: 'category',
          label: 'Categoría',
          type: 'relationship',
          relationTo: 'categories',
          required: true,
          admin: { description: 'Elige la subcategoría (por ejemplo, Calzado › Zapatillas).' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'audience',
          label: 'Público',
          type: 'select',
          options: [
            { label: 'Hombre', value: 'hombre' },
            { label: 'Mujer', value: 'mujer' },
            { label: 'Unisex', value: 'unisex' },
            { label: 'Niño', value: 'nino' },
            { label: 'Niña', value: 'nina' },
            { label: 'Niños (unisex)', value: 'ninos' },
            { label: 'Bebé', value: 'bebe' },
          ],
        },
        {
          name: 'kind',
          label: 'Tipo',
          type: 'select',
          required: true,
          defaultValue: 'general',
          options: [
            { label: 'General (ropa, calzado, accesorios…)', value: 'general' },
            { label: 'Tecnología (muestra la ficha técnica)', value: 'tecnologia' },
          ],
        },
      ],
    },
    { name: 'description', label: 'Descripción', type: 'richText' },
    {
      name: 'images',
      label: 'Fotos',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      minRows: 1,
      required: true,
    },
    {
      type: 'row',
      fields: [
        { name: 'price', label: 'Precio (USD)', type: 'number', min: 0 },
        {
          name: 'salePrice',
          label: 'Precio de oferta (USD)',
          type: 'number',
          min: 0,
          validate: (value: number | null | undefined, { siblingData }: { siblingData: { price?: number } }) =>
            value == null || siblingData.price == null || value < siblingData.price
              ? true
              : 'La oferta debe ser menor que el precio normal.',
        },
      ],
    },
    {
      name: 'variants',
      label: 'Tallas y colores',
      type: 'array',
      labels: { singular: 'Variante', plural: 'Variantes' },
      admin: { description: 'Una fila por talla/color con su stock. Para productos sin talla, deja una sola fila.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'size', label: 'Talla', type: 'text', admin: { placeholder: '42 EUR, 9 US, M…' } },
            { name: 'color', label: 'Color', type: 'text' },
            { name: 'stock', label: 'Stock', type: 'number', required: true, min: 0, defaultValue: 1 },
            { name: 'sku', label: 'SKU', type: 'text', access: { read: isStaffField } },
          ],
        },
      ],
    },
    {
      name: 'tech',
      label: 'Ficha técnica',
      type: 'group',
      admin: { condition: (data) => isTech(data) },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'condition',
              label: 'Condición',
              type: 'select',
              options: [
                { label: 'Nuevo', value: 'nuevo' },
                { label: 'Sellado', value: 'sellado' },
                { label: 'Open box', value: 'open-box' },
                { label: 'Usado', value: 'usado' },
              ],
            },
            { name: 'storage', label: 'Capacidad', type: 'text', admin: { placeholder: '256 GB' } },
            { name: 'batteryHealth', label: 'Batería (%)', type: 'number', min: 0, max: 100 },
            { name: 'chargeCycles', label: 'Ciclos de carga', type: 'number', min: 0 },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'sim',
              label: 'Chip',
              type: 'select',
              options: [
                { label: 'Físico', value: 'fisico' },
                { label: 'eSIM (virtual)', value: 'esim' },
                { label: 'Físico + eSIM', value: 'ambos' },
                { label: 'No aplica', value: 'no-aplica' },
              ],
            },
            { name: 'cosmetic', label: 'Estado físico', type: 'text', admin: { placeholder: '10/10, detalle en esquina…' } },
            { name: 'warranty', label: 'Garantía', type: 'text', admin: { placeholder: '3 meses en el local' } },
          ],
        },
        { name: 'specs', label: 'Especificaciones', type: 'textarea', admin: { placeholder: 'i7-11800H, RTX 3060 6 GB, 16 GB RAM…' } },
        { name: 'includes', label: 'Incluye', type: 'text', admin: { placeholder: 'Caja, cable, cargador' } },
      ],
    },
    {
      name: 'status',
      label: 'Estado',
      type: 'select',
      required: true,
      defaultValue: 'borrador',
      index: true,
      admin: { position: 'sidebar' },
      options: [
        { label: 'Borrador (no se ve en la web)', value: 'borrador' },
        { label: 'Publicado', value: 'publicado' },
        { label: 'Agotado (se ve, no se vende)', value: 'agotado' },
        { label: 'Archivado', value: 'archivado' },
      ],
    },
    { name: 'featured', label: 'Destacado en inicio', type: 'checkbox', admin: { position: 'sidebar' } },
    {
      name: 'madeToOrder',
      label: 'Bajo pedido',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Vendido directamente por Mouse Shop bajo pedido: permite comprar/reservar sin stock físico inmediato.',
      },
    },
    {
      name: 'leadTime',
      label: 'Tiempo estimado (bajo pedido)',
      type: 'text',
      admin: {
        position: 'sidebar',
        placeholder: '7 a 12 días hábiles',
        description: 'Plazo aproximado que verá el cliente en la ficha y el carrito.',
        condition: (data) => Boolean(data?.madeToOrder),
      },
    },
    {
      name: 'branches',
      label: 'Disponible en sucursales',
      type: 'relationship',
      relationTo: 'branches',
      hasMany: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Locales físicos donde está disponible este producto. Se muestra al cliente en la tienda.',
      },
    },
    {
      name: 'views',
      label: 'Visitas',
      type: 'number',
      defaultValue: 0,
      index: true,
      access: { read: isStaffField, update: neverField },
      admin: { position: 'sidebar', readOnly: true, description: 'Veces que se abrió la ficha en la web (una por persona y sesión).' },
    },
    {
      name: 'source',
      label: 'Origen (importación de WhatsApp)',
      type: 'group',
      admin: { position: 'sidebar', readOnly: true, condition: (data) => Boolean(data?.source?.photoId) },
      fields: [
        { name: 'photoId', label: 'N.º de foto', type: 'number', index: true, access: { update: neverField } },
        { name: 'publishedAt', label: 'Publicado en WhatsApp', type: 'text', access: { read: isStaffField, update: neverField } },
        { name: 'caption', label: 'Texto original', type: 'textarea', access: { read: isStaffField, update: neverField } },
        { name: 'sizes', label: 'Tallas publicadas', type: 'text', access: { read: isStaffField, update: neverField } },
        { name: 'notes', label: 'Notas de la foto', type: 'textarea', access: { read: isStaffField, update: neverField } },
      ],
    },
  ],
}
