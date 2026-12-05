import type { Metadata } from 'next'
import React from 'react'

import { Badge, Button, Logo, Price, ProductCard } from '@/components/ui'

import { SizePicker } from './SizePicker'

export const metadata: Metadata = { title: 'Sistema de diseño', robots: { index: false } }

const colors = [
  { name: 'Tinta', className: 'bg-tinta', hex: '#121212' },
  { name: 'Hueso', className: 'bg-hueso border border-hueso-oscuro', hex: '#F3EFE6' },
  { name: 'Queso', className: 'bg-queso', hex: '#F6C343' },
  { name: 'Oferta', className: 'bg-oferta', hex: '#E5482F' },
  { name: 'Gris ratón', className: 'bg-raton', hex: '#5E5D58' },
]

const placeholder = { src: '/brand/mouseshop-sello.svg', alt: 'Foto de ejemplo' }

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-t border-hueso-oscuro py-10">
      <h2 className="text-2xl">{title}</h2>
      {children}
    </section>
  )
}

export default function EstilosPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <header className="flex flex-wrap items-center gap-6 pb-8">
        <Logo size={96} />
        <div>
          <h1 className="text-4xl">Sistema de diseño</h1>
          <p className="text-raton">Colores, tipografía y componentes base de Mouse Shop.</p>
        </div>
      </header>

      <Section title="Colores">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {colors.map((c) => (
            <div key={c.name} className="flex flex-col gap-2">
              <div className={`h-20 rounded-tarjeta ${c.className}`} />
              <span className="text-sm font-semibold">{c.name}</span>
              <code className="text-xs text-raton">{c.hex}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Tipografía">
        <p className="font-display text-5xl">Alfa Slab One · Títulos</p>
        <p className="text-lg">Inter · Texto e interfaz. Envíos a todo el Ecuador por Servientrega.</p>
      </Section>

      <Section title="Logos">
        <div className="flex flex-wrap items-center gap-8">
          <Logo size={140} />
          <Logo variante="sello" size={140} />
          <Logo variante="monograma" size={90} />
          <div className="rounded-tarjeta bg-tinta p-6">
            <Logo variante="negativo" size={120} />
          </div>
        </div>
      </Section>

      <Section title="Botones">
        <div className="flex flex-wrap gap-3">
          <Button>Agregar al carrito</Button>
          <Button variant="secundario">Ver catálogo</Button>
          <Button variant="whatsapp">Preguntar por WhatsApp</Button>
          <Button variant="fantasma">Pedidos desde Miami</Button>
          <Button disabled>Agotado</Button>
        </div>
      </Section>

      <Section title="Precios, etiquetas y tallas">
        <div className="flex flex-wrap items-center gap-6">
          <Price price={125} size="lg" />
          <Price price={125} salePrice={100} size="lg" />
          <Price price={null} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="oferta">-20 %</Badge>
          <Badge tone="nuevo">Nuevo</Badge>
          <Badge tone="agotado">Agotado</Badge>
          <Badge>Open box</Badge>
        </div>
        <SizePicker />
      </Section>

      <Section title="Tarjetas de producto">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <ProductCard href="#" name="Zapatilla Samba" brand="Adidas" image={placeholder} price={125} isNew />
          <ProductCard href="#" name="Response Runner" brand="Adidas" image={placeholder} price={95} salePrice={79} stockLeft={1} />
          <ProductCard href="#" name="iPhone 15 Pro · 256 GB" brand="Apple" image={placeholder} price={null} />
          <ProductCard href="#" name="Chompa con capucha" brand="Michael Kors" image={placeholder} price={70} soldOut />
        </div>
      </Section>
    </main>
  )
}
