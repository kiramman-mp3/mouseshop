import { describe, expect, it } from 'vitest'

import { addItem, cartCount, cartSubtotal, type CartItem, itemKey, removeItem, setQuantity } from '@/lib/cart/logic'

const item = (over: Partial<CartItem> = {}): CartItem => ({
  productId: 1,
  variantId: 'v1',
  slug: 'samba',
  name: 'Samba',
  brand: 'Adidas',
  size: '40 EUR',
  image: '/x.jpg',
  unitPrice: 125,
  quantity: 1,
  maxStock: 2,
  ...over,
})

describe('carrito', () => {
  it('suma la cantidad sin pasar del stock', () => {
    let items = addItem([], item())
    items = addItem(items, item({ quantity: 5 }))
    expect(items).toHaveLength(1)
    expect(items[0].quantity).toBe(2)
  })

  it('separa la misma zapatilla en tallas distintas', () => {
    const items = addItem(addItem([], item()), item({ variantId: 'v2', size: '41 EUR' }))
    expect(items).toHaveLength(2)
    expect(cartCount(items)).toBe(2)
  })

  it('no agrega productos sin stock', () => {
    expect(addItem([], item({ maxStock: 0 }))).toEqual([])
  })

  it('permite agregar y sumar productos bajo pedido aunque el stock físico sea 0', () => {
    let items = addItem([], item({ maxStock: 0, madeToOrder: true, leadTime: '7 a 12 días hábiles', quantity: 1 }))
    expect(items).toHaveLength(1)
    expect(items[0].quantity).toBe(1)
    const key = itemKey(items[0])
    items = setQuantity(items, key, 3)
    expect(items[0].quantity).toBe(3)
    items = setQuantity(items, key, 25)
    expect(items[0].quantity).toBe(10)
  })

  it('cambia la cantidad, y en 0 lo quita', () => {
    const items = addItem([], item())
    const key = itemKey(items[0])
    expect(setQuantity(items, key, 2)[0].quantity).toBe(2)
    expect(setQuantity(items, key, 0)).toEqual([])
    expect(removeItem(items, key)).toEqual([])
  })

  it('calcula el subtotal en centavos exactos', () => {
    const items = addItem(addItem([], item({ unitPrice: 19.99, maxStock: 3, quantity: 3 })), item({ variantId: 'v9', unitPrice: 0.1 }))
    expect(cartSubtotal(items)).toBe(60.07)
  })
})
