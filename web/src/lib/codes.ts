import { randomInt } from 'crypto'

// Sin 0/O ni 1/I/L para que el cliente no se confunda al dictar el código.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

export function randomCode(length = 6): string {
  let out = ''
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)]
  return out
}

/** Número de pedido de la tienda: MS-AAMMDD-XXXX */
export function orderNumber(date = new Date()): string {
  const yy = String(date.getFullYear()).slice(-2)
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `MS-${yy}${mm}${dd}-${randomCode(4)}`
}

/** Número de venta en local físico: LOC-AAMMDD-XXXX */
export function saleNumber(date = new Date()): string {
  const yy = String(date.getFullYear()).slice(-2)
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `LOC-${yy}${mm}${dd}-${randomCode(4)}`
}

/** Código de seguimiento de pedidos desde Miami: MIA-XXXXXX */
export const miamiTrackingCode = (): string => `MIA-${randomCode(6)}`
