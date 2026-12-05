'use client'

import { useEffect } from 'react'

import { trackView } from '@/app/(frontend)/producto/[slug]/actions'

/** Cuenta la visita una sola vez por sesión del navegador. */
export function ViewTracker({ productId }: { productId: number }) {
  useEffect(() => {
    const key = `ms-visto-${productId}`
    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
    } catch {
      return
    }
    trackView(productId).catch(() => undefined)
  }, [productId])
  return null
}
