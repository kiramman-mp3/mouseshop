import { describe, expect, it } from 'vitest'

import { applyStocks, parseMoney, parseReviewFilter, parseReviewInput } from '@/lib/review'

const base = { price: '35', salePrice: '', status: 'publicado', stocks: { a: '2', b: '' } }

describe('revisión rápida del catálogo', () => {
  it('lee precios con coma, punto o signo de dólar', () => {
    expect(parseMoney('35,5')).toBe(35.5)
    expect(parseMoney('$12.99')).toBe(12.99)
    expect(parseMoney('')).toBeNull()
    expect(parseMoney('abc')).toBeNaN()
    expect(parseMoney('-3')).toBeNaN()
    expect(parseMoney('1.999')).toBeNaN()
  })

  it('acepta una fila válida y toma el stock vacío como 0', () => {
    expect(parseReviewInput(base)).toEqual({ ok: true, data: { price: 35, salePrice: null, status: 'publicado', stocks: { a: 2, b: 0 } } })
  })

  it('permite dejar el precio vacío ("Consultar precio")', () => {
    const r = parseReviewInput({ ...base, price: '' })
    expect(r.ok && r.data.price).toBeNull()
  })

  it('rechaza una oferta mayor o igual al precio, o sin precio', () => {
    expect(parseReviewInput({ ...base, salePrice: '35' })).toMatchObject({ ok: false, errors: { salePrice: expect.any(String) } })
    expect(parseReviewInput({ ...base, price: '', salePrice: '10' })).toMatchObject({ ok: false, errors: { salePrice: 'Pon primero el precio normal.' } })
  })

  it('rechaza stock con decimales o negativo y estados desconocidos', () => {
    const r = parseReviewInput({ ...base, status: 'x', stocks: { a: '1.5', b: '-1' } })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['status', 'stock-a', 'stock-b'])
  })

  it('aplica el stock sin tocar las demás propiedades', () => {
    const v = [
      { id: 'a', size: '40 EUR', stock: 1, sku: 'X' },
      { id: 'b', size: '41 EUR', stock: 1 },
    ]
    expect(applyStocks(v, { a: 3 })).toEqual([{ id: 'a', size: '40 EUR', stock: 3, sku: 'X' }, v[1]])
  })

  it('usa "sin precio" como filtro por defecto', () => {
    expect(parseReviewFilter('sin-stock')).toBe('sin-stock')
    expect(parseReviewFilter('bajo-pedido')).toBe('bajo-pedido')
    expect(parseReviewFilter('otro')).toBe('sin-precio')
  })

  it('acepta bandera bajo pedido y plazo estimado', () => {
    const r = parseReviewInput({ ...base, madeToOrder: true, leadTime: ' 10 a 15 días hábiles ' })
    expect(r).toEqual({
      ok: true,
      data: {
        price: 35,
        salePrice: null,
        status: 'publicado',
        stocks: { a: 2, b: 0 },
        madeToOrder: true,
        leadTime: '10 a 15 días hábiles',
      },
    })
  })
})
