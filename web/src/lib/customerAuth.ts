import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto'

export const CUSTOMER_SESSION_COOKIE = 'ms_customer_session'
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30 // 30 días
export const VERIFICATION_TTL_MS = 1000 * 60 * 60 * 24 // 24 horas
export const PASSWORD_RESET_TTL_MS = 1000 * 60 * 60 // 1 hora

const SCRYPT_KEYLEN = 64

function sessionSecret(): string {
  const secret = process.env.PAYLOAD_SECRET?.trim()
  if (secret) return secret
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Define PAYLOAD_SECRET para firmar las sesiones de clientes.')
  }
  return 'mouseshop-dev-customer-session-secret'
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase()
}

export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(raw))
}

export function validatePassword(raw: string): string | null {
  if (raw.length < 8) return 'Usa al menos 8 caracteres para tu contraseña.'
  if (raw.length > 128) return 'La contraseña es demasiado larga.'
  return null
}

/** Genera hash scrypt con sal aleatoria en formato `scrypt$<saltHex>$<hashHex>`. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex')
  return `scrypt$${salt}$${derived}`
}

/** Verifica una contraseña en tiempo constante contra un hash guardado. */
export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored) return false
  const parts = stored.split('$')
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false
  const [, salt, expectedHex] = parts
  if (!salt || !expectedHex) return false
  try {
    const expected = Buffer.from(expectedHex, 'hex')
    const actual = scryptSync(password, salt, expected.length)
    return expected.length === actual.length && timingSafeEqual(expected, actual)
  } catch {
    return false
  }
}

/** Firma un token compacto `<customerId>.<expSec>.<hmacHex>` para cookie HttpOnly. */
export function signCustomerSession(customerId: number, nowMs = Date.now()): string {
  const exp = Math.floor(nowMs / 1000) + SESSION_MAX_AGE_SECONDS
  const payload = `${customerId}.${exp}`
  const sig = createHmac('sha256', sessionSecret()).update(payload).digest('hex')
  return `${payload}.${sig}`
}

/** Valida la firma y vigencia de la cookie de sesión; devuelve customerId o null. */
export function verifyCustomerSession(token: string | null | undefined, nowMs = Date.now()): number | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [idStr, expStr, sigHex] = parts
  const customerId = Number(idStr)
  const exp = Number(expStr)
  if (!Number.isInteger(customerId) || customerId <= 0 || !Number.isFinite(exp)) return null
  if (exp * 1000 <= nowMs) return null
  if (!/^[a-f0-9]{64}$/.test(sigHex)) return null
  const expected = createHmac('sha256', sessionSecret()).update(`${idStr}.${expStr}`).digest()
  const actual = Buffer.from(sigHex, 'hex')
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null
  return customerId
}

export function generateVerificationToken(): string {
  return randomBytes(32).toString('hex')
}

/** Asegura que una redirección tras login/registro sea siempre interna (evita open redirect). */
export function sanitizeNextPath(raw: string | null | undefined, fallback = '/cuenta'): string {
  if (!raw) return fallback
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) return fallback
  return trimmed
}
