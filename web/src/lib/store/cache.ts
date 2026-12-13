export const CACHE_TAGS = {
  settings: 'store-settings',
  categories: 'store-categories',
  brands: 'store-brands',
  products: 'store-products',
} as const

type Entry = { value: unknown; expiresAt: number; tags: Set<string> }

const store = new Map<string, Entry>()
const inFlight = new Map<string, Promise<unknown>>()

/**
 * Caché en memoria con expiración por tiempo e invalidación por etiquetas.
 * No depende de `next/cache`, así funciona igual en Next.js, scripts CLI y pruebas,
 * y no dispara refrescos inesperados del router al guardar desde Server Actions.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- firma genérica para preservar argumentos y retorno
export function cachedQuery<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  keyParts: string[],
  opts: { revalidate: number; tags: string[]; forceEnable?: boolean },
): T {
  const prefix = keyParts.join(':')
  return (async (...args: Parameters<T>) => {
    if (process.env.VITEST && !opts.forceEnable) return fn(...args)
    const key = args.length ? `${prefix}:${JSON.stringify(args)}` : prefix
    const now = Date.now()
    const hit = store.get(key)
    if (hit && hit.expiresAt > now) return hit.value

    const pending = inFlight.get(key)
    if (pending) return pending

    const promise = fn(...args)
      .then((value) => {
        store.set(key, { value, expiresAt: Date.now() + opts.revalidate * 1000, tags: new Set(opts.tags) })
        return value
      })
      .finally(() => {
        inFlight.delete(key)
      })
    inFlight.set(key, promise)
    return promise
  }) as T
}

/** Invalida de inmediato todas las entradas asociadas a las etiquetas indicadas. */
export function revalidateStore(...tags: string[]) {
  if (!tags.length) return
  for (const [key, entry] of store) {
    if (tags.some((t) => entry.tags.has(t))) store.delete(key)
  }
}

/** Limpia toda la caché en memoria (útil en pruebas). */
export function clearStoreCache() {
  store.clear()
  inFlight.clear()
}
