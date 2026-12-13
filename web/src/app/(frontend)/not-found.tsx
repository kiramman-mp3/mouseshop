import Image from 'next/image'

import { ButtonLink } from '@/components/ui'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-24 text-center sm:px-6">
      <Image src="/brand/mouseshop-sello.svg" alt="" width={160} height={160} unoptimized />
      <h1 className="text-4xl sm:text-6xl">No encontramos esta página</h1>
      <p className="max-w-lg text-lg text-raton">
        Puede que el producto ya se haya vendido o que el enlace esté incompleto. Busca en el catálogo o pregúntanos por WhatsApp.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href="/catalogo" size="lg">Ver el catálogo</ButtonLink>
        <ButtonLink href="/" size="lg" variant="secundario">Ir al inicio</ButtonLink>
      </div>
    </div>
  )
}
