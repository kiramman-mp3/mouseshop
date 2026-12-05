import { describe, expect, it } from 'vitest'

import { toSlug } from '@/fields/slug'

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
