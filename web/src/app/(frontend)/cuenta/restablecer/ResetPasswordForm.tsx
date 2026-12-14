'use client'

import { Loader2 } from 'lucide-react'
import { useActionState } from 'react'

import { Button } from '@/components/ui/Button'

import { resetPasswordAction, type AccountFormState } from '../actions'

const inputClass =
  'h-12 w-full rounded-xl border-2 border-hueso-oscuro bg-blanco px-4 outline-none transition focus:border-tinta aria-[invalid=true]:border-oferta'

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<AccountFormState, FormData>(resetPasswordAction, null)

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5 rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta sm:p-8">
      <input type="hidden" name="token" value={token} />

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Nueva contraseña</span>
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className={inputClass}
          aria-invalid={!!state?.fieldErrors?.password}
        />
        <span className="text-xs text-raton">Mínimo 8 caracteres.</span>
        {state?.fieldErrors?.password && <span className="text-sm font-semibold text-oferta">{state.fieldErrors.password}</span>}
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Repetir nueva contraseña</span>
        <input
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className={inputClass}
          aria-invalid={!!state?.fieldErrors?.confirmPassword}
        />
        {state?.fieldErrors?.confirmPassword && (
          <span className="text-sm font-semibold text-oferta">{state.fieldErrors.confirmPassword}</span>
        )}
      </label>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-oferta/10 px-4 py-3 text-sm font-semibold text-oferta">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Guardando contraseña…
          </>
        ) : (
          'Guardar nueva contraseña'
        )}
      </Button>
    </form>
  )
}
