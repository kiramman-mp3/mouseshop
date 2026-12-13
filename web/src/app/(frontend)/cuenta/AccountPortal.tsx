'use client'

import {
  Banknote,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Loader2,
  LogOut,
  MailCheck,
  MapPin,
  Package,
  Pencil,
  Plus,
  ShieldCheck,
  Smartphone,
  Star,
  Store,
  Trash2,
  Truck,
  User,
  Wallet,
} from 'lucide-react'
import Link from 'next/link'
import React, { useState, useTransition } from 'react'

import { ServientregaTracking } from '@/components/store/ServientregaTracking'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonClasses } from '@/components/ui/Button'
import { formatUSD } from '@/lib/format'
import type { CustomerAccountView, CustomerOrderSummary, DeliveryMethod, PaymentMethod, SavedAddress } from '@/lib/store/customerAccount'

import {
  changePasswordAction,
  deleteAddressAction,
  logoutAction,
  resendVerificationAction,
  saveAddressAction,
  setDefaultAddressAction,
  updatePreferencesAction,
  updateProfileAction,
} from './actions'

type Tab = 'pedidos' | 'direcciones' | 'preferencias' | 'datos'

const ORDER_STATUS_LABEL: Record<string, string> = {
  pendiente: 'Pendiente de pago',
  'por-confirmar': 'Pago por confirmar',
  pagado: 'Pagado',
  preparando: 'Preparando',
  enviado: 'En camino',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

const PAYMENT_LABELS: Record<string, string> = {
  'contra-entrega': 'Contra entrega',
  deuna: 'DeUna!',
  transferencia: 'Transferencia',
  local: 'En el local',
  tarjeta: 'Tarjeta',
}

const PAYMENTS: { value: PaymentMethod; label: string; hint: string; icon: React.ElementType; card?: true }[] = [
  { value: 'tarjeta', label: 'Tarjeta', hint: 'Crédito o débito vía PayPhone.', icon: CreditCard, card: true },
  { value: 'deuna', label: 'DeUna!', hint: 'Pago rápido desde tu app bancaria.', icon: Smartphone },
  { value: 'transferencia', label: 'Transferencia', hint: 'Transferencia directa a cuenta.', icon: Wallet },
  { value: 'contra-entrega', label: 'Contra entrega (solo Tungurahua)', hint: 'Efectivo al recibir en Tungurahua (gratis; Baños $5,00).', icon: Banknote },
  { value: 'local', label: 'En el local', hint: 'Pagas al retirar en nuestra tienda de Quero.', icon: Store },
]

const inputClass =
  'h-12 w-full rounded-xl border-2 border-hueso-oscuro bg-blanco px-4 outline-none transition focus:border-tinta aria-[invalid=true]:border-oferta'

function formatDateEC(iso: string) {
  try {
    return new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium' }).format(new Date(iso))
  } catch {
    return iso.slice(0, 10)
  }
}

export function AccountPortal({
  initialCustomer,
  orders,
  provinces,
  cardEnabled,
  justRegistered,
}: {
  initialCustomer: CustomerAccountView
  orders: CustomerOrderSummary[]
  provinces: string[]
  cardEnabled: boolean
  justRegistered: boolean
}) {
  const [customer, setCustomer] = useState(initialCustomer)
  const [tab, setTab] = useState<Tab>(orders.length > 0 ? 'pedidos' : 'direcciones')
  const [notice, setNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(
    justRegistered
      ? {
          tone: 'ok',
          text: `¡Cuenta creada! Enviamos un correo de confirmación a ${initialCustomer.email}.`,
        }
      : null,
  )
  const [devUrl, setDevUrl] = useState<string | null>(initialCustomer.devVerificationUrl ?? null)
  const [pending, startTransition] = useTransition()

  // Estado del formulario de perfil
  const [name, setName] = useState(customer.name)
  const [phone, setPhone] = useState(customer.phone)
  const [idNumber, setIdNumber] = useState(customer.idNumber ?? '')
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({})

  // Estado de contraseña
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Estado de preferencias
  const [prefDelivery, setPrefDelivery] = useState<DeliveryMethod>(customer.preferredDeliveryMethod ?? 'servientrega')
  const [prefPayment, setPrefPayment] = useState<PaymentMethod>(customer.preferredPaymentMethod ?? 'deuna')

  // Estado del formulario de dirección
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(null)
  const [showAddressForm, setShowAddressForm] = useState(customer.savedAddresses.length === 0)
  const [addrLabel, setAddrLabel] = useState('Casa')
  const [addrRecipient, setAddrRecipient] = useState(customer.name)
  const [addrPhone, setAddrPhone] = useState(customer.phone)
  const [addrProvince, setAddrProvince] = useState('')
  const [addrCity, setAddrCity] = useState('')
  const [addrLine, setAddrLine] = useState('')
  const [addrRef, setAddrRef] = useState('')
  const [addrDefault, setAddrDefault] = useState(customer.savedAddresses.length === 0)
  const [addrErrors, setAddrErrors] = useState<Record<string, string>>({})

  const openNewAddress = () => {
    setEditingAddress(null)
    setAddrLabel('Casa')
    setAddrRecipient(customer.name)
    setAddrPhone(customer.phone)
    setAddrProvince('')
    setAddrCity('')
    setAddrLine('')
    setAddrRef('')
    setAddrDefault(customer.savedAddresses.length === 0)
    setAddrErrors({})
    setShowAddressForm(true)
  }

  const openEditAddress = (a: SavedAddress) => {
    setEditingAddress(a)
    setAddrLabel(a.label)
    setAddrRecipient(a.recipientName)
    setAddrPhone(a.phone)
    setAddrProvince(a.province)
    setAddrCity(a.city)
    setAddrLine(a.address)
    setAddrRef(a.reference ?? '')
    setAddrDefault(a.isDefault)
    setAddrErrors({})
    setShowAddressForm(true)
  }

  const handleResend = () => {
    setNotice(null)
    startTransition(async () => {
      const res = await resendVerificationAction()
      if (res?.ok) {
        setNotice({ tone: 'ok', text: res.message ?? 'Correo reenviado.' })
        if (res.devVerificationUrl) setDevUrl(res.devVerificationUrl)
      } else {
        setNotice({ tone: 'err', text: res?.error ?? 'No pudimos reenviar el correo.' })
      }
    })
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    setNotice(null)
    setProfileErrors({})
    startTransition(async () => {
      const res = await updateProfileAction({ name, phone, idNumber })
      if (res?.ok && res.customer) {
        setCustomer(res.customer)
        setNotice({ tone: 'ok', text: res.message ?? 'Datos actualizados.' })
      } else {
        setProfileErrors(res?.fieldErrors ?? {})
        setNotice({ tone: 'err', text: res?.error ?? 'No pudimos guardar tus datos.' })
      }
    })
  }

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault()
    setNotice(null)
    if (newPassword !== confirmPassword) {
      setNotice({ tone: 'err', text: 'Las contraseñas nuevas no coinciden.' })
      return
    }
    startTransition(async () => {
      const res = await changePasswordAction({ currentPassword, newPassword })
      if (res?.ok) {
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
        setNotice({ tone: 'ok', text: res.message ?? 'Contraseña actualizada.' })
      } else {
        setNotice({ tone: 'err', text: res?.error ?? 'No pudimos cambiar la contraseña.' })
      }
    })
  }

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault()
    setNotice(null)
    startTransition(async () => {
      const res = await updatePreferencesAction({
        preferredDeliveryMethod: prefDelivery,
        preferredPaymentMethod: prefPayment,
      })
      if (res?.ok && res.customer) {
        setCustomer(res.customer)
        setNotice({ tone: 'ok', text: res.message ?? 'Preferencias guardadas.' })
      } else {
        setNotice({ tone: 'err', text: res?.error ?? 'No pudimos guardar tus preferencias.' })
      }
    })
  }

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault()
    setNotice(null)
    setAddrErrors({})
    startTransition(async () => {
      const res = await saveAddressAction({
        id: editingAddress?.id,
        label: addrLabel,
        recipientName: addrRecipient,
        phone: addrPhone,
        province: addrProvince,
        city: addrCity,
        address: addrLine,
        reference: addrRef,
        isDefault: addrDefault,
      })
      if (res?.ok && res.customer) {
        setCustomer(res.customer)
        setShowAddressForm(false)
        setEditingAddress(null)
        setNotice({ tone: 'ok', text: res.message ?? 'Dirección guardada.' })
      } else {
        setAddrErrors(res?.fieldErrors ?? {})
        setNotice({ tone: 'err', text: res?.error ?? 'Revisa los datos de la dirección.' })
      }
    })
  }

  const handleDeleteAddress = (id: string) => {
    setNotice(null)
    startTransition(async () => {
      const res = await deleteAddressAction(id)
      if (res?.ok && res.customer) {
        setCustomer(res.customer)
        setNotice({ tone: 'ok', text: res.message ?? 'Dirección eliminada.' })
      } else {
        setNotice({ tone: 'err', text: res?.error ?? 'No pudimos eliminar la dirección.' })
      }
    })
  }

  const handleSetDefault = (id: string) => {
    setNotice(null)
    startTransition(async () => {
      const res = await setDefaultAddressAction(id)
      if (res?.ok && res.customer) {
        setCustomer(res.customer)
        setNotice({ tone: 'ok', text: res.message ?? 'Dirección principal actualizada.' })
      }
    })
  }

  const tabs: { id: Tab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'pedidos', label: 'Mis pedidos', icon: Package, badge: orders.length },
    { id: 'direcciones', label: 'Direcciones', icon: MapPin, badge: customer.savedAddresses.length },
    { id: 'preferencias', label: 'Pago y entrega', icon: Wallet },
    { id: 'datos', label: 'Datos y seguridad', icon: User },
  ]

  return (
    <div className="flex flex-col gap-6">
      {/* Encabezado de cuenta */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-tarjeta bg-tinta p-6 text-hueso">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl sm:text-4xl">Hola, {customer.name.split(' ')[0]}</h1>
            {customer.emailVerified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-queso px-3 py-1 text-xs font-bold text-tinta">
                <CheckCircle2 className="size-3.5" /> Correo confirmado
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-hueso">
                Correo sin confirmar
              </span>
            )}
          </div>
          <p className="text-sm text-hueso/70">
            {customer.email} · {customer.phone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/checkout" className={buttonClasses({ variant: 'primario', size: 'md' })}>
            Ir al checkout
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 px-4 text-sm font-semibold text-hueso transition hover:border-queso hover:text-queso"
            >
              <LogOut className="size-4" /> Cerrar sesión
            </button>
          </form>
        </div>
      </header>

      {/* Banner de confirmación de correo pendiente */}
      {!customer.emailVerified && (
        <section
          aria-label="Confirmación de correo"
          className="flex flex-wrap items-center justify-between gap-4 rounded-tarjeta border-2 border-queso bg-blanco p-5"
        >
          <div className="flex items-start gap-3">
            <MailCheck className="mt-0.5 size-6 shrink-0 text-tinta" />
            <div>
              <p className="font-semibold">Confirma tu correo electrónico</p>
              <p className="text-sm text-raton">
                Enviamos un enlace de confirmación a <b className="text-tinta">{customer.email}</b> para activar tus avisos de pedido y envío.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {devUrl && (
              <Link href={devUrl} className={buttonClasses({ variant: 'primario', size: 'md' })}>
                Confirmar correo ahora
              </Link>
            )}
            <Button type="button" variant="fantasma" size="md" disabled={pending} onClick={handleResend}>
              Reenviar correo
            </Button>
          </div>
        </section>
      )}

      {notice && (
        <p
          role="status"
          className={`rounded-xl px-4 py-3 text-sm font-semibold ${
            notice.tone === 'ok' ? 'bg-queso text-tinta' : 'bg-oferta/10 text-oferta'
          }`}
        >
          {notice.text}
        </p>
      )}

      {/* Pestañas */}
      <nav aria-label="Secciones de mi cuenta" className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id)
                setNotice(null)
              }}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition ${
                active
                  ? 'bg-tinta text-hueso'
                  : 'bg-blanco text-tinta ring-1 ring-tinta/12 hover:ring-tinta/40'
              }`}
            >
              <t.icon className="size-4" />
              {t.label}
              {t.badge != null && t.badge > 0 && (
                <span className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${active ? 'bg-queso text-tinta' : 'bg-hueso-oscuro text-tinta'}`}>
                  {t.badge}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* TAB: MIS PEDIDOS */}
      {tab === 'pedidos' && (
        <section aria-labelledby="tab-pedidos" className="rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta">
          <h2 id="tab-pedidos" className="mb-5 text-2xl">Mis pedidos</h2>
          {orders.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-xl bg-hueso p-6">
              <p className="font-semibold">Todavía no tienes pedidos registrados</p>
              <p className="text-sm text-raton">Cuando compres desde tu cuenta, aquí verás el estado, la guía de Servientrega y tu comprobante.</p>
              <Link href="/catalogo" className={buttonClasses({ variant: 'secundario' })}>
                Explorar catálogo
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-hueso-oscuro">
              {orders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold tabular-nums">{o.orderNumber}</span>
                      <Badge tone={o.status === 'cancelado' ? 'agotado' : o.status === 'entregado' || o.status === 'pagado' ? 'nuevo' : 'neutro'}>
                        {ORDER_STATUS_LABEL[o.status] ?? o.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-raton">
                      {formatDateEC(o.createdAt)} · {o.itemCount} {o.itemCount === 1 ? 'producto' : 'productos'} · {PAYMENT_LABELS[o.paymentMethod] ?? o.paymentMethod}
                    </p>
                    {o.trackingNumber && (
                      <ServientregaTracking trackingNumber={o.trackingNumber} compact />
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-bold tabular-nums">{formatUSD(o.total)}</span>
                    {o.accessToken && (
                      <Link
                        href={`/pedido/${o.orderNumber}?t=${o.accessToken}`}
                        className={buttonClasses({ variant: 'fantasma', size: 'md' })}
                      >
                        Ver pedido
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* TAB: DIRECCIONES */}
      {tab === 'direcciones' && (
        <section aria-labelledby="tab-direcciones" className="flex flex-col gap-6">
          <div className="rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="tab-direcciones" className="text-2xl">Direcciones guardadas</h2>
                <p className="text-sm text-raton">Se autocompletan al finalizar tu compra para pedir en segundos.</p>
              </div>
              {!showAddressForm && (
                <Button type="button" variant="secundario" onClick={openNewAddress}>
                  <Plus className="size-4" /> Nueva dirección
                </Button>
              )}
            </div>

            {customer.savedAddresses.length > 0 && (
              <ul className="grid gap-4 md:grid-cols-2">
                {customer.savedAddresses.map((a) => (
                  <li
                    key={a.id}
                    className={`flex flex-col justify-between gap-4 rounded-xl border-2 p-4 ${
                      a.isDefault ? 'border-tinta bg-hueso/60' : 'border-hueso-oscuro bg-blanco'
                    }`}
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold">{a.label}</span>
                        {a.isDefault && <Badge tone="nuevo">Principal</Badge>}
                      </div>
                      <p className="text-sm font-semibold">{a.recipientName} · {a.phone}</p>
                      <p className="text-sm text-raton">{a.address}</p>
                      <p className="text-xs text-raton">
                        {a.city}, {a.province}
                        {a.reference ? ` · Ref: ${a.reference}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 border-t border-hueso-oscuro pt-3">
                      {!a.isDefault && (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleSetDefault(a.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-hueso-oscuro px-3 py-1.5 text-xs font-semibold hover:bg-queso"
                        >
                          <Star className="size-3.5" /> Hacer principal
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => openEditAddress(a)}
                        className="inline-flex items-center gap-1 rounded-full bg-hueso-oscuro px-3 py-1.5 text-xs font-semibold hover:bg-tinta hover:text-hueso"
                      >
                        <Pencil className="size-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => handleDeleteAddress(a.id)}
                        className="ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-raton hover:bg-oferta/10 hover:text-oferta"
                      >
                        <Trash2 className="size-3.5" /> Eliminar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {showAddressForm && (
            <form onSubmit={handleSaveAddress} noValidate className="rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h3 className="text-xl">{editingAddress ? `Editar "${editingAddress.label}"` : 'Agregar dirección'}</h3>
                {customer.savedAddresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddressForm(false)
                      setEditingAddress(null)
                    }}
                    className="text-sm font-semibold text-raton hover:text-tinta"
                  >
                    Cancelar
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold">Nombre de la dirección</span>
                  <input value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} placeholder="Casa, Trabajo, Oficina…" className={inputClass} aria-invalid={!!addrErrors.label} />
                  {addrErrors.label && <span className="text-sm font-semibold text-oferta">{addrErrors.label}</span>}
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold">Quién recibe</span>
                  <input value={addrRecipient} onChange={(e) => setAddrRecipient(e.target.value)} className={inputClass} aria-invalid={!!addrErrors.recipientName} />
                  {addrErrors.recipientName && <span className="text-sm font-semibold text-oferta">{addrErrors.recipientName}</span>}
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold">Celular de contacto</span>
                  <input value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} type="tel" placeholder="0991234567" className={inputClass} aria-invalid={!!addrErrors.phone} />
                  {addrErrors.phone && <span className="text-sm font-semibold text-oferta">{addrErrors.phone}</span>}
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold">Provincia</span>
                  <select value={addrProvince} onChange={(e) => setAddrProvince(e.target.value)} className={inputClass} aria-invalid={!!addrErrors.province}>
                    <option value="">Elige tu provincia</option>
                    {provinces.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                  {addrErrors.province && <span className="text-sm font-semibold text-oferta">{addrErrors.province}</span>}
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold">Ciudad</span>
                  <input value={addrCity} onChange={(e) => setAddrCity(e.target.value)} placeholder="Ambato, Quito, Guayaquil…" className={inputClass} aria-invalid={!!addrErrors.city} />
                  {addrErrors.city && <span className="text-sm font-semibold text-oferta">{addrErrors.city}</span>}
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold">Referencia (opcional)</span>
                  <input value={addrRef} onChange={(e) => setAddrRef(e.target.value)} placeholder="Casa esquinera, frente al parque…" className={inputClass} />
                </label>

                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="text-sm font-semibold">Dirección completa</span>
                  <textarea
                    value={addrLine}
                    onChange={(e) => setAddrLine(e.target.value)}
                    rows={2}
                    placeholder="Calle principal, intersección y número de casa"
                    className="w-full rounded-xl border-2 border-hueso-oscuro bg-blanco p-4 outline-none transition focus:border-tinta aria-[invalid=true]:border-oferta"
                    aria-invalid={!!addrErrors.address}
                  />
                  {addrErrors.address && <span className="text-sm font-semibold text-oferta">{addrErrors.address}</span>}
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={addrDefault}
                    onChange={(e) => setAddrDefault(e.target.checked)}
                    className="size-4 accent-[var(--color-tinta)]"
                  />
                  <span className="text-sm font-semibold">Usar como mi dirección principal</span>
                </label>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Button type="submit" disabled={pending}>
                  {pending ? <Loader2 className="size-4 animate-spin" /> : null}
                  {editingAddress ? 'Guardar cambios' : 'Guardar dirección'}
                </Button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* TAB: PREFERENCIAS DE PAGO Y ENTREGA */}
      {tab === 'preferencias' && (
        <form onSubmit={handleSavePreferences} className="flex flex-col gap-6 rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta">
          <div>
            <h2 className="text-2xl">Preferencias de compra</h2>
            <p className="text-sm text-raton">Dejaremos estas opciones seleccionadas automáticamente cuando vayas a finalizar tu compra.</p>
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-semibold">Forma de entrega preferida</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                { value: 'servientrega', label: 'Envío por Servientrega', hint: 'A tu dirección guardada, en todo el Ecuador.', icon: Truck },
                { value: 'retiro', label: 'Retiro en la tienda', hint: 'Gratis, en nuestra tienda de Quero.', icon: Store },
              ] as const).map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={prefDelivery === o.value}
                  onClick={() => {
                    setPrefDelivery(o.value)
                    if (o.value === 'retiro' && prefPayment === 'contra-entrega') setPrefPayment('local')
                    if (o.value === 'servientrega' && prefPayment === 'local') setPrefPayment('deuna')
                  }}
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
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-semibold">Método de pago preferido</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {PAYMENTS.filter((p) => !(prefDelivery === 'retiro' && p.value === 'contra-entrega') && !(prefDelivery === 'servientrega' && p.value === 'local')).map((p) => {
                const unavailable = Boolean(p.card && !cardEnabled)
                return (
                  <button
                    key={p.value}
                    type="button"
                    role="radio"
                    disabled={unavailable}
                    aria-checked={prefPayment === p.value}
                    onClick={() => !unavailable && setPrefPayment(p.value)}
                    className="flex gap-3 rounded-xl border-2 border-hueso-oscuro p-4 text-left transition aria-checked:border-tinta aria-checked:bg-hueso disabled:cursor-not-allowed disabled:opacity-65"
                  >
                    <p.icon className="mt-0.5 size-5 shrink-0" />
                    <span>
                      <b className="flex flex-wrap items-center gap-2">
                        {p.label}
                        {p.card && cardEnabled && (
                          <span className="rounded-full bg-hueso-oscuro px-2 py-0.5 text-[11px] font-bold text-tinta">PayPhone</span>
                        )}
                        {unavailable && (
                          <span className="rounded-full bg-hueso-oscuro px-2 py-0.5 text-[11px] font-semibold text-raton">Requiere token</span>
                        )}
                      </b>
                      <span className="text-sm text-raton">
                        {unavailable ? 'Integración lista con PayPhone · pendiente de credenciales.' : p.hint}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : null}
              Guardar preferencias
            </Button>
          </div>
        </form>
      )}

      {/* TAB: DATOS Y SEGURIDAD */}
      {tab === 'datos' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleSaveProfile} noValidate className="flex flex-col gap-4 rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta">
            <h2 className="flex items-center gap-2 text-2xl"><User className="size-5" /> Mis datos</h2>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Nombre y apellido</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} aria-invalid={!!profileErrors.name} />
              {profileErrors.name && <span className="text-sm font-semibold text-oferta">{profileErrors.name}</span>}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Correo electrónico</span>
              <input value={customer.email} disabled className={`${inputClass} cursor-not-allowed bg-hueso text-raton`} />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Celular (WhatsApp)</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" className={inputClass} aria-invalid={!!profileErrors.phone} />
              {profileErrors.phone && <span className="text-sm font-semibold text-oferta">{profileErrors.phone}</span>}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Cédula o RUC (opcional)</span>
              <input value={idNumber} onChange={(e) => setIdNumber(e.target.value)} inputMode="numeric" className={inputClass} aria-invalid={!!profileErrors.idNumber} />
              {profileErrors.idNumber && <span className="text-sm font-semibold text-oferta">{profileErrors.idNumber}</span>}
            </label>

            <div className="pt-2">
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : null}
                Guardar datos
              </Button>
            </div>
          </form>

          <form onSubmit={handleChangePassword} noValidate className="flex flex-col gap-4 rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta">
            <h2 className="flex items-center gap-2 text-2xl"><KeyRound className="size-5" /> Contraseña</h2>
            <p className="text-sm text-raton">Usa una contraseña de al menos 8 caracteres.</p>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Contraseña actual</span>
              <input
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className={inputClass}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Nueva contraseña</span>
              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                className={inputClass}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Repite la nueva contraseña</span>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                className={inputClass}
              />
            </label>

            <div className="pt-2">
              <Button type="submit" variant="secundario" disabled={pending}>
                <ShieldCheck className="size-4" /> Actualizar contraseña
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
