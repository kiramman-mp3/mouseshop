'use client'

import { Clock, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'

import { buttonClasses } from '@/components/ui/Button'
import { cartCount, cartSubtotal, effectiveMaxStock, itemKey } from '@/lib/cart/logic'
import { cart, useCart } from '@/lib/cart/store'
import { formatUSD } from '@/lib/format'

export function CartDrawer() {
  const { items, open } = useCart()
  const closeRef = useRef<HTMLButtonElement>(null)
  const count = cartCount(items)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && cart.close()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <div className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} onClick={cart.close} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Tu carrito"
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-hueso shadow-2xl transition-transform duration-300 ease-salto ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between border-b border-hueso-oscuro px-5 py-4">
          <h2 className="text-2xl">Tu carrito {count > 0 && <span className="font-sans text-base font-semibold text-raton">({count})</span>}</h2>
          <button ref={closeRef} type="button" onClick={cart.close} aria-label="Cerrar carrito" className="grid size-10 place-items-center rounded-full hover:bg-hueso-oscuro">
            <X className="size-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <div className="grid size-20 place-items-center rounded-full bg-hueso-oscuro">
              <ShoppingBag className="size-8 text-raton" />
            </div>
            <p className="text-lg font-semibold">Tu carrito está vacío</p>
            <p className="text-raton">Agrega lo que te guste y lo enviamos a todo el Ecuador.</p>
            <Link href="/catalogo" onClick={cart.close} className={buttonClasses({ variant: 'secundario' })} tabIndex={open ? 0 : -1}>
              Ver el catálogo
            </Link>
          </div>
        ) : (
          <>
            <ul data-lenis-prevent className="flex-1 divide-y divide-hueso-oscuro overflow-y-auto overscroll-contain px-5">
              {items.map((i) => {
                const key = itemKey(i)
                const limit = effectiveMaxStock(i)
                return (
                  <li key={key} className="flex gap-4 py-4">
                    <Link href={`/producto/${i.slug}`} onClick={cart.close} className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-hueso-oscuro" tabIndex={open ? 0 : -1}>
                      <Image src={i.image} alt={i.name} fill sizes="96px" className="object-cover" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      {i.brand && <span className="text-xs font-semibold text-raton">{i.brand}</span>}
                      <p className="line-clamp-2 text-sm font-semibold leading-snug">{i.name}</p>
                      {i.size && <p className="text-xs text-raton">Talla {i.size}</p>}
                      {i.madeToOrder && (
                        <p className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-tinta px-2 py-0.5 text-[11px] font-bold text-queso">
                          <Clock className="size-3" aria-hidden="true" />
                          Bajo pedido{i.leadTime ? ` · ${i.leadTime}` : ''}
                        </p>
                      )}
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <div className="flex items-center rounded-full border border-hueso-oscuro bg-blanco">
                          <button type="button" tabIndex={open ? 0 : -1} aria-label={`Quitar uno de ${i.name}`} onClick={() => cart.setQuantity(key, i.quantity - 1)} className="grid size-8 place-items-center rounded-full hover:bg-hueso">
                            <Minus className="size-3.5" />
                          </button>
                          <span className="w-7 text-center text-sm font-semibold tabular-nums" aria-live="polite">{i.quantity}</span>
                          <button type="button" tabIndex={open ? 0 : -1} aria-label={`Agregar uno de ${i.name}`} onClick={() => cart.setQuantity(key, i.quantity + 1)} disabled={i.quantity >= limit} className="grid size-8 place-items-center rounded-full hover:bg-hueso disabled:opacity-30">
                            <Plus className="size-3.5" />
                          </button>
                        </div>
                        <span className="font-bold tabular-nums">{formatUSD(i.unitPrice * i.quantity)}</span>
                      </div>
                      {!i.madeToOrder && i.quantity >= limit && (
                        <p className="mt-1 text-xs text-raton">Es todo lo que tenemos de esta talla.</p>
                      )}
                    </div>
                    <button type="button" tabIndex={open ? 0 : -1} onClick={() => cart.remove(key)} aria-label={`Quitar ${i.name} del carrito`} className="self-start rounded-full p-2 text-raton hover:bg-hueso-oscuro hover:text-oferta">
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className="border-t border-hueso-oscuro bg-blanco px-5 py-5">
              <div className="mb-1 flex items-baseline justify-between">
                <span className="text-raton">Subtotal</span>
                <span className="text-2xl font-bold tabular-nums">{formatUSD(cartSubtotal(items))}</span>
              </div>
              <p className="mb-4 text-sm text-raton">El envío se calcula al elegir tu provincia.</p>
              <Link href="/checkout" onClick={cart.close} className={buttonClasses({ size: 'lg', className: 'w-full' })} tabIndex={open ? 0 : -1}>
                Continuar con la compra
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
