'use client'

import {
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Mail,
  MapPin,
  Plus,
  Smartphone,
  Store,
  Truck,
  UserCheck,
  Wallet,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useEffect, useMemo, useState, useTransition } from 'react'

import { Button, buttonClasses } from '@/components/ui/Button'
import { cartSubtotal, itemKey } from '@/lib/cart/logic'
import { cart, useCart } from '@/lib/cart/store'
import {
  BANOS_DELIVERY_FEE,
  isBanosDeAguaSanta,
  isContraEntregaAllowed,
  quoteShipping,
  type ShippingZone,
} from '@/lib/checkout'
import { CANTONES_TUNGURAHUA } from '@/lib/ecuador'
import { formatUSD } from '@/lib/format'
import type { CustomerAccountView, SavedAddress } from '@/lib/store/customerAccount'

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

function initialPaymentFor(
  customer: CustomerAccountView | null | undefined,
  method: Method,
  province: string,
  cardEnabled: boolean,
): Payment {
  const codAllowed = isContraEntregaAllowed(method, province)
  const fallback: Payment = method === 'retiro' ? 'local' : codAllowed ? 'contra-entrega' : 'deuna'
  const pref = customer?.preferredPaymentMethod
  if (pref) {
    if (pref === 'tarjeta' && !cardEnabled) return fallback
    if (pref === 'local' && method !== 'retiro') return fallback
    if (pref === 'contra-entrega' && !codAllowed) return fallback
    return pref
  }
  return fallback
}

