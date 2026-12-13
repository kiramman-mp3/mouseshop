import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { sanitizeNextPath } from '@/lib/customerAuth'
import { getCurrentCustomer } from '@/lib/store/customerSession'

import { RegisterForm } from './RegisterForm'

export const metadata: Metadata = { title: 'Crear cuenta', robots: { index: false } }

export default async function CrearCuentaPage({ searchParams }: { searchParams: Promise<{ siguiente?: string }> }) {
  const nextPath = sanitizeNextPath((await searchParams).siguiente, '/cuenta')
  const customer = await getCurrentCustomer()
  if (customer) redirect(nextPath)

  return (
    <div className="mx-auto max-w-xl px-4 pb-20 pt-12 sm:px-6">
      <div className="mb-6">
        <h1 className="text-4xl sm:text-5xl">Crear cuenta</h1>
        <p className="mt-2 text-raton">
          Guarda tus direcciones, tu forma de pago preferida y sigue tus pedidos con confirmaciones por correo.
        </p>
      </div>
      <RegisterForm nextPath={nextPath} />
    </div>
  )
}
