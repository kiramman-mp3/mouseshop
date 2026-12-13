import { AlertCircle, CheckCircle2 } from 'lucide-react'
import type { Metadata } from 'next'

import { ButtonLink } from '@/components/ui'
import { verifyCustomerEmailToken } from '@/lib/store/customerAccount'
import { getPayloadClient } from '@/lib/store/payload'

export const metadata: Metadata = { title: 'Confirmar correo', robots: { index: false } }

export default async function VerificarCorreoPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  const payload = await getPayloadClient()
  const result = token
    ? await verifyCustomerEmailToken(payload, token)
    : ({ ok: false, error: 'Falta el enlace de confirmación.' } as const)

  return (
    <div className="mx-auto max-w-lg px-4 pb-20 pt-16 sm:px-6">
      <div className="flex flex-col items-start gap-5 rounded-tarjeta bg-blanco p-8 ring-1 ring-tinta/8 shadow-tarjeta">
        {result.ok ? (
          <>
            <span className="grid size-14 place-items-center rounded-full bg-queso text-tinta">
              <CheckCircle2 className="size-7" />
            </span>
            <h1 className="text-3xl sm:text-4xl">¡Correo confirmado!</h1>
            <p className="text-raton">
              Listo, <b className="text-tinta">{result.customer.name}</b>. Confirmamos <b className="text-tinta">{result.customer.email}</b>{' '}
              y te enviamos un correo de bienvenida. Ya recibirás confirmaciones y guías de envío en tu bandeja.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <ButtonLink href="/cuenta" size="lg">Ir a mi cuenta</ButtonLink>
              <ButtonLink href="/catalogo" size="lg" variant="secundario">Seguir comprando</ButtonLink>
            </div>
          </>
        ) : (
          <>
            <span className="grid size-14 place-items-center rounded-full bg-oferta/15 text-oferta">
              <AlertCircle className="size-7" />
            </span>
            <h1 className="text-3xl sm:text-4xl">No pudimos confirmar el correo</h1>
            <p className="text-raton">{result.error}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <ButtonLink href="/cuenta" size="lg">Ir a mi cuenta</ButtonLink>
              <ButtonLink href="/cuenta/entrar" size="lg" variant="secundario">Iniciar sesión</ButtonLink>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
