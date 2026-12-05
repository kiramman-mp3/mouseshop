import { describe, expect, it } from 'vitest'

import { calculateMiamiQuote, type MiamiQuoteInput } from '@/lib/miamiQuote'

const base: MiamiQuoteInput = {
  usPrice: 100,
  quantity: 1,
  usTaxPct: 7,
  shippingToMiami: 0,
  weightLb: 3,
  courierRatePerLb: 5,
  importTaxPct: 0,
  marginPct: 20,
  depositPct: 50,
}

describe('calculateMiamiQuote', () => {
  it('desglosa costo, margen, total y anticipo', () => {
    const q = calculateMiamiQuote(base)
    expect(q.productCost).toBe(100)
    expect(q.usTax).toBe(7)
    expect(q.freight).toBe(15)
    expect(q.cost).toBe(122)
    expect(q.margin).toBe(24.4)
    expect(q.total).toBe(146.4)
    expect(q.deposit).toBe(73.2)
    expect(q.balance).toBe(73.2)
  })

  it('multiplica por la cantidad y aplica impuestos de importación', () => {
    const q = calculateMiamiQuote({ ...base, quantity: 2, importTaxPct: 10, shippingToMiami: 8 })
    expect(q.productCost).toBe(200)
    expect(q.usTax).toBe(14)
    expect(q.importTax).toBe(23.7) // (200 + 14 + 8 + 15) * 10 %
    expect(q.cost).toBe(260.7)
  })

  it('respeta la ganancia mínima', () => {
    const q = calculateMiamiQuote({ ...base, usPrice: 10, weightLb: 1, minMargin: 10 })
    expect(q.margin).toBe(10)
  })

  it('redondea a centavos', () => {
    const q = calculateMiamiQuote({ ...base, usPrice: 19.99, usTaxPct: 6.5 })
    expect(q.usTax).toBe(1.3)
    expect(Number.isInteger(q.total * 100)).toBe(true)
  })

  it('rechaza valores inválidos', () => {
    expect(() => calculateMiamiQuote({ ...base, usPrice: -1 })).toThrow()
    expect(() => calculateMiamiQuote({ ...base, quantity: 0 })).toThrow()
    expect(() => calculateMiamiQuote({ ...base, quantity: 1.5 })).toThrow()
    expect(() => calculateMiamiQuote({ ...base, depositPct: 120 })).toThrow()
    expect(() => calculateMiamiQuote({ ...base, weightLb: Number.NaN })).toThrow()
  })
})
