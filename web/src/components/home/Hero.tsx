'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { Banknote, Store, Truck } from 'lucide-react'
import Image from 'next/image'
import { useRef } from 'react'

import { ButtonLink } from '@/components/ui'

gsap.registerPlugin(useGSAP)

export function Hero({ whatsappHref }: { whatsappHref: string }) {
  const root = useRef<HTMLElement>(null)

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
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16 lg:py-20">
        <div className="flex max-w-xl flex-col justify-center gap-7">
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

        <div data-hero-fade className="flex justify-center lg:justify-end" aria-hidden="true">
          <Image
            src="/brand/mouseshop-sello-negativo-fondo.svg"
            alt=""
            width={380}
            height={380}
            priority
            unoptimized
            className="size-56 rounded-full sm:size-72 lg:size-96"
          />
        </div>
      </div>
    </section>
  )
}
