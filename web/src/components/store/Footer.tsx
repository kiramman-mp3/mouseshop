import { Clock, MapPin, Truck } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { getCategoryTree, getSettings } from '@/lib/store/queries'
import { whatsappLink } from '@/lib/whatsapp'

export async function Footer() {
  const [settings, tree] = await Promise.all([getSettings(), getCategoryTree()])
  const phone = settings.whatsapp || '0996440430'
  const social = [
    { name: 'Facebook', href: settings.social?.facebook },
    { name: 'TikTok', href: settings.social?.tiktok },
    { name: 'Instagram', href: settings.social?.instagram },
  ].filter((s) => s.href)

  return (
    <footer className="bg-tinta text-hueso">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_1fr_1fr] lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-5">
          <Image src="/brand/mouseshop-sello-negativo-fondo.svg" alt="Mouse Shop" width={120} height={120} unoptimized className="rounded-full" />
          <p className="max-w-xs text-hueso/70">Ropa, calzado, accesorios y tecnología originales, en Quero y con envío a todo el Ecuador.</p>
          <a href={whatsappLink(phone, 'Hola Mouse Shop')} target="_blank" rel="noopener noreferrer" className="w-fit rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-tinta hover:brightness-95">
            WhatsApp {phone.replace(/\s*\(.*\)/, '')}
          </a>
        </div>

        <div>
          <h2 className="mb-4 font-sans text-sm font-semibold text-hueso/60">Comprar</h2>
          <ul className="flex flex-col gap-2.5">
            <li>
              <Link href="/bajo-pedido" className="font-semibold text-queso hover:underline">
                Productos bajo pedido
              </Link>
            </li>
            {tree.map((c) => (
              <li key={c.id}>
                <Link href={`/catalogo/${c.slug}`} className="hover:text-queso">{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-4 font-sans text-sm font-semibold text-hueso/60">Ayuda</h2>
          <ul className="flex flex-col gap-2.5">
            <li><Link href="/cuenta" className="hover:text-queso">Mi cuenta y pedidos</Link></li>
            <li><Link href="/miami" className="hover:text-queso">Pedidos desde Miami</Link></li>
            <li><Link href="/miami/seguimiento" className="hover:text-queso">Seguir mi pedido de Miami</Link></li>
            <li><Link href="/envios" className="hover:text-queso">Envíos y pagos</Link></li>
            <li><Link href="/tienda" className="hover:text-queso">Cómo llegar a la tienda</Link></li>
          </ul>
        </div>

        <div className="flex flex-col gap-4 text-sm text-hueso/80">
          <h2 className="font-sans text-sm font-semibold text-hueso/60">La tienda</h2>
          <p className="flex gap-3"><MapPin className="size-4 shrink-0 text-queso" />{settings.address}</p>
          {settings.hours && <p className="flex gap-3"><Clock className="size-4 shrink-0 text-queso" />{settings.hours}</p>}
          <p className="flex gap-3"><Truck className="size-4 shrink-0 text-queso" />Envíos a todo el país por Servientrega</p>
          {social.length > 0 && (
            <ul className="flex gap-3 pt-2">
              {social.map((s) => (
                <li key={s.name}>
                  <a href={s.href!} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-3 py-1.5 hover:border-queso hover:text-queso">
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-hueso/50 sm:px-6">© {new Date().getFullYear()} Mouse Shop, Quero, Tungurahua.</p>
      </div>
    </footer>
  )
}
