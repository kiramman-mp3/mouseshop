'use server'

import { headers } from 'next/headers'
import { getPayload } from 'payload'

import { hasRole, type Role } from '@/access/roles'
import { applyStocks, parseReviewInput, type ReviewInput } from '@/lib/review'
import config from '@/payload.config'

export type SaveReviewState = { ok: boolean; message: string; errors?: Record<string, string>; savedAt?: number }

/** Guarda una fila de la revisión rápida: precio, oferta, stock por talla y estado. */
export async function saveReview(productId: number, input: ReviewInput): Promise<SaveReviewState> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!hasRole(user as { role?: Role } | null, 'dueno', 'vendedor')) return { ok: false, message: 'Tu sesión terminó. Vuelve a entrar al panel.' }

  const parsed = parseReviewInput(input)
  if (!parsed.ok) return { ok: false, message: 'Revisa lo marcado en rojo.', errors: parsed.errors }

  try {
    const current = await payload.findByID({ collection: 'products', id: productId, depth: 0, user, overrideAccess: false })
    const nextVariants = applyStocks(current.variants ?? [], parsed.data.stocks)
    await payload.update({
      collection: 'products',
      id: productId,
      data: {
        price: parsed.data.price,
        salePrice: parsed.data.salePrice,
        status: parsed.data.status,
        variants: nextVariants,
        ...(parsed.data.branchIds !== undefined ? { branches: parsed.data.branchIds } : {}),
        ...(parsed.data.madeToOrder !== undefined ? { madeToOrder: parsed.data.madeToOrder } : {}),
        ...(parsed.data.leadTime !== undefined ? { leadTime: parsed.data.leadTime } : {}),
      },
      user,
      overrideAccess: false,
      depth: 0,
    })
    // Registra en Kardex solo las variantes cuyo stock cambió realmente.
    for (const nextV of nextVariants) {
      const prevV = (current.variants ?? []).find((v) => v.id === nextV.id)
      const prevStock = prevV?.stock ?? 0
      const nextStock = nextV.stock ?? 0
      if (prevStock !== nextStock) {
        await payload.create({
          collection: 'inventory-movements',
          data: {
            product: productId,
            variantLabel: [nextV.size, nextV.color].filter(Boolean).join(' · ') || 'Única',
            variantId: nextV.id ?? undefined,
            type: 'ajuste',
            quantityDelta: nextStock - prevStock,
            previousStock: prevStock,
            newStock: nextStock,
            reference: 'Revisión rápida',
            notes: 'Stock actualizado desde Revisión rápida.',
            performedBy: user?.id,
          },
          overrideAccess: true,
          depth: 0,
        })
      }
    }
    return { ok: true, message: 'Guardado', savedAt: Date.now() }
  } catch (err) {
    payload.logger.error({ err }, `No se pudo guardar la revisión del producto ${productId}`)
    return { ok: false, message: 'No se pudo guardar. Intenta otra vez.' }
  }
}
