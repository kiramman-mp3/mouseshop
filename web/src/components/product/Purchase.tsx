'use client'

import { Check, MessageCircle, ShoppingBag } from 'lucide-react'
import { useState } from 'react'

import { Button, SizeTag } from '@/components/ui'
import { cart } from '@/lib/cart/store'
import { whatsappLink } from '@/lib/whatsapp'

type Variant = { id: string; size: string | null; color: string | null; stock: number }

type Props = {
  product: { id: number; slug: string; name: string; brand: string | null; image: string; url: string }
  price: number | null
  variants: Variant[]
  whatsapp: string
  soldOut: boolean
}

const label = (v: Variant) => [v.size, v.color].filter(Boolean).join(' · ') || 'Talla única'

export function Purchase({ product, price, variants, whatsapp, soldOut }: Props) {
  const available = variants.filter((v) => v.stock > 0)
  const needsChoice = variants.length > 1
  const [selectedId, setSelectedId] = useState<string | null>(needsChoice ? null : (available[0]?.id ?? null))
  const [error, setError] = useState('')
  const [added, setAdded] = useState(false)
  // Cambia en cada intento fallido para volver a disparar la sacudida aunque el error sea el mismo.
  const [shakeKey, setShakeKey] = useState(0)
  const selected = variants.find((v) => v.id === selectedId) ?? null

  const message = `Hola Mouse Shop, me interesa: ${product.name}${selected ? ` (${label(selected)})` : ''}. ${product.url}`

  const add = () => {
    if (!selected) {
      setError('Elige tu talla para agregarlo al carrito.')
      setShakeKey((k) => k + 1)
      return
    }
    cart.add({
      productId: product.id,
      variantId: selected.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      size: selected.size || selected.color ? label(selected) : null,
      image: product.image,
      unitPrice: price!,
      quantity: 1,
      maxStock: selected.stock,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  return (
    <div className="flex flex-col gap-5">
      {variants.length > 0 && (variants.length > 1 || variants[0].size) && (
        <fieldset key={shakeKey} className={shakeKey ? 'animate-[shake_.4s_ease-in-out]' : ''}>
          <legend className="mb-2 flex w-full items-baseline justify-between text-sm font-semibold">
            {/* Con una sola talla, el botón ya la dice: no se repite en el título. */}
            <span>Talla{needsChoice && selected && <span className="font-normal text-raton">: {label(selected)}</span>}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <SizeTag
                key={v.id}
                label={label(v)}
                selected={v.id === selectedId}
                available={v.stock > 0}
                onClick={() => {
                  setSelectedId(v.id)
                  setError('')
                }}
              />
            ))}
          </div>
          {selected && selected.stock === 1 && <p className="mt-2 text-sm font-semibold text-oferta">Última unidad en esta talla</p>}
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
              <Check className="size-5 animate-[pop_.4s_var(--ease-salto)]" /> Agregado al carrito
            </>
          ) : (
            <>
              <ShoppingBag className="size-5" /> Agregar al carrito
            </>
          )}
        </Button>
      )}

      <a
        href={whatsappLink(whatsapp, message)}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex h-13 w-full items-center justify-center gap-2 rounded-full font-semibold transition hover:-translate-y-0.5 ${price == null || soldOut ? 'bg-whatsapp text-tinta' : 'border-2 border-tinta text-tinta hover:bg-tinta hover:text-hueso'}`}
      >
        <MessageCircle className="size-5" /> Preguntar por WhatsApp
      </a>
    </div>
  )
}
