'use client'

import { Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useActionState } from 'react'

import { Button } from '@/components/ui/Button'

import { loginAction, type AccountFormState } from '../actions'

const inputClass =
  'h-12 w-full rounded-xl border-2 border-hueso-oscuro bg-blanco px-4 outline-none transition focus:border-tinta aria-[invalid=true]:border-oferta'

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, pending] = useActionState<AccountFormState, FormData>(loginAction, null)

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5 rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta sm:p-8">
      <input type="hidden" name="next" value={nextPath} />

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Correo electrónico</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="tu@correo.com"
          className={inputClass}
          aria-invalid={!!state?.fieldErrors?.email}
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="flex items-center justify-between gap-2 text-sm font-semibold">
          <span>Contraseña</span>
          <Link
            href="/cuenta/recuperar"
            className="text-xs font-semibold text-raton underline decoration-queso decoration-2 underline-offset-4 hover:text-tinta"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
          aria-invalid={!!state?.fieldErrors?.password}
        />
      </label>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-oferta/10 px-4 py-3 text-sm font-semibold text-oferta">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Entrando…
          </>
        ) : (
          'Iniciar sesión'
        )}
      </Button>

      <p className="text-center text-sm text-raton">
        ¿Todavía no tienes cuenta?{' '}
        <Link
          href={nextPath !== '/cuenta' ? `/cuenta/crear?siguiente=${encodeURIComponent(nextPath)}` : '/cuenta/crear'}
          className="font-semibold text-tinta underline decoration-queso decoration-4 underline-offset-4 hover:decoration-tinta"
        >
          Crear cuenta
        </Link>
      </p>
    </form>
  )
}
