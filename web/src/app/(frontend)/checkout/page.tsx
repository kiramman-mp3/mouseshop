import type { Metadata } from 'next'

import { deunaEnabled } from '@/lib/deuna'
import { PROVINCIAS } from '@/lib/ecuador'
import { payphoneEnabled } from '@/lib/payphone'
import { getSettings } from '@/lib/store/queries'

import { CheckoutForm } from './CheckoutForm'

export const metadata: Metadata = { title: 'Finalizar compra', robots: { index: false } }

export default async function CheckoutPage() {
  const settings = await getSettings()
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
      <h1 className="mb-2 text-4xl sm:text-5xl">Finalizar compra</h1>
      <p className="mb-8 text-raton">Sin crear cuenta. Te confirmamos el pedido por WhatsApp.</p>
      <CheckoutForm provinces={[...PROVINCIAS]} freeShippingFrom={settings.freeShippingFrom ?? null} storeAddress={settings.address ?? ''} cardEnabled={payphoneEnabled()} deunaApiEnabled={deunaEnabled()} />
    </div>
  )
}
