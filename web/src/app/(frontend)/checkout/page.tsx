import type { Metadata } from 'next'

import { deunaEnabled } from '@/lib/deuna'
import { PROVINCIAS } from '@/lib/ecuador'
import { payphoneEnabled } from '@/lib/payphone'
import { getCurrentCustomer } from '@/lib/store/customerSession'
import { getSettings } from '@/lib/store/queries'

import { CheckoutForm } from './CheckoutForm'

export const metadata: Metadata = { title: 'Finalizar compra', robots: { index: false } }

export default async function CheckoutPage() {
  const [settings, customer] = await Promise.all([getSettings(), getCurrentCustomer()])
  const shippingZones = (settings.shippingZones ?? []).map((z) => ({
    name: z.name,
    price: z.price,
    days: z.days ?? null,
    provinces: z.provinces ?? [],
  }))
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
      <h1 className="mb-2 text-4xl sm:text-5xl">Finalizar compra</h1>
      <p className="mb-8 text-raton">
        {customer
          ? 'Tus datos, direcciones y método preferido están listos. También te enviaremos la confirmación por correo.'
          : 'Compra como invitado o entra a tu cuenta para usar tus direcciones y pagos guardados.'}
      </p>
      <CheckoutForm
        provinces={[...PROVINCIAS]}
        shippingZones={shippingZones}
        freeShippingFrom={settings.freeShippingFrom ?? null}
        storeAddress={settings.address ?? ''}
        cardEnabled={payphoneEnabled()}
        deunaApiEnabled={deunaEnabled()}
        customer={customer}
      />
    </div>
  )
}
