// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { recordProductView } from '@/lib/store/views'
import config from '@/payload.config'

let payload: Payload
const cleanup: { collection: 'products' | 'categories' | 'media'; id: number }[] = []
let published: number
let draft: number

describe('visitas de productos', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#f6c343' } }).png().toBuffer()
    const cat = await payload.create({ collection: 'categories', data: { name: 'Prueba Visitas' } })
    const media = await payload.create({ collection: 'media', data: { alt: 'x' }, file: { data: png, mimetype: 'image/png', name: 'v.png', size: png.length } })
    cleanup.push({ collection: 'categories', id: cat.id }, { collection: 'media', id: media.id })
    const base = { category: cat.id, images: [media.id], kind: 'general' as const }
    published = (await payload.create({ collection: 'products', data: { ...base, name: 'Visitas publicado', status: 'publicado' } })).id
    draft = (await payload.create({ collection: 'products', data: { ...base, name: 'Visitas borrador', status: 'borrador' } })).id
    cleanup.push({ collection: 'products', id: published }, { collection: 'products', id: draft })
  })

  afterAll(async () => {
    for (const { collection, id } of [...cleanup].reverse()) await payload.delete({ collection, id }).catch(() => undefined)
  })

  it('suma visitas sin cambiar la fecha de modificación', async () => {
    const before = await payload.findByID({ collection: 'products', id: published, depth: 0 })
    expect(await recordProductView(payload, published)).toBe(true)
    await recordProductView(payload, published)
    const after = await payload.findByID({ collection: 'products', id: published, depth: 0 })
    expect(after.views).toBe((before.views ?? 0) + 2)
    expect(after.updatedAt).toBe(before.updatedAt)
  })

  it('no cuenta borradores ni ids inválidos', async () => {
    expect(await recordProductView(payload, draft)).toBe(false)
    expect(await recordProductView(payload, -1)).toBe(false)
    expect(await recordProductView(payload, 1.5)).toBe(false)
  })
})
