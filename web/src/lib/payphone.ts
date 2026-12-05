/**
 * Cobro con tarjeta por PayPhone ("Botón de pago por redirección", docs.payphone.app/boton-de-pago).
 *
 * 1. Prepare: el servidor pide un enlace de pago y el cliente paga en la página de PayPhone
 *    (los datos de la tarjeta nunca pasan por esta web).
 * 2. PayPhone devuelve al cliente a responseUrl con ?id=…&clientTransactionId=…
 * 3. Confirm: el servidor confirma el pago. Hay que hacerlo antes de 5 minutos o PayPhone lo reversa.
 *
 * Los montos van en centavos. El enlace de pago dura 10 minutos.
 */

export const PAYPHONE_API = 'https://pay.payphonetodoesposible.com/api/button'
/** Solo para pruebas locales: permite apuntar a un PayPhone simulado. En producción no se define. */
const apiBase = () => process.env.PAYPHONE_API_URL || PAYPHONE_API

type Env = Record<string, string | undefined>

export const payphoneEnabled = (env: Env = process.env) => Boolean(env.PAYPHONE_TOKEN)

/** Dólares → centavos enteros, sin errores de coma flotante (12.68 → 1268). */
export const toCents = (usd: number) => Math.round(usd * 100)

/** Id único por intento de pago: el pedido más un sufijo, porque un pedido puede reintentar el pago. */
export function clientTransactionId(orderNumber: string, random = Math.random) {
  const suffix = Math.floor(random() * 36 ** 4)
    .toString(36)
    .toUpperCase()
    .padStart(4, '0')
  return `${orderNumber}-${suffix}`
}

/** Celular de Ecuador en el formato que pide PayPhone: 0991234567 → +593991234567. */
export function payphonePhone(phone?: string | null) {
  const digits = (phone ?? '').replace(/\D/g, '')
  if (/^09\d{8}$/.test(digits)) return `+593${digits.slice(1)}`
  if (/^5939\d{8}$/.test(digits)) return `+${digits}`
  return undefined
}

export type PrepareInput = {
  orderNumber: string
  total: number
  clientTransactionId: string
  responseUrl: string
  cancellationUrl: string
  storeId?: string
  email?: string | null
  phone?: string | null
  documentId?: string | null
}

/**
 * Cuerpo del Prepare. Los precios de la tienda son finales (con impuestos incluidos), así que todo va en
 * amountWithoutTax; PayPhone exige amount = amountWithoutTax + amountWithTax + tax + service + tip.
 * Los datos del cliente solo se envían si son reales: PayPhone bloquea datos repetidos o inventados.
 */
export function prepareBody(input: PrepareInput) {
  const amount = toCents(input.total)
  return {
    amount,
    amountWithoutTax: amount,
    currency: 'USD',
    clientTransactionId: input.clientTransactionId,
    reference: `Pedido ${input.orderNumber} - Mouse Shop`,
    responseUrl: input.responseUrl,
    cancellationUrl: input.cancellationUrl,
    lang: 'es',
    timeZone: '-5',
    ...(input.storeId ? { storeId: input.storeId } : {}),
    ...(input.email ? { email: input.email } : {}),
    ...(payphonePhone(input.phone) ? { phoneNumber: payphonePhone(input.phone) } : {}),
    ...(input.documentId ? { documentId: input.documentId } : {}),
  }
}

export type ConfirmResponse = {
  statusCode?: number
  transactionStatus?: string
  amount?: number
  clientTransactionId?: string
  transactionId?: number
  authorizationCode?: string
  cardBrand?: string
  lastDigits?: string
  message?: string
}

export type PaymentOutcome =
  | { status: 'aprobado'; transactionId: number; authorizationCode?: string; cardBrand?: string; lastDigits?: string }
  | { status: 'cancelado' }
  | { status: 'error'; reason: string }

/** Decide qué pasó con el pago. Solo se aprueba si PayPhone dice "3" y el monto y el id coinciden con el pedido. */
export function interpretConfirm(res: ConfirmResponse, expected: { total: number; clientTransactionId: string }): PaymentOutcome {
  if (res.statusCode === 2) return { status: 'cancelado' }
  if (res.statusCode !== 3) return { status: 'error', reason: res.message ?? 'PayPhone no confirmó el pago.' }
  if (res.clientTransactionId !== expected.clientTransactionId) return { status: 'error', reason: 'El pago no corresponde a este pedido.' }
  if (res.amount !== toCents(expected.total)) return { status: 'error', reason: 'El monto pagado no coincide con el total del pedido.' }
  if (typeof res.transactionId !== 'number') return { status: 'error', reason: 'PayPhone no devolvió el número de transacción.' }
  return {
    status: 'aprobado',
    transactionId: res.transactionId,
    authorizationCode: res.authorizationCode,
    cardBrand: res.cardBrand,
    lastDigits: res.lastDigits,
  }
}

type Fetch = typeof fetch

async function call<T>(path: string, body: unknown, opts: { token: string; site: string; fetchImpl?: Fetch }): Promise<T> {
  const res = await (opts.fetchImpl ?? fetch)(`${apiBase()}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${opts.token}`,
      'Content-Type': 'application/json',
      // PayPhone solo acepta pedidos del dominio registrado en su panel de desarrolladores.
      Referer: `${opts.site}/`,
      Origin: opts.site,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  })
  const data = (await res.json().catch(() => ({}))) as T & { message?: string }
  if (!res.ok) throw new Error(data?.message ?? `PayPhone respondió ${res.status}`)
  return data
}

export type PrepareResponse = { paymentId: string; payWithCard: string; payWithPayPhone: string }

export const payphonePrepare = (input: PrepareInput, opts: { token: string; site: string; fetchImpl?: Fetch }) =>
  call<PrepareResponse>('/Prepare', prepareBody(input), opts)

export const payphoneConfirm = (id: number, clientTxId: string, opts: { token: string; site: string; fetchImpl?: Fetch }) =>
  call<ConfirmResponse>('/V2/Confirm', { id, clientTxId }, opts)
