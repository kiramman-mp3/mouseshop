import { NextResponse, type NextRequest } from 'next/server'

import { confirmCardPayment } from '@/lib/store/cardPayment'
import { getPayloadClient } from '@/lib/store/payload'

export const dynamic = 'force-dynamic'

/**
 * PayPhone devuelve aquí al cliente con ?id=…&clientTransactionId=…
 * Se confirma en el acto (PayPhone reversa los pagos sin confirmar a los 5 minutos)
 * y se lleva al cliente a la página de su pedido con el resultado.
 */
export async function GET(req: NextRequest) {
  const id = Number(req.nextUrl.searchParams.get('id'))
  const clientTxId = req.nextUrl.searchParams.get('clientTransactionId') ?? ''
  const back = (path: string) => NextResponse.redirect(new URL(path, req.nextUrl.origin), 303)

  if (!Number.isInteger(id) || id <= 0 || !/^[A-Z0-9-]{4,40}$/.test(clientTxId)) return back('/pago/problema')

  const payload = await getPayloadClient()
  const result = await confirmCardPayment(payload, id, clientTxId)
  if (result.outcome.status === 'no-encontrado' || !result.orderNumber || !result.accessToken) return back('/pago/problema')
  return back(`/pedido/${result.orderNumber}?t=${result.accessToken}&pago=${result.outcome.status}`)
}
