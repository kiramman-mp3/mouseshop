import { describe, expect, it, vi } from 'vitest'

import {
  DEUNA_URLS,
  deunaBase,
  deunaEnabled,
  deunaPaymentInfo,
  deunaReference,
  deunaRequestBody,
  deunaRequestPayment,
  interpretDeunaInfo,
  toDollars,
} from '@/lib/deuna'

const opts = { apiKey: 'KEY', apiSecret: 'SECRET', base: 'https://deuna.test' }

describe('DeUna!', () => {
  it('solo se activa con key, secret y punto de venta', () => {
    expect(deunaEnabled({})).toBe(false)
    expect(deunaEnabled({ DEUNA_API_KEY: 'k', DEUNA_API_SECRET: 's' })).toBe(false)
    expect(deunaEnabled({ DEUNA_API_KEY: 'k', DEUNA_API_SECRET: 's', DEUNA_POS_ID: '462' })).toBe(true)
  })

  it('elige el servidor de producción, el de pruebas o uno simulado', () => {
    expect(deunaBase({})).toBe(DEUNA_URLS.produccion)
    expect(deunaBase({ DEUNA_ENV: 'pruebas' })).toBe(DEUNA_URLS.pruebas)
    expect(deunaBase({ DEUNA_API_URL: 'http://localhost:9300/' })).toBe('http://localhost:9300')
  })

  it('arma una referencia distinta por intento, de hasta 19 caracteres y sin guiones', () => {
    expect(deunaReference('MS-261205-AB12', () => 0)).toBe('MS261205AB12000')
    const ref = deunaReference('MS-261205-AB12', () => 0.99)
    expect(ref).toMatch(/^MS261205AB12[0-9A-Z]{3}$/)
    expect(deunaReference('X'.repeat(30)).length).toBeLessThanOrEqual(19)
  })

  it('pide un QR dinámico con el monto en dólares exactos y el detalle corto', () => {
    expect(toDollars(0.1 + 0.2)).toBe(0.3)
    const body = deunaRequestBody({ pointOfSale: '462', orderNumber: 'MS-1', total: 45.9, reference: 'MS1000' })
    expect(body).toEqual({
      pointOfSale: '462',
      qrType: 'dynamic',
      expiredTime: 15,
      amount: 45.9,
      detail: 'Pedido MS-1 - Mouse Shop',
      internalTransactionReference: 'MS1000',
      format: '4',
    })
  })

  describe('estado del cobro', () => {
    const expected = { total: 45.9, reference: 'MS1000' }

    it('aprueba solo si DeUna dice APPROVED y coinciden monto y referencia', () => {
      expect(interpretDeunaInfo({ status: 'APPROVED', amount: '45.90', internalTransactionReference: 'MS1000', transferNumber: 'T9' }, expected)).toEqual({
        status: 'aprobado',
        transferNumber: 'T9',
      })
    })

    it('distingue pendiente y reversado', () => {
      expect(interpretDeunaInfo({ status: 'PENDING' }, expected)).toEqual({ status: 'pendiente' })
      expect(interpretDeunaInfo({ status: 'REVERSED' }, expected)).toEqual({ status: 'reversado' })
    })

    it('rechaza otro monto, otra referencia o un estado desconocido', () => {
      expect(interpretDeunaInfo({ status: 'APPROVED', amount: 10, internalTransactionReference: 'MS1000' }, expected)).toMatchObject({ status: 'error', reason: expect.stringContaining('monto') })
      expect(interpretDeunaInfo({ status: 'APPROVED', amount: 45.9, internalTransactionReference: 'OTRO' }, expected)).toMatchObject({ status: 'error' })
      expect(interpretDeunaInfo({ status: 'RARO' }, expected)).toMatchObject({ status: 'error' })
    })
  })

  it('llama a DeUna con las credenciales en las cabeceras y la ruta correcta', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ status: '1', transactionId: 'abc', deeplink: 'https://deuna/pay' })))
    const res = await deunaRequestPayment({ pointOfSale: '462', orderNumber: 'MS-1', total: 10, reference: 'MS1000' }, { ...opts, fetchImpl })
    expect(res.deeplink).toBe('https://deuna/pay')
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://deuna.test/merchant/v1/payment/request')
    const headers = init.headers as Record<string, string>
    expect(headers['x-api-key']).toBe('KEY')
    expect(headers['x-api-secret']).toBe('SECRET')
    expect(headers['User-Agent']).toBeTruthy()
  })

  it('consulta por transactionId y propaga el mensaje de error de DeUna', async () => {
    const ok = vi.fn(async () => new Response(JSON.stringify({ status: 'PENDING' })))
    await deunaPaymentInfo('abc', { ...opts, fetchImpl: ok })
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://deuna.test/merchant/v1/payment/info')
    expect(JSON.parse(init.body as string)).toEqual({ idTransacionReference: 'abc', idType: '0' })

    const fail = vi.fn(async () => new Response(JSON.stringify({ message: 'Credenciales inválidas' }), { status: 401 }))
    await expect(deunaPaymentInfo('abc', { ...opts, fetchImpl: fail })).rejects.toThrow('Credenciales inválidas')
  })
})
