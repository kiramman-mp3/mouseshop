'use client'

import { Banknote, CreditCard, Loader2, Smartphone, Store, Truck, Wallet } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useEffect, useMemo, useState, useTransition } from 'react'

import { Button, buttonClasses } from '@/components/ui/Button'
import { cartSubtotal, itemKey } from '@/lib/cart/logic'
import { cart, useCart } from '@/lib/cart/store'
import { formatUSD } from '@/lib/format'

import { type CartPreview, previewCart, submitOrder } from './actions'

type Method = 'servientrega' | 'retiro'
type Payment = 'contra-entrega' | 'deuna' | 'transferencia' | 'local' | 'tarjeta'

const PAYMENTS: { value: Payment; label: string; hint: string; icon: React.ElementType; only?: Method; card?: true }[] = [
  { value: 'tarjeta', label: 'Tarjeta', hint: 'Crédito o débito, en la página segura de PayPhone.', icon: CreditCard, card: true },
  { value: 'contra-entrega', label: 'Contra entrega', hint: 'Pagas en efectivo cuando recibes.', icon: Banknote, only: 'servientrega' },
  { value: 'deuna', label: 'DeUna!', hint: 'Escaneas el QR y nos envías el comprobante.', icon: Smartphone },
  { value: 'transferencia', label: 'Transferencia', hint: 'Te damos los datos de la cuenta.', icon: Wallet },
  { value: 'local', label: 'En el local', hint: 'Pagas al retirar en Quero.', icon: Store, only: 'retiro' },
]

const input =
  'h-12 w-full rounded-xl border-2 border-hueso-oscuro bg-blanco px-4 outline-none transition focus:border-tinta aria-[invalid=true]:border-oferta'

function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-raton">{hint}</span>}
      {error && <span className="text-sm font-semibold text-oferta">{error}</span>}
    </label>
  )
}

