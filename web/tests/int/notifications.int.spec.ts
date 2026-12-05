import { describe, expect, it } from 'vitest'

import { miamiNotice, noticeHtml, noticeText, orderNotice, storeAlert } from '@/lib/notifications'

describe('avisos', () => {
  it('arma el aviso de un pedido enviado con la guía y el enlace', () => {
    const n = orderNotice({
      orderNumber: 'MS-261205-AB12',
      status: 'enviado',
      customerName: 'Ana María Pérez',
      total: 95,
      trackingNumber: '123456',
      url: 'http://localhost:3000/pedido/MS-261205-AB12?t=x',
    })
    expect(n.subject).toBe('Pedido MS-261205-AB12: en camino')
    const text = noticeText(n)
    expect(text).toContain('Hola, Ana.')
    expect(text).toContain('$95,00')
    expect(text).toContain('Guía de Servientrega: 123456.')
    expect(text).toContain('Ver mi pedido: http://localhost:3000/pedido/MS-261205-AB12?t=x')
  })

  it('no muestra la guía si el pedido no está enviado', () => {
    expect(noticeText(orderNotice({ orderNumber: 'MS-1', status: 'pagado', trackingNumber: '9' }))).not.toContain('Guía')
  })

  it('el aviso de Miami cotizado trae total y anticipo; el rechazado, el motivo', () => {
    expect(noticeText(miamiNotice({ trackingCode: 'MIA-ABC123', status: 'cotizado', total: 120, deposit: 60 }))).toContain(
      'Total: $120,00. Anticipo para comprarlo: $60,00.',
    )
    expect(noticeText(miamiNotice({ trackingCode: 'MIA-ABC123', status: 'rechazado', reason: 'producto restringido' }))).toContain(
      'Motivo: producto restringido.',
    )
  })

  it('avisa a la tienda de un pedido nuevo', () => {
    const n = storeAlert('pedido', { code: 'MS-1', customerName: 'Ana', phone: '0991112233', total: 40, url: 'http://x/admin' })
    expect(n.subject).toBe('Nuevo pedido MS-1')
    expect(noticeText(n)).toContain('WhatsApp del cliente: 0991112233.')
  })

  it('escapa el HTML del correo', () => {
    const html = noticeHtml(orderNotice({ orderNumber: 'MS-1', status: 'pagado', customerName: '<script>x</script>' }))
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
  })
})
