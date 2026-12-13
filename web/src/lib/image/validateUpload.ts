import { randomBytes } from 'node:crypto'
import sharp from 'sharp'

const ALLOWED_FORMATS: Record<string, { mimetype: string; ext: string }> = {
  jpeg: { mimetype: 'image/jpeg', ext: 'jpg' },
  png: { mimetype: 'image/png', ext: 'png' },
  webp: { mimetype: 'image/webp', ext: 'webp' },
}

const MAX_DIMENSION = 8000

export type ValidatedImage =
  | { ok: true; file: { data: Buffer; mimetype: string; name: string; size: number } }
  | { ok: false; error: string }

/**
 * Valida los bytes reales de una imagen subida por un cliente público (no confía en file.type):
 * acepta solo JPEG, PNG o WebP (rechaza SVG y ejecutables), limita resolución y asigna nombre aleatorio.
 */
export async function validateCustomerImage(data: Buffer, prefix: string, maxBytes = 6 * 1024 * 1024): Promise<ValidatedImage> {
  if (!data.length) return { ok: false, error: 'Elige una imagen válida.' }
  if (data.length > maxBytes) return { ok: false, error: 'La imagen pesa más de 6 MB. Envía una captura más liviana.' }

  try {
    const meta = await sharp(data, { limitInputPixels: MAX_DIMENSION * MAX_DIMENSION }).metadata()
    const allowed = meta.format ? ALLOWED_FORMATS[meta.format] : undefined
    if (!allowed || !meta.width || !meta.height) {
      return { ok: false, error: 'Usa una foto o captura en formato JPG, PNG o WebP.' }
    }
    if (meta.width > MAX_DIMENSION || meta.height > MAX_DIMENSION) {
      return { ok: false, error: 'La imagen es demasiado grande. Envíala con menor resolución.' }
    }
    const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'archivo'
    const token = randomBytes(16).toString('hex')
    return {
      ok: true,
      file: {
        data,
        mimetype: allowed.mimetype,
        name: `${safePrefix}-${token}.${allowed.ext}`,
        size: data.length,
      },
    }
  } catch {
    return { ok: false, error: 'No pudimos leer esa imagen. Usa una foto o captura en JPG, PNG o WebP.' }
  }
}
