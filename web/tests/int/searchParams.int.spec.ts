import { describe, expect, it } from 'vitest'

import { catalogHref, parseCatalogParams } from '@/lib/store/searchParams'

describe('parámetros del catálogo', () => {
  it('lee filtros válidos y descarta los inválidos', () => {
    expect(parseCatalogParams({ q: 'nike', marca: 'nike', orden: 'precio-asc', pagina: '2', conprecio: '1', talla: '42.5 EUR' })).toEqual({
      q: 'nike',
      brand: 'nike',
      audience: undefined,
      priced: true,
      size: '42.5 EUR',
      sort: 'precio-asc',
      page: 2,
    })
    const bad = parseCatalogParams({ orden: 'hack', pagina: '-3' })
    expect(bad.sort).toBe('nuevos')
    expect(bad.page).toBe(1)
    expect(bad.size).toBeUndefined()
  })

  it('cambia un filtro, conserva el resto y vuelve a la página 1', () => {
    expect(catalogHref('/catalogo/calzado', { marca: 'nike', pagina: '3' }, { publico: 'mujer' })).toBe(
      '/catalogo/calzado?marca=nike&publico=mujer',
    )
    expect(catalogHref('/catalogo', { marca: 'nike' }, { marca: null })).toBe('/catalogo')
  })
})
