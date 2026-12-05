import { describe, expect, it } from 'vitest'

import { discountPct, formatUSD } from '@/lib/format'

describe('formatUSD', () => {
  it('muestra el signo de dólar y dos decimales', () => {
    expect(formatUSD(85)).toBe('$85,00')
    expect(formatUSD(1250.5)).toBe('$1.250,50')
  })
})

describe('discountPct', () => {
  it('calcula el porcentaje redondeado', () => {
    expect(discountPct(125, 100)).toBe(20)
    expect(discountPct(99, 79)).toBe(20)
  })

  it('devuelve 0 si no hay rebaja', () => {
    expect(discountPct(100, 100)).toBe(0)
    expect(discountPct(0, 10)).toBe(0)
  })
})
