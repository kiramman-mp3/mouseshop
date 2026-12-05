/**
 * DeUna! simulado para la prueba del cobro en el navegador.
 * El servidor de la web tiene que arrancar con:
 *   DEUNA_API_KEY=KEY-PRUEBA  DEUNA_API_SECRET=SECRETO-PRUEBA  DEUNA_POS_ID=462  DEUNA_API_URL=http://localhost:9300
 */
import http from 'node:http'

export const FAKE_DEUNA_PORT = 9300

// PNG de 1×1 px: basta para que la página muestre "un QR".
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

type Charge = { amount: number; reference: string; status: 'PENDING' | 'APPROVED' }

export function startFakeDeuna() {
  const charges = new Map<string, Charge>()
  const calls: { path: string; body: Record<string, unknown> }[] = []
  let next = 1

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://localhost:${FAKE_DEUNA_PORT}`)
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
    const authorized = req.headers['x-api-key'] === 'KEY-PRUEBA' && req.headers['x-api-secret'] === 'SECRETO-PRUEBA'

    if (url.pathname === '/merchant/v1/payment/request') {
      if (!authorized) return json(401, { message: 'Credenciales inválidas' })
      if (body.pointOfSale !== '462' || body.qrType !== 'dynamic') return json(400, { message: 'Solicitud inválida' })
      const id = `00000000-0000-0000-0000-${String(next++).padStart(12, '0')}`
      charges.set(id, { amount: body.amount, reference: body.internalTransactionReference, status: 'PENDING' })
      return json(200, { status: '1', transactionId: id, deeplink: `http://localhost:${FAKE_DEUNA_PORT}/app/${id}`, qr: PIXEL, numericCode: '482913' })
    }
    if (url.pathname === '/merchant/v1/payment/info') {
      if (!authorized) return json(401, { message: 'Credenciales inválidas' })
      const c = charges.get(body.idTransacionReference)
      if (!c || body.idType !== '0') return json(404, { message: 'La transacción no existe' })
      return json(200, {
        status: c.status,
        amount: c.amount,
        internalTransactionReference: c.reference,
        transactionId: body.idTransacionReference,
        transferNumber: c.status === 'APPROVED' ? '987654' : undefined,
        currency: 'USD',
      })
    }
    json(404, { message: 'No existe' })
  })

  return {
    calls,
    /** Simula que el cliente pagó en la app. */
    approve: (transactionId: string) => {
      const c = charges.get(transactionId)
      if (c) c.status = 'APPROVED'
    },
    lastTransactionId: () => [...charges.keys()].at(-1),
    listen: () => new Promise<void>((resolve) => server.listen(FAKE_DEUNA_PORT, resolve)),
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  }
}
