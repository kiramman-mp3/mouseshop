import { beforeEach, describe, expect, it } from 'vitest'

import { CACHE_TAGS, cachedQuery, clearStoreCache, revalidateStore } from '@/lib/store/cache'

describe('store cache', () => {
  beforeEach(() => clearStoreCache())

  it('reutiliza el resultado hasta que se invalida su etiqueta', async () => {
    let calls = 0
    const load = cachedQuery(
      async (slug: string) => ({ slug, calls: ++calls }),
      ['test-load'],
      { revalidate: 60, tags: [CACHE_TAGS.products], forceEnable: true },
    )

    expect(await load('calzado')).toEqual({ slug: 'calzado', calls: 1 })
    expect(await load('calzado')).toEqual({ slug: 'calzado', calls: 1 })
    expect(await load('ropa')).toEqual({ slug: 'ropa', calls: 2 })

    revalidateStore(CACHE_TAGS.settings)
    expect(await load('calzado')).toEqual({ slug: 'calzado', calls: 1 })

    revalidateStore(CACHE_TAGS.products)
    expect(await load('calzado')).toEqual({ slug: 'calzado', calls: 3 })
  })

  it('vuelve a consultar cuando vence el tiempo de vida', async () => {
    let calls = 0
    const load = cachedQuery(async () => ++calls, ['test-ttl'], {
      revalidate: 0.01,
      tags: [CACHE_TAGS.settings],
      forceEnable: true,
    })

    expect(await load()).toBe(1)
    await new Promise((r) => setTimeout(r, 25))
    expect(await load()).toBe(2)
  })
})
