'use client'
/* eslint-disable @next/next/no-img-element -- miniaturas locales del estudio dentro del panel */

import React, { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'

import type { AiProvider } from '@/lib/aiStudio'
import {
  buildExportFilename,
  type CatalogFormat,
  type FlyerFormat,
  type ImageFit,
  STUDIO_BADGE_LABELS,
  type StudioBadge,
  type StudioMode,
  type StudioTheme,
  WATERMARK_ASSETS,
  type WatermarkPosition,
  type WatermarkStyle,
} from '@/lib/studio'

import { createDraftProductFromStudio, saveStudioMedia, type StudioSaveResult } from './actions'
import { AiModelPanel } from './AiModelPanel'
import { renderStudioCanvas, type StudioRenderConfig } from './renderCanvas'

export type StudioProductOption = {
  id: number
  name: string
  brand: string | null
  brandId: number | null
  categoryId: number | null
  price: number | null
  salePrice: number | null
  sizes: string
  madeToOrder: boolean
  leadTime: string | null
  imageUrl: string | null
}

export type StudioOption = { id: number; name: string }

type QueuedPhoto = {
  id: string
  name: string
  url: string
  file?: File
  revokeOnCleanup: boolean
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = (err) => reject(err)
    img.src = src
  })
}

function canvasToBlob(canvas: HTMLCanvasElement, type: 'image/png' | 'image/jpeg', quality = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('No se pudo exportar la imagen'))
    }, type, quality)
  })
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function EstudioClient({
  products,
  categories,
  brands,
  whatsapp,
  aiProvider,
  siteUrl,
}: {
  products: StudioProductOption[]
  categories: StudioOption[]
  brands: StudioOption[]
  whatsapp: string
  aiProvider: AiProvider
  siteUrl: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const logoCacheRef = useRef<Partial<Record<WatermarkStyle, HTMLImageElement>>>({})
  const photoCacheRef = useRef<Record<string, HTMLImageElement>>({})

  const [activeTab, setActiveTab] = useState<'catalogo' | 'flyer' | 'ia'>('catalogo')
  const [queue, setQueue] = useState<QueuedPhoto[]>([])
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null)
  const [selectedProductId, setSelectedProductId] = useState<string>('')
  const [productQuery, setProductQuery] = useState('')
  const [draftCategoryId, setDraftCategoryId] = useState<string>(categories[0] ? String(categories[0].id) : '')
  const [draftBrandId, setDraftBrandId] = useState<string>('')
  const [setAsPrimary, setSetAsPrimary] = useState(true)
  const [dragActive, setDragActive] = useState(false)
  const [busyBatch, setBusyBatch] = useState(false)
  const [status, setStatus] = useState<StudioSaveResult | null>(null)
  const [pendingSave, startSave] = useTransition()
  const [renderTick, setRenderTick] = useState(0)

  const [cfg, setCfg] = useState<StudioRenderConfig>({
    mode: 'catalogo',
    catalogFormat: 'cuadrado',
    flyerFormat: 'post',
    theme: 'tinta',
    fit: 'cover',
    watermarkStyle: 'logo-blanco',
    watermarkPosition: 'bottom-right',
    watermarkOpacity: 90,
    watermarkScale: 20,
    watermarkBackdrop: true,
    catalogFrame: false,
    brand: '',
    title: '',
    price: '',
    salePrice: '',
    sizes: '',
    badge: '',
    leadTime: '',
    whatsapp,
  })

  const activePhoto = useMemo(
    () => queue.find((q) => q.id === activePhotoId) ?? queue[0] ?? null,
    [queue, activePhotoId],
  )

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase()
    if (!q) return products.slice(0, 60)
    return products
      .filter((p) => p.name.toLowerCase().includes(q) || (p.brand ?? '').toLowerCase().includes(q))
      .slice(0, 60)
  }, [products, productQuery])

  // Precarga los SVGs oficiales de Mouse Shop
  useEffect(() => {
    let cancelled = false
    const styles = Object.keys(WATERMARK_ASSETS) as WatermarkStyle[]
    Promise.all(
      styles.map(async (style) => {
        try {
          const img = await loadImage(WATERMARK_ASSETS[style].src)
          if (!cancelled) logoCacheRef.current[style] = img
        } catch {
          /* ignorar */
        }
      }),
    ).then(() => {
      if (!cancelled) setRenderTick((n) => n + 1)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Carga la foto activa en caché para dibujar en canvas
  useEffect(() => {
    if (!activePhoto) return
    if (photoCacheRef.current[activePhoto.url]) {
      setRenderTick((n) => n + 1)
      return
    }
    let cancelled = false
    loadImage(activePhoto.url)
      .then((img) => {
        if (!cancelled) {
          photoCacheRef.current[activePhoto.url] = img
          setRenderTick((n) => n + 1)
        }
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [activePhoto])

  // Redibuja el lienzo cada vez que cambia configuración, foto o logo
  useEffect(() => {
    if (activeTab === 'ia') return
    const canvas = canvasRef.current
    if (!canvas) return
    const photoImg = activePhoto ? (photoCacheRef.current[activePhoto.url] ?? null) : null
    const logoImg = logoCacheRef.current[cfg.watermarkStyle] ?? null
    renderStudioCanvas(canvas, photoImg, logoImg, cfg)
  }, [cfg, activePhoto, renderTick, activeTab])

  const addFiles = useCallback((files: FileList | File[]) => {
    const valid = Array.from(files).filter((f) => f.type.startsWith('image/'))
    if (!valid.length) return
    const entries: QueuedPhoto[] = valid.map((f, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      name: f.name.replace(/\.[^.]+$/, ''),
      url: URL.createObjectURL(f),
      file: f,
      revokeOnCleanup: true,
    }))
    setQueue((prev) => [...prev, ...entries])
    setActivePhotoId((prev) => prev ?? entries[0].id)
    setStatus(null)
  }, [])

  const sendAiResultToStudio = useCallback((dataUrl: string, label: string, targetMode: 'catalogo' | 'flyer') => {
    const entryId = `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setQueue((prev) => [{ id: entryId, name: label, url: dataUrl, revokeOnCleanup: false }, ...prev])
    setActivePhotoId(entryId)
    setCfg((prev) => ({ ...prev, mode: targetMode }))
    setActiveTab(targetMode)
    setStatus(null)
  }, [])

  const removeFromQueue = (id: string) => {
    setQueue((prev) => {
      const target = prev.find((q) => q.id === id)
      if (target?.revokeOnCleanup) URL.revokeObjectURL(target.url)
      const next = prev.filter((q) => q.id !== id)
      if (activePhotoId === id) setActivePhotoId(next[0]?.id ?? null)
      return next
    })
  }

  const clearQueue = () => {
    queue.forEach((q) => {
      if (q.revokeOnCleanup) URL.revokeObjectURL(q.url)
    })
    setQueue([])
    setActivePhotoId(null)
  }

  const pickExistingProduct = (idStr: string) => {
    setSelectedProductId(idStr)
    const p = products.find((item) => String(item.id) === idStr)
    if (!p) return
    setCfg((prev) => ({
      ...prev,
      brand: p.brand ?? '',
      title: p.name,
      price: p.price != null ? String(p.price).replace('.', ',') : '',
      salePrice: p.salePrice != null ? String(p.salePrice).replace('.', ',') : '',
      sizes: p.sizes,
      badge: p.madeToOrder ? 'bajo-pedido' : prev.badge,
      leadTime: p.leadTime ?? '',
    }))
    if (p.categoryId) setDraftCategoryId(String(p.categoryId))
    if (p.brandId) setDraftBrandId(String(p.brandId))
    if (p.imageUrl) {
      const entryId = `prod-${p.id}`
      setQueue((prev) => {
        if (prev.some((q) => q.id === entryId)) return prev
        return [{ id: entryId, name: p.name, url: p.imageUrl!, revokeOnCleanup: false }, ...prev]
      })
      setActivePhotoId(entryId)
    }
    setStatus(null)
  }

  const currentFormat = cfg.mode === 'flyer' ? cfg.flyerFormat : cfg.catalogFormat

  const downloadCurrent = async (ext: 'png' | 'jpg') => {
    const canvas = canvasRef.current
    if (!canvas) return
    const mime = ext === 'jpg' ? 'image/jpeg' : 'image/png'
    const blob = await canvasToBlob(canvas, mime, 0.93)
    const baseName = cfg.title.trim() || activePhoto?.name || 'mouseshop'
    triggerDownload(blob, buildExportFilename(baseName, cfg.mode, currentFormat, ext))
  }

  const downloadAllQueue = async () => {
    if (!queue.length || busyBatch) return
    setBusyBatch(true)
    try {
      const offscreen = document.createElement('canvas')
      const logoImg = logoCacheRef.current[cfg.watermarkStyle] ?? null
      for (const item of queue) {
        const photoImg = photoCacheRef.current[item.url] ?? (await loadImage(item.url))
        photoCacheRef.current[item.url] = photoImg
        renderStudioCanvas(offscreen, photoImg, logoImg, cfg)
        const blob = await canvasToBlob(offscreen, 'image/png')
        triggerDownload(blob, buildExportFilename(item.name || cfg.title || 'producto', cfg.mode, currentFormat, 'png'))
        await new Promise((r) => setTimeout(r, 180))
      }
      setStatus({
        ok: true,
        message: `Se descargaron ${queue.length} ${queue.length === 1 ? 'imagen' : 'imágenes'} con la identidad de Mouse Shop.`,
        mediaId: 0,
      })
    } catch {
      setStatus({ ok: false, message: 'No se pudo exportar una de las imágenes del lote.' })
    } finally {
      setBusyBatch(false)
    }
  }

  const handleSaveToMedia = (attachToSelected: boolean) => {
    const canvas = canvasRef.current
    if (!canvas || !activePhoto) {
      setStatus({ ok: false, message: 'Sube o elige primero una foto para guardar.' })
      return
    }
    setStatus(null)
    startSave(async () => {
      try {
        const blob = await canvasToBlob(canvas, 'image/png')
        const baseName = cfg.title.trim() || activePhoto.name || 'mouseshop'
        const filename = buildExportFilename(baseName, cfg.mode, currentFormat, 'png')
        const fd = new FormData()
        fd.set('file', new File([blob], filename, { type: 'image/png' }))
        fd.set('alt', cfg.title.trim() || activePhoto.name || 'Producto Mouse Shop')
        if (attachToSelected && selectedProductId) {
          fd.set('productId', selectedProductId)
          fd.set('setAsPrimary', setAsPrimary ? '1' : '0')
        }
        const res = await saveStudioMedia(fd)
        setStatus(res)
      } catch {
        setStatus({ ok: false, message: 'No se pudo procesar la imagen para guardarla.' })
      }
    })
  }

  const handleCreateDraft = () => {
    const canvas = canvasRef.current
    if (!canvas || !activePhoto) {
      setStatus({ ok: false, message: 'Sube primero una foto para crear el producto.' })
      return
    }
    if (!cfg.title.trim()) {
      setStatus({ ok: false, message: 'Escribe el nombre del producto para crear el borrador.' })
      return
    }
    setStatus(null)
    startSave(async () => {
      try {
        const blob = await canvasToBlob(canvas, 'image/png')
        const filename = buildExportFilename(cfg.title.trim(), cfg.mode, currentFormat, 'png')
        const fd = new FormData()
        fd.set('file', new File([blob], filename, { type: 'image/png' }))
        fd.set('name', cfg.title.trim())
        fd.set('categoryId', draftCategoryId)
        if (draftBrandId) fd.set('brandId', draftBrandId)
        fd.set('price', cfg.price)
        fd.set('salePrice', cfg.salePrice)
        fd.set('sizes', cfg.sizes)
        fd.set('madeToOrder', cfg.badge === 'bajo-pedido' ? '1' : '0')
        fd.set('leadTime', cfg.leadTime)
        const res = await createDraftProductFromStudio(fd)
        setStatus(res)
      } catch {
        setStatus({ ok: false, message: 'No se pudo crear el borrador.' })
      }
    })
  }

  const update = <K extends keyof StudioRenderConfig>(key: K, value: StudioRenderConfig[K]) =>
    setCfg((prev) => ({ ...prev, [key]: value }))

  return (
    <div className="ms-studio">
      {/* Selector de modo */}
      <div className="ms-studio__modes" role="tablist" aria-label="Modo del estudio">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'catalogo'}
          className={`ms-review__tab${activeTab === 'catalogo' ? ' is-active' : ''}`}
          onClick={() => {
            setActiveTab('catalogo')
            update('mode', 'catalogo' as StudioMode)
          }}
        >
          1. Catálogo limpio (marca de agua / lote)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'flyer'}
          className={`ms-review__tab${activeTab === 'flyer' ? ' is-active' : ''}`}
          onClick={() => {
            setActiveTab('flyer')
            update('mode', 'flyer' as StudioMode)
          }}
        >
          2. Flyer / Historia (WhatsApp · Instagram)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ia'}
          className={`ms-review__tab${activeTab === 'ia' ? ' is-active' : ''}`}
          onClick={() => setActiveTab('ia')}
        >
          3. Modelaje con IA (Gratis · 4 ángulos)
        </button>
      </div>

      {activeTab === 'ia' ? (
        <AiModelPanel
          aiProvider={aiProvider}
          siteUrl={siteUrl}
          referenceUrl={activePhoto?.url ?? null}
          referenceFile={activePhoto?.file ?? null}
          defaultDescription={[cfg.brand, cfg.title].filter(Boolean).join(' ')}
          selectedProductId={selectedProductId}
          onReferenceUpload={(files) => addFiles(files)}
          onSendToStudio={sendAiResultToStudio}
        />
      ) : (
      <div className="ms-studio__grid">
        {/* Columna izquierda: carga, selección y controles */}
        <div className="ms-studio__controls">
          {/* Paso 1: Subir fotos o cargar producto */}
          <section className="ms-dash__panel">
            <h3>1. Fotos del producto</h3>
            <div
              className={`ms-studio__drop${dragActive ? ' is-drag' : ''}`}
              onDragOver={(e) => {
                e.preventDefault()
                setDragActive(true)
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragActive(false)
                addFiles(e.dataTransfer.files)
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click()
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                hidden
                onChange={(e) => {
                  if (e.target.files) addFiles(e.target.files)
                  e.target.value = ''
                }}
              />
              <strong>Arrastra una o varias fotos aquí, o haz clic para subir</strong>
              <span>PNG, JPG o WebP · Se procesan con el sello oficial de Mouse Shop</span>
            </div>

            {queue.length > 0 && (
              <div className="ms-studio__queue">
                <div className="ms-studio__queue-head">
                  <span>{queue.length} {queue.length === 1 ? 'foto cargada' : 'fotos cargadas'}</span>
                  <button type="button" className="ms-studio__link" onClick={clearQueue}>
                    Limpiar lista
                  </button>
                </div>
                <ul>
                  {queue.map((item) => (
                    <li key={item.id} className={activePhoto?.id === item.id ? 'is-active' : ''}>
                      <button type="button" onClick={() => setActivePhotoId(item.id)} title={item.name}>
                        <img src={item.url} alt={item.name} />
                      </button>
                      <button
                        type="button"
                        className="ms-studio__remove"
                        aria-label={`Quitar ${item.name}`}
                        onClick={() => removeFromQueue(item.id)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="ms-studio__existing">
              <label className="ms-review__field">
                <span>O cargar datos y foto desde un producto existente</span>
                <input
                  type="search"
                  className="ms-pos__input"
                  placeholder="Buscar producto en el catálogo…"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                />
              </label>
              <select
                className="ms-pos__input"
                aria-label="Elegir producto del catálogo"
                value={selectedProductId}
                onChange={(e) => pickExistingProduct(e.target.value)}
              >
                <option value="">— Seleccionar producto existente —</option>
                {filteredProducts.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name}
                    {p.price != null ? ` ($${p.price})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Paso 2: Configuración visual según modo */}
          <section className="ms-dash__panel">
            <h3>{cfg.mode === 'catalogo' ? '2. Marca de agua y formato de catálogo' : '2. Plantilla de redes y datos'}</h3>

            <div className="ms-studio__form-grid">
              {cfg.mode === 'catalogo' ? (
                <>
                  <label className="ms-review__field">
                    <span>Formato</span>
                    <select
                      className="ms-pos__input"
                      value={cfg.catalogFormat}
                      onChange={(e) => update('catalogFormat', e.target.value as CatalogFormat)}
                    >
                      <option value="cuadrado">Cuadrado 1:1 (1080×1080 · Catálogo)</option>
                      <option value="vertical">Vertical 4:5 (1080×1350 · Feed)</option>
                      <option value="original">Proporción original</option>
                    </select>
                  </label>
                  <label className="ms-review__field">
                    <span>Encuadre de foto</span>
                    <select
                      className="ms-pos__input"
                      value={cfg.fit}
                      onChange={(e) => update('fit', e.target.value as ImageFit)}
                    >
                      <option value="cover">Llenar lienzo (cover)</option>
                      <option value="contain">Foto completa sobre fondo de marca</option>
                    </select>
                  </label>
                  <label className="ms-review__field">
                    <span>Logo / Sello</span>
                    <select
                      className="ms-pos__input"
                      value={cfg.watermarkStyle}
                      onChange={(e) => update('watermarkStyle', e.target.value as WatermarkStyle)}
                    >
                      {(Object.keys(WATERMARK_ASSETS) as WatermarkStyle[]).map((k) => (
                        <option key={k} value={k}>
                          {WATERMARK_ASSETS[k].label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="ms-review__field">
                    <span>Posición del logo</span>
                    <select
                      className="ms-pos__input"
                      value={cfg.watermarkPosition}
                      onChange={(e) => update('watermarkPosition', e.target.value as WatermarkPosition)}
                    >
                      <option value="bottom-right">Esquina inferior derecha</option>
                      <option value="bottom-left">Esquina inferior izquierda</option>
                      <option value="top-right">Esquina superior derecha</option>
                      <option value="top-left">Esquina superior izquierda</option>
                      <option value="center">Centrado (marca de agua)</option>
                    </select>
                  </label>
                  <label className="ms-review__field">
                    <span>Tamaño del logo ({cfg.watermarkScale}%)</span>
                    <input
                      type="range"
                      min={12}
                      max={38}
                      value={cfg.watermarkScale}
                      onChange={(e) => update('watermarkScale', Number(e.target.value))}
                    />
                  </label>
                  <label className="ms-review__field">
                    <span>Opacidad ({cfg.watermarkOpacity}%)</span>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      value={cfg.watermarkOpacity}
                      onChange={(e) => update('watermarkOpacity', Number(e.target.value))}
                    />
                  </label>
                  <label className="ms-review__field">
                    <span>Fondo (al encajar o usar marco)</span>
                    <select
                      className="ms-pos__input"
                      value={cfg.theme}
                      onChange={(e) => update('theme', e.target.value as StudioTheme)}
                    >
                      <option value="hueso">Hueso Mouse Shop (#F3EFE6)</option>
                      <option value="tinta">Tinta oscuro (#121212)</option>
                    </select>
                  </label>
                  <div className="ms-studio__checks">
                    <label>
                      <input
                        type="checkbox"
                        checked={cfg.watermarkBackdrop}
                        onChange={(e) => update('watermarkBackdrop', e.target.checked)}
                      />
                      <span>Pastilla de contraste detrás del logo</span>
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={cfg.catalogFrame}
                        onChange={(e) => update('catalogFrame', e.target.checked)}
                      />
                      <span>Marco redondeado de identidad</span>
                    </label>
                  </div>
                </>
              ) : (
                <>
                  <label className="ms-review__field">
                    <span>Formato social</span>
                    <select
                      className="ms-pos__input"
                      value={cfg.flyerFormat}
                      onChange={(e) => update('flyerFormat', e.target.value as FlyerFormat)}
                    >
                      <option value="post">Post cuadrado 1:1 (1080×1080 · Instagram / Catálogo)</option>
                      <option value="historia">Historia / Estado 9:16 (1080×1920 · WhatsApp / TikTok)</option>
                    </select>
                  </label>
                  <label className="ms-review__field">
                    <span>Estilo visual</span>
                    <select
                      className="ms-pos__input"
                      value={cfg.theme}
                      onChange={(e) => update('theme', e.target.value as StudioTheme)}
                    >
                      <option value="tinta">Tinta &amp; Queso (oscuro editorial)</option>
                      <option value="hueso">Hueso cálido (claro boutique)</option>
                    </select>
                  </label>
                  <label className="ms-review__field">
                    <span>Encuadre de foto</span>
                    <select
                      className="ms-pos__input"
                      value={cfg.fit}
                      onChange={(e) => update('fit', e.target.value as ImageFit)}
                    >
                      <option value="cover">Llenar recuadro (cover)</option>
                      <option value="contain">Mostrar producto entero (contain)</option>
                    </select>
                  </label>
                  <label className="ms-review__field">
                    <span>Etiqueta destacada</span>
                    <select
                      className="ms-pos__input"
                      value={cfg.badge}
                      onChange={(e) => update('badge', e.target.value as StudioBadge)}
                    >
                      <option value="">Sin etiqueta</option>
                      {(Object.keys(STUDIO_BADGE_LABELS) as Exclude<StudioBadge, ''>[]).map((k) => (
                        <option key={k} value={k}>
                          {STUDIO_BADGE_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </label>
                  {cfg.badge === 'bajo-pedido' && (
                    <label className="ms-review__field ms-studio__full">
                      <span>Plazo estimado (opcional)</span>
                      <input
                        type="text"
                        className="ms-pos__input"
                        placeholder="Ej. 7 a 12 días hábiles"
                        value={cfg.leadTime}
                        onChange={(e) => update('leadTime', e.target.value)}
                      />
                    </label>
                  )}
                  <label className="ms-review__field">
                    <span>Marca</span>
                    <input
                      type="text"
                      className="ms-pos__input"
                      placeholder="Nike, Apple, Adidas…"
                      value={cfg.brand}
                      onChange={(e) => update('brand', e.target.value)}
                    />
                  </label>
                  <label className="ms-review__field">
                    <span>Tallas o especificaciones</span>
                    <input
                      type="text"
                      className="ms-pos__input"
                      placeholder="40 EUR, 41 EUR, 42 EUR"
                      value={cfg.sizes}
                      onChange={(e) => update('sizes', e.target.value)}
                    />
                  </label>
                  <label className="ms-review__field ms-studio__full">
                    <span>Nombre del producto</span>
                    <input
                      type="text"
                      className="ms-pos__input"
                      placeholder="Ej. Nike Air Force 1 '07 Blanco"
                      value={cfg.title}
                      onChange={(e) => update('title', e.target.value)}
                    />
                  </label>
                  <label className="ms-review__field">
                    <span>Precio normal (USD)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      className="ms-pos__input"
                      placeholder="Ej. 125"
                      value={cfg.price}
                      onChange={(e) => update('price', e.target.value)}
                    />
                  </label>
                  <label className="ms-review__field">
                    <span>Precio de oferta (opcional)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      className="ms-pos__input"
                      placeholder="Ej. 99"
                      value={cfg.salePrice}
                      onChange={(e) => update('salePrice', e.target.value)}
                    />
                  </label>
                </>
              )}
            </div>
          </section>

          {/* Paso 3: Guardar en el panel o crear borrador */}
          <section className="ms-dash__panel">
            <h3>3. Guardar en la tienda para publicar</h3>
            <p className="ms-dash__muted" style={{ marginBottom: '0.85rem' }}>
              Puedes descargar las imágenes para WhatsApp/Instagram y además guardarlas directamente en Medios o crear
              un borrador de producto listo para publicar.
            </p>

            <div className="ms-studio__actions-stack">
              {selectedProductId && (
                <label className="ms-studio__check-inline">
                  <input
                    type="checkbox"
                    checked={setAsPrimary}
                    onChange={(e) => setSetAsPrimary(e.target.checked)}
                  />
                  <span>Fijar como primera foto (portada) del producto seleccionado</span>
                </label>
              )}

              <div className="ms-dash__actions">
                <button
                  type="button"
                  className="ms-btn"
                  disabled={pendingSave || !activePhoto}
                  onClick={() => handleSaveToMedia(false)}
                >
                  {pendingSave ? 'Guardando…' : 'Guardar en Medios'}
                </button>
                {selectedProductId && (
                  <button
                    type="button"
                    className="ms-btn ms-btn--primary"
                    disabled={pendingSave || !activePhoto}
                    onClick={() => handleSaveToMedia(true)}
                  >
                    {pendingSave ? 'Guardando…' : 'Guardar y adjuntar al producto'}
                  </button>
                )}
              </div>

              <div className="ms-studio__draft-box">
                <strong>¿Es un producto nuevo? Créalo en borrador con esta foto</strong>
                <div className="ms-studio__form-grid">
                  {cfg.mode === 'catalogo' && (
                    <label className="ms-review__field ms-studio__full">
                      <span>Nombre del nuevo producto</span>
                      <input
                        type="text"
                        className="ms-pos__input"
                        placeholder="Ej. Zapatillas Nike Dunk Low"
                        value={cfg.title}
                        onChange={(e) => update('title', e.target.value)}
                      />
                    </label>
                  )}
                  <label className="ms-review__field">
                    <span>Categoría</span>
                    <select
                      className="ms-pos__input"
                      value={draftCategoryId}
                      onChange={(e) => setDraftCategoryId(e.target.value)}
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="ms-review__field">
                    <span>Marca (opcional)</span>
                    <select
                      className="ms-pos__input"
                      value={draftBrandId}
                      onChange={(e) => setDraftBrandId(e.target.value)}
                    >
                      <option value="">Sin marca</option>
                      {brands.map((b) => (
                        <option key={b.id} value={String(b.id)}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <button
                  type="button"
                  className="ms-btn ms-btn--primary"
                  disabled={pendingSave || !activePhoto}
                  onClick={handleCreateDraft}
                >
                  {pendingSave ? 'Creando borrador…' : 'Crear borrador de producto con esta foto'}
                </button>
              </div>
            </div>

            {status && (
              <div
                role="status"
                className={`ms-studio__status${status.ok ? ' is-ok' : ' is-err'}`}
              >
                <span>{status.message}</span>
                {status.ok && status.editUrl && (
                  <a href={status.editUrl} className="ms-studio__link">
                    Abrir ficha en el panel →
                  </a>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Columna derecha: vista previa en vivo + descarga */}
        <aside className="ms-studio__preview">
          <div className="ms-dash__panel">
            <div className="ms-dash__panel-head">
              <h3>Vista previa</h3>
              <span className="ms-dash__muted">
                {cfg.mode === 'flyer'
                  ? cfg.flyerFormat === 'historia'
                    ? '1080 × 1920 px (Historia 9:16)'
                    : '1080 × 1080 px (Post 1:1)'
                  : cfg.catalogFormat === 'vertical'
                    ? '1080 × 1350 px (4:5)'
                    : cfg.catalogFormat === 'cuadrado'
                      ? '1080 × 1080 px (1:1)'
                      : 'Tamaño original optimizado'}
              </span>
            </div>

            <div className="ms-studio__canvas-wrap">
              <canvas ref={canvasRef} className="ms-studio__canvas" />
            </div>

            <div className="ms-studio__downloads">
              <button
                type="button"
                className="ms-btn ms-btn--primary"
                disabled={!activePhoto}
                onClick={() => downloadCurrent('png')}
              >
                Descargar PNG
              </button>
              <button
                type="button"
                className="ms-btn"
                disabled={!activePhoto}
                onClick={() => downloadCurrent('jpg')}
              >
                Descargar JPG (liviano)
              </button>
              {queue.length > 1 && (
                <button
                  type="button"
                  className="ms-btn"
                  disabled={busyBatch}
                  onClick={downloadAllQueue}
                >
                  {busyBatch ? 'Descargando lote…' : `Descargar todas (${queue.length})`}
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
      )}
    </div>
  )
}
