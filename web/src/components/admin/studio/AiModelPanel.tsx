'use client'
/* eslint-disable @next/next/no-img-element -- vista previa de imágenes generadas dentro del panel */

import React, { useRef, useState, useTransition } from 'react'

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

import { type AiGeneratedAngle, generateAiModelPhotos, saveStudioMedia } from './actions'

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

async function dataUrlToFile(dataUrl: string, filename: string): Promise<File> {
  const res = await fetch(dataUrl)
  const blob = await res.blob()
  return new File([blob], filename, { type: blob.type || 'image/png' })
}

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

  const [results, setResults] = useState<AiGeneratedAngle[]>([])
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string; link?: string } | null>(null)
  const [generating, startGenerate] = useTransition()
  const [savingAngle, setSavingAngle] = useState<string | null>(null)

  const toggleAngle = (angle: PoseAngle) => {
    setAngles((prev) => (prev.includes(angle) ? prev.filter((a) => a !== angle) : [...prev, angle]))
  }

  const handleGenerate = () => {
    if (angles.length === 0) {
      setFeedback({ ok: false, text: 'Selecciona al menos un ángulo para generar.' })
      return
    }
    setFeedback(null)
    startGenerate(async () => {
      const fd = new FormData()
      fd.set('garmentType', garmentType)
      fd.set('productDescription', productDescription)
      fd.set('gender', gender)
      fd.set('ethnicity', ethnicity)
      fd.set('skinTone', skinTone)
      fd.set('age', age)
      fd.set('build', build)
      fd.set('backdrop', backdrop)
      fd.set('angles', JSON.stringify(angles))
      fd.set('extraNotes', extraNotes)
      fd.set('enginePreference', enginePreference)
      if (referenceFile) {
        fd.set('file', referenceFile)
      } else if (referenceUrl && referenceUrl.startsWith('/')) {
        fd.set('referencePublicUrl', `${siteUrl.replace(/\/$/, '')}${referenceUrl}`)
      } else if (referenceUrl && /^https?:\/\//i.test(referenceUrl)) {
        fd.set('referencePublicUrl', referenceUrl)
      }

      const res = await generateAiModelPhotos(fd)
      if (res.ok) {
        setResults(res.items)
        setFeedback({ ok: true, text: res.message })
      } else {
        setFeedback({ ok: false, text: res.message })
      }
    })
  }

  const handleSaveAngle = async (item: AiGeneratedAngle) => {
    if (!item.dataUrl) return
    setSavingAngle(item.angle)
    try {
      const filename = buildExportFilename(`${productDescription || garmentType}-${item.angle}`, 'catalogo', 'vertical', 'png')
      const file = await dataUrlToFile(item.dataUrl, filename)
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
      : aiProvider === 'pollinations-kontext'
        ? 'Pollinations Kontext activo (imagen a imagen)'
        : 'IA Gratuita activa (Pollinations FLUX · sin costo)'

  return (
    <div className="ms-ai">
      <div className="ms-ai__banner">
        <div>
          <strong>{providerTitle}</strong>
          <p>
            {aiProvider === 'pollinations-free'
              ? 'Funciona al instante y 100% gratis sin API key usando la descripción de tu prenda, encuadre por tipo de producto, etnia, tono de piel y ángulos. Si deseas transferencia píxel a píxel desde tu foto subida, solo agrega POLLINATIONS_API_KEY (gratis en enter.pollinations.ai) o GEMINI_API_KEY en el servidor.'
              : 'Transferencia directa de imagen de referencia activada: la IA viste al modelo usando la foto exacta de tu producto.'}
          </p>
        </div>
        {aiProvider !== 'pollinations-free' && (
          <label className="ms-review__field" style={{ minWidth: '13rem' }}>
            <span>Motor</span>
            <select
              className="ms-pos__input"
              value={enginePreference}
              onChange={(e) => setEnginePreference(e.target.value as 'auto' | 'free')}
            >
              <option value="auto">Mejor disponible (con referencia)</option>
              <option value="free">Usar IA gratuita (FLUX)</option>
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
                  También puedes elegir un producto del catálogo en las pestañas 1 o 2.
                </span>
              </div>
            </div>

            <label className="ms-review__field" style={{ marginTop: '0.9rem' }}>
              <span>Describe brevemente el producto (color, marca, detalles)</span>
              <input
                type="text"
                className="ms-pos__input"
                placeholder="Ej. Camiseta negra Nike Sportswear con logo blanco en el pecho"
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
                  placeholder="Ej. Medias blancas cortas, jeans oscuros neutros, corte oversize…"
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
                disabled={generating || angles.length === 0}
                onClick={handleGenerate}
              >
                {generating
                  ? `Generando ${angles.length} ${angles.length === 1 ? 'vista' : 'vistas'} con IA…`
                  : `Generar ${angles.length} ${angles.length === 1 ? 'foto' : 'fotos'} con IA (${activeGarment.framingHint})`}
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
            <h3>Resultado del modelaje IA</h3>
            {results.some((r) => r.dataUrl) && (
              <button type="button" className="ms-btn" onClick={downloadAllGenerated}>
                Descargar todas
              </button>
            )}
          </div>

          {generating ? (
            <div className="ms-ai__empty">
              <strong>Generando sesión de fotos con IA…</strong>
              <p className="ms-dash__muted">
                Encuadre: {activeGarment.framingHint} · {angles.map((a) => angleLabelFor(garmentType, a)).join(', ')}.
                Esto suele tardar entre 8 y 25 segundos.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="ms-ai__empty">
              <strong>Configura tu prenda, modelo y ángulos y haz clic en “Generar”</strong>
              <p className="ms-dash__muted">
                Ejemplos: camiseta de la cintura para arriba (frente, espalda, lados), zapatillas solo pies (punteras,
                talones, perfiles), pantaloneta o pantalón en los 4 ángulos.
              </p>
            </div>
          ) : (
            <ul className="ms-ai__results">
              {results.map((item) => (
                <li key={item.angle} className="ms-ai__card">
                  <div className="ms-ai__card-head">
                    <strong>{item.label}</strong>
                    <span className="ms-dash__muted">{activeGarment.framingHint}</span>
                  </div>
                  {item.dataUrl ? (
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
                      </div>
                    </>
                  ) : (
                    <p className="ms-review__msg is-error" style={{ textAlign: 'left' }}>
                      No se pudo generar este ángulo ({item.error ?? 'error de red'}). Intenta otra vez.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="ms-ai__vton-links">
            <span>¿Quieres probador virtual gratuito (Virtual Try-On) directo sobre un modelo ya generado?</span>
            <div>
              <a href="https://huggingface.co/spaces/yisol/IDM-VTON" target="_blank" rel="noopener noreferrer" className="ms-studio__link">
                Abrir IDM-VTON (gratis) ↗
              </a>
              <a href="https://huggingface.co/spaces/Kwai-Kolors/Kolors-Virtual-Try-On" target="_blank" rel="noopener noreferrer" className="ms-studio__link">
                Abrir Kolors Try-On (gratis) ↗
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
