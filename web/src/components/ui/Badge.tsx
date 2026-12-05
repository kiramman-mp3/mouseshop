import React from 'react'

type Tone = 'oferta' | 'nuevo' | 'agotado' | 'neutro'

const tones: Record<Tone, string> = {
  oferta: 'bg-oferta text-tinta',
  nuevo: 'bg-queso text-tinta',
  agotado: 'bg-tinta text-hueso',
  neutro: 'bg-hueso-oscuro text-tinta',
}

export function Badge({ tone = 'neutro', children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${tones[tone]}`}>
      {children}
    </span>
  )
}
