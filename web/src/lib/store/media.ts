import type { Media } from '@/payload-types'

export type ImageSize = 'thumb' | 'card' | 'full'

/** URL de una foto de Payload en el tamaño pedido (cae al original si no existe). */
export function mediaUrl(media: number | Media | null | undefined, size: ImageSize = 'card'): string | null {
  if (!media || typeof media === 'number') return null
  return media.sizes?.[size]?.url ?? media.url ?? null
}

export function firstImage(images: (number | Media)[] | null | undefined, size: ImageSize = 'card') {
  const media = images?.find((m): m is Media => typeof m === 'object')
  const src = mediaUrl(media, size)
  return src ? { src, alt: media?.alt ?? '' } : null
}
