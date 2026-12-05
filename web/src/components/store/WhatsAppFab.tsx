import { MessageCircle } from 'lucide-react'

import { getSettings } from '@/lib/store/queries'
import { whatsappLink } from '@/lib/whatsapp'

/** Botón flotante de WhatsApp, siempre a mano (sobre todo en el celular). */
export async function WhatsAppFab() {
  const settings = await getSettings()
  return (
    <a
      href={whatsappLink(settings.whatsapp || '0996440430', 'Hola Mouse Shop, tengo una pregunta')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
      className="fixed bottom-5 right-5 z-30 grid size-14 place-items-center rounded-full bg-[#25D366] text-tinta shadow-lg transition hover:scale-105"
    >
      <MessageCircle className="size-6" />
    </a>
  )
}
