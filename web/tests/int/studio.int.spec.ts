import { describe, expect, it } from 'vitest'

import {
  buildExportFilename,
  getCanvasDimensions,
  getImageFitRect,
  getWatermarkRect,
  parseStudioPricing,
  validateStudioUpload,
} from '@/lib/studio'

describe('estudio de fotos Mouse Shop', () => {
  it('calcula dimensiones de salida según modo y formato', () => {
    expect(getCanvasDimensions('flyer', 'post')).toEqual({ width: 1080, height: 1080 })
    expect(getCanvasDimensions('flyer', 'historia')).toEqual({ width: 1080, height: 1920 })
    expect(getCanvasDimensions('catalogo', 'cuadrado')).toEqual({ width: 1080, height: 1080 })
    expect(getCanvasDimensions('catalogo', 'vertical')).toEqual({ width: 1080, height: 1350 })
    expect(getCanvasDimensions('catalogo', 'original', 2800, 1400)).toEqual({ width: 1400, height: 700 })
    expect(getCanvasDimensions('catalogo', 'original', 400, 200)).toEqual({ width: 800, height: 400 })
  })

  it('encuadra imágenes en modo cover y contain sin distorsión', () => {
    const cover = getImageFitRect(2000, 1000, 0, 0, 1000, 1000, 'cover')
    expect(cover).toEqual({ sx: 500, sy: 0, sw: 1000, sh: 1000, dx: 0, dy: 0, dw: 1000, dh: 1000 })

    const contain = getImageFitRect(2000, 1000, 40, 40, 1000, 1000, 'contain')
    expect(contain).toEqual({ sx: 0, sy: 0, sw: 2000, sh: 1000, dx: 40, dy: 290, dw: 1000, dh: 500 })
  })

  it('posiciona la marca de agua en esquinas y centro respetando límites', () => {
    const br = getWatermarkRect(1080, 1080, 1, 'bottom-right', 20)
    expect(br.width).toBe(216)
    expect(br.x).toBe(1080 - 216 - 49)
    expect(br.y).toBe(1080 - 216 - 49)

    const center = getWatermarkRect(1080, 1920, 1, 'center', 25)
    expect(center.x).toBe(Math.round((1080 - center.width) / 2))
    expect(center.y).toBe(Math.round((1920 - center.height) / 2))
  })

  it('calcula precio, oferta y porcentaje de descuento', () => {
    expect(parseStudioPricing('120', '96')).toEqual({ price: 120, salePrice: 96, discount: 20 })
    expect(parseStudioPricing('120', '130')).toEqual({ price: 120, salePrice: null, discount: 0 })
    expect(parseStudioPricing('', '50')).toEqual({ price: null, salePrice: null, discount: 0 })
  })

  it('genera nombres de archivo seguros para descarga y subida', () => {
    expect(buildExportFilename('Zapatillas Nike Niño 40/41', 'flyer', 'historia')).toBe(
      'mouseshop-zapatillas-nike-nino-40-41-flyer-historia.png',
    )
    expect(buildExportFilename('', 'catalogo', 'cuadrado', 'jpg')).toBe('mouseshop-producto-catalogo-cuadrado.jpg')
  })

  it('valida MIME y peso al subir imágenes del estudio', () => {
    expect(validateStudioUpload('image/png', 1024)).toEqual({ ok: true })
    expect(validateStudioUpload('image/svg+xml', 1024)).toMatchObject({ ok: false })
    expect(validateStudioUpload('image/jpeg', 0)).toMatchObject({ ok: false })
    expect(validateStudioUpload('image/webp', 11 * 1024 * 1024)).toMatchObject({ ok: false })
  })
})
