import { describe, expect, it } from 'vitest'

import { miamiTrackingCode, orderNumber, randomCode } from '@/lib/codes'

describe('códigos', () => {
  it('no usa caracteres que se confunden', () => {
    const sample = Array.from({ length: 200 }, () => randomCode(8)).join('')
    expect(sample).not.toMatch(/[01OIL]/)
  })

  it('arma el número de pedido con la fecha', () => {
    expect(orderNumber(new Date(2026, 11, 4))).toMatch(/^MS-261204-[2-9A-Z]{4}$/)
  })

  it('arma el código de seguimiento de Miami', () => {
    expect(miamiTrackingCode()).toMatch(/^MIA-[2-9A-Z]{6}$/)
  })
})
