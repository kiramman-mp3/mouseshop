import type { Payload, PayloadRequest } from 'payload'

export type StockLine = { productId: number; variantId: string | null | undefined; quantity: number }

export type StockAdjustment = {
  productId: number
  variantId: string | null
  variantLabel: string
  previousStock: number
  newStock: number
  quantityDelta: number
}

/**
 * Suma (+1) o resta (-1) stock a las variantes de los productos.
 * Al restar, falla si alguna variante no tiene suficiente: así no se vende dos veces la última unidad.
 * Debe correr dentro de la misma transacción (`req`) que crea o cancela la venta/pedido.
 */
export async function adjustStock(
  payload: Payload,
  req: PayloadRequest | undefined,
  lines: StockLine[],
  direction: 1 | -1,
): Promise<StockAdjustment[]> {
  const byProduct = new Map<number, StockLine[]>()
  for (const l of lines) byProduct.set(l.productId, [...(byProduct.get(l.productId) ?? []), l])

  const changes: StockAdjustment[] = []

  for (const [productId, productLines] of byProduct) {
    const product = await payload.findByID({ collection: 'products', id: productId, depth: 0, req, overrideAccess: true })
    const variants = (product.variants ?? []).map((v) => ({ ...v }))
    for (const line of productLines) {
      const v = variants.find((x) => x.id === line.variantId)
      if (!v) throw new StockError(`La talla elegida de "${product.name}" ya no existe.`)
      const previousStock = v.stock ?? 0
      const delta = direction * line.quantity
      const next = previousStock + delta
      if (next < 0) {
        throw new StockError(
          previousStock ? `De "${product.name}" solo quedan ${previousStock} en esa talla.` : `"${product.name}" se agotó en esa talla.`,
        )
      }
      v.stock = next
      changes.push({
        productId,
        variantId: v.id ?? null,
        variantLabel: [v.size, v.color].filter(Boolean).join(' · ') || 'Única',
        previousStock,
        newStock: next,
        quantityDelta: delta,
      })
    }
    await payload.update({ collection: 'products', id: productId, data: { variants }, depth: 0, req, overrideAccess: true })
  }

  return changes
}

export class StockError extends Error {}
