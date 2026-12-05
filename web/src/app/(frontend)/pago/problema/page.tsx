import type { Metadata } from 'next'
import Link from 'next/link'

import { buttonClasses } from '@/components/ui/Button'
import { getSettings } from '@/lib/store/queries'
import { whatsappLink } from '@/lib/whatsapp'

export const metadata: Metadata = { title: 'No pudimos ubicar tu pago', robots: { index: false } }

export default async function PagoProblemaPage() {
  const settings = await getSettings()
  const phone = settings.whatsapp || '0996440430'
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5 px-4 py-20 text-center sm:px-6">
      <h1 className="text-4xl">No pudimos ubicar tu pago</h1>
      <p className="text-lg text-raton">
        Si PayPhone te mostró el pago como aprobado, no te preocupes: escríbenos con el número de pedido y lo revisamos de inmediato.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <a href={whatsappLink(phone, 'Hola Mouse Shop, pagué con tarjeta y no vi la confirmación de mi pedido.')} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: 'whatsapp' })}>
          Escribir por WhatsApp
        </a>
        <Link href="/catalogo" className={buttonClasses({ variant: 'secundario' })}>
          Seguir viendo productos
        </Link>
      </div>
    </div>
  )
}
