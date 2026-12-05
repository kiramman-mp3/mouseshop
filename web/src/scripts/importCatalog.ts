/**
 * Importa el catálogo extraído de WhatsApp (catalogo/catalogo.json + catalogo/fotos/)
 * como productos en BORRADOR, para que el dueño confirme stock y precio antes de publicar.
 *
 * Uso (desde web/):
 *   npm run import:catalog                    importa todo
 *   IMPORT_DRY_RUN=1 npm run import:catalog   muestra qué haría, sin escribir
 *   IMPORT_LIMIT=10 npm run import:catalog    importa solo los primeros 10
 *   CATALOG_DIR=../catalogo                   carpeta del catálogo (por defecto ../catalogo)
 *
 * Se puede correr varias veces: salta los productos que ya existen (por n.º de foto).
 */
import fs from 'fs'
import path from 'path'
import { getPayload, type Payload } from 'payload'

import config from '@payload-config'
import { CATEGORY_ORDER, mapCatalogRow, type CatalogRow, type MappedProduct } from '../lib/catalogImport'

const catalogDir = path.resolve(process.cwd(), process.env.CATALOG_DIR ?? '../catalogo')
const dryRun = Boolean(process.env.IMPORT_DRY_RUN)
const limit = process.env.IMPORT_LIMIT ? Number(process.env.IMPORT_LIMIT) : Infinity

type Id = number
const categoryIds = new Map<string, Id>()
const brandIds = new Map<string, Id>()

async function findOrCreateCategory(payload: Payload, name: string, parent?: Id, order = 0): Promise<Id> {
  const key = `${parent ?? ''}/${name}`
  const cached = categoryIds.get(key)
  if (cached) return cached
  const found = await payload.find({
    collection: 'categories',
    where: { and: [{ name: { equals: name } }, parent ? { parent: { equals: parent } } : { parent: { exists: false } }] },
    limit: 1,
  })
  const id = found.docs[0]?.id ?? (await payload.create({ collection: 'categories', data: { name, parent, order } })).id
  categoryIds.set(key, id)
  return id
}

async function findOrCreateBrand(payload: Payload, name: string): Promise<Id> {
  const cached = brandIds.get(name)
  if (cached) return cached
  const found = await payload.find({ collection: 'brands', where: { name: { equals: name } }, limit: 1 })
  const id = found.docs[0]?.id ?? (await payload.create({ collection: 'brands', data: { name } })).id
  brandIds.set(name, id)
  return id
}

async function importProduct(payload: Payload, p: MappedProduct): Promise<'creado' | 'existe' | 'sin-foto'> {
  const existing = await payload.find({ collection: 'products', where: { 'source.photoId': { equals: p.photoId } }, limit: 1 })
  if (existing.totalDocs > 0) return 'existe'

  const photo = path.join(catalogDir, p.photoPath)
  if (!fs.existsSync(photo)) return 'sin-foto'
  if (dryRun) return 'creado'

  const mainOrder = CATEGORY_ORDER.indexOf(p.category.main)
  const mainId = await findOrCreateCategory(payload, p.category.main, undefined, mainOrder === -1 ? 99 : mainOrder)
  const subId = await findOrCreateCategory(payload, p.category.sub, mainId)
  const brandId = p.brandName ? await findOrCreateBrand(payload, p.brandName) : undefined

  const media = await payload.create({ collection: 'media', data: { alt: p.name }, filePath: photo })

  try {
    await payload.create({
      collection: 'products',
      data: {
        name: p.name,
        category: subId,
        brand: brandId,
        audience: p.audience ?? undefined,
        kind: p.kind,
        images: [media.id],
        price: p.price ?? undefined,
        tech: p.tech ?? undefined,
        status: 'borrador',
        source: p.source,
      },
    })
  } catch (error) {
    // Si el producto falla, no dejar la foto huérfana.
    await payload.delete({ collection: 'media', id: media.id }).catch(() => undefined)
    throw error
  }
  return 'creado'
}

const rows: CatalogRow[] = JSON.parse(fs.readFileSync(path.join(catalogDir, 'catalogo.json'), 'utf-8'))
const products = rows.map(mapCatalogRow).filter((p): p is MappedProduct => p !== null).slice(0, limit)

console.log(`${dryRun ? '[simulación] ' : ''}Catálogo: ${rows.length} fotos, ${products.length} productos a importar desde ${catalogDir}`)

const payload = await getPayload({ config })
const totals = { creado: 0, existe: 0, 'sin-foto': 0, error: 0 }

for (const [i, p] of products.entries()) {
  try {
    const result = await importProduct(payload, p)
    totals[result]++
    if (result === 'sin-foto') console.warn(`  #${p.photoId}: no se encontró la foto ${p.photoPath}`)
  } catch (error) {
    totals.error++
    console.error(`  #${p.photoId} (${p.name}):`, error instanceof Error ? error.message : error)
  }
  if ((i + 1) % 25 === 0) console.log(`  ${i + 1}/${products.length}…`)
}

console.log(
  `Listo. Creados: ${totals.creado} · Ya existían: ${totals.existe} · Sin foto: ${totals['sin-foto']} · Errores: ${totals.error}`,
)
process.exit(totals.error > 0 ? 1 : 0)
