'use server'

import { headers } from 'next/headers'
import { getPayload } from 'payload'

import { hasRole, type Role } from '@/access/roles'
import { parseMoney } from '@/lib/review'
import { CACHE_TAGS, revalidateStore } from '@/lib/store/cache'
import { validateStudioUpload } from '@/lib/studio'
import config from '@/payload.config'

export type StudioSaveResult =
  | { ok: true; message: string; mediaId: number; mediaUrl?: string | null; productId?: number; editUrl?: string }
  | { ok: false; message: string }

/** Guarda la imagen generada en el Estudio dentro de Medios y opcionalmente la adjunta a un producto. */
export async function saveStudioMedia(formData: FormData): Promise<StudioSaveResult> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!hasRole(user as { role?: Role } | null, 'dueno', 'vendedor')) {
    return { ok: false, message: 'Tu sesión terminó. Vuelve a entrar al panel.' }
  }

  const file = formData.get('file')
  if (!(file instanceof File)) return { ok: false, message: 'No llegó ninguna imagen para guardar.' }

  const check = validateStudioUpload(file.type, file.size)
  if (!check.ok) return { ok: false, message: check.error }

  const alt = String(formData.get('alt') ?? '').trim().slice(0, 140) || 'Foto de producto Mouse Shop'
  const attachProductId = Number(formData.get('productId') ?? '')
  const setAsPrimary = formData.get('setAsPrimary') === '1'

  try {
    const buffer = Buffer.from(await file.arrayBuffer())
    const media = await payload.create({
      collection: 'media',
      data: { alt },
      file: {
        data: buffer,
        mimetype: file.type,
        name: file.name || 'mouseshop-estudio.png',
        size: buffer.length,
      },
      user,
      overrideAccess: false,
      depth: 0,
    })

    if (Number.isInteger(attachProductId) && attachProductId > 0) {
      const product = await payload.findByID({
        collection: 'products',
        id: attachProductId,
        depth: 0,
        user,
        overrideAccess: false,
      })
      const existingIds = (product.images ?? [])
        .map((img) => (typeof img === 'object' && img ? img.id : Number(img)))
        .filter((id): id is number => Number.isInteger(id) && id > 0)
      const nextImages = setAsPrimary ? [media.id, ...existingIds] : [...existingIds, media.id]

      await payload.update({
        collection: 'products',
        id: attachProductId,
        data: { images: nextImages },
        user,
        overrideAccess: false,
        depth: 0,
      })
      revalidateStore(CACHE_TAGS.products)
      return {
        ok: true,
        message: setAsPrimary
          ? `Guardada y fijada como foto principal de "${product.name}".`
          : `Guardada y agregada a la galería de "${product.name}".`,
        mediaId: media.id,
        mediaUrl: media.url ?? null,
        productId: product.id,
        editUrl: `/admin/collections/products/${product.id}`,
      }
    }

    return {
      ok: true,
      message: 'Imagen guardada en Medios. Ya puedes usarla en cualquier producto.',
      mediaId: media.id,
      mediaUrl: media.url ?? null,
      editUrl: `/admin/collections/media/${media.id}`,
    }
  } catch (err) {
    payload.logger.error({ err }, 'Error al guardar imagen del Estudio en Medios')
    return { ok: false, message: 'No se pudo guardar la imagen en Medios. Intenta otra vez.' }
  }
}

/** Sube la imagen procesada y crea un producto nuevo en borrador listo para revisar y publicar. */
export async function createDraftProductFromStudio(formData: FormData): Promise<StudioSaveResult> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!hasRole(user as { role?: Role } | null, 'dueno', 'vendedor')) {
    return { ok: false, message: 'Tu sesión terminó. Vuelve a entrar al panel.' }
  }

  const file = formData.get('file')
  if (!(file instanceof File)) return { ok: false, message: 'Carga primero una imagen de producto.' }
  const check = validateStudioUpload(file.type, file.size)
  if (!check.ok) return { ok: false, message: check.error }

  const name = String(formData.get('name') ?? '').trim().slice(0, 140)
  if (name.length < 2) return { ok: false, message: 'Escribe el nombre del producto antes de crear el borrador.' }

  const categoryId = Number(formData.get('categoryId') ?? '')
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return { ok: false, message: 'Elige una categoría para crear el producto.' }
  }

  const brandId = Number(formData.get('brandId') ?? '')
  const priceParsed = parseMoney(String(formData.get('price') ?? ''))
  const saleParsed = parseMoney(String(formData.get('salePrice') ?? ''))
  const price = priceParsed != null && !Number.isNaN(priceParsed) ? priceParsed : undefined
  const salePrice =
    saleParsed != null && !Number.isNaN(saleParsed) && price != null && saleParsed < price ? saleParsed : undefined

  const sizesRaw = String(formData.get('sizes') ?? '').trim()
  const madeToOrder = formData.get('madeToOrder') === '1'
  const leadTime = String(formData.get('leadTime') ?? '').trim().slice(0, 80) || undefined
  const sizeParts = sizesRaw
    .split(/[,·/|]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12)
  const variants = sizeParts.length
    ? sizeParts.map((size) => ({ size, stock: madeToOrder ? 0 : 1 }))
    : [{ stock: madeToOrder ? 0 : 1 }]

  try {
    const buffer = Buffer.from(await file.arrayBuffer())
    const media = await payload.create({
      collection: 'media',
      data: { alt: name },
      file: {
        data: buffer,
        mimetype: file.type,
        name: file.name || 'mouseshop-producto.png',
        size: buffer.length,
      },
      user,
      overrideAccess: false,
      depth: 0,
    })

    const product = await payload.create({
      collection: 'products',
      data: {
        name,
        category: categoryId,
        ...(Number.isInteger(brandId) && brandId > 0 ? { brand: brandId } : {}),
        images: [media.id],
        price,
        salePrice,
        variants,
        status: 'borrador',
        kind: 'general',
        madeToOrder,
        leadTime: madeToOrder ? leadTime || '7 a 12 días hábiles' : undefined,
      },
      user,
      overrideAccess: false,
      depth: 0,
    })

    return {
      ok: true,
      message: `Borrador "${product.name}" creado con su foto. Ábrelo para completar detalles y publicarlo.`,
      mediaId: media.id,
      mediaUrl: media.url ?? null,
      productId: product.id,
      editUrl: `/admin/collections/products/${product.id}`,
    }
  } catch (err) {
    payload.logger.error({ err }, 'Error al crear producto en borrador desde el Estudio')
    return { ok: false, message: 'No se pudo crear el borrador del producto. Intenta otra vez.' }
  }
}
