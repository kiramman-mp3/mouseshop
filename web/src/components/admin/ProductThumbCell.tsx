/* eslint-disable @next/next/no-img-element -- miniatura dentro de la tabla del panel */
import Link from 'next/link'
import type { DefaultServerCellComponentProps } from 'payload'

import { mediaUrl } from '@/lib/store/media'
import type { Media } from '@/payload-types'

/** Miniatura de la primera foto en la lista de productos del panel. */
export async function ProductThumbCell({ rowData, payload, linkURL }: DefaultServerCellComponentProps) {
  const first = Array.isArray(rowData?.images) ? rowData.images[0] : null
  let src: string | null = null
  if (typeof first === 'object' && first && ('sizes' in first || 'url' in first)) {
    src = mediaUrl(first as Media, 'thumb')
  } else {
    const id = typeof first === 'object' && first ? first.id : first
    if (id != null) {
      const media = await payload.findByID({ collection: 'media', id, depth: 0, overrideAccess: true, disableErrors: true })
      src = media ? mediaUrl(media as Media, 'thumb') : null
    }
  }
  const img = src ? (
    <img src={src} alt="" width={48} height={48} style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 8, display: 'block' }} />
  ) : (
    <span style={{ display: 'block', width: 48, height: 48, borderRadius: 8, background: 'var(--theme-elevation-100)' }} />
  )
  return linkURL ? <Link href={linkURL}>{img}</Link> : img
}
