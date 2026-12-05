import { ButtonLink, Logo } from '@/components/ui'

const WHATSAPP = 'https://wa.me/593996440430?text=' + encodeURIComponent('Hola Mouse Shop, quiero información de un producto')

export default function HomePage() {
  return (
    <div className="grid min-h-[80dvh] place-items-center bg-tinta px-6 py-16 text-hueso">
      <div className="flex max-w-xl flex-col items-center gap-8 text-center">
        <Logo variante="negativo" size={220} priority />
        <h1 className="text-4xl sm:text-5xl">
          Ropa, calzado <span className="text-queso">y tecnología</span>
        </h1>
        <p className="text-lg text-hueso/80">
          Estamos preparando nuestra tienda en línea. Mientras tanto, escríbenos por WhatsApp: enviamos a todo el
          Ecuador por Servientrega.
        </p>
        <ButtonLink href={WHATSAPP} variant="whatsapp" size="lg" target="_blank" rel="noopener noreferrer">
          Escríbenos por WhatsApp
        </ButtonLink>
        <p className="text-sm text-hueso/60">Av. Eloy Alfaro y Montalvo, a 50 m de la gasolinera Más Gas · Quero, Tungurahua</p>
      </div>
    </div>
  )
}
