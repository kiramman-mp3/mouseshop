import Image from 'next/image'
import Link from 'next/link'

import { discountPct } from '@/lib/format'

import { Badge } from './Badge'
import { Price } from './Price'

export type ProductCardData = {
  href: string
  name: string
  brand?: string | null
  image: { src: string; alt: string }
  price?: number | null
  salePrice?: number | null
  soldOut?: boolean
  stockLeft?: number | null
}

export function ProductCard({ href, name, brand, image, price, salePrice, soldOut, stockLeft }: ProductCardData) {
  const pct = price != null && salePrice != null ? discountPct(price, salePrice) : 0
  // La marca solo se muestra si el nombre no la dice ya ("Zapatilla Skechers para niña").
  const showBrand = brand && !name.toLowerCase().includes(brand.toLowerCase())
  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-tarjeta bg-blanco text-tinta shadow-tarjeta transition duration-300 ease-salto hover:-translate-y-1"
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
          {!soldOut && pct > 0 && <Badge tone="oferta">-{pct} %</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        {showBrand && <span className="text-sm font-semibold text-raton">{brand}</span>}
        <h3 className="font-sans text-base font-semibold leading-snug">{name}</h3>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <Price price={price} salePrice={salePrice} />
          {!soldOut && stockLeft != null && stockLeft > 0 && stockLeft <= 2 && (
            <span className="text-xs font-semibold text-oferta">
              {stockLeft === 1 ? 'Última unidad' : 'Pocas unidades'}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
