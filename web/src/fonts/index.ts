import localFont from 'next/font/local'
import { Inter } from 'next/font/google'

/** Alfa Slab One (OFL): logo y títulos. Archivo local, igual al de brand/fonts. */
export const alfa = localFont({
  src: './AlfaSlabOne-Regular.ttf',
  variable: '--font-alfa',
  display: 'swap',
  weight: '400',
})

/** Inter: texto e interfaz. */
export const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})
