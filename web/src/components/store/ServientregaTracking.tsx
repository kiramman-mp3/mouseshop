'use client'

import { Check, Copy, ExternalLink, Truck } from 'lucide-react'
import { useState } from 'react'

export const SERVIENTREGA_TRACKING_URL = 'https://www.servientrega.com.ec'

/** Muestra el número de guía de Servientrega con copia rápida y acceso directo al rastreador oficial. */
export function ServientregaTracking({
  trackingNumber,
  compact = false,
}: {
  trackingNumber: string
  compact?: boolean
}) {
  const [copied, setCopied] = useState(false)
  const code = trackingNumber.trim()

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Sin permiso de portapapeles (p. ej. contexto inseguro): el número igual queda seleccionable.
    }
  }

  if (compact) {
    return (
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1 font-semibold text-tinta tabular-nums">
          <Truck className="size-3.5 text-raton" /> Guía Servientrega: {code}
        </span>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex items-center gap-1 rounded-full bg-hueso-oscuro px-2.5 py-0.5 font-semibold text-tinta transition hover:bg-queso"
        >
          {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
          {copied ? 'Copiada' : 'Copiar'}
        </button>
        <a
          href={SERVIENTREGA_TRACKING_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void copy()}
          className="inline-flex items-center gap-1 font-semibold text-tinta underline decoration-queso decoration-2 underline-offset-2 hover:decoration-tinta"
        >
          Rastrear en Servientrega <ExternalLink className="size-3" />
        </a>
      </div>
    )
  }

  return (
    <section aria-label="Rastreo de Servientrega" className="rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-queso text-tinta">
            <Truck className="size-5" />
          </span>
          <div>
            <h2 className="text-xl">Seguimiento por Servientrega</h2>
            <p className="mt-1 text-sm text-raton">
              Número de guía: <b className="select-all text-base text-tinta tabular-nums">{code}</b>
            </p>
            <p className="mt-0.5 text-xs text-raton">Al abrir el rastreador copiamos la guía para que solo la pegues.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void copy()}
            className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-tinta px-4 text-sm font-semibold text-tinta transition hover:bg-tinta hover:text-hueso"
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? 'Guía copiada' : 'Copiar guía'}
          </button>
          <a
            href={SERVIENTREGA_TRACKING_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void copy()}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-queso px-5 text-sm font-semibold text-tinta transition hover:-translate-y-0.5 hover:bg-queso-oscuro"
          >
            Rastrear en Servientrega <ExternalLink className="size-4" />
          </a>
        </div>
      </div>
    </section>
  )
}
