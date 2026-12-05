import { describe, expect, it } from 'vitest'

import { applyCoupon, type CouponRule, normalizeEcuadorMobile, quoteShipping, type ShippingZone } from '@/lib/checkout'

const zones: ShippingZone[] = [
  { name: 'Tungurahua', price: 3, days: '1 a 2 días', provinces: ['Tungurahua'] },
  { name: 'Costa', price: 6, provinces: ['Guayas'] },
]

describe('quoteShipping', () => {
  it('retiro en el local es gratis', () => {
    expect(quoteShipping('retiro', null, 50, zones)).toMatchObject({ cost: 0, free: true })
  })
  it('cobra según la zona de la provincia', () => {
    expect(quoteShipping('servientrega', 'Guayas', 50, zones, 150)).toMatchObject({ cost: 6, zone: 'Costa', free: false })
  })
  it('es gratis desde el monto configurado', () => {
    expect(quoteShipping('servientrega', 'Tungurahua', 150, zones, 150)).toMatchObject({ cost: 0, free: true })
  })
  it('devuelve null si la provincia no tiene zona', () => {
    expect(quoteShipping('servientrega', 'Galápagos', 50, zones)).toBeNull()
    expect(quoteShipping('servientrega', '', 50, zones)).toBeNull()
  })
})

describe('applyCoupon', () => {
  const black: CouponRule = { code: 'BLACK20', type: 'porcentaje', value: 20, excludedCategoryIds: [9], active: true }
  const lines = [
    { categoryId: 3, parentCategoryId: 1, total: 100 },
    { categoryId: 12, parentCategoryId: 9, total: 500 }, // tecnología: excluida por la categoría padre
  ]

  it('aplica el % solo a lo que no está excluido', () => {
    expect(applyCoupon(black, lines)).toEqual({ ok: true, discount: 20, eligibleSubtotal: 100 })
  })
  it('un monto fijo no supera lo elegible', () => {
    expect(applyCoupon({ ...black, type: 'monto', value: 150 }, lines)).toMatchObject({ ok: true, discount: 100 })
  })
  it('rechaza cupones vencidos, futuros, inactivos o sin productos elegibles', () => {
    const now = new Date('2026-12-05T17:00:00Z')
    expect(applyCoupon({ ...black, validUntil: '2026-12-01' }, lines, now).ok).toBe(false)
    expect(applyCoupon({ ...black, validFrom: '2026-12-24' }, lines, now).ok).toBe(false)
    expect(applyCoupon({ ...black, active: false }, lines, now).ok).toBe(false)
    expect(applyCoupon(black, [lines[1]], now).ok).toBe(false)
    expect(applyCoupon(null, lines, now).ok).toBe(false)
  })
  it('es válido todo el último día', () => {
    expect(applyCoupon({ ...black, validUntil: '2026-12-05' }, lines, new Date('2026-12-06T03:00:00Z') /* 22:00 del 5 en Ecuador */).ok).toBe(true)
  })
  it('respeta la compra mínima', () => {
    expect(applyCoupon({ ...black, minPurchase: 1000 }, lines)).toMatchObject({ ok: false })
  })
})

describe('normalizeEcuadorMobile', () => {
  it('acepta celulares de Ecuador en varios formatos', () => {
    expect(normalizeEcuadorMobile('099 644 0430')).toBe('0996440430')
    expect(normalizeEcuadorMobile('+593 99 644 0430')).toBe('0996440430')
  })
  it('rechaza números que no son celulares', () => {
    expect(normalizeEcuadorMobile('032 123 456')).toBeNull()
    expect(normalizeEcuadorMobile('12345')).toBeNull()
  })
})
