'use client'
/* eslint-disable @next/next/no-img-element -- vista previa de imágenes generadas dentro del panel */

import React, { useRef, useState } from 'react'

import {
  AGE_OPTIONS,
  type AiProvider,
  ALL_ANGLES,
  ANGLE_OPTIONS,
  angleLabelFor,
  BACKDROP_OPTIONS,
  BUILD_OPTIONS,
  ETHNICITY_OPTIONS,
  GARMENT_OPTIONS,
  type GarmentType,
  GENDER_OPTIONS,
  type ModelAge,
  type ModelBuild,
  type ModelEthnicity,
  type ModelGender,
  type PoseAngle,
  SKIN_TONE_OPTIONS,
  type SkinTone,
  type StudioBackdrop,
} from '@/lib/aiStudio'
import { buildExportFilename } from '@/lib/studio'

import { type AiGeneratedAngle, generateAiModelAngle, saveStudioMedia } from './actions'

type Props = {
  aiProvider: AiProvider
  siteUrl: string
  referenceUrl: string | null
  referenceFile: File | null
  defaultDescription: string
  selectedProductId: string
  onReferenceUpload: (files: FileList) => void
  onSendToStudio: (dataUrl: string, label: string, targetMode: 'catalogo' | 'flyer') => void
}

type AngleCardState = AiGeneratedAngle & {
  status: 'queued' | 'loading' | 'done' | 'error'
}

async function prepareReferenceJpeg(source: File | string, maxSide = 1024): Promise<File> {
  const objectUrl = typeof source === 'string' ? source : URL.createObjectURL(source)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.crossOrigin = 'anonymous'
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = objectUrl
    })
    const w = img.naturalWidth || 1024
    const h = img.naturalHeight || 1024
    const scale = Math.min(1, maxSide / Math.max(w, h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Sin contexto 2D')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Error al comprimir'))), 'image/jpeg', 0.9)
    })
    return new File([blob], 'prenda.jpg', { type: 'image/jpeg' })
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(objectUrl)
  }
}

async function urlToFile(url: string, filename: string): Promise<File> {
  const res = await fetch(url)
  const blob = await res.blob()
  return new File([blob], filename, { type: blob.type || 'image/jpeg' })
}

const randomSeed = () => Math.floor(Math.random() * 800_000) + 1000

