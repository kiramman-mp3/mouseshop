import { describe, expect, it } from 'vitest'

import { compareSizes, hasSizeInStock, parseSizes, sizeGroup, sizeTokens } from '@/lib/sizes'

describe('parseSizes', () => {
  it.each([
    ['Talla S', ['S']],
    ['Talla XL - S y L', ['S', 'L', 'XL']],
    ['Talla S y M disponible', ['S', 'M']],
    ['Talla SyM disponible', ['S', 'M']],
    ['Talla XS-S y M disponible', ['XS', 'S', 'M']],
    ['Talla 37EUR', ['37 EUR']],
    ['Tallas disponibles en 36.5- 38.5 y 39EUR', ['36.5 EUR', '38.5 EUR', '39 EUR']],
    ['tallas en PUPILLO NIKE para niñ@; Tallas disponibles en 35.5 - 36 - 37.5 - 35EUR', ['35 EUR', '35.5 EUR', '36 EUR', '37.5 EUR']],
    ['tallas disponibles en 7US - 8US y 8.US', ['7 US', '8 US']],
    ['Talla única disponible en 9US o 42.5EUR', ['9 US / 42.5 EUR']],
    ['tallas disponibles en 6Y - 4Y - 5.5Y y 3Y', ['3Y', '4Y', '5.5Y', '6Y']],
    ['Talla 4-5 años', ['4-5 años']],
    ['Talla 6-7años', ['6-7 años']],
    ['Talla para 2 y 4 años disponible', ['2 años', '4 años']],
    ['Tallas disponibles en W24-L28 y W26-L28', ['W24-L28', 'W26-L28']],
    ['Talla 30-30 y 32-30 disponible en ese color', ['30-30', '32-30']],
    ['talla 8S-W29', ['8S-W29']],
    ['Talla 2 -4 y 6 disponible', ['2', '4', '6']],
    ['tallas disponibles en excelente precio APROVECHA YA', []],
    ['TALLA ÚNICA', []],
    ['', []],
  ])('%s', (text, expected) => {
    expect(parseSizes(text)).toEqual(expected)
  })
})

describe('filtro por talla', () => {
  it('separa las tallas dobles', () => {
    expect(sizeTokens('9 US / 42.5 EUR')).toEqual(['9 US', '42.5 EUR'])
    expect(sizeTokens('M')).toEqual(['M'])
    expect(sizeTokens(null)).toEqual([])
  })
  it('agrupa por sistema', () => {
    expect(sizeGroup('XL')).toBe('Letras')
    expect(sizeGroup('38.5 EUR')).toBe('EUR')
    expect(sizeGroup('9 US')).toBe('US')
    expect(sizeGroup('4-5 años')).toBe('Niños')
    expect(sizeGroup('6Y')).toBe('Niños')
    expect(sizeGroup('W24-L28')).toBe('Otras')
  })
  it('ordena por grupo y dentro del grupo', () => {
    expect(['9 US', 'XL', '38 EUR', 'S', '36.5 EUR', '4-5 años', '8.5 US'].sort(compareSizes)).toEqual([
      'S', 'XL', '36.5 EUR', '38 EUR', '8.5 US', '9 US', '4-5 años',
    ])
  })
  it('solo cuenta tallas con stock', () => {
    const variants = [{ size: '9 US / 42.5 EUR', stock: 1 }, { size: '10 US', stock: 0 }]
    expect(hasSizeInStock(variants, '42.5 EUR')).toBe(true)
    expect(hasSizeInStock(variants, '10 US')).toBe(false)
    expect(hasSizeInStock(variants, '2 US')).toBe(false)
  })
})
