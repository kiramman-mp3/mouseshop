/**
 * Cobro con DeUna! (API de pagos de DeUna Negocios, Banco Pichincha).
 *
 * 1. La web pide una solicitud de pago: DeUna devuelve un enlace que abre la app con el monto listo,
 *    un QR para escanear desde otro teléfono y un código numérico.
 * 2. El cliente paga en la app DeUna!.
 * 3. La web consulta el estado (DeUna permite 3 consultas por minuto) o recibe el aviso de DeUna,
 *    y marca el pedido como pagado solo si DeUna dice APPROVED y el monto coincide.
 *
 * Los nombres de los campos siguen el SDK comunitario deuna-sdk-dotnet; la documentación oficial la
 * entrega DeUna al afiliar el comercio. Si algún nombre cambia, se ajusta solo aquí.
 */

export const DEUNA_URLS = {
  produccion: 'https://apis-merchant.pdn.deunalab.com',
  pruebas: 'https://apim-qa-deuna.azure-api.net',
} as const

type Env = Record<string, string | undefined>

/** DEUNA_API_URL manda (sirve para un DeUna simulado); si no, DEUNA_ENV=pruebas o producción. */
export const deunaBase = (env: Env = process.env) =>
  (env.DEUNA_API_URL || (env.DEUNA_ENV === 'pruebas' ? DEUNA_URLS.pruebas : DEUNA_URLS.produccion)).replace(/\/$/, '')

export const deunaEnabled = (env: Env = process.env) =>
  Boolean(env.DEUNA_API_KEY && env.DEUNA_API_SECRET && env.DEUNA_POS_ID)

/** Minutos que dura el QR o el enlace antes de vencer. */
export const DEUNA_MINUTES = 15

/**
 * Referencia interna de cada intento: el número de pedido sin guiones y un sufijo, porque un pedido puede
 * pedir otro cobro si el anterior venció. DeUna acepta hasta 19 caracteres.
 */
export function deunaReference(orderNumber: string, random = Math.random) {
  const suffix = Math.floor(random() * 36 ** 3)
    .toString(36)
    .toUpperCase()
    .padStart(3, '0')
  return `${orderNumber.replace(/[^A-Za-z0-9]/g, '').slice(0, 16)}${suffix}`
}

/** Dólares con dos decimales exactos (DeUna recibe el monto en dólares, no en centavos). */
export const toDollars = (usd: number) => Math.round(usd * 100) / 100

export type DeunaRequestInput = { pointOfSale: string; orderNumber: string; total: number; reference: string; minutes?: number }

export function deunaRequestBody(input: DeunaRequestInput) {
  return {
    pointOfSale: input.pointOfSale,
    qrType: 'dynamic',
    expiredTime: input.minutes ?? DEUNA_MINUTES,
    amount: toDollars(input.total),
    detail: `Pedido ${input.orderNumber} - Mouse Shop`.slice(0, 50),
    internalTransactionReference: input.reference,
    // 4: enlace, QR y código numérico.
    format: '4',
  }
}

export type DeunaRequestResponse = {
  status?: string
  transactionId?: string
  deeplink?: string | null
  qr?: string | null
  numericCode?: string | null
  message?: string
}

export type DeunaInfoResponse = {
  status?: string
  internalTransactionReference?: string
  amount?: number | string
  transactionId?: string
  transferNumber?: string
  message?: string
}

export type DeunaOutcome =
  | { status: 'aprobado'; transferNumber?: string }
  | { status: 'pendiente' }
  | { status: 'reversado' }
  | { status: 'error'; reason: string }

/** Decide qué pasó con el cobro. Solo se aprueba si DeUna dice APPROVED y el monto y la referencia coinciden. */
export function interpretDeunaInfo(res: DeunaInfoResponse, expected: { total: number; reference: string }): DeunaOutcome {
  const status = (res.status ?? '').toUpperCase()
  if (status === 'PENDING') return { status: 'pendiente' }
  if (status.startsWith('REVERSED')) return { status: 'reversado' }
  if (status !== 'APPROVED' && status !== 'SUCCESS') return { status: 'error', reason: res.message ?? `DeUna respondió "${res.status ?? 'sin estado'}".` }
  if (res.internalTransactionReference && res.internalTransactionReference !== expected.reference) {
    return { status: 'error', reason: 'El pago no corresponde a este pedido.' }
  }
  if (Math.round(Number(res.amount) * 100) !== Math.round(expected.total * 100)) {
    return { status: 'error', reason: 'El monto pagado no coincide con el total del pedido.' }
  }
  return { status: 'aprobado', transferNumber: res.transferNumber }
}

type Fetch = typeof fetch
export type DeunaOptions = { apiKey: string; apiSecret: string; base?: string; fetchImpl?: Fetch }

async function call<T>(path: string, body: unknown, opts: DeunaOptions): Promise<T> {
  const res = await (opts.fetchImpl ?? fetch)(`${opts.base ?? deunaBase()}/${path}`, {
    method: 'POST',
    headers: {
      'x-api-key': opts.apiKey,
      'x-api-secret': opts.apiSecret,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      // Sin User-Agent, la puerta de entrada de DeUna puede mandar la petición a su portal web.
      'User-Agent': 'MouseShop/1.0',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  })
  const data = (await res.json().catch(() => ({}))) as T & { message?: string }
  if (!res.ok) throw new Error(data?.message ?? `DeUna respondió ${res.status}`)
  return data
}

export const deunaRequestPayment = (input: DeunaRequestInput, opts: DeunaOptions) =>
  call<DeunaRequestResponse>('merchant/v1/payment/request', deunaRequestBody(input), opts)

/** Estado de un cobro por su transactionId. El campo idTransacionReference va así, sin la "c", como lo pide DeUna. */
export const deunaPaymentInfo = (transactionId: string, opts: DeunaOptions) =>
  call<DeunaInfoResponse>('merchant/v1/payment/info', { idTransacionReference: transactionId, idType: '0' }, opts)
