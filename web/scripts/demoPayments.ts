/**
 * Simuladores locales de PayPhone (puerto 9200) y DeUna! (puerto 9300) para demostrar
 * los cobros con tarjeta y por API de DeUna! sin credenciales de comercio reales.
 *
 * Uso (desde web/):
 *   npm run demo:payments
 */
import http from 'node:http'

const PAYPHONE_PORT = Number(process.env.DEMO_PAYPHONE_PORT || 9200)
const DEUNA_PORT = Number(process.env.DEMO_DEUNA_PORT || 9300)
const LISTEN_HOST = process.env.DEMO_PAYMENTS_HOST || '127.0.0.1'
const PAYPHONE_PUBLIC = (process.env.DEMO_PAYPHONE_PUBLIC_URL || `http://localhost:${PAYPHONE_PORT}`).replace(/\/$/, '')
const DEUNA_PUBLIC = (process.env.DEMO_DEUNA_PUBLIC_URL || `http://localhost:${DEUNA_PORT}`).replace(/\/$/, '')

// QR SVG decorativo y nítido para demostración local.
const DEMO_QR_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21" shape-rendering="crispEdges">
      <rect width="21" height="21" fill="#ffffff"/>
      <path fill="#121212" d="M1 1h7v7H1zm1 1v5h5V2zm1 1h3v3H3zM13 1h7v7h-7zm1 1v5h5V2zm1 1h3v3h-3zM1 13h7v7H1zm1 1v5h5v-5zm1 1h3v3H3zM9 1h1v2H9zm2 1h1v3h-1zm-2 3h1v2H9zm1 2h2v1h-2zm-1 2h3v1H9zm4 0h2v1h-2zm3 0h3v1h-3zM1 9h2v1H1zm3 0h2v2H4zm3 1h1v2H7zm3 1h2v2h-2zm3-1h1v3h-1zm2 1h2v1h-2zm3 0h2v2h-2zM9 13h2v2H9zm3 1h2v1h-2zm3-1h2v2h-2zm3 2h2v2h-2zM9 16h1v3H9zm2 1h2v2h-2zm3-1h2v3h-2zm3 2h2v1h-2z"/>
    </svg>`,
  )

function readJson(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (chunk) => (raw += chunk))
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        resolve({})
      }
    })
  })
}

function sendJson(res: http.ServerResponse, code: number, data: unknown) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(data))
}

function renderPage(title: string, badge: string, accent: string, body: string) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f3efe6;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#121212;padding:24px}
    .card{max-width:440px;width:100%;background:#fff;border-radius:20px;padding:28px;box-shadow:0 12px 32px rgba(18,18,18,.12);border:1px solid rgba(18,18,18,.08)}
    .badge{display:inline-block;background:${accent};color:#fff;font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;margin-bottom:14px}
    h1{margin:0 0 8px;font-size:26px;line-height:1.15}
    p{margin:0 0 16px;color:#5e5d58;line-height:1.5}
    .amount{font-size:36px;font-weight:800;margin:14px 0 20px;font-variant-numeric:tabular-nums}
    .meta{background:#f3efe6;border-radius:12px;padding:12px 14px;font-size:14px;margin-bottom:20px}
    .actions{display:flex;flex-direction:column;gap:10px}
    a.btn,button.btn{display:flex;justify-content:center;align-items:center;height:48px;border-radius:999px;font-weight:700;font-size:15px;text-decoration:none;border:none;cursor:pointer}
    .primary{background:#f6c343;color:#121212}
    .secondary{background:#121212;color:#f3efe6}
    .ghost{background:transparent;border:2px solid #e6e0d3;color:#121212}
  </style></head><body><div class="card"><span class="badge">${badge}</span>${body}</div></body></html>`
}

// --- PayPhone simulado ---
type PreparedCard = { amount: number; clientTransactionId: string; responseUrl: string; cancellationUrl: string; reference?: string }
const cardPayments = new Map<number, PreparedCard>()
let nextCardId = 5000

