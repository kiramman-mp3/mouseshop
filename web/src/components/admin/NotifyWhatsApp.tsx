import type { UIFieldServerProps } from 'payload'

import { miamiNotice, noticeText, orderNotice } from '@/lib/notifications'
import { whatsappLink } from '@/lib/whatsapp'

const site = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')

const box: React.CSSProperties = {
  display: 'grid',
  gap: 8,
  padding: 14,
  borderRadius: 12,
  background: 'var(--theme-elevation-50)',
  marginBottom: 'var(--base)',
}
const button: React.CSSProperties = {
  display: 'inline-flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: 8,
  padding: '10px 14px',
  borderRadius: 999,
  background: '#25D366',
  color: '#0b2e13',
  fontWeight: 700,
  textDecoration: 'none',
}

/** Botón del panel: abre WhatsApp con el aviso del estado actual ya escrito para el cliente. */
export async function NotifyWhatsApp({ data, payload, collectionSlug }: UIFieldServerProps) {
  if (!data?.id) return null

  let phone: string | null | undefined
  let text: string
  if (collectionSlug === 'miami-requests') {
    phone = data.phone
    text = noticeText(
      miamiNotice({
        trackingCode: data.trackingCode,
        status: data.status,
        customerName: data.customerName,
        total: data.quote?.total,
        deposit: data.quote?.deposit,
        reason: data.statusReason,
        url: `${site()}/miami/seguimiento?codigo=${data.trackingCode}&celular=${data.phone}`,
      }),
    )
  } else {
    const customerId = typeof data.customer === 'object' ? data.customer?.id : data.customer
    const customer = customerId
      ? await payload.findByID({ collection: 'customers', id: customerId, depth: 0, overrideAccess: true, disableErrors: true })
      : null
    phone = customer?.phone
    text = noticeText(
      orderNotice({
        orderNumber: data.orderNumber,
        status: data.status,
        customerName: customer?.name,
        total: data.total,
        trackingNumber: data.shipping?.trackingNumber,
        url: data.accessToken ? `${site()}/pedido/${data.orderNumber}?t=${data.accessToken}` : null,
      }),
    )
  }

  if (!phone) return null
  return (
    <div style={box}>
      <a href={whatsappLink(phone, text)} target="_blank" rel="noopener noreferrer" style={button}>
        Avisar por WhatsApp
      </a>
      <span style={{ fontSize: 12, color: 'var(--theme-elevation-600)' }}>
        Abre WhatsApp con el aviso del estado guardado. Cambia el estado, guarda y luego avisa.
      </span>
    </div>
  )
}