function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export function AiModelPanel({
  aiProvider,
  siteUrl,
  referenceUrl,
  referenceFile,
  defaultDescription,
  selectedProductId,
  onReferenceUpload,
  onSendToStudio,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const cancelRunRef = useRef(0)

  const [garmentType, setGarmentType] = useState<GarmentType>('camiseta')
  const [descriptionDraft, setDescriptionDraft] = useState<{ base: string; value: string }>({
    base: defaultDescription,
    value: defaultDescription,
  })
  const productDescription = descriptionDraft.base === defaultDescription ? descriptionDraft.value : defaultDescription

  const [gender, setGender] = useState<ModelGender>('hombre')
  const [ethnicity, setEthnicity] = useState<ModelEthnicity>('latino')
  const [skinTone, setSkinTone] = useState<SkinTone>('trigueno')
  const [age, setAge] = useState<ModelAge>('joven')
  const [build, setBuild] = useState<ModelBuild>('atletica')
  const [backdrop, setBackdrop] = useState<StudioBackdrop>('estudio-hueso')
  const [angles, setAngles] = useState<PoseAngle[]>(['frente', 'espalda', 'izquierda', 'derecha'])
  const [extraNotes, setExtraNotes] = useState('')
  const [enginePreference, setEnginePreference] = useState<'auto' | 'free'>('auto')

  const [results, setResults] = useState<AngleCardState[]>([])
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string; link?: string } | null>(null)
  const [generating, setGenerating] = useState(false)
  const [progressText, setProgressText] = useState('')
  const [savingAngle, setSavingAngle] = useState<string | null>(null)

  const toggleAngle = (angle: PoseAngle) => {
    setAngles((prev) => (prev.includes(angle) ? prev.filter((a) => a !== angle) : [...prev, angle]))
  }

  const buildAngleFormData = async (angle: PoseAngle, seed: number, preparedFile: File | null): Promise<FormData> => {
    const fd = new FormData()
    fd.set('angle', angle)
    fd.set('seed', String(seed))
    fd.set('garmentType', garmentType)
    fd.set('productDescription', productDescription)
    fd.set('gender', gender)
    fd.set('ethnicity', ethnicity)
    fd.set('skinTone', skinTone)
    fd.set('age', age)
    fd.set('build', build)
    fd.set('backdrop', backdrop)
    fd.set('extraNotes', extraNotes)
    fd.set('enginePreference', enginePreference)

    if (preparedFile) {
      fd.set('file', preparedFile)
    } else if (referenceUrl) {
      if (referenceUrl.startsWith('/')) {
        fd.set('referencePublicUrl', `${siteUrl.replace(/\/$/, '')}${referenceUrl}`)
      } else if (/^https?:\/\//i.test(referenceUrl)) {
        fd.set('referencePublicUrl', referenceUrl)
      }
    }
    return fd
  }

  const getPreparedReference = async (): Promise<File | null> => {
    try {
      if (referenceFile) return await prepareReferenceJpeg(referenceFile)
      if (referenceUrl) return await prepareReferenceJpeg(referenceUrl)
    } catch {
      if (referenceFile) return referenceFile
    }
    return null
  }

  const runSingleAngle = async (angle: PoseAngle, seed: number, preparedFile: File | null): Promise<AngleCardState> => {
    const label = angleLabelFor(garmentType, angle)
    try {
      const fd = await buildAngleFormData(angle, seed, preparedFile)
      const res = await generateAiModelAngle(fd)
      if (!res.ok) {
        return { angle, label, prompt: '', dataUrl: null, error: res.message, status: 'error' }
      }
      return {
        ...res.item,
        status: res.item.dataUrl ? 'done' : 'error',
      }
    } catch {
      return {
        angle,
        label,
        prompt: '',
        dataUrl: null,
        error: 'Se agotó el tiempo de espera del motor IA. Intenta reintentar este ángulo.',
        status: 'error',
      }
    }
  }

  const handleGenerateAll = async () => {
    if (!referenceUrl && !referenceFile) {
      setFeedback({ ok: false, text: 'Sube primero la foto de la prenda o elige un producto del catálogo.' })
      return
    }
    if (angles.length === 0) {
      setFeedback({ ok: false, text: 'Selecciona al menos un ángulo para generar.' })
      return
    }

    const runId = ++cancelRunRef.current
    setGenerating(true)
    setFeedback(null)

    const preparedFile = await getPreparedReference()
    if (cancelRunRef.current !== runId) return

    const initialCards: AngleCardState[] = angles.map((angle, i) => ({
      angle,
      label: angleLabelFor(garmentType, angle),
      prompt: '',
      dataUrl: null,
      status: i === 0 ? 'loading' : 'queued',
    }))
    setResults(initialCards)

    const baseSeed = randomSeed()
    let okCount = 0
    let lastEngine = ''

    for (let i = 0; i < angles.length; i++) {
      if (cancelRunRef.current !== runId) return
      if (i > 0) await new Promise((r) => setTimeout(r, 1500))
      const angle = angles[i]
      const label = angleLabelFor(garmentType, angle)
      setProgressText(`Generando vista ${i + 1} de ${angles.length}: ${label}…`)
      setResults((prev) =>
        prev.map((c) => (c.angle === angle ? { ...c, status: 'loading', error: undefined } : c)),
      )

      const updated = await runSingleAngle(angle, baseSeed + i * 31, preparedFile)
      if (cancelRunRef.current !== runId) return

      if (updated.status === 'done') {
        okCount++
        if (updated.engineUsed) lastEngine = updated.engineUsed
      }
      setResults((prev) => prev.map((c) => (c.angle === angle ? updated : c)))
    }

    setGenerating(false)
    setProgressText('')
    if (okCount > 0) {
      setFeedback({
        ok: true,
        text: `Listo: ${okCount} de ${angles.length} vistas generadas con tu prenda real${lastEngine ? ` (${lastEngine})` : ''}.`,
      })
    } else {
      setFeedback({
        ok: false,
        text: 'El motor gratuito estuvo ocupado en este intento. Pulsa Reintentar en cualquier vista o prueba en unos segundos.',
      })
    }
  }

  const handleRetryOne = async (angle: PoseAngle) => {
    if (generating) return
    setGenerating(true)
    setFeedback(null)
    const label = angleLabelFor(garmentType, angle)
    setProgressText(`Reintentando vista: ${label}…`)
    setResults((prev) =>
      prev.map((c) => (c.angle === angle ? { ...c, status: 'loading', error: undefined } : c)),
    )
    const preparedFile = await getPreparedReference()
    const seed = randomSeed()
    const updated = await runSingleAngle(angle, seed, preparedFile)
    setResults((prev) => prev.map((c) => (c.angle === angle ? updated : c)))
    setGenerating(false)
    setProgressText('')
    if (updated.status === 'done') {
      setFeedback({ ok: true, text: `Vista "${label}" generada correctamente${updated.engineUsed ? ` (${updated.engineUsed})` : ''}.` })
    } else {
      setFeedback({ ok: false, text: updated.error ?? 'No se pudo generar esta vista.' })
    }
  }

  const handleRetryFailed = async () => {
    if (generating) return
    const failedAngles = results.filter((r) => r.status === 'error').map((r) => r.angle)
    if (!failedAngles.length) return
    const runId = ++cancelRunRef.current
    setGenerating(true)
    setFeedback(null)
    const preparedFile = await getPreparedReference()
    let recovered = 0
    for (let i = 0; i < failedAngles.length; i++) {
      if (cancelRunRef.current !== runId) return
      if (i > 0) await new Promise((r) => setTimeout(r, 1500))
      const angle = failedAngles[i]
      const label = angleLabelFor(garmentType, angle)
      setProgressText(`Reintentando ${i + 1} de ${failedAngles.length}: ${label}…`)
      setResults((prev) =>
        prev.map((c) => (c.angle === angle ? { ...c, status: 'loading', error: undefined } : c)),
      )
      const updated = await runSingleAngle(angle, randomSeed(), preparedFile)
      if (cancelRunRef.current !== runId) return
      if (updated.status === 'done') recovered++
      setResults((prev) => prev.map((c) => (c.angle === angle ? updated : c)))
    }
    setGenerating(false)
    setProgressText('')
    setFeedback(
      recovered > 0
        ? { ok: true, text: `Se recuperaron ${recovered} de ${failedAngles.length} vistas pendientes.` }
        : { ok: false, text: 'El servidor gratuito sigue ocupado. Intenta de nuevo en unos segundos.' },
    )
  }

  const handleSaveAngle = async (item: AiGeneratedAngle) => {
    if (!item.dataUrl) return
    setSavingAngle(item.angle)
    try {
      const filename = buildExportFilename(`${productDescription || garmentType}-${item.angle}`, 'catalogo', 'vertical', 'png')
      const file = await urlToFile(item.dataUrl, filename)
      const fd = new FormData()
      fd.set('file', file)
      fd.set('alt', `${productDescription || garmentType} — ${item.label}`)
      if (selectedProductId) {
        fd.set('productId', selectedProductId)
        fd.set('setAsPrimary', '0')
      }
      const res = await saveStudioMedia(fd)
      setFeedback({ ok: res.ok, text: res.message, link: res.ok ? res.editUrl : undefined })
    } catch {
      setFeedback({ ok: false, text: 'No se pudo guardar esta imagen en Medios.' })
    } finally {
      setSavingAngle(null)
    }
  }

  const downloadAllGenerated = () => {
    const ready = results.filter((r) => Boolean(r.dataUrl))
    ready.forEach((item, i) => {
      setTimeout(() => {
        if (!item.dataUrl) return
        downloadDataUrl(
          item.dataUrl,
          buildExportFilename(`${productDescription || garmentType}-${item.angle}`, 'catalogo', 'vertical', 'png'),
        )
      }, i * 180)
    })
  }

  const activeGarment = GARMENT_OPTIONS.find((g) => g.value === garmentType) ?? GARMENT_OPTIONS[0]
  const providerTitle =
    aiProvider === 'gemini'
      ? 'Gemini Image activo (calco directo de foto)'
      : 'IA Gratuita Imagen-a-Imagen activa (FLUX.1 Kontext + respaldo Qwen)'

  return (
    <div className="ms-ai">
      <div className="ms-ai__banner">
        <div>
          <strong>{providerTitle}</strong>
          <p>
            {aiProvider === 'hf-kontext'
              ? 'Usa la foto real de tu prenda como entrada (Imagen-a-Imagen) para vestir al modelo preservando color, diseño y detalles, gratis y sin clave. Las vistas se generan una a una para evitar bloqueos y mostrar resultados en vivo.'
              : 'Transferencia directa de imagen de referencia activada con Gemini Image: la IA viste al modelo usando la foto exacta de tu producto.'}
          </p>
        </div>
        {aiProvider !== 'hf-kontext' && (
          <label className="ms-review__field" style={{ minWidth: '13rem' }}>
            <span>Motor</span>
            <select
              className="ms-pos__input"
              value={enginePreference}
              onChange={(e) => setEnginePreference(e.target.value as 'auto' | 'free')}
            >
              <option value="auto">Gemini Image (clave propia)</option>
              <option value="free">FLUX.1 Kontext (Gratis)</option>
            </select>
          </label>
        )}
      </div>

      <div className="ms-ai__grid">
        {/* Columna izquierda: configuración del producto y del modelo */}
        <div className="ms-studio__controls">
          <section className="ms-dash__panel">
            <h3>1. Prenda y tipo de encuadre</h3>
            <div className="ms-ai__ref">
              <div className="ms-ai__ref-thumb">
                {referenceUrl ? <img src={referenceUrl} alt="Prenda de referencia" /> : <span>Sin foto</span>}
              </div>
              <div className="ms-ai__ref-body">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={(e) => {
                    if (e.target.files?.length) onReferenceUpload(e.target.files)
                    e.target.value = ''
                  }}
                />
                <button type="button" className="ms-btn" onClick={() => fileRef.current?.click()}>
                  {referenceUrl ? 'Cambiar foto de la prenda' : 'Subir foto de la prenda'}
                </button>
                <span className="ms-dash__muted">
                  La IA tomará esta foto exacta como referencia para vestir al modelo.
                </span>
              </div>
            </div>

            <label className="ms-review__field" style={{ marginTop: '0.9rem' }}>
              <span>Descripción opcional de apoyo (color, cierre, detalle)</span>
              <input
                type="text"
                className="ms-pos__input"
                placeholder="Ej. Chaqueta beige con cierre frontal Michael Kors"
                value={productDescription}
                onChange={(e) => setDescriptionDraft({ base: defaultDescription, value: e.target.value })}
              />
            </label>

            <div className="ms-ai__garments" role="radiogroup" aria-label="Tipo de prenda">
              {GARMENT_OPTIONS.map((g) => {
                const active = garmentType === g.value
                return (
                  <button
                    key={g.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`ms-ai__garment${active ? ' is-active' : ''}`}
                    onClick={() => setGarmentType(g.value)}
                  >
                    <strong>{g.label}</strong>
                    <span>{g.framingHint}</span>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="ms-dash__panel">
            <h3>2. Modelo (etnia, tono de piel y estilo)</h3>
            <div className="ms-studio__form-grid">
              <label className="ms-review__field">
                <span>Género</span>
                <select className="ms-pos__input" value={gender} onChange={(e) => setGender(e.target.value as ModelGender)}>
                  {GENDER_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>

              <label className="ms-review__field">
                <span>Etnia / Rasgos</span>
                <select className="ms-pos__input" value={ethnicity} onChange={(e) => setEthnicity(e.target.value as ModelEthnicity)}>
                  {ETHNICITY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>

              <div className="ms-review__field ms-studio__full">
                <span>Tono de piel</span>
                <div className="ms-ai__tones" role="radiogroup" aria-label="Tono de piel">
                  {SKIN_TONE_OPTIONS.map((t) => {
                    const active = skinTone === t.value
                    return (
                      <button
                        key={t.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`ms-ai__tone${active ? ' is-active' : ''}`}
                        onClick={() => setSkinTone(t.value)}
                      >
                        <span className="ms-ai__swatch" style={{ background: t.swatch }} aria-hidden="true" />
                        <span>{t.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <label className="ms-review__field">
                <span>Edad aproximada</span>
                <select className="ms-pos__input" value={age} onChange={(e) => setAge(e.target.value as ModelAge)}>
                  {AGE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>

              <label className="ms-review__field">
                <span>Contextura</span>
                <select className="ms-pos__input" value={build} onChange={(e) => setBuild(e.target.value as ModelBuild)}>
                  {BUILD_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>

              <label className="ms-review__field ms-studio__full">
                <span>Fondo / Estudio</span>
                <select className="ms-pos__input" value={backdrop} onChange={(e) => setBackdrop(e.target.value as StudioBackdrop)}>
                  {BACKDROP_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>

              <label className="ms-review__field ms-studio__full">
                <span>Indicaciones extra (opcional)</span>
                <input
                  type="text"
                  className="ms-pos__input"
                  placeholder="Ej. Cierre subido, jeans oscuros neutros, medias blancas cortas…"
                  value={extraNotes}
                  onChange={(e) => setExtraNotes(e.target.value)}
                />
              </label>
            </div>
          </section>

          <section className="ms-dash__panel">
            <div className="ms-dash__panel-head">
              <h3>3. Ángulos a generar ({angles.length})</h3>
              <div className="ms-dash__actions">
                <button type="button" className="ms-studio__link" onClick={() => setAngles([...ALL_ANGLES])}>
                  Los 4 ángulos
                </button>
                <button type="button" className="ms-studio__link" onClick={() => setAngles(['frente'])}>
                  Solo frente
                </button>
              </div>
            </div>

            <div className="ms-ai__angles">
              {ANGLE_OPTIONS.map((a) => {
                const checked = angles.includes(a.value)
                return (
                  <label key={a.value} className={`ms-ai__angle${checked ? ' is-on' : ''}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggleAngle(a.value)} />
                    <span>{angleLabelFor(garmentType, a.value)}</span>
                  </label>
                )
              })}
            </div>

            <div className="ms-studio__downloads" style={{ marginTop: '1rem' }}>
              <button
                type="button"
                className="ms-btn ms-btn--primary"
                disabled={generating || angles.length === 0 || (!referenceUrl && !referenceFile)}
                onClick={handleGenerateAll}
              >
                {generating
                  ? progressText || 'Generando con IA…'
                  : `Generar ${angles.length} ${angles.length === 1 ? 'foto' : 'fotos'} con tu prenda (${activeGarment.framingHint})`}
              </button>
            </div>

            {feedback && (
              <div role="status" className={`ms-studio__status${feedback.ok ? ' is-ok' : ' is-err'}`}>
                <span>{feedback.text}</span>
                {feedback.link && (
                  <a href={feedback.link} className="ms-studio__link">
                    Abrir en el panel →
                  </a>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Columna derecha: resultados multi-ángulo */}
        <section className="ms-dash__panel">
          <div className="ms-dash__panel-head">
            <div>
              <h3>Resultado del modelaje IA</h3>
              {progressText && <span className="ms-dash__muted">{progressText}</span>}
            </div>
            <div className="ms-dash__actions">
              {results.some((r) => r.status === 'error') && !generating && (
                <button type="button" className="ms-btn ms-btn--primary" onClick={handleRetryFailed}>
                  Reintentar fallidas
                </button>
              )}
              {results.some((r) => r.dataUrl) && (
                <button type="button" className="ms-btn" onClick={downloadAllGenerated}>
                  Descargar todas
                </button>
              )}
            </div>
          </div>

          {results.length === 0 ? (
            <div className="ms-ai__empty">
              <strong>Sube la foto de tu prenda, elige modelo y ángulos y haz clic en “Generar”</strong>
              <p className="ms-dash__muted">
                Cada ángulo se genera uno a uno usando la foto real de tu prenda para mantener color, corte y diseño
                (15–25 s por vista).
              </p>
            </div>
          ) : (
            <ul className="ms-ai__results">
              {results.map((item) => (
                <li key={item.angle} className="ms-ai__card">
                  <div className="ms-ai__card-head">
                    <strong>{item.label}</strong>
                    <span className="ms-dash__muted">{item.engineUsed || activeGarment.framingHint}</span>
                  </div>

                  {item.status === 'loading' ? (
                    <div className="ms-ai__card-loading">
                      <strong>Generando vista…</strong>
                      <span>Aplicando tu prenda real al modelo (15–25 s)</span>
                    </div>
                  ) : item.status === 'queued' ? (
                    <div className="ms-ai__card-loading">
                      <strong>En cola…</strong>
                      <span>Esperando el turno siguiente para evitar bloqueos</span>
                    </div>
                  ) : item.dataUrl ? (
                    <>
                      <div className="ms-ai__card-img">
                        <img src={item.dataUrl} alt={`${productDescription || garmentType} - ${item.label}`} />
                      </div>
                      <div className="ms-ai__card-actions">
                        <button
                          type="button"
                          className="ms-btn ms-btn--primary"
                          onClick={() =>
                            downloadDataUrl(
                              item.dataUrl!,
                              buildExportFilename(`${productDescription || garmentType}-${item.angle}`, 'catalogo', 'vertical', 'png'),
                            )
                          }
                        >
                          Descargar
                        </button>
                        <button
                          type="button"
                          className="ms-btn"
                          onClick={() => onSendToStudio(item.dataUrl!, `${productDescription || garmentType} ${item.label}`, 'catalogo')}
                        >
                          Poner logo
                        </button>
                        <button
                          type="button"
                          className="ms-btn"
                          onClick={() => onSendToStudio(item.dataUrl!, `${productDescription || garmentType} ${item.label}`, 'flyer')}
                        >
                          Hacer flyer
                        </button>
                        <button
                          type="button"
                          className="ms-btn"
                          disabled={savingAngle === item.angle}
                          onClick={() => handleSaveAngle(item)}
                        >
                          {savingAngle === item.angle ? 'Guardando…' : 'Guardar en Medios'}
                        </button>
                        <button
                          type="button"
                          className="ms-btn"
                          disabled={generating}
                          onClick={() => handleRetryOne(item.angle)}
                        >
                          Otra versión
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="ms-ai__card-loading">
                      <span className="ms-review__msg is-error" style={{ textAlign: 'center' }}>
                        {item.error ?? 'No se pudo generar este ángulo.'}
                      </span>
                      <button
                        type="button"
                        className="ms-btn"
                        disabled={generating}
                        onClick={() => handleRetryOne(item.angle)}
                      >
                        Reintentar vista
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="ms-ai__vton-links">
            <span>Motores externos gratuitos de apoyo (por si se agota la cuota diaria de ZeroGPU):</span>
            <div>
              <a href="https://huggingface.co/spaces/black-forest-labs/FLUX.1-Kontext-dev" target="_blank" rel="noopener noreferrer" className="ms-studio__link">
                FLUX.1 Kontext ↗
              </a>
              <a href="https://huggingface.co/spaces/yisol/IDM-VTON" target="_blank" rel="noopener noreferrer" className="ms-studio__link">
                IDM-VTON ↗
              </a>
              <a href="https://huggingface.co/spaces/Kwai-Kolors/Kolors-Virtual-Try-On" target="_blank" rel="noopener noreferrer" className="ms-studio__link">
                Kolors Try-On ↗
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
