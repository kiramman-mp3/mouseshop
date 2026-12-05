/**
 * Achica las fotos en el navegador antes de subirlas. Una foto de celular pesa 3–8 MB;
 * en Vercel una petición no puede pasar de 4,5 MB, y por datos móviles subirla tarda.
 */

export const MAX_SIDE = 1800
const QUALITY = 0.82
/** Por debajo de este peso no vale la pena tocar la foto. */
const SKIP_BELOW = 900 * 1024

/** Medidas que caben en un cuadrado de `max` sin deformar ni agrandar. */
export function fitWithin(width: number, height: number, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** Devuelve una versión JPEG más liviana, o la original si no se puede o no conviene. */
export async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.size < SKIP_BELOW) return file
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const { width, height } = fitWithin(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.fillStyle = '#ffffff' // las capturas PNG con transparencia no quedan negras
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg', lastModified: file.lastModified })
  } catch {
    return file // por ejemplo, HEIC en un navegador que no lo abre: se sube tal cual
  }
}

/** Reemplaza el archivo elegido en un <input type="file"> por su versión liviana. */
export async function shrinkInputFile(input: HTMLInputElement): Promise<File | null> {
  const original = input.files?.[0]
  if (!original) return null
  const small = await shrinkImage(original)
  if (small !== original && typeof DataTransfer !== 'undefined') {
    const dt = new DataTransfer()
    dt.items.add(small)
    input.files = dt.files
  }
  return small
}
