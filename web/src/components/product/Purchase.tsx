'use client'

import { Check, Clock, MessageCircle, ShoppingBag } from 'lucide-react'
import { useState } from 'react'

import { Button, SizeTag } from '@/components/ui'
import { MAX_MADE_TO_ORDER_QTY } from '@/lib/cart/logic'
import { cart } from '@/lib/cart/store'
import { whatsappLink } from '@/lib/whatsapp'

type Variant = { id: string; size: string | null; color: string | null; stock: number }

type Props = {
  product: { id: number; slug: string; name: string; brand: string | null; image: string; url: string }
  price: number | null
  variants: Variant[]
  whatsapp: string
  soldOut: boolean
  madeToOrder?: boolean
  leadTime?: string | null
}

const label = (v: Variant) => [v.size, v.color].filter(Boolean).join(' · ') || 'Talla única'

export function Purchase({ product, price, variants, whatsapp, soldOut, madeToOrder = false, leadTime = null }: Props) {
  const available = madeToOrder ? variants : variants.filter((v) => v.stock > 0)
  const needsChoice = variants.length > 1
  const [selectedId, setSelectedId] = useState<string | null>(needsChoice ? null : (available[0]?.id ?? null))
  const [error, setError] = useState('')
  const [added, setAdded] = useState(false)
  const selected = variants.find((v) => v.id === selectedId) ?? null

  const message = `Hola Mouse Shop, me interesa${madeToOrder ? ' (bajo pedido)' : ''}: ${product.name}${selected ? ` (${label(selected)})` : ''}. ${product.url}`

  const add = () => {
    if (variants.length > 0 && !selected) {
      setError('Elige tu opción o talla para agregarlo al carrito.')
      return
    }
    if (variants.length === 0 && !madeToOrder) {
      setError('Este producto no tiene variantes disponibles.')
      return
    }
    cart.add({
      productId: product.id,
      variantId: selected?.id ?? null,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      size: selected && (selected.size || selected.color) ? label(selected) : null,
      image: product.image,
      unitPrice: price!,
      quantity: 1,
      maxStock: madeToOrder ? MAX_MADE_TO_ORDER_QTY : (selected?.stock ?? 0),
      madeToOrder: Boolean(madeToOrder),
      leadTime: madeToOrder ? leadTime || '7 a 12 días hábiles' : null,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  return (
    <div className="flex flex-col gap-5">
      {madeToOrder && !soldOut && (
        <div className="flex items-start gap-3 rounded-tarjeta bg-tinta p-4 text-hueso">
          <Clock className="mt-0.5 size-5 shrink-0 text-queso" aria-hidden="true" />
          <div className="text-sm">
            <p className="font-bold text-queso">Producto bajo pedido · Venta directa Mouse Shop</p>
            <p className="mt-0.5 text-hueso/80">
              Entrega estimada: <b className="text-hueso">{leadTime || '7 a 12 días hábiles'}</b>. Puedes reservarlo
              ahora sin stock físico en vitrina y te avisamos apenas llegue para envío o retiro.
            </p>
          </div>
        </div>
      )}

      {variants.length > 0 && (variants.length > 1 || variants[0].size || variants[0].color) && (
        <fieldset>
          <legend className="mb-2 flex w-full items-baseline justify-between text-sm font-semibold">
            <span>Opción / Talla{selected && <span className="font-normal text-raton">: {label(selected)}</span>}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <SizeTag
                key={v.id}
                label={label(v)}
                selected={v.id === selectedId}
                available={madeToOrder || v.stock > 0}
                onClick={() => {
                  setSelectedId(v.id)
                  setError('')
                }}
              />
            ))}
          </div>
          {!madeToOrder && selected && selected.stock === 1 && (
            <p className="mt-2 text-sm font-semibold text-oferta">Última unidad en esta talla</p>
          )}
          {error && (
            <p role="alert" className="mt-2 text-sm font-semibold text-oferta">
              {error}
            </p>
          )}
        </fieldset>
      )}

      {soldOut ? (
        <div className="rounded-tarjeta bg-hueso-oscuro p-4">
          <p className="font-semibold">Se agotó</p>
          <p className="text-sm text-raton">Escríbenos y te avisamos si vuelve, o lo traemos desde Miami.</p>
        </div>
      ) : price == null ? (
        <div className="rounded-tarjeta bg-blanco p-4">
          <p className="font-semibold">Pregunta el precio por WhatsApp</p>
          <p className="text-sm text-raton">Te respondemos con el precio y la disponibilidad.</p>
        </div>
      ) : (
        <Button size="lg" onClick={add} className="w-full" aria-live="polite">
          {added ? (
            <>
              <Check className="size-5" /> Agregado al carrito
            </>
          ) : (
            <>
              <ShoppingBag className="size-5" /> {madeToOrder ? 'Reservar bajo pedido' : 'Agregar al carrito'}
            </>
          )}
        </Button>
      )}

      <a
        href={whatsappLink(whatsapp, message)}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex h-13 w-full items-center justify-center gap-2 rounded-full font-semibold transition hover:-translate-y-0.5 ${price == null || soldOut ? 'bg-[#25D366] text-tinta' : 'border-2 border-tinta text-tinta hover:bg-tinta hover:text-hueso'}`}
      >
        <MessageCircle className="size-5" /> Preguntar por WhatsApp
      </a>
    </div>
  )
}
