import React from 'react'

type Tone = 'oferta' | 'nuevo' | 'agotado' | 'neutro' | 'pedido'

const tones: Record<Tone, string> = {
  oferta: 'bg-oferta text-tinta',
  nuevo: 'bg-queso text-tinta',
  agotado: 'bg-tinta text-hueso',
  neutro: 'bg-hueso-oscuro text-tinta',
  pedido: 'bg-tinta text-queso ring-1 ring-queso/40',
}

export function Badge({ tone = 'neutro', children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${tones[tone]}`}>
      {children}
    </span>
  )
}
