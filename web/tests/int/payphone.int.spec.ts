import { describe, expect, it, vi } from 'vitest'

import {
  clientTransactionId,
  interpretConfirm,
  payphoneConfirm,
  payphoneEnabled,
  payphonePhone,
  payphonePrepare,
  prepareBody,
  toCents,
} from '@/lib/payphone'

const base = {
  orderNumber: 'MS-261205-AB12',
  total: 45.9,
  clientTransactionId: 'MS-261205-AB12-0X1Y',
  responseUrl: 'https://mouseshop.ec/pago/payphone',
  cancellationUrl: 'https://mouseshop.ec/pedido/MS-261205-AB12?t=x',
}

describe('PayPhone', () => {
  it('solo se activa con token', () => {
    expect(payphoneEnabled({})).toBe(false)
    expect(payphoneEnabled({ PAYPHONE_TOKEN: 'abc' })).toBe(true)
  })

  it('pasa dólares a centavos sin errores de coma flotante', () => {
    expect(toCents(12.68)).toBe(1268)
    expect(toCents(0.1 + 0.2)).toBe(30)
    expect(toCents(19.99)).toBe(1999)
  })

  it('arma un id distinto por intento, con el número de pedido', () => {
    expect(clientTransactionId('MS-1', () => 0)).toBe('MS-1-0000')
    expect(clientTransactionId('MS-1', () => 0.5)).toMatch(/^MS-1-[0-9A-Z]{4}$/)
  })

  it('convierte el celular al formato internacional y descarta lo que no es celular', () => {
    expect(payphonePhone('0991234567')).toBe('+593991234567')
    expect(payphonePhone('+593 99 123 4567')).toBe('+593991234567')
    expect(payphonePhone('032123456')).toBeUndefined()
    expect(payphonePhone(null)).toBeUndefined()
  })

  it('el monto del Prepare es la suma de sus partes y no envía datos vacíos', () => {
    const body = prepareBody({ ...base, phone: '0991234567', email: '' })
    expect(body.amount).toBe(4590)
    expect(body.amount).toBe(body.amountWithoutTax)
    expect(body.phoneNumber).toBe('+593991234567')
    expect(body).not.toHaveProperty('email')
    expect(body).not.toHaveProperty('storeId')
    expect(body.reference).toContain('MS-261205-AB12')
  })

  describe('confirmación', () => {
    const expected = { total: 45.9, clientTransactionId: base.clientTransactionId }
    const ok = { statusCode: 3, amount: 4590, clientTransactionId: base.clientTransactionId, transactionId: 777, authorizationCode: 'A1', cardBrand: 'Visa', lastDigits: '1234' }

    it('aprueba solo si el estado es 3 y coinciden monto e id', () => {
      expect(interpretConfirm(ok, expected)).toEqual({ status: 'aprobado', transactionId: 777, authorizationCode: 'A1', cardBrand: 'Visa', lastDigits: '1234' })
    })

    it('detecta el pago cancelado', () => {
      expect(interpretConfirm({ statusCode: 2 }, expected)).toEqual({ status: 'cancelado' })
    })

    it('rechaza un monto distinto o un pago de otro pedido', () => {
      expect(interpretConfirm({ ...ok, amount: 100 }, expected)).toMatchObject({ status: 'error', reason: expect.stringContaining('monto') })
      expect(interpretConfirm({ ...ok, clientTransactionId: 'OTRO' }, expected)).toMatchObject({ status: 'error' })
      expect(interpretConfirm({ message: 'La transacción no existe' }, expected)).toEqual({ status: 'error', reason: 'La transacción no existe' })
    })
  })

  it('llama a PayPhone con el token, el dominio y el cuerpo correctos', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ paymentId: 'P1', payWithCard: 'https://pay/card', payWithPayPhone: 'https://pay/app' })))
    const res = await payphonePrepare(base, { token: 'TOK', site: 'https://mouseshop.ec', fetchImpl })
    expect(res.payWithCard).toBe('https://pay/card')
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://pay.payphonetodoesposible.com/api/button/Prepare')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer TOK')
    expect((init.headers as Record<string, string>).Referer).toBe('https://mouseshop.ec/')
    expect(JSON.parse(init.body as string)).toMatchObject({ amount: 4590, clientTransactionId: base.clientTransactionId })
  })

  it('confirma con id y clientTxId, y propaga el mensaje de error de PayPhone', async () => {
    const ok = vi.fn(async () => new Response(JSON.stringify({ statusCode: 3 })))
    await payphoneConfirm(42, 'TX', { token: 'T', site: 'https://x', fetchImpl: ok })
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://pay.payphonetodoesposible.com/api/button/V2/Confirm')
    expect(JSON.parse(init.body as string)).toEqual({ id: 42, clientTxId: 'TX' })

    const fail = vi.fn(async () => new Response(JSON.stringify({ message: 'Acceso denegado o dominio no permitido', errorCode: 401 }), { status: 401 }))
    await expect(payphoneConfirm(1, 'TX', { token: 'T', site: 'https://x', fetchImpl: fail })).rejects.toThrow('dominio no permitido')
  })
})
