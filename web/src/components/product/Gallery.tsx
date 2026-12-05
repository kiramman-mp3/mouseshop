'use client'

import Image from 'next/image'
import { useState } from 'react'

type Img = { src: string; full: string; alt: string }

export function Gallery({ images, soldOut }: { images: Img[]; soldOut?: boolean }) {
  const [active, setActive] = useState(0)
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)
  const current = images[active] ?? images[0]

  return (
    <div className="flex flex-col gap-3 lg:sticky lg:top-24">
      <div
        className="relative aspect-square cursor-zoom-in overflow-hidden rounded-tarjeta bg-hueso-oscuro"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
        }}
        onMouseLeave={() => setZoom(null)}
      >
        <Image
          src={current.full}
          alt={current.alt}
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className={`object-cover transition-transform duration-200 ${soldOut ? 'grayscale' : ''}`}
          style={zoom ? { transform: 'scale(1.8)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
        />
      </div>
      {images.length > 1 && (
        <ul className="flex gap-2" aria-label="Fotos del producto">
          {images.map((img, i) => (
            <li key={img.src}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-pressed={i === active}
                className="relative block size-20 overflow-hidden rounded-xl border-2 border-transparent aria-pressed:border-tinta"
              >
                <Image src={img.src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
