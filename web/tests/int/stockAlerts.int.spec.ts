import { describe, expect, it } from 'vitest'

import { lowStock } from '@/lib/stockAlerts'

const products = [
  { id: 1, name: 'Zapatilla A', variants: [{ size: '38', stock: 0 }, { size: '39', stock: 1 }] },
  { id: 2, name: 'Camiseta B', variants: [{ size: 'M', stock: 3 }, { size: 'L', stock: 2 }] },
  { id: 3, name: 'Gorra C', variants: [{ stock: 0 }] },
  { id: 4, name: 'Sin variantes', variants: [] },
]

describe('lowStock', () => {
  it('lista los productos con stock igual o menor al límite, primero los agotados', () => {
    const r = lowStock(products, 1)
    expect(r.map((a) => a.id)).toEqual([3, 4, 1])
    expect(r[2]).toMatchObject({ total: 1, sizesLeft: ['39'], soldOut: false })
    expect(r[0].soldOut).toBe(true)
  })
  it('respeta el límite configurado', () => {
    expect(lowStock(products, 5).map((a) => a.id)).toContain(2)
    expect(lowStock(products, 0).map((a) => a.id)).toEqual([3, 4])
  })
  it('no cuenta stock negativo', () => {
    expect(lowStock([{ id: 9, name: 'X', variants: [{ size: 'S', stock: -2 }, { size: 'M', stock: 1 }] }], 1)[0].total).toBe(1)
  })
})
