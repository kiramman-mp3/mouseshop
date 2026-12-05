'use client'

import { CheckCircle2, ImagePlus, Loader2 } from 'lucide-react'
import Link from 'next/link'
import React, { useActionState, useState } from 'react'

import { Button, buttonClasses } from '@/components/ui/Button'
import { shrinkInputFile } from '@/lib/image/shrink'

import { type MiamiFormState, requestMiami } from './actions'

const input =
  'h-12 w-full rounded-xl border-2 border-hueso-oscuro bg-blanco px-4 outline-none transition focus:border-tinta aria-[invalid=true]:border-oferta'

function Field({ label, error, hint, children, className = '' }: { label: string; error?: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-raton">{hint}</span>}
      {error && <span className="text-sm font-semibold text-oferta">{error}</span>}
    </label>
  )
}

export function MiamiForm() {
  const [state, action, pending] = useActionState<MiamiFormState, FormData>(requestMiami, null)
  const [photoName, setPhotoName] = useState('')
  const [preparing, setPreparing] = useState(false)

  if (state?.ok) {
    const href = `/miami/seguimiento?codigo=${state.trackingCode}&celular=${state.phone}`
    return (
      <div className="flex flex-col items-start gap-4 rounded-tarjeta bg-blanco p-8" role="status">
        <CheckCircle2 className="size-10 text-tinta" />
        <h2 className="text-3xl">Recibimos tu pedido</h2>
        <p className="text-raton">Te escribimos por WhatsApp con la cotización. Guarda tu código para ver cómo va:</p>
        <p className="rounded-xl bg-queso px-5 py-3 font-display text-3xl tracking-wide">{state.trackingCode}</p>
        <Link href={href} className={buttonClasses({ variant: 'secundario' })}>Ver el estado de mi pedido</Link>
      </div>
    )
  }

  const err = state && !state.ok ? state.fieldErrors ?? {} : {}
  const v = state && !state.ok ? state.values ?? {} : {}
  // La clave hace que los campos se rellenen con lo que el cliente ya había escrito si hubo un error.
  const formKey = state && !state.ok ? JSON.stringify(v) : 'nuevo'

  return (
    <form key={formKey} action={action} noValidate className="flex flex-col gap-8 rounded-tarjeta bg-blanco p-6 sm:p-8">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-4 font-display text-2xl">¿Qué quieres traer?</legend>
        <Field label="Enlace del producto" error={err.productUrl} hint="Cópialo desde la app o la página de la tienda." className="sm:col-span-2">
          <input name="productUrl" type="url" inputMode="url" defaultValue={v.productUrl} placeholder="https://www.amazon.com/…" className={input} aria-invalid={!!err.productUrl} />
        </Field>
        <Field label="Descripción" error={err.productDescription} hint="Modelo, marca o lo que nos ayude a encontrarlo." className="sm:col-span-2">
          <textarea name="productDescription" rows={3} required defaultValue={v.productDescription} className={`${input} h-auto py-3`} aria-invalid={!!err.productDescription} />
        </Field>
        <Field label="Tienda (opcional)">
          <input name="store" defaultValue={v.store} placeholder="Amazon, Nike, Shein…" className={input} />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Talla">
            <input name="size" defaultValue={v.size} className={input} />
          </Field>
          <Field label="Color">
            <input name="color" defaultValue={v.color} className={input} />
          </Field>
          <Field label="Cantidad" error={err.quantity}>
            <input name="quantity" type="number" min={1} max={20} defaultValue={v.quantity ?? '1'} className={input} aria-invalid={!!err.quantity} />
          </Field>
        </div>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-hueso-oscuro p-4 hover:border-tinta has-[:focus-visible]:border-tinta sm:col-span-2">
          <ImagePlus className="size-6 shrink-0" />
          <span className="text-sm">
            <b className="block">{photoName ? 'Foto lista' : 'Foto o captura (opcional)'}</b>
            <span className="text-raton">{photoName || 'Si no tienes el enlace, una captura nos sirve.'}</span>
          </span>
          <input type="file" name="photo" accept="image/*" className="sr-only" onChange={async (e) => {
              const input = e.currentTarget
              setPreparing(true)
              const file = await shrinkInputFile(input)
              setPhotoName(file?.name ?? '')
              setPreparing(false)
            }}
          />
        </label>
        {err.photo && <p className="text-sm font-semibold text-oferta sm:col-span-2">{err.photo}</p>}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-4 font-display text-2xl">¿A quién le escribimos?</legend>
        <Field label="Nombre y apellido" error={err.name}>
          <input name="name" autoComplete="name" defaultValue={v.name} className={input} aria-invalid={!!err.name} />
        </Field>
        <Field label="Celular (WhatsApp)" error={err.phone}>
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={v.phone} placeholder="0991234567" className={input} aria-invalid={!!err.phone} />
        </Field>
        <Field label="Ciudad (opcional)">
          <input name="city" autoComplete="address-level2" defaultValue={v.city} className={input} />
        </Field>
        <Field label="Correo (opcional)" error={err.email}>
          <input name="email" type="email" autoComplete="email" defaultValue={v.email} className={input} aria-invalid={!!err.email} />
        </Field>
        <Field label="Algo más que debamos saber (opcional)" className="sm:col-span-2">
          <textarea name="notes" rows={2} defaultValue={v.notes} className={`${input} h-auto py-3`} placeholder="Por ejemplo: lo necesito antes de Navidad" />
        </Field>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px" />
      </fieldset>

      {state && !state.ok && (
        <p role="alert" className="rounded-xl bg-oferta p-3 text-sm font-semibold text-tinta">{state.error}</p>
      )}
      <Button type="submit" size="lg" disabled={pending || preparing} className="self-start">
        {preparing ? (
          <>
            <Loader2 className="size-5 animate-spin" /> Preparando foto…
          </>
        ) : pending ? (
          <>
            <Loader2 className="size-5 animate-spin" /> Enviando…
          </>
        ) : (
          'Pedir cotización'
        )}
      </Button>
    </form>
  )
}
