import { discountPct } from './format'
import { parseMoney } from './review'

export type StudioMode = 'catalogo' | 'flyer'
export type CatalogFormat = 'cuadrado' | 'vertical' | 'original'
export type FlyerFormat = 'post' | 'historia'
export type StudioTheme = 'tinta' | 'hueso'
export type WatermarkPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center'
export type WatermarkStyle = 'logo-blanco' | 'sello-blanco' | 'logo-oscuro'
export type ImageFit = 'cover' | 'contain'

export type StudioBadge = '' | 'nuevo' | 'bajo-pedido' | 'ultimas' | 'original'

export const STUDIO_BADGE_LABELS: Record<Exclude<StudioBadge, ''>, string> = {
  nuevo: 'RECIÉN LLEGADO',
  'bajo-pedido': 'BAJO PEDIDO',
  ultimas: 'ÚLTIMAS UNIDADES',
  original: '100% ORIGINAL EE. UU.',
}

export const WATERMARK_ASSETS: Record<WatermarkStyle, { label: string; src: string; darkPill?: boolean }> = {
  'logo-blanco': { label: 'Logo Mouse Shop (blanco)', src: '/brand/mouseshop-logo-negativo.svg', darkPill: true },
  'sello-blanco': { label: 'Sello circular (blanco)', src: '/brand/mouseshop-sello-negativo-fondo.svg' },
  'logo-oscuro': { label: 'Logo Mouse Shop (oscuro)', src: '/brand/mouseshop-logo.svg' },
}

export const BRAND_COLORS = {
  tinta: '#121212',
  tintaSuave: '#1E1D1B',
  hueso: '#F3EFE6',
  huesoOscuro: '#E4DEC9',
  queso: '#F6C343',
  oferta: '#E5482F',
  raton: '#5E5D58',
  blanco: '#FFFFFF',
} as const

export const ALLOWED_STUDIO_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp'])
export const MAX_STUDIO_UPLOAD_BYTES = 10 * 1024 * 1024

/** Calcula las dimensiones de salida en píxeles para el lienzo del estudio. */
export function getCanvasDimensions(
  mode: StudioMode,
  format: CatalogFormat | FlyerFormat,
  naturalWidth = 1080,
  naturalHeight = 1080,
): { width: number; height: number } {
  if (mode === 'flyer') {
    return format === 'historia' ? { width: 1080, height: 1920 } : { width: 1080, height: 1080 }
  }
  if (format === 'cuadrado') return { width: 1080, height: 1080 }
  if (format === 'vertical') return { width: 1080, height: 1350 }

  // Original: mantiene relación de aspecto con lado mayor acotado a 1400 px
  const safeW = Math.max(1, naturalWidth || 1080)
  const safeH = Math.max(1, naturalHeight || 1080)
  const maxSide = 1400
  const minSide = 800
  const longest = Math.max(safeW, safeH)
  const scale = longest > maxSide ? maxSide / longest : longest < minSide ? minSide / longest : 1
  return {
    width: Math.round(safeW * scale),
    height: Math.round(safeH * scale),
  }
}

/** Calcula coordenadas de recorte (cover) o encaje (contain) dentro de una caja destino. */
export function getImageFitRect(
  srcW: number,
  srcH: number,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  fit: ImageFit,
): { sx: number; sy: number; sw: number; sh: number; dx: number; dy: number; dw: number; dh: number } {
  const safeSrcW = Math.max(1, srcW)
  const safeSrcH = Math.max(1, srcH)
  const srcRatio = safeSrcW / safeSrcH
  const boxRatio = boxW / boxH

  if (fit === 'cover') {
    if (srcRatio > boxRatio) {
      const sh = safeSrcH
      const sw = sh * boxRatio
      return { sx: (safeSrcW - sw) / 2, sy: 0, sw, sh, dx: boxX, dy: boxY, dw: boxW, dh: boxH }
    }
    const sw = safeSrcW
    const sh = sw / boxRatio
    return { sx: 0, sy: (safeSrcH - sh) / 2, sw, sh, dx: boxX, dy: boxY, dw: boxW, dh: boxH }
  }

  // contain
  let dw = boxW
  let dh = boxH
  if (srcRatio > boxRatio) {
    dh = boxW / srcRatio
  } else {
    dw = boxH * srcRatio
  }
  return {
    sx: 0,
    sy: 0,
    sw: safeSrcW,
    sh: safeSrcH,
    dx: boxX + (boxW - dw) / 2,
    dy: boxY + (boxH - dh) / 2,
    dw,
    dh,
  }
}

/** Posición del logo/sello de marca de agua en el lienzo. */
export function getWatermarkRect(
  canvasW: number,
  canvasH: number,
  logoAspect: number,
  position: WatermarkPosition,
  scalePct: number,
): { x: number; y: number; width: number; height: number } {
  const clampedScale = Math.min(45, Math.max(10, scalePct)) / 100
  const baseSide = Math.min(canvasW, canvasH)
  const width = Math.round(baseSide * clampedScale)
  const height = Math.round(width / Math.max(0.2, logoAspect))
  const pad = Math.round(baseSide * 0.045)

  switch (position) {
    case 'top-left':
      return { x: pad, y: pad, width, height }
    case 'top-right':
      return { x: canvasW - width - pad, y: pad, width, height }
    case 'bottom-left':
      return { x: pad, y: canvasH - height - pad, width, height }
    case 'center':
      return { x: Math.round((canvasW - width) / 2), y: Math.round((canvasH - height) / 2), width, height }
    case 'bottom-right':
    default:
      return { x: canvasW - width - pad, y: canvasH - height - pad, width, height }
  }
}

/** Parsea precio normal y oferta para la plantilla de flyer/historia. */
export function parseStudioPricing(
  priceRaw: string,
  salePriceRaw: string,
): { price: number | null; salePrice: number | null; discount: number } {
  const p = parseMoney(priceRaw)
  const s = parseMoney(salePriceRaw)
  const price = p != null && !Number.isNaN(p) ? p : null
  const salePrice = s != null && !Number.isNaN(s) && price != null && s < price ? s : null
  const discount = price != null && salePrice != null ? discountPct(price, salePrice) : 0
  return { price, salePrice, discount }
}

/** Genera un nombre de archivo limpio para descargar o subir a Medios. */
export function buildExportFilename(title: string, mode: StudioMode, format: CatalogFormat | FlyerFormat, ext = 'png'): string {
  const slug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  const base = slug || 'producto'
  return `mouseshop-${base}-${mode}-${format}.${ext}`
}

/** Valida tipo MIME y tamaño antes de guardar una imagen procesada en Payload Media. */
export function validateStudioUpload(mime: string, sizeBytes: number): { ok: true } | { ok: false; error: string } {
  if (!ALLOWED_STUDIO_MIMES.has(mime)) {
    return { ok: false, error: 'Solo se permiten imágenes PNG, JPG o WebP.' }
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return { ok: false, error: 'La imagen está vacía.' }
  }
  if (sizeBytes > MAX_STUDIO_UPLOAD_BYTES) {
    return { ok: false, error: 'La imagen supera el límite de 10 MB.' }
  }
  return { ok: true }
}
