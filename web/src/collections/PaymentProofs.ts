import type { CollectionConfig } from 'payload'

import { isOwner, isStaff } from '../access/roles'

/**
 * Comprobantes de pago y fotos adjuntas por clientes en solicitudes privadas.
 * Separada de Media para que nunca sea pública ni se liste en /api/media.
 */
export const PaymentProofs: CollectionConfig = {
  slug: 'payment-proofs',
  labels: { singular: 'Comprobante', plural: 'Comprobantes' },
  admin: { group: 'Ventas' },
  disableBulkEdit: true,
  access: {
    read: isStaff,
    create: isStaff,
    update: isStaff,
    delete: isOwner,
  },
  fields: [{ name: 'alt', label: 'Descripción', type: 'text', required: true }],
  upload: {
    staticDir: 'private-media',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    imageSizes: [{ name: 'thumb', width: 400, height: 400, position: 'centre' }],
    adminThumbnail: 'thumb',
  },
}
