'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { Banknote, Store, Truck } from 'lucide-react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { useRef, useState } from 'react'

import { ButtonLink } from '@/components/ui'

import type { FloatingProduct } from './HeroScene'

const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false })

gsap.registerPlugin(useGSAP)

export function Hero({ products, whatsappHref }: { products: FloatingProduct[]; whatsappHref: string }) {
  const root = useRef<HTMLElement>(null)
  const [sceneReady, setSceneReady] = useState(false)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .from('[data-hero-line]', { yPercent: 110, duration: 0.9, stagger: 0.09 })
          .from('[data-hero-fade]', { autoAlpha: 0, y: 16, duration: 0.6, stagger: 0.08 }, '-=0.45')
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} aria-labelledby="hero-titulo" className="relative overflow-hidden bg-tinta text-hueso">
        <div className="relative h-[50svh] min-h-80 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[58%]">
          {/* Mientras carga la escena 3D (o si el navegador no tiene WebGL) se ve el sello. */}
          <div
            className={`absolute inset-0 grid place-items-center transition-opacity duration-700 ${sceneReady ? 'opacity-0' : 'opacity-100'}`}
          >
            <Image src="/brand/mouseshop-sello-negativo-fondo.svg" alt="" width={280} height={280} priority className="opacity-90" />
          </div>
          <HeroScene products={products} onReady={() => setSceneReady(true)} />
        </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative z-10 flex max-w-xl flex-col justify-center gap-7 pb-14 pt-2 lg:min-h-[calc(100svh-4rem)] lg:py-20">
          <h1 id="hero-titulo" className="text-[clamp(2.75rem,5vw,4.25rem)] leading-[0.95]">
            <span className="block overflow-hidden pb-1"><span data-hero-line className="block">Ropa, calzado</span></span>
            <span className="block overflow-hidden pb-1"><span data-hero-line className="block">y tecnología</span></span>
            <span className="block overflow-hidden pb-1"><span data-hero-line className="block text-queso">original.</span></span>
          </h1>
          <p data-hero-fade className="max-w-md text-lg text-hueso/75">
            Lo traemos de EE. UU. a nuestra tienda en Quero. Pídelo aquí o por WhatsApp y te llega por Servientrega a cualquier
            ciudad del Ecuador.
          </p>
          <div data-hero-fade className="flex flex-wrap gap-3">
            <ButtonLink href="/catalogo" size="lg">Ver el catálogo</ButtonLink>
            <ButtonLink href={whatsappHref} size="lg" variant="whatsapp" target="_blank" rel="noopener noreferrer">
              Escríbenos por WhatsApp
            </ButtonLink>
          </div>
          <ul data-hero-fade className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-hueso/70">
            <li className="flex items-center gap-2"><Truck className="size-4 text-queso" /> Envío a todo el Ecuador</li>
            <li className="flex items-center gap-2"><Banknote className="size-4 text-queso" /> Pago contra entrega</li>
            <li className="flex items-center gap-2"><Store className="size-4 text-queso" /> Retiro en Quero</li>
          </ul>
        </div>

      </div>
    </section>
  )
}
