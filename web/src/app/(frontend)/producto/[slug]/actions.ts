'use server'

import { getPayloadClient } from '@/lib/store/payload'
import { recordProductView } from '@/lib/store/views'

export async function trackView(productId: number) {
  const payload = await getPayloadClient()
  await recordProductView(payload, Number(productId))
}
