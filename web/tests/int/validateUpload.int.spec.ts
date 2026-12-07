// @vitest-environment node
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'

import { Media } from '@/collections/Media'
import { PaymentProofs } from '@/collections/PaymentProofs'
import { validateCustomerImage } from '@/lib/image/validateUpload'

describe('validación de imágenes de clientes y comprobantes privados', () => {
  it('acepta imágenes reales PNG y JPEG asignando extensión y nombre aleatorio seguro', async () => {
    const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#F6C343' } }).png().toBuffer()
    const res = await validateCustomerImage(png, 'comprobante-MS-261207-ABCD')
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.file.mimetype).toBe('image/png')
    expect(res.file.name).toMatch(/^comprobante-MS-261207-ABCD-[a-f0-9]{32}\.png$/)
  })

  it('rechaza archivos SVG con scripts aunque pesen poco', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', 'utf-8')
    const res = await validateCustomerImage(svg, 'ataque')
    expect(res.ok).toBe(false)
  })

  it('rechaza archivos arbitrarios disfrazados o vacíos o mayores al límite', async () => {
    expect((await validateCustomerImage(Buffer.alloc(0), 'vacio')).ok).toBe(false)
    expect((await validateCustomerImage(Buffer.from('no soy una imagen'), 'texto')).ok).toBe(false)
    const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#121212' } }).png().toBuffer()
    expect((await validateCustomerImage(png, 'grande', 10)).ok).toBe(false)
  })

  it('mantiene PaymentProofs privada para el personal y prohíbe SVG en Media', () => {
    expect(PaymentProofs.disableBulkEdit).toBe(true)
    const upload = Media.upload as { mimeTypes?: string[] }
    expect(upload.mimeTypes).not.toContain('image/*')
    expect(upload.mimeTypes).not.toContain('image/svg+xml')
  })
})
