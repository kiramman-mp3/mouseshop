import type { Metadata, Viewport } from 'next'
import React from 'react'

import { CartDrawer } from '@/components/store/CartDrawer'
import { Footer } from '@/components/store/Footer'
import { Header } from '@/components/store/Header'
import { SmoothScroll } from '@/components/store/SmoothScroll'
import { WhatsAppFab } from '@/components/store/WhatsAppFab'
import { alfa, inter } from '@/fonts'
import './styles.css'

// Stock y precios cambian a diario: las páginas se arman en cada visita.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'Mouse Shop — Ropa, calzado y tecnología en Quero',
    template: '%s · Mouse Shop',
  },
  description:
    'Ropa, calzado, accesorios y tecnología originales. Tienda en Quero, Tungurahua, con envíos a todo el Ecuador.',
  openGraph: { locale: 'es_EC', siteName: 'Mouse Shop', type: 'website' },
}

export const viewport: Viewport = {
  themeColor: '#121212',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-EC" className={`${alfa.variable} ${inter.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-queso focus:px-4 focus:py-2 focus:font-semibold">
          Saltar al contenido
        </a>
        <Header />
        <main id="contenido" className="flex-1">
          {children}
        </main>
        <Footer />
        <CartDrawer />
        <WhatsAppFab />
        <SmoothScroll />
      </body>
    </html>
  )
}
