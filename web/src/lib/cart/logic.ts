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
  madeToOrder?: boolean
  leadTime?: string | null
}

export const MAX_MADE_TO_ORDER_QTY = 10

export const itemKey = (i: Pick<CartItem, 'productId' | 'variantId'>) => `${i.productId}:${i.variantId ?? '-'}`

export const effectiveMaxStock = (i: Pick<CartItem, 'maxStock' | 'madeToOrder'>) =>
  i.madeToOrder ? Math.max(i.maxStock, MAX_MADE_TO_ORDER_QTY) : i.maxStock

const clamp = (n: number, max: number) => Math.max(0, Math.min(Math.floor(n), max))

/** Agrega un producto; si ya está, suma la cantidad sin pasar del stock (o del tope de bajo pedido). */
export function addItem(items: CartItem[], item: CartItem): CartItem[] {
  const key = itemKey(item)
  const limit = effectiveMaxStock(item)
  const existing = items.find((i) => itemKey(i) === key)
  if (!existing) {
    const quantity = clamp(item.quantity, limit)
    return quantity > 0 ? [...items, { ...item, quantity }] : items
  }
  return items.map((i) =>
    itemKey(i) === key ? { ...i, ...item, quantity: clamp(i.quantity + item.quantity, limit) } : i,
  )
}

/** Cambia la cantidad; en 0 lo quita. */
export function setQuantity(items: CartItem[], key: string, quantity: number): CartItem[] {
  return items
    .map((i) => (itemKey(i) === key ? { ...i, quantity: clamp(quantity, effectiveMaxStock(i)) } : i))
    .filter((i) => i.quantity > 0)
}

export const removeItem = (items: CartItem[], key: string) => items.filter((i) => itemKey(i) !== key)

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0)

export const cartSubtotal = (items: CartItem[]) =>
  Math.round(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0) * 100) / 100
