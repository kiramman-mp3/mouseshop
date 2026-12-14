/**
 * Textos de los avisos al cliente y a la tienda. Funciones puras: el mismo texto sirve
 * para el correo y para el mensaje de WhatsApp que el dueño envía desde el panel.
 */
import { formatUSD } from './format'

export type Notice = { subject: string; lines: string[]; cta?: { label: string; url: string } }

/** Lo que el cliente lee en cada estado de un pedido de la web. */
const ORDER_TEXT: Record<string, string> = {
  pendiente: 'Recibimos tu pedido y reservamos tus productos. Te confirmamos por aquí.',
  'por-confirmar': 'Recibimos tu comprobante. Lo estamos revisando.',
  pagado: 'Confirmamos tu pago. Ya estamos preparando tu pedido.',
  preparando: 'Estamos preparando tu pedido.',
  enviado: 'Tu pedido va en camino por Servientrega.',
  entregado: 'Tu pedido fue entregado. ¡Gracias por comprar en Mouse Shop!',
  cancelado: 'Tu pedido fue cancelado. Si no lo pediste tú, escríbenos.',
}

/** Lo que el cliente lee en cada estado de un pedido desde Miami. */
const MIAMI_TEXT: Record<string, string> = {
  solicitado: 'Recibimos tu solicitud. Te enviamos la cotización pronto.',
  cotizado: 'Tu cotización está lista. Revísala y avísanos si la aceptas.',
  aceptado: 'Aceptaste la cotización. Te esperamos con el anticipo para comprarlo.',
  'anticipo-pagado': 'Recibimos tu anticipo. Vamos a comprar tu producto en EE. UU.',
  comprado: 'Ya compramos tu producto en EE. UU.',
  'en-transito': 'Tu producto viene en camino desde Miami.',
  'en-ecuador': 'Tu producto ya llegó a Ecuador.',
  listo: 'Tu producto está listo para entregarte.',
  entregado: 'Tu pedido fue entregado. ¡Gracias por confiar en Mouse Shop!',
  rechazado: 'No pudimos tomar tu pedido.',
  cancelado: 'Tu pedido fue cancelado.',
}

const firstName = (name?: string | null) => name?.trim().split(/\s+/)[0] || ''

export type OrderNoticeInput = {
  orderNumber: string
  status: string
  customerName?: string | null
  total?: number | null
  trackingNumber?: string | null
  url?: string | null
}

export function orderNotice(o: OrderNoticeInput): Notice {
  const hi = firstName(o.customerName)
  const lines = [
    `${hi ? `Hola, ${hi}. ` : ''}${ORDER_TEXT[o.status] ?? 'Tu pedido cambió de estado.'}`,
    `Pedido ${o.orderNumber}${o.total != null ? ` por ${formatUSD(o.total)}` : ''}.`,
  ]
  if (o.status === 'enviado' && o.trackingNumber) lines.push(`Guía de Servientrega: ${o.trackingNumber}.`)
  return {
    subject: `Pedido ${o.orderNumber}: ${ORDER_TEXT[o.status] ? statusTitle(o.status) : 'actualización'}`,
    lines,
    cta: o.url ? { label: 'Ver mi pedido', url: o.url } : undefined,
  }
}

const ORDER_TITLES: Record<string, string> = {
  pendiente: 'pedido recibido',
  'por-confirmar': 'comprobante recibido',
  pagado: 'pago confirmado',
  preparando: 'preparando',
  enviado: 'en camino',
  entregado: 'entregado',
  cancelado: 'cancelado',
}
const statusTitle = (s: string) => ORDER_TITLES[s] ?? s

export type MiamiNoticeInput = {
  trackingCode: string
  status: string
  customerName?: string | null
  total?: number | null
  deposit?: number | null
  reason?: string | null
  url?: string | null
}

export function miamiNotice(m: MiamiNoticeInput): Notice {
  const hi = firstName(m.customerName)
  const lines = [`${hi ? `Hola, ${hi}. ` : ''}${MIAMI_TEXT[m.status] ?? 'Tu pedido desde Miami cambió de estado.'}`]
  if (m.status === 'cotizado' && m.total != null) {
    lines.push(`Total: ${formatUSD(m.total)}${m.deposit != null ? `. Anticipo para comprarlo: ${formatUSD(m.deposit)}` : ''}.`)
  }
  if ((m.status === 'rechazado' || m.status === 'cancelado') && m.reason) lines.push(`Motivo: ${m.reason}.`)
  lines.push(`Código de seguimiento: ${m.trackingCode}.`)
  return {
    subject: `Pedido desde Miami ${m.trackingCode}`,
    lines,
    cta: m.url ? { label: 'Ver mi pedido', url: m.url } : undefined,
  }
}

