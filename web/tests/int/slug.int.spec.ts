import { describe, expect, it } from 'vitest'

import { toSlug, uniqueSlug } from '@/fields/slug'

describe('uniqueSlug', () => {
  it('agrega un número si el slug está ocupado', async () => {
    const taken = new Set(['zapatilla-puma', 'zapatilla-puma-2'])
    expect(await uniqueSlug('zapatilla-puma', async (s) => taken.has(s))).toBe('zapatilla-puma-3')
    expect(await uniqueSlug('pupo-nike', async (s) => taken.has(s))).toBe('pupo-nike')
  })
})

describe('toSlug', () => {
  it('quita tildes, eñes y símbolos', () => {
    expect(toSlug('Tecnología')).toBe('tecnologia')
    expect(toSlug('Pupos (fútbol)')).toBe('pupos-futbol')
    expect(toSlug('Niño Año')).toBe('nino-ano')
  })

  it('convierte & en "y" y limpia guiones sobrantes', () => {
    expect(toSlug('  Marx & Dutch!  ')).toBe('marx-y-dutch')
  })
})
