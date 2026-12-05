// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { createMiamiRequest, findMiamiRequest, validateMiamiRequest } from '@/lib/store/miami'
import config from '@/payload.config'

let payload: Payload
const created: number[] = []

describe('pedidos desde Miami (público)', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })
  afterAll(async () => {
    for (const id of created) await payload.delete({ collection: 'miami-requests', id }).catch(() => undefined)
  })

  it('valida los datos', () => {
    const e = validateMiamiRequest({ name: 'A', phone: '12', productDescription: '', productUrl: 'amazon', quantity: 0 })
    expect(Object.keys(e)).toEqual(expect.arrayContaining(['name', 'phone', 'productDescription', 'productUrl', 'quantity']))
  })

  it('crea la solicitud con código y la encuentra solo con código y celular', async () => {
    const r = await createMiamiRequest(payload, {
      name: 'Cliente Prueba Miami',
      phone: '+593 99 000 7788',
      productDescription: 'Zapatillas Nike Air Max 90 blancas',
      productUrl: 'https://www.nike.com/t/air-max-90',
      size: '42 EUR',
      quantity: 1,
    })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.trackingCode).toMatch(/^MIA-/)
    expect(r.phone).toBe('0990007788')

    const found = await findMiamiRequest(payload, r.trackingCode.toLowerCase(), '099 000 7788')
    expect(found?.status).toBe('solicitado')
    expect(found?.statusHistory?.[0]?.by).toBe('cliente')
    created.push(found!.id)

    expect(await findMiamiRequest(payload, r.trackingCode, '0991111111')).toBeNull()
    expect(await findMiamiRequest(payload, 'MIA-XXXXXX', '0990007788')).toBeNull()
  })
})
