import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { getCurrentCustomer } from '@/lib/store/customerSession'

import { RecoverForm } from './RecoverForm'

export const metadata: Metadata = { title: 'Recuperar contraseña', robots: { index: false } }

export default async function RecuperarPage() {
  const customer = await getCurrentCustomer()
  if (customer) redirect('/cuenta')

  return (
    <div className="mx-auto max-w-md px-4 pb-20 pt-12 sm:px-6">
      <div className="mb-6">
        <h1 className="text-4xl sm:text-5xl">Recuperar contraseña</h1>
        <p className="mt-2 text-raton">
          Escribe el correo con el que creaste tu cuenta y te enviaremos un enlace para elegir una contraseña nueva.
        </p>
      </div>
      <RecoverForm />
    </div>
  )
}
