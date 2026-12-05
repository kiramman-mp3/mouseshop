import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

/**
 * Suma una visita a un producto público. Es un UPDATE directo y atómico:
 * no corre hooks ni cambia la fecha de modificación del producto.
 */
export async function recordProductView(payload: Payload, productId: number): Promise<boolean> {
  if (!Number.isInteger(productId) || productId <= 0) return false
  const result = await payload.db.drizzle.execute(
    sql`UPDATE products SET views = COALESCE(views, 0) + 1 WHERE id = ${productId} AND status IN ('publicado', 'agotado')`,
  )
  return (result.rowCount ?? 0) > 0
}
