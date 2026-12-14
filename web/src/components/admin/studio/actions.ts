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
  type GarmentType,
  hfToken,
  parseGradioSseOutput,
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
  engineUsed?: string
  error?: string
}

export type AiSingleAngleResult =
  | { ok: true; provider: AiProvider; item: AiGeneratedAngle }
  | { ok: false; message: string }

const HF_KONTEXT_SPACE = 'https://black-forest-labs-flux-1-kontext-dev.hf.space'
const HF_QWEN_SPACE = 'https://qwen-qwen-image-edit.hf.space'

async function fetchImageAsDataUrl(url: string, authBearer?: string): Promise<string> {
  const res = await fetch(url, {
    headers: authBearer ? { Authorization: `Bearer ${authBearer}` } : undefined,
    signal: AbortSignal.timeout(45_000),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const contentType = res.headers.get('content-type')?.split(';')[0] || 'image/webp'
  if (!contentType.startsWith('image/')) throw new Error('Respuesta no válida del motor de IA.')
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length < 1000) throw new Error('Imagen vacía recibida del motor de IA.')
  return `data:${contentType};base64,${buf.toString('base64')}`
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Sube la foto exacta de referencia una vez a Gradio y reintenta la inferencia si ZeroGPU devuelve un fallo transitorio. */
async function generateWithGradioSpace(opts: {
  spaceUrl: string
  imageBuffer: Buffer
  imageMime: string
  prompt: string
  seed: number
  kind: 'kontext' | 'qwen'
  maxAttempts?: number
}): Promise<string> {
  const token = hfToken()
  const authHeader = token ? { Authorization: `Bearer ${token}` } : undefined
  const attempts = opts.maxAttempts ?? 1

  // 1. Subir la foto de referencia al espacio Gradio
  const ext = opts.imageMime === 'image/png' ? 'png' : opts.imageMime === 'image/webp' ? 'webp' : 'jpg'
  const fd = new FormData()
  fd.append('files', new Blob([new Uint8Array(opts.imageBuffer)], { type: opts.imageMime }), `prenda.${ext}`)
  const upRes = await fetch(`${opts.spaceUrl}/gradio_api/upload`, {
    method: 'POST',
    headers: authHeader,
    body: fd,
    signal: AbortSignal.timeout(25_000),
    cache: 'no-store',
  })
  if (!upRes.ok) throw new Error(`Subida a IA falló (HTTP ${upRes.status})`)
  const uploaded = (await upRes.json()) as string[]
  const filePath = uploaded?.[0]
  if (!filePath) throw new Error('El motor de IA no devolvió la ruta de la foto subida.')

  const fileData = { path: filePath, meta: { _type: 'gradio.FileData' } }
  let lastError = 'El espacio gratuito de IA está ocupado en este momento.'

  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) await sleep(2200 * attempt)
    const attemptSeed = opts.seed + attempt * 97
    const data =
      opts.kind === 'kontext'
        ? [fileData, opts.prompt, attemptSeed, false, 2.5, 20]
        : [fileData, opts.prompt, attemptSeed, false, 4.0, 22, false]

    try {
      const callRes = await fetch(`${opts.spaceUrl}/gradio_api/call/infer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(authHeader ?? {}) },
        body: JSON.stringify({ data }),
        signal: AbortSignal.timeout(20_000),
        cache: 'no-store',
      })
      if (!callRes.ok) {
        lastError = `Motor IA ocupado (HTTP ${callRes.status})`
        continue
      }
      const { event_id: eventId } = (await callRes.json()) as { event_id?: string }
      if (!eventId) {
        lastError = 'No se inició la generación en el motor IA.'
        continue
      }

      const sseRes = await fetch(`${opts.spaceUrl}/gradio_api/call/infer/${encodeURIComponent(eventId)}`, {
        headers: authHeader,
        signal: AbortSignal.timeout(65_000),
        cache: 'no-store',
      })
      if (!sseRes.ok) {
        lastError = `Error al leer resultado IA (HTTP ${sseRes.status})`
        continue
      }
      const sseText = await sseRes.text()
      const parsed = parseGradioSseOutput(sseText)
      if (parsed.ok) {
        return await fetchImageAsDataUrl(parsed.url, token || undefined)
      }
      lastError = parsed.error
    } catch (err) {
      lastError = err instanceof Error ? err.message : lastError
    }
  }

  throw new Error(lastError)
}

async function generateWithGemini(
  prompt: string,
  imageBase64: string,
  imageMime: string,
): Promise<string> {
  const apiKey = aiStudioApiKey()
  const model = aiStudioModel()
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType: imageMime, data: imageBase64 } }] }],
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

/**
 * Genera UNA vista (ángulo) modelada por IA tomando SIEMPRE la foto real de referencia del producto.
 * Se invoca una vez por ángulo desde el cliente para mostrar progreso en vivo y evitar límites de concurrencia.
 */
export async function generateAiModelAngle(formData: FormData): Promise<AiSingleAngleResult> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!hasRole(user as { role?: Role } | null, 'dueno', 'vendedor')) {
    return { ok: false, message: 'Tu sesión terminó. Vuelve a entrar al panel.' }
  }

  const angleRaw = String(formData.get('angle') ?? '') as PoseAngle
  const validated = validateAiStudioConfig({
    garmentType: String(formData.get('garmentType') ?? '') as GarmentType,
    productDescription: String(formData.get('productDescription') ?? ''),
    gender: String(formData.get('gender') ?? '') as Parameters<typeof validateAiStudioConfig>[0]['gender'],
    ethnicity: String(formData.get('ethnicity') ?? '') as Parameters<typeof validateAiStudioConfig>[0]['ethnicity'],
    skinTone: String(formData.get('skinTone') ?? '') as Parameters<typeof validateAiStudioConfig>[0]['skinTone'],
    age: String(formData.get('age') ?? '') as Parameters<typeof validateAiStudioConfig>[0]['age'],
    build: String(formData.get('build') ?? '') as Parameters<typeof validateAiStudioConfig>[0]['build'],
    backdrop: String(formData.get('backdrop') ?? '') as Parameters<typeof validateAiStudioConfig>[0]['backdrop'],
    angles: [angleRaw],
    extraNotes: String(formData.get('extraNotes') ?? ''),
  })
  if (!validated.ok) return { ok: false, message: validated.error }

  const cfg = validated.data
  const angle = cfg.angles[0]
  const label = angleLabelFor(cfg.garmentType, angle)

  // Obtener bytes de la foto de referencia (archivo subido o URL del catálogo)
  let imageBuffer: Buffer | null = null
  let imageMime = 'image/jpeg'

  const file = formData.get('file')
  if (file instanceof File && file.size > 0) {
    const check = validateStudioUpload(file.type, file.size)
    if (!check.ok) return { ok: false, message: check.error }
    imageBuffer = Buffer.from(await file.arrayBuffer())
    imageMime = file.type
  } else {
    const refUrl = String(formData.get('referencePublicUrl') ?? '').trim()
    if (refUrl && /^https?:\/\//i.test(refUrl)) {
      try {
        const res = await fetch(refUrl, { signal: AbortSignal.timeout(15_000), cache: 'no-store' })
        if (res.ok) {
          imageMime = res.headers.get('content-type')?.split(';')[0] || 'image/jpeg'
          imageBuffer = Buffer.from(await res.arrayBuffer())
        }
      } catch {
        /* se reporta abajo */
      }
    }
  }

  if (!imageBuffer || imageBuffer.length < 500) {
    return { ok: false, message: 'Sube primero la foto de la prenda o elige un producto con foto para poder modelarla.' }
  }

  const prompt = buildAiModelPrompt(cfg, angle)
  const seed = Number(formData.get('seed') ?? '') || Math.floor(Math.random() * 900_000) + 100
  const requestedMode = String(formData.get('enginePreference') ?? 'auto')
  const serverProvider = activeAiProvider()
  const provider: AiProvider = requestedMode === 'free' ? 'hf-kontext' : serverProvider

  try {
    if (provider === 'gemini') {
      const dataUrl = await generateWithGemini(prompt, imageBuffer.toString('base64'), imageMime)
      return {
        ok: true,
        provider: 'gemini',
        item: { angle, label, prompt, dataUrl, engineUsed: 'Gemini Image' },
      }
    }

    // Motor gratuito Imagen-a-Imagen: 3 reintentos automáticos en FLUX.1-Kontext-dev (+ respaldo Qwen si hay HF_TOKEN)
    try {
      const dataUrl = await generateWithGradioSpace({
        spaceUrl: HF_KONTEXT_SPACE,
        imageBuffer,
        imageMime,
        prompt,
        seed,
        kind: 'kontext',
        maxAttempts: 3,
      })
      return {
        ok: true,
        provider: 'hf-kontext',
        item: { angle, label, prompt, dataUrl, engineUsed: 'FLUX.1 Kontext (Gratis)' },
      }
    } catch (kontextErr) {
      if (!hfToken()) throw kontextErr
      payload.logger.warn({ err: kontextErr, angle }, 'FLUX.1-Kontext falló tras 3 intentos, intentando respaldo Qwen-Image-Edit')
      const dataUrl = await generateWithGradioSpace({
        spaceUrl: HF_QWEN_SPACE,
        imageBuffer,
        imageMime,
        prompt,
        seed,
        kind: 'qwen',
        maxAttempts: 2,
      })
      return {
        ok: true,
        provider: 'hf-kontext',
        item: { angle, label, prompt, dataUrl, engineUsed: 'Qwen Image Edit (Gratis)' },
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error generando esta vista.'
    payload.logger.warn({ err, angle, provider }, 'Fallo al generar vista de modelaje IA')
    return {
      ok: true,
      provider,
      item: { angle, label, prompt, dataUrl: null, error: msg },
    }
  }
}
