import { describe, expect, it } from 'vitest'

import { fitWithin, shrinkImage } from '@/lib/image/shrink'

describe('achicar fotos antes de subirlas', () => {
  it('reduce el lado mayor a 1800 px sin deformar', () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 1800, height: 1350 })
    expect(fitWithin(3024, 4032)).toEqual({ width: 1350, height: 1800 })
  })

  it('no agranda fotos pequeñas', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 })
  })

  it('deja igual los archivos livianos o que no son imagen', async () => {
    const small = new File([new Uint8Array(1000)], 'a.jpg', { type: 'image/jpeg' })
    const pdf = new File([new Uint8Array(2_000_000)], 'a.pdf', { type: 'application/pdf' })
    expect(await shrinkImage(small)).toBe(small)
    expect(await shrinkImage(pdf)).toBe(pdf)
  })
})
