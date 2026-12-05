/**
 * PayPhone simulado para la prueba del pago con tarjeta en el navegador.
 * El servidor de la web tiene que arrancar con:
 *   PAYPHONE_TOKEN=TOKEN-PRUEBA  PAYPHONE_API_URL=http://localhost:9200/api/button
 */
import http from 'node:http'

type Prepared = { amount: number; amountWithoutTax: number; clientTransactionId: string; responseUrl: string; cancellationUrl: string }

export const FAKE_PAYPHONE_PORT = 9200

export function startFakePayphone() {
  const payments = new Map<number, Prepared>()
  const calls: { path: string; body: Record<string, unknown> }[] = []
  let nextId = 5000

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://localhost:${FAKE_PAYPHONE_PORT}`)
    const raw = await new Promise<string>((resolve) => {
      let s = ''
      req.on('data', (d) => (s += d))
      req.on('end', () => resolve(s))
    })
    const body = raw ? JSON.parse(raw) : {}
    const json = (code: number, obj: unknown) => {
      res.writeHead(code, { 'content-type': 'application/json' })
      res.end(JSON.stringify(obj))
    }
    calls.push({ path: url.pathname, body })

    if (url.pathname === '/api/button/Prepare') {
      if (req.headers.authorization !== 'Bearer TOKEN-PRUEBA') return json(401, { message: 'Token inválido' })
      if (body.amount !== body.amountWithoutTax) return json(400, { message: 'Validaciones fallidas', errorCode: 800 })
      const id = nextId++
      payments.set(id, body)
      return json(200, { paymentId: `P${id}`, payWithCard: `http://localhost:${FAKE_PAYPHONE_PORT}/pagar/${id}`, payWithPayPhone: '' })
    }
    if (url.pathname.startsWith('/pagar/')) {
      const id = Number(url.pathname.split('/')[2])
      const p = payments.get(id)
      if (!p) return json(404, { message: 'Enlace vencido' })
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      return res.end(
        `<h1>PayPhone simulado</h1><p>Total ${(p.amount / 100).toFixed(2)}</p>` +
          `<a href="${p.responseUrl}?id=${id}&clientTransactionId=${p.clientTransactionId}">Aprobar pago</a> ` +
          `<a href="${p.cancellationUrl}">Cancelar pago</a>`,
      )
    }
    if (url.pathname === '/api/button/V2/Confirm') {
      const p = payments.get(body.id)
      if (!p || p.clientTransactionId !== body.clientTxId) return json(400, { message: 'La transacción no existe', errorCode: 20 })
      return json(200, {
        statusCode: 3,
        transactionStatus: 'Approved',
        amount: p.amount,
        clientTransactionId: p.clientTransactionId,
        transactionId: body.id,
        authorizationCode: 'W12345',
        cardBrand: 'Visa',
        lastDigits: '4242',
      })
    }
    json(404, { message: 'No existe' })
  })

  return {
    calls,
    listen: () => new Promise<void>((resolve) => server.listen(FAKE_PAYPHONE_PORT, resolve)),
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  }
}