/** Aviso para la tienda cuando entra algo nuevo desde la web. */
export function storeAlert(kind: 'pedido' | 'miami', data: { code: string; customerName: string; phone?: string | null; total?: number | null; url: string }): Notice {
  return {
    subject: kind === 'pedido' ? `Nuevo pedido ${data.code}` : `Nueva solicitud de Miami ${data.code}`,
    lines: [
      kind === 'pedido'
        ? `Entró un pedido de ${data.customerName}${data.total != null ? ` por ${formatUSD(data.total)}` : ''}.`
        : `${data.customerName} pidió una cotización desde Miami.`,
      data.phone ? `WhatsApp del cliente: ${data.phone}.` : '',
    ].filter(Boolean),
    cta: { label: 'Abrir en el panel', url: data.url },
  }
}

/** Correo para confirmar la dirección de correo electrónico al crear una cuenta. */
export function accountVerificationNotice(data: { customerName?: string | null; url: string }): Notice {
  const hi = firstName(data.customerName)
  return {
    subject: 'Confirma tu correo en Mouse Shop',
    lines: [
      `${hi ? `Hola, ${hi}. ` : ''}Gracias por crear tu cuenta en Mouse Shop.`,
      'Confirma tu correo electrónico para recibir tus comprobantes, avisos de envío y agilizar tus próximas compras.',
      'Este enlace vence en 24 horas. Si no creaste esta cuenta, puedes ignorar este mensaje.',
    ],
    cta: { label: 'Confirmar mi correo', url: data.url },
  }
}

/** Confirmación enviada cuando el cliente verifica su correo electrónico. */
export function accountWelcomeNotice(data: { customerName?: string | null; accountUrl: string }): Notice {
  const hi = firstName(data.customerName)
  return {
    subject: 'Tu cuenta de Mouse Shop está confirmada',
    lines: [
      `${hi ? `¡Listo, ${hi}! ` : '¡Listo! '}Tu correo electrónico quedó confirmado.`,
      'Ya puedes guardar tus direcciones de envío, elegir tu método de pago preferido y revisar tus pedidos desde tu cuenta.',
    ],
    cta: { label: 'Ir a mi cuenta', url: data.accountUrl },
  }
}

/** Correo con enlace de un solo uso para restablecer la contraseña de un cliente. */
export function passwordResetNotice(data: { customerName?: string | null; url: string }): Notice {
  const hi = firstName(data.customerName)
  return {
    subject: 'Restablece tu contraseña de Mouse Shop',
    lines: [
      `${hi ? `Hola, ${hi}. ` : ''}Recibimos una solicitud para cambiar la contraseña de tu cuenta en Mouse Shop.`,
      'Haz clic en el botón de abajo para elegir una contraseña nueva. Este enlace vence en 1 hora y solo se puede usar una vez.',
      'Si no pediste este cambio, puedes ignorar este correo y tu contraseña actual seguirá igual.',
    ],
    cta: { label: 'Restablecer contraseña', url: data.url },
  }
}

/** Aviso de seguridad enviado cuando el cliente cambia su contraseña con el enlace de recuperación. */
export function passwordChangedNotice(data: { customerName?: string | null; accountUrl: string }): Notice {
  const hi = firstName(data.customerName)
  return {
    subject: 'Tu contraseña de Mouse Shop fue actualizada',
    lines: [
      `${hi ? `Hola, ${hi}. ` : ''}Te confirmamos que la contraseña de tu cuenta en Mouse Shop se actualizó correctamente.`,
      'Si no realizaste este cambio, escríbenos por WhatsApp de inmediato para ayudarte.',
    ],
    cta: { label: 'Ir a mi cuenta', url: data.accountUrl },
  }
}

/** Texto plano (para WhatsApp y para la versión de texto del correo). */
export function noticeText(n: Notice): string {
  return [...n.lines, n.cta ? `${n.cta.label}: ${n.cta.url}` : ''].filter(Boolean).join('\n')
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Correo simple con los colores de la marca; funciona en Gmail y Outlook (tablas y estilos en línea). */
export function noticeHtml(n: Notice): string {
  const body = n.lines.map((l) => `<p style="margin:0 0 12px;font-size:16px;line-height:1.5;color:#121212">${esc(l)}</p>`).join('')
  const cta = n.cta
    ? `<p style="margin:20px 0 0"><a href="${esc(n.cta.url)}" style="display:inline-block;background:#F6C343;color:#121212;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:999px">${esc(n.cta.label)}</a></p>`
    : ''
  return `<!doctype html><html lang="es"><body style="margin:0;background:#F3EFE6;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3EFE6;padding:24px 0"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#121212;padding:18px 24px;color:#F6C343;font-size:20px;font-weight:700">Mouse Shop</td></tr>
<tr><td style="padding:24px">${body}${cta}</td></tr>
<tr><td style="padding:16px 24px;background:#F3EFE6;color:#5E5D58;font-size:12px">Mouse Shop · Av. Eloy Alfaro y Montalvo, Quero, Tungurahua</td></tr>
</table></td></tr></table></body></html>`
}
