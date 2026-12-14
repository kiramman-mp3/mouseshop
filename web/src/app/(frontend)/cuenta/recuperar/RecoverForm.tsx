'use client'

import { CheckCircle2, Loader2, Mail } from 'lucide-react'
import Link from 'next/link'
import { useActionState } from 'react'

import { Button, buttonClasses } from '@/components/ui/Button'

import { requestPasswordResetAction, type AccountFormState } from '../actions'

const inputClass =
  'h-12 w-full rounded-xl border-2 border-hueso-oscuro bg-blanco px-4 outline-none transition focus:border-tinta aria-[invalid=true]:border-oferta'

export function RecoverForm() {
  const [state, formAction, pending] = useActionState<AccountFormState, FormData>(requestPasswordResetAction, null)

  if (state?.ok) {
    return (
      <div className="flex flex-col gap-5 rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta sm:p-8">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-queso text-tinta">
            <CheckCircle2 className="size-5" />
          </span>
          <div>
            <h2 className="text-2xl">Revisa tu correo</h2>
            <p className="mt-1.5 text-sm text-raton">{state.message}</p>
          </div>
        </div>

        {state.devResetUrl && (
          <div className="flex flex-col gap-3 rounded-xl bg-hueso p-4">
            <p className="flex items-center gap-2 text-xs font-semibold text-tinta">
              <Mail className="size-4 shrink-0" />
              Modo demostración (sin servidor SMTP configurado):
            </p>
            <Link href={state.devResetUrl} className={buttonClasses({ variant: 'primario', size: 'md', className: 'w-full' })}>
              Restablecer contraseña ahora
            </Link>
          </div>
        )}

        <Link href="/cuenta/entrar" className={buttonClasses({ variant: 'fantasma', size: 'md', className: 'w-full' })}>
          Volver a iniciar sesión
        </Link>
      </div>
    )
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5 rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta sm:p-8">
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

      {state?.error && (
        <p role="alert" className="rounded-xl bg-oferta/10 px-4 py-3 text-sm font-semibold text-oferta">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Enviando enlace…
          </>
        ) : (
          'Enviar enlace de recuperación'
        )}
      </Button>

      <p className="text-center text-sm text-raton">
        ¿La recordaste?{' '}
        <Link
          href="/cuenta/entrar"
          className="font-semibold text-tinta underline decoration-queso decoration-4 underline-offset-4 hover:decoration-tinta"
        >
          Volver a iniciar sesión
        </Link>
      </p>
    </form>
  )
}