export function CheckoutForm({
  provinces,
  shippingZones = [],
  freeShippingFrom,
  storeAddress,
  cardEnabled = false,
  deunaApiEnabled = false,
  customer = null,
}: {
  provinces: string[]
  shippingZones?: ShippingZone[]
  freeShippingFrom: number | null
  storeAddress: string
  cardEnabled?: boolean
  /** Con la API de DeUna! el cobro se abre en la app y se confirma solo, sin comprobante. */
  deunaApiEnabled?: boolean
  customer?: CustomerAccountView | null
}) {
  const router = useRouter()
  const { items } = useCart()

  const defaultAddr: SavedAddress | null = useMemo(() => {
    if (!customer?.savedAddresses.length) return null
    return customer.savedAddresses.find((a) => a.isDefault) ?? customer.savedAddresses[0]
  }, [customer])

  const initialMethod: Method = customer?.preferredDeliveryMethod ?? 'servientrega'
  const [method, setMethod] = useState<Method>(initialMethod)
  const [selectedAddressId, setSelectedAddressId] = useState<string>(defaultAddr ? defaultAddr.id : 'new')
  const [province, setProvince] = useState<string>(defaultAddr?.province ?? '')
  const [city, setCity] = useState<string>(defaultAddr?.city ?? '')
  const [address, setAddress] = useState<string>(
    defaultAddr ? [defaultAddr.address, defaultAddr.reference].filter(Boolean).join(' · ') : '',
  )
  const [payment, setPayment] = useState<Payment>(() =>
    initialPaymentFor(customer, initialMethod, defaultAddr?.province ?? '', cardEnabled),
  )

  // Opciones de cuenta dentro del checkout
  const [createAccount, setCreateAccount] = useState(false)
  const [accountPassword, setAccountPassword] = useState('')
  const [saveAddress, setSaveAddress] = useState(Boolean(customer && !defaultAddr))
  const [addressLabel, setAddressLabel] = useState('Casa')
  const [savePreferences, setSavePreferences] = useState(false)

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
      setPreview(await previewCart({ lines, couponCode: appliedCoupon, method, province, city }))
    })
  }, [lines, appliedCoupon, method, province, city])

  const chooseMethod = (m: Method) => {
    setMethod(m)
    setPayment((p) => {
      if (m === 'retiro' && p === 'contra-entrega') return 'local'
      if (m === 'servientrega' && p === 'local') return isContraEntregaAllowed('servientrega', province) ? 'contra-entrega' : 'deuna'
      if (m === 'servientrega' && p === 'contra-entrega' && !isContraEntregaAllowed('servientrega', province)) return 'deuna'
      return p
    })
  }

  const handleProvinceChange = (nextProvince: string) => {
    setProvince(nextProvince)
    if (nextProvince === 'Tungurahua' && !(CANTONES_TUNGURAHUA as readonly string[]).includes(city)) {
      setCity('')
    } else if (province === 'Tungurahua' && nextProvince !== 'Tungurahua') {
      setCity('')
    }
    if (!isContraEntregaAllowed(method, nextProvince) && payment === 'contra-entrega') {
      setPayment('deuna')
    }
  }

  const pickSavedAddress = (a: SavedAddress) => {
    setSelectedAddressId(a.id)
    setProvince(a.province)
    setCity(a.city)
    setAddress([a.address, a.reference].filter(Boolean).join(' · '))
    setSaveAddress(false)
    if (!isContraEntregaAllowed(method, a.province) && payment === 'contra-entrega') {
      setPayment('deuna')
    }
  }

  const pickNewAddress = () => {
    setSelectedAddressId('new')
    setProvince('')
    setCity('')
    setAddress('')
    setSaveAddress(true)
    if (payment === 'contra-entrega') setPayment('deuna')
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
        email: customer?.email || get('email'),
        idNumber: get('idNumber'),
        method,
        province,
        city,
        address,
        paymentMethod: payment,
        couponCode: appliedCoupon,
        notes: get('notes'),
        lines,
        createAccount: !customer && createAccount,
        accountPassword: !customer && createAccount ? accountPassword : undefined,
        saveAddress: (Boolean(customer) || createAccount) && selectedAddressId === 'new' && saveAddress,
        addressLabel,
        savePreferences: Boolean(customer) && savePreferences,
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
      <div className="flex flex-col items-start gap-4 rounded-tarjeta bg-blanco p-8 ring-1 ring-tinta/8 shadow-tarjeta">
        <h2 className="text-2xl">Tu carrito está vacío</h2>
        <p className="text-raton">Agrega productos para continuar con la compra.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/catalogo" className={buttonClasses({ variant: 'secundario' })}>Ver el catálogo</Link>
          {customer && (
            <Link href="/cuenta" className={buttonClasses({ variant: 'fantasma' })}>Ver mis pedidos</Link>
          )}
        </div>
      </div>
    )
  }

  const subtotal = preview?.subtotal ?? cartSubtotal(items)
  const discount = preview?.discount ?? 0
  const liveQuote = quoteShipping(method, province, Math.max(0, subtotal - discount), shippingZones, freeShippingFrom, city)
  const zoneForProvince = (prov: string) => shippingZones.find((z) => z.provinces?.includes(prov)) ?? null
  const selectedZone = province ? zoneForProvince(province) : null
  const paidZones = shippingZones.filter((z) => z.price > 0)
  const minPaidZonePrice = paidZones.length ? Math.min(...paidZones.map((z) => z.price)) : null
  const codAllowed = isContraEntregaAllowed(method, province)
  const isBanos = province === 'Tungurahua' && isBanosDeAguaSanta(city)

  const shippingCost = liveQuote ? liveQuote.cost : (preview?.shippingCost ?? 0)
  const shippingZone = liveQuote?.zone ?? preview?.shippingZone ?? null
  const shippingDays = liveQuote?.days ?? preview?.shippingDays ?? null
  const shippingFree = liveQuote ? liveQuote.free : Boolean(preview?.shippingFree)
  const shippingToCoordinate =
    method === 'servientrega' && Boolean(province) && !liveQuote && (shippingZones.length > 0 || Boolean(preview?.shippingToCoordinate))
  const estimatedTotal = Math.round(Math.max(0, subtotal - discount + shippingCost) * 100) / 100
  const missingForFree = freeShippingFrom && method === 'servientrega' ? freeShippingFrom - (subtotal - discount) : 0
  const usingManualAddress = !customer || customer.savedAddresses.length === 0 || selectedAddressId === 'new'

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_400px] lg:items-start">
      <div className="flex flex-col gap-8">
        {/* Banner de cuenta */}
        {customer ? (
          <section
            aria-label="Sesión activa"
            className="flex flex-wrap items-center justify-between gap-4 rounded-tarjeta bg-blanco p-5 ring-1 ring-tinta/10 shadow-tarjeta"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-queso text-tinta">
                <UserCheck className="size-5" />
              </span>
              <div>
                <p className="font-semibold">
                  Comprando como {customer.name}
                  {customer.emailVerified && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-hueso px-2 py-0.5 text-xs font-semibold text-tinta">
                      <CheckCircle2 className="size-3" /> Correo confirmado
                    </span>
                  )}
                </p>
                <p className="text-sm text-raton">
                  Enviaremos la confirmación del pedido a <b className="text-tinta">{customer.email}</b>.
                </p>
              </div>
            </div>
            <Link href="/cuenta" className="text-sm font-semibold underline decoration-queso decoration-4 underline-offset-4 hover:decoration-tinta">
              Administrar mi cuenta
            </Link>
          </section>
        ) : (
          <section
            aria-label="Acceso a tu cuenta"
            className="flex flex-wrap items-center justify-between gap-4 rounded-tarjeta border-2 border-hueso-oscuro bg-blanco p-5"
          >
            <div>
              <p className="font-semibold">¿Ya tienes cuenta en Mouse Shop?</p>
              <p className="text-sm text-raton">Inicia sesión para usar tus direcciones guardadas y método de pago preferido, o continúa abajo como invitado.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/cuenta/entrar?siguiente=/checkout" className={buttonClasses({ variant: 'secundario', size: 'md' })}>
                Iniciar sesión
              </Link>
              <Link href="/cuenta/crear?siguiente=/checkout" className={buttonClasses({ variant: 'fantasma', size: 'md' })}>
                Crear cuenta
              </Link>
            </div>
          </section>
        )}

        {/* Tus datos */}
        <section aria-labelledby="contacto" className="rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta">
          <h2 id="contacto" className="mb-5 text-2xl">Tus datos</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre y apellido" error={errors.name}>
              <input name="name" defaultValue={customer?.name ?? ''} autoComplete="name" required className={input} aria-invalid={!!errors.name} />
            </Field>
            <Field label="Celular (WhatsApp)" error={errors.phone} hint="Por aquí te confirmamos el pedido.">
              <input name="phone" defaultValue={customer?.phone ?? ''} type="tel" inputMode="tel" autoComplete="tel" placeholder="0991234567" required className={input} aria-invalid={!!errors.phone} />
            </Field>
            <Field
              label={customer || createAccount ? 'Correo electrónico' : 'Correo (opcional)'}
              error={errors.email}
              hint={customer ? 'Las confirmaciones llegarán a este correo.' : 'Recibirás la confirmación y seguimiento del envío.'}
            >
              <input
                name="email"
                type="email"
                defaultValue={customer?.email ?? ''}
                readOnly={Boolean(customer)}
                autoComplete="email"
                className={`${input} ${customer ? 'cursor-not-allowed bg-hueso text-raton' : ''}`}
                aria-invalid={!!errors.email}
              />
            </Field>
            <Field label="Cédula o RUC (opcional)" error={errors.idNumber} hint="Solo si necesitas factura.">
              <input name="idNumber" defaultValue={customer?.idNumber ?? ''} inputMode="numeric" className={input} aria-invalid={!!errors.idNumber} />
            </Field>
          </div>

          {/* Opción de crear cuenta durante el checkout para invitados */}
          {!customer && (
            <div className="mt-5 rounded-xl bg-hueso p-4">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={createAccount}
                  onChange={(e) => setCreateAccount(e.target.checked)}
                  className="mt-1 size-4 accent-[var(--color-tinta)]"
                />
                <span>
                  <b className="block text-sm">Crear cuenta con estos datos para próximas compras</b>
                  <span className="text-xs text-raton">Guarda tu dirección, método de pago preferido y recibe confirmaciones por correo.</span>
                </span>
              </label>
              {createAccount && (
                <div className="mt-4 max-w-sm">
                  <Field label="Elige una contraseña" error={errors.password} hint="Mínimo 8 caracteres.">
                    <input
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      value={accountPassword}
                      onChange={(e) => setAccountPassword(e.target.value)}
                      required
                      minLength={8}
                      className={input}
                      aria-invalid={!!errors.password}
                    />
                  </Field>
                </div>
              )}
            </div>
          )}

        </section>

        {/* Entrega */}
        <section aria-labelledby="entrega" className="rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta">
          <h2 id="entrega" className="mb-5 text-2xl">Entrega</h2>
          <div role="radiogroup" aria-label="Forma de entrega" className="mb-5 grid gap-3 sm:grid-cols-2">
            {([
              {
                value: 'servientrega',
                label: 'Envío a domicilio',
                hint:
                  minPaidZonePrice != null
                    ? `Gratis en Tungurahua (Baños ${formatUSD(BANOS_DELIVERY_FEE)}). Otras provincias desde ${formatUSD(minPaidZonePrice)}.`
                    : 'Gratis en Tungurahua (Baños $5,00) y envíos por Servientrega a todo el Ecuador.',
                icon: Truck,
              },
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
            <div className="flex flex-col gap-5">
              {customer && customer.savedAddresses.length > 0 && (
                <div className="flex flex-col gap-3">
                  <p className="text-sm font-semibold">Elige una dirección guardada</p>
                  <div role="radiogroup" aria-label="Direcciones guardadas" className="grid gap-3 sm:grid-cols-2">
                    {customer.savedAddresses.map((a) => {
                      const q = quoteShipping('servientrega', a.province, 0, shippingZones, null, a.city)
                      return (
                        <button
                          key={a.id}
                          type="button"
                          role="radio"
                          aria-checked={selectedAddressId === a.id}
                          onClick={() => pickSavedAddress(a)}
                          className="flex flex-col gap-1 rounded-xl border-2 border-hueso-oscuro p-4 text-left transition aria-checked:border-tinta aria-checked:bg-hueso"
                        >
                          <span className="flex items-center gap-1.5 font-bold">
                            <MapPin className="size-4 shrink-0" /> {a.label}
                            {a.isDefault && <span className="ml-auto rounded-full bg-queso px-2 py-0.5 text-[11px] font-bold">Principal</span>}
                          </span>
                          <span className="text-sm text-raton">{a.address}</span>
                          <span className="flex items-center justify-between gap-2 text-xs text-raton">
                            <span>{a.city}, {a.province}</span>
                            {q && (
                              <span className="font-semibold text-tinta tabular-nums">
                                {q.free ? 'Envío gratis' : `Envío ${formatUSD(q.cost)}`}
                              </span>
                            )}
                          </span>
                        </button>
                      )
                    })}
                    <button
                      type="button"
                      role="radio"
                      aria-checked={selectedAddressId === 'new'}
                      onClick={pickNewAddress}
                      className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-hueso-oscuro p-4 text-sm font-semibold text-raton transition hover:border-tinta hover:text-tinta aria-checked:border-solid aria-checked:border-tinta aria-checked:bg-hueso aria-checked:text-tinta"
                    >
                      <Plus className="size-4" /> Usar otra dirección
                    </button>
                  </div>
                </div>
              )}

              {usingManualAddress && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Provincia" error={errors.province}>
                    <select value={province} onChange={(e) => handleProvinceChange(e.target.value)} className={input} aria-invalid={!!errors.province}>
                      <option value="">Elige tu provincia</option>
                      {provinces.map((p) => {
                        if (p === 'Tungurahua') {
                          return (
                            <option key={p} value={p}>
                              {`${p} — Gratis (Baños ${formatUSD(BANOS_DELIVERY_FEE)})`}
                            </option>
                          )
                        }
                        const z = zoneForProvince(p)
                        return (
                          <option key={p} value={p}>
                            {z ? `${p} — ${formatUSD(z.price)}` : p}
                          </option>
                        )
                      })}
                    </select>
                  </Field>
                  {province === 'Tungurahua' ? (
                    <Field
                      label="Cantón / Ciudad"
                      error={errors.city}
                      hint="En Tungurahua el envío es gratis; en Baños de Agua Santa tiene un recargo de $5,00."
                    >
                      <select
                        name="city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className={input}
                        aria-invalid={!!errors.city}
                      >
                        <option value="">Elige tu cantón</option>
                        {CANTONES_TUNGURAHUA.map((c) => (
                          <option key={c} value={c}>
                            {isBanosDeAguaSanta(c) ? `${c} — ${formatUSD(BANOS_DELIVERY_FEE)}` : `${c} — Gratis`}
                          </option>
                        ))}
                      </select>
                    </Field>
                  ) : (
                    <Field label="Ciudad" error={errors.city}>
                      <input name="city" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" className={input} aria-invalid={!!errors.city} />
                    </Field>
                  )}
                  <div className="sm:col-span-2">
                    <Field label="Dirección y referencias" error={errors.address} hint="Calle principal, número, calle secundaria y una referencia.">
                      <textarea name="address" value={address} onChange={(e) => setAddress(e.target.value)} rows={3} autoComplete="street-address" className={`${input} h-auto py-3`} aria-invalid={!!errors.address} />
                    </Field>
                  </div>

                  {(customer || createAccount) && (
                    <div className="flex flex-wrap items-center gap-4 rounded-xl bg-hueso p-4 sm:col-span-2">
                      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
                        <input
                          type="checkbox"
                          checked={saveAddress}
                          onChange={(e) => setSaveAddress(e.target.checked)}
                          className="size-4 accent-[var(--color-tinta)]"
                        />
                        Guardar esta dirección en mi cuenta
                      </label>
                      {saveAddress && (
                        <input
                          value={addressLabel}
                          onChange={(e) => setAddressLabel(e.target.value)}
                          placeholder="Etiqueta (Casa, Trabajo…)"
                          aria-label="Etiqueta de la dirección"
                          className="h-10 rounded-xl border border-tinta/20 bg-blanco px-3 text-sm outline-none focus:border-tinta"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}
              {province && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-hueso px-4 py-3 text-sm">
                  <span className="flex items-center gap-2 font-semibold text-tinta">
                    <Truck className="size-4 shrink-0" />
                    {province === 'Tungurahua'
                      ? isBanos
                        ? `Entrega en Tungurahua · Baños de Agua Santa${shippingDays ? ` (${shippingDays} hábiles)` : ''}`
                        : `Entrega en Tungurahua${shippingDays ? ` (${shippingDays} hábiles)` : ''} · Resto de Tungurahua gratis`
                      : shippingZone
                        ? `Servientrega · Zona ${shippingZone}${shippingDays ? ` (${shippingDays} hábiles)` : ''}`
                        : `Servientrega a ${province}`}
                  </span>
                  <span className="font-bold tabular-nums text-tinta">
                    {shippingToCoordinate ? (
                      'Tarifa a coordinar'
                    ) : shippingFree ? (
                      <span className="inline-flex items-center gap-2">
                        {selectedZone && selectedZone.price > 0 && province !== 'Tungurahua' && (
                          <s className="font-normal text-raton">{formatUSD(selectedZone.price)}</s>
                        )}
                        <span className="rounded-full bg-queso px-2 py-0.5 text-xs font-bold">Gratis</span>
                      </span>
                    ) : (
                      formatUSD(shippingCost)
                    )}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <p className="rounded-xl bg-hueso p-4 text-sm">
              <b className="block">Te esperamos en la tienda</b>
              {storeAddress}. Te avisamos por WhatsApp cuando tu pedido esté listo.
            </p>
          )}
        </section>

        {/* Pago */}
        <section aria-labelledby="pago" className="rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta">
          <h2 id="pago" className="mb-5 text-2xl">Pago</h2>
          <div role="radiogroup" aria-label="Forma de pago" className="grid gap-3 sm:grid-cols-2">
            {PAYMENTS.filter((p) => !p.only || p.only === method).map((p) => {
              const cardUnavailable = Boolean(p.card && !cardEnabled)
              const codUnavailable = p.value === 'contra-entrega' && !codAllowed
              const unavailable = cardUnavailable || codUnavailable
              return (
                <button
                  key={p.value}
                  type="button"
                  role="radio"
                  disabled={unavailable}
                  aria-checked={payment === p.value}
                  onClick={() => !unavailable && setPayment(p.value)}
                  className="flex gap-3 rounded-xl border-2 border-hueso-oscuro p-4 text-left transition aria-checked:border-tinta aria-checked:bg-hueso disabled:cursor-not-allowed disabled:opacity-65"
                >
                  <p.icon className="mt-0.5 size-5 shrink-0" />
                  <span>
                    <b className="flex flex-wrap items-center gap-2">
                      {p.label}
                      {p.card && cardEnabled && (
                        <span className="rounded-full bg-hueso-oscuro px-2 py-0.5 text-[11px] font-bold text-tinta">PayPhone</span>
                      )}
                      {cardUnavailable && (
                        <span className="rounded-full bg-hueso-oscuro px-2 py-0.5 text-[11px] font-semibold text-raton">Requiere token</span>
                      )}
                      {p.value === 'contra-entrega' && (
                        <span className="rounded-full bg-hueso-oscuro px-2 py-0.5 text-[11px] font-semibold text-raton">
                          Solo Tungurahua
                        </span>
                      )}
                      {p.value === 'deuna' && deunaApiEnabled && (
                        <span className="rounded-full bg-queso px-2 py-0.5 text-[11px] font-bold text-tinta">Automático</span>
                      )}
                      {customer?.preferredPaymentMethod === p.value && !unavailable && (
                        <span className="rounded-full bg-queso px-2 py-0.5 text-[11px] font-bold text-tinta">Preferido</span>
                      )}
                    </b>
                    <span className="text-sm text-raton">
                      {cardUnavailable
                        ? 'Integración lista con PayPhone · se activa al configurar las credenciales del comercio.'
                        : codUnavailable
                          ? province
                            ? 'Disponible únicamente para entregas en la provincia de Tungurahua.'
                            : 'Elige Tungurahua como provincia para pagar en efectivo al recibir (gratis; Baños $5,00).'
                          : p.value === 'contra-entrega'
                            ? isBanos
                              ? 'Pagas en efectivo al recibir en Baños de Agua Santa ($5,00 de envío).'
                              : 'Pagas en efectivo al recibir en Tungurahua (gratis; Baños $5,00).'
                            : p.value === 'deuna' && deunaApiEnabled
                              ? 'Pagas en la app DeUna! o con QR dinámico y se confirma solo.'
                              : p.hint}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
          {errors.paymentMethod && <p className="mt-2 text-sm font-semibold text-oferta">{errors.paymentMethod}</p>}

          {customer && (
            <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-tinta">
              <input
                type="checkbox"
                checked={savePreferences}
                onChange={(e) => setSavePreferences(e.target.checked)}
                className="size-4 accent-[var(--color-tinta)]"
              />
              Recordar esta entrega y método de pago como mis preferidos
            </label>
          )}

          <div className="mt-5">
            <Field label="Notas para la tienda (opcional)">
              <textarea name="notes" rows={2} className={`${input} h-auto py-3`} placeholder="Por ejemplo: entregar después de las 17:00" />
            </Field>
          </div>
        </section>
      </div>

      {/* Resumen */}
      <aside aria-labelledby="resumen" className="flex flex-col gap-4 rounded-tarjeta bg-tinta p-6 text-hueso lg:sticky lg:top-24">
        <h2 id="resumen" className="text-2xl">Resumen</h2>
        <ul className="flex flex-col gap-3">
          {items.map((i) => (
            <li key={itemKey(i)} className="flex gap-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-white/10">
                <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />
                <span className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-queso px-1 text-[11px] font-bold leading-5 text-tinta tabular-nums">{i.quantity}</span>
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="line-clamp-2 font-semibold">{i.name}</p>
                {i.size && <p className="text-hueso/60">Talla {i.size}</p>}
                {i.madeToOrder && (
                  <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-queso/15 px-2 py-0.5 text-[11px] font-semibold text-queso">
                    <Clock className="size-3" aria-hidden="true" />
                    Bajo pedido{i.leadTime ? ` · ${i.leadTime}` : ''}
                  </p>
                )}
              </div>
              <span className="text-sm font-semibold tabular-nums">{formatUSD(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>

        {items.some((i) => i.madeToOrder) && (
          <div className="flex items-start gap-2.5 rounded-xl bg-white/8 p-3 text-xs text-hueso/80">
            <Clock className="mt-0.5 size-4 shrink-0 text-queso" aria-hidden="true" />
            <span>
              Tu pedido incluye productos <b className="text-queso">bajo pedido</b>. Los reservamos directamente con el
              plazo estimado indicado y te avisamos al llegar.
            </span>
          </div>
        )}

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

        <dl className={`flex flex-col gap-2 border-t border-white/10 pt-4 text-sm tabular-nums transition-opacity ${loadingPreview ? 'opacity-60' : ''}`}>
          <div className="flex justify-between"><dt className="text-hueso/70">Subtotal</dt><dd>{formatUSD(subtotal)}</dd></div>
          {preview && preview.discount > 0 && (
            <div className="flex justify-between text-queso"><dt>Descuento</dt><dd>−{formatUSD(preview.discount)}</dd></div>
          )}
          <div className="flex justify-between">
            <dt className="text-hueso/70">
              Envío {method === 'retiro' ? '(Retiro en Quero)' : shippingZone ? `(${shippingZone})` : ''}
            </dt>
            <dd>
              {method === 'retiro' ? (
                'Gratis'
              ) : !province ? (
                'Elige tu provincia'
              ) : shippingToCoordinate ? (
                'A coordinar'
              ) : shippingFree ? (
                selectedZone && selectedZone.price > 0 && province !== 'Tungurahua' ? (
                  <span className="inline-flex items-center gap-1.5">
                    <s className="text-hueso/50">{formatUSD(selectedZone.price)}</s>
                    <span className="font-semibold text-queso">Gratis</span>
                  </span>
                ) : (
                  <span className="font-semibold text-queso">Gratis</span>
                )
              ) : (
                formatUSD(shippingCost)
              )}
            </dd>
          </div>
          {shippingDays && method === 'servientrega' && <p className="text-xs text-hueso/50">Llega en {shippingDays} hábiles.</p>}
          {missingForFree > 0 && missingForFree < 60 && (
            <p className="text-xs text-queso">Te faltan {formatUSD(missingForFree)} para el envío gratis.</p>
          )}
          <div className="mt-2 flex items-baseline justify-between border-t border-white/10 pt-3">
            <dt className="text-base font-semibold">Total</dt>
            <dd className="text-3xl font-bold">{formatUSD(estimatedTotal)}</dd>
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
        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-hueso/60">
          <Mail className="size-3.5 shrink-0 text-queso" />
          Confirmación por correo y seguimiento de envío incluidos.
        </p>
      </aside>
    </form>
  )
}
