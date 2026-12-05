import type { Metadata, Viewport } from 'next'
import React from 'react'

import { alfa, inter } from '@/fonts'
import './styles.css'

export const metadata: Metadata = {
  title: {
    default: 'Mouse Shop — Ropa, calzado y tecnología en Quero',
    template: '%s · Mouse Shop',
  },
  description:
    'Ropa, calzado, accesorios y tecnología originales. Tienda en Quero, Tungurahua, con envíos a todo el Ecuador.',
}

export const viewport: Viewport = {
  themeColor: '#121212',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-EC" className={`${alfa.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  )
}
