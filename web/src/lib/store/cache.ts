import { revalidateTag, unstable_cache } from 'next/cache'

export const CACHE_TAGS = {
  settings: 'store-settings',
  categories: 'store-categories',
  brands: 'store-brands',
  products: 'store-products',
} as const

/**
 * Envuelve consultas de lectura en la caché de datos de Next.js.
 * Fuera de una petición de Next (Vitest, scripts CLI) ejecuta la consulta directo.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- firma genérica para preservar argumentos y retorno
export function cachedQuery<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  keyParts: string[],
  opts: { revalidate: number; tags: string[] },
): T {
  if (process.env.VITEST) return fn
  const wrapped = unstable_cache(fn, keyParts, opts)
  return (async (...args: Parameters<T>) => {
    try {
      return await wrapped(...args)
    } catch (err) {
      if (err instanceof Error && err.message.includes('incrementalCache')) return fn(...args)
      throw err
    }
  }) as T
}

/** Purga etiquetas de caché de inmediato al editar el catálogo, configuración o stock. */
export function revalidateStore(...tags: string[]) {
  for (const tag of tags) {
    try {
      revalidateTag(tag, { expire: 0 })
    } catch {
      // Fuera de una petición HTTP de Next (scripts, pruebas) no existe caché activa.
    }
  }
}
