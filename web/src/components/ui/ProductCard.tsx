import { Clock, MapPin } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { discountPct } from '@/lib/format'

import { Badge } from './Badge'
import { Price } from './Price'

export type ProductCardData = {
  href: string
  name: string
  brand?: string | null
  branches?: string[]
  image: { src: string; alt: string }
  price?: number | null
  salePrice?: number | null
  isNew?: boolean
  soldOut?: boolean
  madeToOrder?: boolean
  leadTime?: string | null
  stockLeft?: number | null
}

export function ProductCard({
  href,
  name,
  brand,
  branches,
  image,
  price,
  salePrice,
  isNew,
  soldOut,
  madeToOrder,
  leadTime,
  stockLeft,
}: ProductCardData) {
  const pct = price != null && salePrice != null ? discountPct(price, salePrice) : 0
  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-tarjeta bg-blanco text-tinta ring-1 ring-tinta/8 shadow-tarjeta transition duration-300 ease-salto hover:-translate-y-1 hover:ring-tinta/20"
    >
      <div className="relative aspect-square overflow-hidden bg-hueso-oscuro">
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className={`object-cover transition duration-500 group-hover:scale-105 ${soldOut ? 'grayscale' : ''}`}
        />
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {soldOut && <Badge tone="agotado">Agotado</Badge>}
          {!soldOut && madeToOrder && <Badge tone="pedido">Bajo pedido</Badge>}
          {!soldOut && pct > 0 && <Badge tone="oferta">-{pct} %</Badge>}
          {!soldOut && isNew && <Badge tone="nuevo">Nuevo</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        {brand && <span className="text-xs font-semibold text-raton">{brand}</span>}
        <h3 className="line-clamp-2 font-sans text-base font-semibold leading-snug">{name}</h3>
        {!soldOut && madeToOrder ? (
          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-raton">
            <Clock className="size-3 shrink-0 text-tinta/70" aria-hidden="true" />
            <span className="truncate">Entrega aprox. {leadTime || '7 a 12 días hábiles'}</span>
          </p>
        ) : (
          !soldOut &&
          branches &&
          branches.length > 0 && (
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-raton">
              <MapPin className="size-3 shrink-0 text-tinta/70" aria-hidden="true" />
              <span className="truncate">Disponible en {branches.join(' · ')}</span>
            </p>
          )
        )}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <Price price={price} salePrice={salePrice} />
          {!soldOut && !madeToOrder && stockLeft != null && stockLeft > 0 && stockLeft <= 2 && (
            <span className="text-xs font-semibold text-oferta">
              {stockLeft === 1 ? 'Última unidad' : 'Pocas unidades'}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