export function CheckoutForm({
  provinces,
  freeShippingFrom,
  storeAddress,
  cardEnabled = false,
  deunaApiEnabled = false,
}: {
  provinces: string[]
  freeShippingFrom: number | null
  storeAddress: string
  cardEnabled?: boolean
  /** Con la API de DeUna! el cobro se abre en la app y se confirma solo, sin comprobante. */
  deunaApiEnabled?: boolean
}) {
  const router = useRouter()
  const { items } = useCart()
  const [method, setMethod] = useState<Method>('servientrega')
  const [province, setProvince] = useState('')
  const [payment, setPayment] = useState<Payment>('contra-entrega')
  const [coupon, setCoupon] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState('')
  const [preview, setPreview] = useState<CartPreview | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [submitting, startSubmit] = useTransition()
  const [loadingPreview, startPreview] = useTransition()

  const lines = useMemo(() => items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })), [items])

  useEffect(() => {
    if (lines.length === 0) return
    startPreview(async () => {
      setPreview(await previewCart({ lines, couponCode: appliedCoupon, method, province }))
    })
  }, [lines, appliedCoupon, method, province])

  const chooseMethod = (m: Method) => {
    setMethod(m)
    setPayment((p) => (m === 'retiro' && p === 'contra-entrega' ? 'local' : m === 'servientrega' && p === 'local' ? 'contra-entrega' : p))
  }

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const get = (k: string) => f.get(k)?.toString() ?? ''
    setFormError('')
    startSubmit(async () => {
      const result = await submitOrder({
        name: get('name'),
        phone: get('phone'),
        email: get('email'),
        idNumber: get('idNumber'),
        method,
        province,
        city: get('city'),
        address: get('address'),
        paymentMethod: payment,
        couponCode: appliedCoupon,
        notes: get('notes'),
        website: get('website'),
        lines,
      })
      if (result.ok) {
        cart.clear()
        router.push(`/pedido/${result.orderNumber}?t=${result.accessToken}`)
      } else {
        setErrors(result.fieldErrors ?? {})
        setFormError(result.error)
        if (result.fieldErrors) document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      }
    })
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-tarjeta bg-blanco p-8">
        <h2 className="text-2xl">Tu carrito está vacío</h2>
        <p className="text-raton">Agrega productos para continuar con la compra.</p>
        <Link href="/catalogo" className={buttonClasses({ variant: 'secundario' })}>Ver el catálogo</Link>
      </div>
    )
  }

  const subtotal = preview?.subtotal ?? cartSubtotal(items)
  const missingForFree = freeShippingFrom && method === 'servientrega' ? freeShippingFrom - subtotal : 0

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_400px] lg:items-start">
      <div className="flex flex-col gap-8">
        <section aria-labelledby="contacto" className="rounded-tarjeta bg-blanco p-6">
          <h2 id="contacto" className="mb-5 text-2xl">Tus datos</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre y apellido" error={errors.name}>
              <input name="name" autoComplete="name" required className={input} aria-invalid={!!errors.name} />
            </Field>
            <Field label="Celular (WhatsApp)" error={errors.phone} hint="Por aquí te confirmamos el pedido.">
              <input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0991234567" required className={input} aria-invalid={!!errors.phone} />
            </Field>
            <Field label="Correo (opcional)" error={errors.email}>
              <input name="email" type="email" autoComplete="email" className={input} aria-invalid={!!errors.email} />
            </Field>
            <Field label="Cédula o RUC (opcional)" error={errors.idNumber} hint="Solo si necesitas factura.">
              <input name="idNumber" inputMode="numeric" className={input} aria-invalid={!!errors.idNumber} />
            </Field>
          </div>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px" />
        </section>

        <section aria-labelledby="entrega" className="rounded-tarjeta bg-blanco p-6">
          <h2 id="entrega" className="mb-5 text-2xl">Entrega</h2>
          <div role="radiogroup" aria-label="Forma de entrega" className="mb-5 grid gap-3 sm:grid-cols-2">
            {([
              { value: 'servientrega', label: 'Envío por Servientrega', hint: 'A tu dirección, en todo el Ecuador.', icon: Truck },
              { value: 'retiro', label: 'Retiro en la tienda', hint: 'Gratis, en Quero.', icon: Store },
            ] as const).map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={method === o.value}
                onClick={() => chooseMethod(o.value)}
                className="flex gap-3 rounded-xl border-2 border-hueso-oscuro p-4 text-left transition aria-checked:border-tinta aria-checked:bg-hueso"
              >
                <o.icon className="mt-0.5 size-5 shrink-0" />
                <span>
                  <b className="block">{o.label}</b>
                  <span className="text-sm text-raton">{o.hint}</span>
                </span>
              </button>
            ))}
          </div>

          {method === 'servientrega' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Provincia" error={errors.province}>
                <select value={province} onChange={(e) => setProvince(e.target.value)} className={input} aria-invalid={!!errors.province}>
                  <option value="">Elige tu provincia</option>
                  {provinces.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </Field>
              <Field label="Ciudad" error={errors.city}>
                <input name="city" autoComplete="address-level2" className={input} aria-invalid={!!errors.city} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Dirección y referencias" error={errors.address} hint="Calle principal, número, calle secundaria y una referencia.">
                  <textarea name="address" rows={3} autoComplete="street-address" className={`${input} h-auto py-3`} aria-invalid={!!errors.address} />
                </Field>
              </div>
            </div>
          ) : (
            <p className="rounded-xl bg-hueso p-4 text-sm">
              <b className="block">Te esperamos en la tienda</b>
              {storeAddress}. Te avisamos por WhatsApp cuando tu pedido esté listo.
            </p>
          )}
        </section>

        <section aria-labelledby="pago" className="rounded-tarjeta bg-blanco p-6">
          <h2 id="pago" className="mb-5 text-2xl">Pago</h2>
          <div role="radiogroup" aria-label="Forma de pago" className="grid gap-3 sm:grid-cols-2">
            {PAYMENTS.filter((p) => (!p.only || p.only === method) && (!p.card || cardEnabled)).map((p) => (
              <button
                key={p.value}
                type="button"
                role="radio"
                aria-checked={payment === p.value}
                onClick={() => setPayment(p.value)}
                className="flex gap-3 rounded-xl border-2 border-hueso-oscuro p-4 text-left transition aria-checked:border-tinta aria-checked:bg-hueso"
              >
                <p.icon className="mt-0.5 size-5 shrink-0" />
                <span>
                  <b className="block">{p.label}</b>
                  <span className="text-sm text-raton">{p.value === 'deuna' && deunaApiEnabled ? 'Pagas en la app DeUna! y se confirma solo.' : p.hint}</span>
                </span>
              </button>
            ))}
          </div>
          {errors.paymentMethod && <p className="mt-2 text-sm font-semibold text-oferta">{errors.paymentMethod}</p>}
          <div className="mt-5">
            <Field label="Notas para la tienda (opcional)">
              <textarea name="notes" rows={2} className={`${input} h-auto py-3`} placeholder="Por ejemplo: entregar después de las 17:00" />
            </Field>
          </div>
        </section>
      </div>

      <aside aria-labelledby="resumen" className="flex flex-col gap-4 rounded-tarjeta bg-tinta p-6 text-hueso lg:sticky lg:top-24">
        <h2 id="resumen" className="text-2xl">Resumen</h2>
        <ul className="flex flex-col gap-3">
          {items.map((i) => (
            <li key={itemKey(i)} className="flex gap-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-white/10">
                <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />
                <span className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-queso px-1 text-[11px] font-bold leading-5 text-tinta">{i.quantity}</span>
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="line-clamp-2 font-semibold">{i.name}</p>
                {i.size && <p className="text-hueso/60">Talla {i.size}</p>}
              </div>
              <span className="text-sm font-semibold">{formatUSD(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>

        {preview?.problems.length ? (
          <div role="alert" className="rounded-xl bg-oferta p-3 text-sm font-semibold text-tinta">
            {preview.problems.map((p) => <p key={p}>{p}</p>)}
            <p className="mt-1 font-normal">Quita ese producto del carrito para continuar.</p>
          </div>
        ) : null}

        <div className="flex gap-2 border-t border-white/10 pt-4">
          <input
            value={coupon}
            onChange={(e) => setCoupon(e.target.value.toUpperCase())}
            placeholder="Código de cupón"
            aria-label="Código de cupón"
            className="h-11 min-w-0 flex-1 rounded-full bg-white/10 px-4 text-sm uppercase placeholder:normal-case placeholder:text-hueso/50 outline-none focus:bg-white/15"
          />
          <button type="button" onClick={() => setAppliedCoupon(coupon.trim())} className="rounded-full border-2 border-white/30 px-4 text-sm font-semibold hover:border-queso hover:text-queso">
            Aplicar
          </button>
        </div>
        {preview?.couponMessage && (
          <p className={`text-sm ${preview.couponApplied ? 'text-queso' : 'text-hueso/70'}`} aria-live="polite">{preview.couponMessage}</p>
        )}

        <dl className={`flex flex-col gap-2 border-t border-white/10 pt-4 text-sm transition-opacity ${loadingPreview ? 'opacity-60' : ''}`}>
          <div className="flex justify-between"><dt className="text-hueso/70">Subtotal</dt><dd>{formatUSD(subtotal)}</dd></div>
          {preview && preview.discount > 0 && (
            <div className="flex justify-between text-queso"><dt>Descuento</dt><dd>−{formatUSD(preview.discount)}</dd></div>
          )}
          <div className="flex justify-between">
            <dt className="text-hueso/70">Envío {preview?.shippingZone && method === 'servientrega' && `(${preview.shippingZone})`}</dt>
            <dd>
              {method === 'retiro'
                ? 'Gratis'
                : !province
                  ? 'Elige tu provincia'
                  : preview?.shippingToCoordinate
                    ? 'A coordinar'
                    : preview?.shippingFree
                      ? 'Gratis'
                      : formatUSD(preview?.shippingCost ?? 0)}
            </dd>
          </div>
          {preview?.shippingDays && method === 'servientrega' && <p className="text-xs text-hueso/50">Llega en {preview.shippingDays} hábiles.</p>}
          {missingForFree > 0 && missingForFree < 60 && (
            <p className="text-xs text-queso">Te faltan {formatUSD(missingForFree)} para el envío gratis.</p>
          )}
          <div className="mt-2 flex items-baseline justify-between border-t border-white/10 pt-3">
            <dt className="text-base font-semibold">Total</dt>
            <dd className="text-3xl font-bold">{formatUSD(preview?.total ?? subtotal)}</dd>
          </div>
        </dl>

        {formError && (
          <p role="alert" className="rounded-xl bg-oferta p-3 text-sm font-semibold text-tinta">{formError}</p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={submitting || Boolean(preview?.problems.length)}>
          {submitting ? (
            <>
              <Loader2 className="size-5 animate-spin" /> Registrando tu pedido…
            </>
          ) : (
            'Hacer el pedido'
          )}
        </Button>
        <p className="text-center text-xs text-hueso/50">Al hacer el pedido reservamos tus productos. Te escribimos para confirmar.</p>
      </aside>
    </form>
  )
}
