export type CartItem = {
  productId: number
  variantId: string | null
  slug: string
  name: string
  brand: string | null
  size: string | null
  image: string
  unitPrice: number
  quantity: number
  maxStock: number
}

export const itemKey = (i: Pick<CartItem, 'productId' | 'variantId'>) => `${i.productId}:${i.variantId ?? '-'}`

const clamp = (n: number, max: number) => Math.max(0, Math.min(Math.floor(n), max))

/** Agrega un producto; si ya está, suma la cantidad sin pasar del stock. */
export function addItem(items: CartItem[], item: CartItem): CartItem[] {
  const key = itemKey(item)
  const existing = items.find((i) => itemKey(i) === key)
  if (!existing) {
    const quantity = clamp(item.quantity, item.maxStock)
    return quantity > 0 ? [...items, { ...item, quantity }] : items
  }
  return items.map((i) =>
    itemKey(i) === key ? { ...i, ...item, quantity: clamp(i.quantity + item.quantity, item.maxStock) } : i,
  )
}

/** Cambia la cantidad; en 0 lo quita. */
export function setQuantity(items: CartItem[], key: string, quantity: number): CartItem[] {
  return items
    .map((i) => (itemKey(i) === key ? { ...i, quantity: clamp(quantity, i.maxStock) } : i))
    .filter((i) => i.quantity > 0)
}

export const removeItem = (items: CartItem[], key: string) => items.filter((i) => itemKey(i) !== key)

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0)

export const cartSubtotal = (items: CartItem[]) =>
  Math.round(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0) * 100) / 100