const payphoneServer = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PAYPHONE_PORT}`)
  const body = req.method === 'POST' ? await readJson(req) : {}

  if (url.pathname === '/api/button/Prepare' && req.method === 'POST') {
    if (!req.headers.authorization?.startsWith('Bearer ')) return sendJson(res, 401, { message: 'Falta token' })
    const id = nextCardId++
    cardPayments.set(id, {
      amount: Number(body.amount),
      clientTransactionId: String(body.clientTransactionId),
      responseUrl: String(body.responseUrl),
      cancellationUrl: String(body.cancellationUrl),
      reference: typeof body.reference === 'string' ? body.reference : undefined,
    })
    return sendJson(res, 200, {
      paymentId: `P${id}`,
      payWithCard: `${PAYPHONE_PUBLIC}/pagar/${id}`,
      payWithPayPhone: '',
    })
  }

  if (url.pathname.startsWith('/pagar/')) {
    const id = Number(url.pathname.split('/')[2])
    const p = cardPayments.get(id)
    if (!p) {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' })
      return res.end(renderPage('Enlace vencido', 'PayPhone Demo', '#E5482F', '<h1>Enlace vencido</h1><p>Vuelve a tu pedido e intenta nuevamente.</p>'))
    }
    const usd = `$${(p.amount / 100).toFixed(2).replace('.', ',')}`
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    return res.end(
      renderPage(
        'PayPhone · Simulador local',
        'PayPhone · Modo demostración',
        '#FF6B00',
        `<h1>Paga con tarjeta</h1>
        <p>${p.reference ?? 'Compra en Mouse Shop'}</p>
        <div class="amount">${usd}</div>
        <div class="meta"><b>Tarjeta de prueba:</b> Visa terminada en 4242<br><b>Comercio:</b> Mouse Shop Quero</div>
        <div class="actions">
          <a class="btn primary" href="${p.responseUrl}?id=${id}&clientTransactionId=${encodeURIComponent(p.clientTransactionId)}">Aprobar pago con tarjeta</a>
          <a class="btn ghost" href="${p.cancellationUrl}">Cancelar y volver al pedido</a>
        </div>`,
      ),
    )
  }

  if (url.pathname === '/api/button/V2/Confirm' && req.method === 'POST') {
    const p = cardPayments.get(Number(body.id))
    if (!p || p.clientTransactionId !== String(body.clientTxId)) return sendJson(res, 400, { message: 'Transacción no encontrada' })
    return sendJson(res, 200, {
      statusCode: 3,
      transactionStatus: 'Approved',
      amount: p.amount,
      clientTransactionId: p.clientTransactionId,
      transactionId: Number(body.id),
      authorizationCode: 'W12345',
      cardBrand: 'Visa',
      lastDigits: '4242',
    })
  }

  sendJson(res, 404, { message: 'No existe' })
})

// --- DeUna! simulado ---
type DeunaCharge = { amount: number; reference: string; detail: string; status: 'PENDING' | 'APPROVED' }
const deunaCharges = new Map<string, DeunaCharge>()
let nextDeuna = 1

const deunaServer = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${DEUNA_PORT}`)
  const body = req.method === 'POST' ? await readJson(req) : {}

  if (url.pathname === '/merchant/v1/payment/request' && req.method === 'POST') {
    if (!req.headers['x-api-key'] || !req.headers['x-api-secret']) return sendJson(res, 401, { message: 'Credenciales inválidas' })
    const id = `00000000-0000-0000-0000-${String(nextDeuna++).padStart(12, '0')}`
    deunaCharges.set(id, {
      amount: Number(body.amount),
      reference: String(body.internalTransactionReference),
      detail: String(body.detail ?? 'Mouse Shop'),
      status: 'PENDING',
    })
    return sendJson(res, 200, {
      status: '1',
      transactionId: id,
      deeplink: `${DEUNA_PUBLIC}/app/${id}`,
      qr: DEMO_QR_SVG,
      numericCode: String(482900 + nextDeuna),
    })
  }

  if (url.pathname === '/merchant/v1/payment/info' && req.method === 'POST') {
    const id = String(body.idTransacionReference ?? '')
    const c = deunaCharges.get(id)
    if (!c) return sendJson(res, 404, { message: 'La transacción no existe' })
    return sendJson(res, 200, {
      status: c.status,
      amount: c.amount,
      internalTransactionReference: c.reference,
      transactionId: id,
      transferNumber: c.status === 'APPROVED' ? '987654' : undefined,
      currency: 'USD',
    })
  }

  if (url.pathname.startsWith('/app/')) {
    const id = url.pathname.split('/')[2]
    const c = deunaCharges.get(id)
    if (!c) {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' })
      return res.end(renderPage('Cobro no encontrado', 'DeUna! Demo', '#5B21B6', '<h1>Cobro no encontrado</h1><p>Genera un cobro nuevo en tu pedido.</p>'))
    }
    if (url.searchParams.get('aprobar') === '1') {
      c.status = 'APPROVED'
    }
    const usd = `$${c.amount.toFixed(2).replace('.', ',')}`
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    return res.end(
      renderPage(
        'DeUna! · Simulador local',
        'DeUna! · Modo demostración',
        '#5B21B6',
        c.status === 'APPROVED'
          ? `<h1>¡Pago aprobado en DeUna!</h1>
             <p>Transferencia <b>#987654</b> registrada por ${usd}.</p>
             <p>Regresa a la pestaña de tu pedido en Mouse Shop (o pulsa <b>Ya pagué</b>) para ver la confirmación automática.</p>
             <div class="actions"><button class="btn secondary" onclick="window.close()">Cerrar esta pestaña</button></div>`
          : `<h1>Confirmar pago con DeUna!</h1>
             <p>${c.detail}</p>
             <div class="amount">${usd}</div>
             <div class="meta"><b>Comercio:</b> Mouse Shop Quero<br><b>Referencia:</b> ${c.reference}</div>
             <div class="actions">
               <a class="btn primary" href="${DEUNA_PUBLIC}/app/${id}?aprobar=1">Confirmar pago de ${usd}</a>
             </div>`,
      ),
    )
  }

  sendJson(res, 404, { message: 'No existe' })
})

payphoneServer.listen(PAYPHONE_PORT, LISTEN_HOST, () => {
  console.log(`PayPhone simulado listo en http://${LISTEN_HOST}:${PAYPHONE_PORT} (público: ${PAYPHONE_PUBLIC})`)
})
deunaServer.listen(DEUNA_PORT, LISTEN_HOST, () => {
  console.log(`DeUna! simulado listo en http://${LISTEN_HOST}:${DEUNA_PORT} (público: ${DEUNA_PUBLIC})`)
})
