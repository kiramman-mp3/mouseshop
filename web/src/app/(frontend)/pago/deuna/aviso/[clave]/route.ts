import { timingSafeEqual } from 'node:crypto'

import { NextResponse, type NextRequest } from 'next/server'

import { handleDeunaNotice } from '@/lib/store/deunaPayment'
import { getPayloadClient } from '@/lib/store/payload'

export const dynamic = 'force-dynamic'

const sameSecret = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

/**
 * Aviso de DeUna cuando se procesa un pago: https://<dominio>/pago/deuna/aviso/<DEUNA_WEBHOOK_SECRET>
 * DeUna no firma el aviso, por eso la dirección lleva una clave secreta y, aun así, lo que trae no se cree:
 * solo indica qué pedido revisar, y el estado se pregunta a DeUna.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ clave: string }> }) {
  const secret = process.env.DEUNA_WEBHOOK_SECRET
  const { clave } = await params
  if (!secret || !sameSecret(clave, secret)) return NextResponse.json({ ok: false }, { status: 404 })

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
  if (!body || typeof body !== 'object') return NextResponse.json({ ok: false }, { status: 400 })

  const payload = await getPayloadClient()
  const result = await handleDeunaNotice(payload, body)
  return NextResponse.json({ ok: true, status: result.status })
}
