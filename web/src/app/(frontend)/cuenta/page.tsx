import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { PROVINCIAS } from '@/lib/ecuador'
import { payphoneEnabled } from '@/lib/payphone'
import { getCustomerOrders } from '@/lib/store/customerAccount'
import { getCurrentCustomer } from '@/lib/store/customerSession'
import { getPayloadClient } from '@/lib/store/payload'

import { AccountPortal } from './AccountPortal'

export const metadata: Metadata = { title: 'Mi cuenta', robots: { index: false } }

export default async function CuentaPage({ searchParams }: { searchParams: Promise<{ bienvenida?: string; clave?: string }> }) {
  const customer = await getCurrentCustomer()
  if (!customer) redirect('/cuenta/entrar')

  const payload = await getPayloadClient()
  const [orders, sp] = await Promise.all([getCustomerOrders(payload, customer.id), searchParams])

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6">
      {sp.clave === 'actualizada' && (
        <p role="status" className="mb-6 rounded-xl bg-queso px-5 py-3.5 text-sm font-semibold text-tinta">
          Tu contraseña se actualizó correctamente y ya iniciaste sesión.
        </p>
      )}
      <AccountPortal
        initialCustomer={customer}
        orders={orders}
        provinces={[...PROVINCIAS]}
        cardEnabled={payphoneEnabled()}
        justRegistered={sp.bienvenida === '1'}
      />
    </div>
  )
}
