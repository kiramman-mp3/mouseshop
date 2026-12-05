import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'

import config from '../../src/payload.config.js'

export const getTestPayload = (): Promise<Payload> => getPayload({ config })

export async function pngBuffer(color = '#f6c343') {
  return sharp({ create: { width: 40, height: 40, channels: 3, background: color } }).png().toBuffer()
}

/** Producto publicado con precio y una sola unidad, solo para pruebas. */
export async function createTestProduct(payload: Payload, name: string) {
  const png = await pngBuffer()
  const category = await payload.create({ collection: 'categories', data: { name: `Prueba e2e ${Date.now()}` } })
  const media = await payload.create({
    collection: 'media',
    data: { alt: name },
    file: { data: png, mimetype: 'image/png', name: 'e2e.png', size: png.length },
  })
  const product = await payload.create({
    collection: 'products',
    data: {
      name,
      category: category.id,
      images: [media.id],
      price: 40,
      kind: 'general',
      status: 'publicado',
      variants: [{ size: '41 EUR', stock: 1 }],
    },
  })
  return {
    product,
    async cleanup() {
      await payload.delete({ collection: 'products', id: product.id }).catch(() => undefined)
      await payload.delete({ collection: 'media', id: media.id }).catch(() => undefined)
      await payload.delete({ collection: 'categories', id: category.id }).catch(() => undefined)
    },
  }
}
