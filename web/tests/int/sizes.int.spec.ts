import { describe, expect, it } from 'vitest'

import { parseSizes } from '@/lib/sizes'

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
