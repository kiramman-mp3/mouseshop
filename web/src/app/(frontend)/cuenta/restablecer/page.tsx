import { AlertCircle } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { buttonClasses } from '@/components/ui/Button'
import { validatePasswordResetToken } from '@/lib/store/customerAccount'
import { getPayloadClient } from '@/lib/store/payload'

import { ResetPasswordForm } from './ResetPasswordForm'

export const metadata: Metadata = { title: 'Restablecer contraseña', robots: { index: false } }

export default async function RestablecerPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token?.trim() ?? ''
  const payload = await getPayloadClient()
  const check = token ? await validatePasswordResetToken(payload, token) : { valid: false as const, error: 'Falta el enlace de recuperación.' }

  return (
    <div className="mx-auto max-w-md px-4 pb-20 pt-12 sm:px-6">
      <div className="mb-6">
        <h1 className="text-4xl sm:text-5xl">Nueva contraseña</h1>
        {check.valid && (
          <p className="mt-2 text-raton">
            Elige una nueva contraseña para <b className="text-tinta">{check.email}</b>.
          </p>
        )}
      </div>

      {check.valid ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="flex flex-col gap-5 rounded-tarjeta bg-blanco p-6 ring-1 ring-tinta/8 shadow-tarjeta sm:p-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-6 shrink-0 text-oferta" />
            <div>
              <h2 className="text-2xl">Enlace no válido o vencido</h2>
              <p className="mt-1.5 text-sm text-raton">{check.error}</p>
            </div>
          </div>
          <Link href="/cuenta/recuperar" className={buttonClasses({ variant: 'primario', size: 'lg', className: 'w-full' })}>
            Solicitar un nuevo enlace
          </Link>
          <Link href="/cuenta/entrar" className={buttonClasses({ variant: 'fantasma', size: 'md', className: 'w-full' })}>
            Volver a iniciar sesión
          </Link>
        </div>
      )}
    </div>
  )
}
