'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ArrowRight, Banknote, MessageCircle, Store } from 'lucide-react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState } from 'react'

import { ButtonLink, Price } from '@/components/ui'

import type { FloatingProduct } from './HeroScene'

const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false })

gsap.registerPlugin(useGSAP)

/** Un producto real del catálogo, con foto y precio, para que la portada muestre lo que se vende. */
export type HeroSpotlight = { href: string; name: string; image: string; price: number | null; salePrice: number | null }

type Props = { products: FloatingProduct[]; spotlight?: HeroSpotlight | null; whatsappHref: string }

export function Hero({ products, spotlight, whatsappHref }: Props) {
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
          {spotlight && (
            <Link
              href={spotlight.href}
              className="group absolute animate-[subir_.6s_var(--ease-salto)_1.1s_both] bottom-4 left-4 z-10 flex w-64 items-center gap-3 rounded-2xl bg-hueso p-2 pr-4 text-tinta shadow-tarjeta transition duration-300 ease-salto hover:-translate-y-1 lg:bottom-10 lg:left-10"
            >
              {/* Radio interior = 1rem (rounded-2xl) − 0.5rem (p-2). */}
              <span className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-hueso-oscuro">
                <Image src={spotlight.image} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-xs font-semibold text-acento">Llegó a la tienda</span>
                <span className="truncate text-sm font-semibold">{spotlight.name}</span>
                <Price price={spotlight.price} salePrice={spotlight.salePrice} />
              </span>
            </Link>
          )}
        </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative z-10 flex max-w-xl flex-col justify-center gap-7 pb-14 pt-2 lg:min-h-[calc(100svh-4rem)] lg:py-20">
          {/* Cada línea es una frase completa: el corte no parte "Nike, Skechers" ni deja "original" suelto. */}
          <h1 id="hero-titulo" className="optico text-[clamp(2.25rem,4.2vw,4rem)] leading-[0.95] sm:[&_[data-hero-line]]:whitespace-nowrap">
            <span className="block overflow-hidden pb-1"><span data-hero-line className="block">Zapatillas Nike,</span></span>{' '}
            <span className="block overflow-hidden pb-1"><span data-hero-line className="block">Skechers y iPhone</span></span>{' '}
            <span className="block overflow-hidden pb-1"><span data-hero-line className="block text-queso">originales.</span></span>
          </h1>
          <p data-hero-fade className="max-w-md text-lg text-hueso/80">
            Traídos de Estados Unidos a nuestra tienda en Quero. Te los enviamos por Servientrega a todo el Ecuador.
          </p>
          <div data-hero-fade className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <ButtonLink href="/catalogo" size="xl" className="group">
              Ver el catálogo <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
            </ButtonLink>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-semibold text-hueso underline decoration-whatsapp decoration-2 underline-offset-4 hover:decoration-4"
            >
              <MessageCircle className="size-5 text-whatsapp" /> o pregúntanos por WhatsApp
            </a>
          </div>
          <ul data-hero-fade className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-hueso/80">
            <li className="flex items-center gap-2"><Banknote className="size-4 text-queso" /> Pago contra entrega</li>
            <li className="flex items-center gap-2"><Store className="size-4 text-queso" /> Retiro gratis en Quero</li>
          </ul>
        </div>

      </div>
    </section>
  )
}
