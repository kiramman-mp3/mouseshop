/** Avisos de stock para el panel. Función pura: recibe los productos publicados con sus variantes. */

export type StockProduct = {
  id: number
  name: string
  variants?: { size?: string | null; color?: string | null; stock?: number | null }[] | null
}

export type StockAlert = { id: number; name: string; total: number; sizesLeft: string[]; soldOut: boolean }

export function lowStock(products: StockProduct[], threshold: number): StockAlert[] {
  const limit = Math.max(0, threshold)
  return products
    .map((p) => {
      const variants = p.variants ?? []
      const total = variants.reduce((s, v) => s + Math.max(0, v.stock ?? 0), 0)
      const sizesLeft = variants
        .filter((v) => (v.stock ?? 0) > 0)
        .map((v) => [v.size, v.color].filter(Boolean).join(' · ') || 'Talla única')
      return { id: p.id, name: p.name, total, sizesLeft, soldOut: total === 0 }
    })
    .filter((a) => a.total <= limit)
    .sort((a, b) => a.total - b.total || a.name.localeCompare(b.name, 'es'))
}
