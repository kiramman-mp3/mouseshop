'use client'

import { Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useActionState } from 'react'

import { Button } from '@/components/ui/Button'

import { registerAction, type AccountFormState } from '../actions'

const inputClass =
  'h-12 w-full rounded-xl border-2 border-hueso-oscuro bg-blanco px-4 outline-none transition focus:border-tinta aria-[invalid=true]:border-oferta'

export function RegisterForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, pending] = useActionState<AccountFormState, FormData>(registerAction, null)
  const e = state?.fieldErrors ?? {}

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5 rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta sm:p-8">
      <input type="hidden" name="next" value={nextPath} />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px" />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 sm:col-span-2">
          <span className="text-sm font-semibold">Nombre y apellido</span>
          <input name="name" autoComplete="name" required className={inputClass} aria-invalid={!!e.name} />
          {e.name && <span className="text-sm font-semibold text-oferta">{e.name}</span>}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Correo electrónico</span>
          <input name="email" type="email" autoComplete="email" required placeholder="tu@correo.com" className={inputClass} aria-invalid={!!e.email} />
          {e.email && <span className="text-sm font-semibold text-oferta">{e.email}</span>}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Celular (WhatsApp)</span>
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="0991234567" className={inputClass} aria-invalid={!!e.phone} />
          {e.phone && <span className="text-sm font-semibold text-oferta">{e.phone}</span>}
        </label>

        <label className="flex flex-col gap-1.5 sm:col-span-2">
          <span className="text-sm font-semibold">Cédula o RUC (opcional)</span>
          <input name="idNumber" inputMode="numeric" className={inputClass} aria-invalid={!!e.idNumber} />
          {e.idNumber ? (
            <span className="text-sm font-semibold text-oferta">{e.idNumber}</span>
          ) : (
            <span className="text-xs text-raton">Solo si deseas dejarlo listo para tus facturas.</span>
          )}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Contraseña</span>
          <input name="password" type="password" autoComplete="new-password" required minLength={8} className={inputClass} aria-invalid={!!e.password} />
          {e.password ? (
            <span className="text-sm font-semibold text-oferta">{e.password}</span>
          ) : (
            <span className="text-xs text-raton">Mínimo 8 caracteres.</span>
          )}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Repite la contraseña</span>
          <input name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} className={inputClass} aria-invalid={!!e.confirmPassword} />
          {e.confirmPassword && <span className="text-sm font-semibold text-oferta">{e.confirmPassword}</span>}
        </label>
      </div>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-oferta/10 px-4 py-3 text-sm font-semibold text-oferta">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Creando cuenta…
          </>
        ) : (
          'Crear cuenta'
        )}
      </Button>

      <p className="text-xs text-raton">
        Te enviaremos un correo para confirmar tu dirección y activar los avisos de tus pedidos.
      </p>

      <p className="text-center text-sm text-raton">
        ¿Ya tienes cuenta?{' '}
        <Link
          href={nextPath !== '/cuenta' ? `/cuenta/entrar?siguiente=${encodeURIComponent(nextPath)}` : '/cuenta/entrar'}
          className="font-semibold text-tinta underline decoration-queso decoration-4 underline-offset-4 hover:decoration-tinta"
        >
          Iniciar sesión
        </Link>
      </p>
    </form>
  )
}
