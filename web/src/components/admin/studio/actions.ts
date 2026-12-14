'use server'

import { headers } from 'next/headers'
import { getPayload } from 'payload'

import { hasRole, type Role } from '@/access/roles'
import {
  activeAiProvider,
  type AiProvider,
  aiStudioApiKey,
  aiStudioModel,
  angleLabelFor,
  buildAiModelPrompt,
  buildPollinationsUrl,
  type GarmentType,
  pollinationsApiKey,
  type PoseAngle,
  validateAiStudioConfig,
} from '@/lib/aiStudio'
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

export type AiGeneratedAngle = {
  angle: PoseAngle
  label: string
  prompt: string
  dataUrl: string | null
  error?: string
}

export type AiGenerateResult =
  | { ok: true; provider: AiProvider; items: AiGeneratedAngle[]; message: string }
  | { ok: false; message: string }

async function fetchImageAsDataUrl(url: string, authBearer?: string): Promise<string> {
  const res = await fetch(url, {
    headers: authBearer ? { Authorization: `Bearer ${authBearer}` } : undefined,
    signal: AbortSignal.timeout(45_000),
    cache: 'no-store',
  })
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`)
  }
  const contentType = res.headers.get('content-type')?.split(';')[0] || 'image/jpeg'
  if (!contentType.startsWith('image/')) {
    throw new Error('La respuesta del motor de IA no fue una imagen válida.')
  }
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length < 1000) throw new Error('Imagen vacía recibida del motor de IA.')
  return `data:${contentType};base64,${buf.toString('base64')}`
}

async function generateWithGemini(
  prompt: string,
  imageBase64: string | null,
  imageMime: string | null,
): Promise<string> {
  const apiKey = aiStudioApiKey()
  const model = aiStudioModel()
  const parts: Record<string, unknown>[] = [{ text: prompt }]
  if (imageBase64 && imageMime) {
    parts.push({ inlineData: { mimeType: imageMime, data: imageBase64 } })
  }
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
      }),
      signal: AbortSignal.timeout(55_000),
      cache: 'no-store',
    },
  )
  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`Gemini HTTP ${res.status}${errText ? `: ${errText.slice(0, 120)}` : ''}`)
  }
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[]
  }
  const imgPart = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)
  if (!imgPart?.inlineData?.data) throw new Error('Gemini no devolvió una imagen para este ángulo.')
  const mime = imgPart.inlineData.mimeType || 'image/png'
  return `data:${mime};base64,${imgPart.inlineData.data}`
}

/** Genera fotos de producto modelado por IA en los ángulos elegidos (motor gratuito o con clave). */
export async function generateAiModelPhotos(formData: FormData): Promise<AiGenerateResult> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!hasRole(user as { role?: Role } | null, 'dueno', 'vendedor')) {
    return { ok: false, message: 'Tu sesión terminó. Vuelve a entrar al panel.' }
  }

  let anglesParsed: PoseAngle[] = []
  try {
    anglesParsed = JSON.parse(String(formData.get('angles') ?? '[]')) as PoseAngle[]
  } catch {
    anglesParsed = []
  }

  const validated = validateAiStudioConfig({
    garmentType: String(formData.get('garmentType') ?? '') as GarmentType,
    productDescription: String(formData.get('productDescription') ?? ''),
    gender: String(formData.get('gender') ?? '') as Parameters<typeof validateAiStudioConfig>[0]['gender'],
    ethnicity: String(formData.get('ethnicity') ?? '') as Parameters<typeof validateAiStudioConfig>[0]['ethnicity'],
    skinTone: String(formData.get('skinTone') ?? '') as Parameters<typeof validateAiStudioConfig>[0]['skinTone'],
    age: String(formData.get('age') ?? '') as Parameters<typeof validateAiStudioConfig>[0]['age'],
    build: String(formData.get('build') ?? '') as Parameters<typeof validateAiStudioConfig>[0]['build'],
    backdrop: String(formData.get('backdrop') ?? '') as Parameters<typeof validateAiStudioConfig>[0]['backdrop'],
    angles: anglesParsed,
    extraNotes: String(formData.get('extraNotes') ?? ''),
  })
  if (!validated.ok) return { ok: false, message: validated.error }

  const cfg = validated.data
  const requestedMode = String(formData.get('enginePreference') ?? 'auto')
  const serverProvider = activeAiProvider()
  const provider: AiProvider = requestedMode === 'free' ? 'pollinations-free' : serverProvider

  // Imagen de referencia opcional (necesaria para Gemini / Pollinations Kontext)
  let imageBase64: string | null = null
  let imageMime: string | null = null
  const file = formData.get('file')
  if (file instanceof File && file.size > 0) {
    const check = validateStudioUpload(file.type, file.size)
    if (!check.ok) return { ok: false, message: check.error }
    imageBase64 = Buffer.from(await file.arrayBuffer()).toString('base64')
    imageMime = file.type
  }
  const referencePublicUrl = String(formData.get('referencePublicUrl') ?? '').trim() || null

  const baseSeed = Math.floor(Math.random() * 800_000) + 1000
  const hasRef = (provider === 'gemini' && Boolean(imageBase64)) || (provider === 'pollinations-kontext' && Boolean(referencePublicUrl))

  const settled = await Promise.all(
    cfg.angles.map(async (angle, idx): Promise<AiGeneratedAngle> => {
      const label = angleLabelFor(cfg.garmentType, angle)
      const prompt = buildAiModelPrompt(cfg, angle, hasRef)
      try {
        let dataUrl: string
        if (provider === 'gemini') {
          dataUrl = await generateWithGemini(prompt, imageBase64, imageMime)
        } else if (provider === 'pollinations-kontext' && referencePublicUrl) {
          const url = buildPollinationsUrl(prompt, {
            model: 'kontext',
            referenceImageUrl: referencePublicUrl,
            seed: baseSeed + idx * 17,
            width: 1024,
            height: 1024,
          })
          dataUrl = await fetchImageAsDataUrl(url, pollinationsApiKey())
        } else {
          const url = buildPollinationsUrl(prompt, {
            model: 'flux',
            seed: baseSeed + idx * 17,
            width: 768,
            height: 1024,
          })
          dataUrl = await fetchImageAsDataUrl(url)
        }
        return { angle, label, prompt, dataUrl }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error generando esta vista'
        payload.logger.warn({ err, angle, provider }, 'Fallo al generar vista de modelaje IA')
        return { angle, label, prompt, dataUrl: null, error: msg }
      }
    }),
  )

  const okCount = settled.filter((s) => Boolean(s.dataUrl)).length
  if (okCount === 0) {
    return {
      ok: false,
      message: 'El motor de IA no respondió a tiempo. Intenta otra vez (o prueba con 1 o 2 ángulos primero).',
    }
  }

  const providerLabel =
    provider === 'gemini'
      ? 'Gemini Image (referencia exacta)'
      : provider === 'pollinations-kontext'
        ? 'Pollinations Kontext (imagen a imagen)'
        : 'Pollinations FLUX (IA gratuita)'

  return {
    ok: true,
    provider,
    items: settled,
    message: `Listo: ${okCount} de ${settled.length} vistas generadas con ${providerLabel}.`,
  }
}
