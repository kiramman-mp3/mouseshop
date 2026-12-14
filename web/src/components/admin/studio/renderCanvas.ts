import { formatUSD } from '@/lib/format'
import {
  BRAND_COLORS,
  type CatalogFormat,
  type FlyerFormat,
  getCanvasDimensions,
  getImageFitRect,
  getWatermarkRect,
  type ImageFit,
  parseStudioPricing,
  STUDIO_BADGE_LABELS,
  type StudioBadge,
  type StudioMode,
  type StudioTheme,
  type WatermarkPosition,
  type WatermarkStyle,
} from '@/lib/studio'

export type StudioRenderConfig = {
  mode: StudioMode
  catalogFormat: CatalogFormat
  flyerFormat: FlyerFormat
  theme: StudioTheme
  fit: ImageFit
  // Marca de agua (modo catálogo limpio)
  watermarkStyle: WatermarkStyle
  watermarkPosition: WatermarkPosition
  watermarkOpacity: number // 20..100
  watermarkScale: number // 10..40
  watermarkBackdrop: boolean
  catalogFrame: boolean
  // Datos del producto (modo flyer / historia)
  brand: string
  title: string
  price: string
  salePrice: string
  sizes: string
  badge: StudioBadge
  leadTime: string
  whatsapp: string
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const lines: string[] = []
  let current = words[0]
  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`
    if (ctx.measureText(test).width <= maxWidth) {
      current = test
    } else {
      lines.push(current)
      current = words[i]
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ')
        let trimmed = rest
        while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1)
        }
        lines.push(trimmed === rest ? rest : `${trimmed.trimEnd()}…`)
        return lines
      }
    }
  }
  lines.push(current)
  return lines
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bg: string,
  fg: string,
  font: string,
  padX = 22,
  height = 46,
): number {
  ctx.save()
  ctx.font = font
  const w = Math.ceil(ctx.measureText(text).width) + padX * 2
  drawRoundedRect(ctx, x, y, w, height, height / 2)
  ctx.fillStyle = bg
  ctx.fill()
  ctx.fillStyle = fg
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x + padX, y + height / 2 + 1)
  ctx.restore()
  return w
}

/** Dibuja en un Canvas HTML5 la composición lista para descargar o subir al catálogo. */
export function renderStudioCanvas(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement | null,
  logo: HTMLImageElement | null,
  cfg: StudioRenderConfig,
) {
  const format = cfg.mode === 'flyer' ? cfg.flyerFormat : cfg.catalogFormat
  const { width, height } = getCanvasDimensions(cfg.mode, format, photo?.naturalWidth, photo?.naturalHeight)
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, width, height)

  if (cfg.mode === 'catalogo') {
    renderCatalogClean(ctx, width, height, photo, logo, cfg)
  } else {
    renderSocialFlyer(ctx, width, height, photo, logo, cfg)
  }
}

function renderCatalogClean(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  photo: HTMLImageElement | null,
  logo: HTMLImageElement | null,
  cfg: StudioRenderConfig,
) {
  const isDark = cfg.theme === 'tinta'
  ctx.fillStyle = isDark ? BRAND_COLORS.tinta : BRAND_COLORS.hueso
  ctx.fillRect(0, 0, width, height)

  const inset = cfg.catalogFrame ? Math.round(Math.min(width, height) * 0.035) : 0
  const boxX = inset
  const boxY = inset
  const boxW = width - inset * 2
  const boxH = height - inset * 2

  if (photo) {
    ctx.save()
    if (cfg.catalogFrame) {
      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 28)
      ctx.clip()
    }
    const r = getImageFitRect(photo.naturalWidth, photo.naturalHeight, boxX, boxY, boxW, boxH, cfg.fit)
    ctx.drawImage(photo, r.sx, r.sy, r.sw, r.sh, r.dx, r.dy, r.dw, r.dh)
    ctx.restore()

    if (cfg.catalogFrame) {
      ctx.save()
      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 28)
      ctx.strokeStyle = isDark ? 'rgba(246,195,67,0.45)' : 'rgba(18,18,18,0.12)'
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.restore()
    }
  } else {
    ctx.fillStyle = isDark ? BRAND_COLORS.tintaSuave : BRAND_COLORS.huesoOscuro
    drawRoundedRect(ctx, boxX + 24, boxY + 24, boxW - 48, boxH - 48, 28)
    ctx.fill()
    ctx.fillStyle = isDark ? 'rgba(243,239,230,0.6)' : BRAND_COLORS.raton
    ctx.font = '600 32px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Sube una foto para previsualizar', width / 2, height / 2)
    ctx.textAlign = 'left'
  }

  if (logo && logo.naturalWidth > 0 && logo.naturalHeight > 0) {
    const aspect = logo.naturalWidth / logo.naturalHeight
    const wm = getWatermarkRect(width, height, aspect, cfg.watermarkPosition, cfg.watermarkScale)
    ctx.save()
    ctx.globalAlpha = Math.min(1, Math.max(0.15, cfg.watermarkOpacity / 100))

    if (cfg.watermarkBackdrop && cfg.watermarkStyle !== 'sello-blanco') {
      const padX = Math.round(wm.width * 0.14)
      const padY = Math.round(wm.height * 0.12)
      const pillX = wm.x - padX
      const pillY = wm.y - padY
      const pillW = wm.width + padX * 2
      const pillH = wm.height + padY * 2
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, Math.min(26, pillH / 2))
      ctx.fillStyle = cfg.watermarkStyle === 'logo-oscuro' ? 'rgba(243,239,230,0.88)' : 'rgba(18,18,18,0.72)'
      ctx.fill()
    }

    ctx.drawImage(logo, wm.x, wm.y, wm.width, wm.height)
    ctx.restore()
  }
}

function renderSocialFlyer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  photo: HTMLImageElement | null,
  logo: HTMLImageElement | null,
  cfg: StudioRenderConfig,
) {
  const isStory = cfg.flyerFormat === 'historia'
  const isDark = cfg.theme === 'tinta'

  const bg = isDark ? BRAND_COLORS.tinta : BRAND_COLORS.hueso
  const cardBg = isDark ? BRAND_COLORS.tintaSuave : BRAND_COLORS.blanco
  const fg = isDark ? BRAND_COLORS.hueso : BRAND_COLORS.tinta
  const muted = isDark ? 'rgba(243,239,230,0.72)' : BRAND_COLORS.raton
  const accent = BRAND_COLORS.queso

  // Fondo base
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)

  // Franja decorativa superior de acento queso
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, width, 14)

  const padX = 56
  const headerY = isStory ? 54 : 38
  const logoSize = isStory ? 92 : 76

  // Encabezado de marca Mouse Shop
  if (logo && logo.naturalWidth > 0) {
    ctx.save()
    if (!isDark && cfg.watermarkStyle === 'logo-blanco') {
      drawRoundedRect(ctx, padX, headerY, logoSize, logoSize, logoSize / 2)
      ctx.fillStyle = BRAND_COLORS.tinta
      ctx.fill()
      ctx.drawImage(logo, padX + 10, headerY + 10, logoSize - 20, logoSize - 20)
    } else {
      ctx.drawImage(logo, padX, headerY, logoSize, logoSize)
    }
    ctx.restore()
  }

  const brandTextX = padX + logoSize + 20
  ctx.fillStyle = fg
  ctx.font = `900 ${isStory ? 44 : 36}px "Alfa Slab One", Georgia, serif`
  ctx.textBaseline = 'top'
  ctx.fillText('MOUSE SHOP', brandTextX, headerY + (isStory ? 10 : 6))

  ctx.fillStyle = isDark ? accent : BRAND_COLORS.raton
  ctx.font = `700 ${isStory ? 22 : 19}px Inter, system-ui, sans-serif`
  ctx.fillText('QUERO · ENVÍOS A TODO EL ECUADOR', brandTextX, headerY + (isStory ? 60 : 48))

  // Caja de foto principal
  const photoY = headerY + logoSize + (isStory ? 38 : 26)
  const photoW = width - padX * 2
  const photoH = isStory ? 1040 : 545
  const photoRadius = 36

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.22)'
  ctx.shadowBlur = 32
  ctx.shadowOffsetY = 14
  drawRoundedRect(ctx, padX, photoY, photoW, photoH, photoRadius)
  ctx.fillStyle = cardBg
  ctx.fill()
  ctx.restore()

  ctx.save()
  drawRoundedRect(ctx, padX, photoY, photoW, photoH, photoRadius)
  ctx.clip()
  if (photo) {
    ctx.fillStyle = isDark ? '#191918' : BRAND_COLORS.huesoOscuro
    ctx.fillRect(padX, photoY, photoW, photoH)
    const r = getImageFitRect(photo.naturalWidth, photo.naturalHeight, padX, photoY, photoW, photoH, cfg.fit)
    ctx.drawImage(photo, r.sx, r.sy, r.sw, r.sh, r.dx, r.dy, r.dw, r.dh)
  } else {
    ctx.fillStyle = isDark ? '#201F1D' : BRAND_COLORS.huesoOscuro
    ctx.fillRect(padX, photoY, photoW, photoH)
    ctx.fillStyle = muted
    ctx.font = '600 32px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Sube una foto del producto', padX + photoW / 2, photoY + photoH / 2)
    ctx.textAlign = 'left'
  }
  ctx.restore()

  // Borde sutil de la foto
  ctx.save()
  drawRoundedRect(ctx, padX, photoY, photoW, photoH, photoRadius)
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(18,18,18,0.1)'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.restore()

  // Insignias sobre la foto (etiqueta + descuento)
  const pricing = parseStudioPricing(cfg.price, cfg.salePrice)
  const badgeY = photoY + 26
  if (cfg.badge) {
    const label =
      cfg.badge === 'bajo-pedido' && cfg.leadTime.trim()
        ? `${STUDIO_BADGE_LABELS[cfg.badge]} · ${cfg.leadTime.trim().toUpperCase()}`
        : STUDIO_BADGE_LABELS[cfg.badge]
    drawPill(
      ctx,
      label,
      padX + 26,
      badgeY,
      cfg.badge === 'bajo-pedido' ? BRAND_COLORS.tinta : accent,
      cfg.badge === 'bajo-pedido' ? accent : BRAND_COLORS.tinta,
      '800 22px Inter, system-ui, sans-serif',
      24,
      50,
    )
  }

  if (pricing.discount > 0) {
    const pctText = `-${pricing.discount}%`
    ctx.save()
    ctx.font = '900 28px Inter, system-ui, sans-serif'
    const pillW = Math.ceil(ctx.measureText(pctText).width) + 48
    ctx.restore()
    drawPill(
      ctx,
      pctText,
      padX + photoW - pillW - 26,
      badgeY,
      BRAND_COLORS.oferta,
      BRAND_COLORS.blanco,
      '900 28px Inter, system-ui, sans-serif',
      24,
      54,
    )
  }

  // Bloque inferior de información (marca, título, tallas, precio)
  let cursorY = photoY + photoH + (isStory ? 46 : 30)
  const contentW = width - padX * 2

  if (cfg.brand.trim()) {
    ctx.fillStyle = isDark ? accent : BRAND_COLORS.raton
    ctx.font = `800 ${isStory ? 26 : 22}px Inter, system-ui, sans-serif`
    ctx.textBaseline = 'top'
    ctx.fillText(cfg.brand.trim().toUpperCase(), padX, cursorY)
    cursorY += isStory ? 38 : 30
  }

  const titleText = cfg.title.trim() || 'Nombre del producto'
  const titleFontSize = isStory ? 54 : 42
  ctx.fillStyle = fg
  ctx.font = `800 ${titleFontSize}px Inter, system-ui, sans-serif`
  ctx.textBaseline = 'top'
  const titleLines = wrapLines(ctx, titleText, contentW, 2)
  for (const line of titleLines) {
    ctx.fillText(line, padX, cursorY)
    cursorY += Math.round(titleFontSize * 1.18)
  }

  // Chips de tallas / detalles
  const sizeTokens = cfg.sizes
    .split(/[,·/|]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 7)

  if (sizeTokens.length > 0) {
    cursorY += isStory ? 22 : 12
    let chipX = padX
    const chipH = isStory ? 46 : 40
    const chipFont = `700 ${isStory ? 23 : 20}px Inter, system-ui, sans-serif`
    const chipBg = isDark ? 'rgba(255,255,255,0.12)' : BRAND_COLORS.huesoOscuro
    const chipFg = fg

    for (const token of sizeTokens) {
      ctx.font = chipFont
      const chipW = Math.ceil(ctx.measureText(token).width) + 36
      if (chipX + chipW > padX + contentW) {
        if (!isStory) break
        chipX = padX
        cursorY += chipH + 12
      }
      drawPill(ctx, token, chipX, cursorY, chipBg, chipFg, chipFont, 18, chipH)
      chipX += chipW + 12
    }
    cursorY += chipH
  }

  // Barra de precio + pie de contacto (anclados con aire al fondo)
  const footerH = isStory ? 112 : 84
  const footerY = height - footerH
  const priceBlockY = Math.max(cursorY + (isStory ? 38 : 18), footerY - (isStory ? 148 : 108))

  if (pricing.price != null) {
    const shown = pricing.salePrice ?? pricing.price
    const priceStr = formatUSD(shown)
    const priceFont = `900 ${isStory ? 76 : 60}px Inter, system-ui, sans-serif`
    ctx.save()
    ctx.font = priceFont
    const priceW = Math.ceil(ctx.measureText(priceStr).width)
    const pillPadX = isStory ? 34 : 28
    const pillH = isStory ? 104 : 82
    drawRoundedRect(ctx, padX, priceBlockY, priceW + pillPadX * 2, pillH, 24)
    ctx.fillStyle = accent
    ctx.fill()
    ctx.fillStyle = BRAND_COLORS.tinta
    ctx.textBaseline = 'middle'
    ctx.fillText(priceStr, padX + pillPadX, priceBlockY + pillH / 2 + 2)

    if (pricing.salePrice != null) {
      const oldStr = formatUSD(pricing.price)
      const oldX = padX + priceW + pillPadX * 2 + 26
      const oldY = priceBlockY + pillH / 2
      ctx.font = `700 ${isStory ? 38 : 30}px Inter, system-ui, sans-serif`
      ctx.fillStyle = muted
      ctx.fillText(oldStr, oldX, oldY)
      const oldW = ctx.measureText(oldStr).width
      ctx.strokeStyle = BRAND_COLORS.oferta
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(oldX - 4, oldY)
      ctx.lineTo(oldX + oldW + 4, oldY)
      ctx.stroke()
    }
    ctx.restore()
  } else {
    drawPill(
      ctx,
      'PREGUNTA EL PRECIO POR WHATSAPP',
      padX,
      priceBlockY + 12,
      accent,
      BRAND_COLORS.tinta,
      `800 ${isStory ? 28 : 24}px Inter, system-ui, sans-serif`,
      28,
      isStory ? 66 : 56,
    )
  }

  // Barra inferior de marca y WhatsApp
  ctx.fillStyle = isDark ? '#0A0A09' : BRAND_COLORS.tinta
  ctx.fillRect(0, footerY, width, footerH)

  ctx.fillStyle = BRAND_COLORS.hueso
  ctx.font = `700 ${isStory ? 28 : 22}px Inter, system-ui, sans-serif`
  ctx.textBaseline = 'middle'
  const cleanPhone = (cfg.whatsapp || '0996440430').replace(/\s*\(.*\)/, '')
  ctx.fillText(`WhatsApp ${cleanPhone}`, padX, footerY + footerH / 2)

  ctx.fillStyle = accent
  ctx.font = `800 ${isStory ? 26 : 21}px Inter, system-ui, sans-serif`
  ctx.textAlign = 'right'
  ctx.fillText('mouseshop.madebyjohan.xyz', width - padX, footerY + footerH / 2)
  ctx.textAlign = 'left'
}
