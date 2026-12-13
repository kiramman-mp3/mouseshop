import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { sanitizeNextPath } from '@/lib/customerAuth'
import { getCurrentCustomer } from '@/lib/store/customerSession'

import { LoginForm } from './LoginForm'

export const metadata: Metadata = { title: 'Iniciar sesión', robots: { index: false } }

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ siguiente?: string }> }) {
  const nextPath = sanitizeNextPath((await searchParams).siguiente, '/cuenta')
  const customer = await getCurrentCustomer()
  if (customer) redirect(nextPath)

  return (
    <div className="mx-auto max-w-md px-4 pb-20 pt-12 sm:px-6">
      <div className="mb-6">
        <h1 className="text-4xl sm:text-5xl">Iniciar sesión</h1>
        <p className="mt-2 text-raton">Accede a tus direcciones guardadas, método de pago preferido e historial de pedidos.</p>
      </div>
      <LoginForm nextPath={nextPath} />
    </div>
  )
}
