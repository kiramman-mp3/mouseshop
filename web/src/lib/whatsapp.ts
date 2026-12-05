/** Número de Ecuador en formato internacional para wa.me: "0996440430" → "593996440430". */
export function toInternational(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('593')) return digits
  if (digits.startsWith('0')) return `593${digits.slice(1)}`
  return digits
}

/** Enlace de WhatsApp con el mensaje ya escrito. */
export const whatsappLink = (phone: string, text?: string) =>
  `https://wa.me/${toInternational(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`
