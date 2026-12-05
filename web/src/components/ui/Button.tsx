import Link from 'next/link'
import React from 'react'

type Variant = 'primario' | 'secundario' | 'whatsapp' | 'fantasma'
type Size = 'md' | 'lg' | 'xl'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-200 ease-salto active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50'

const variants: Record<Variant, string> = {
  primario: 'bg-queso text-tinta hover:bg-queso-oscuro hover:-translate-y-0.5',
  secundario: 'bg-tinta text-hueso hover:bg-black hover:-translate-y-0.5',
  whatsapp: 'bg-whatsapp text-tinta hover:brightness-95 hover:-translate-y-0.5',
  fantasma: 'border-2 border-tinta text-tinta hover:bg-tinta hover:text-hueso',
}

const sizes: Record<Size, string> = {
  // Con ícono al inicio o al final, ese lado lleva menos padding: el ícono tiene aire propio y así se ve centrado.
  md: 'h-11 px-5 text-sm has-[>svg:first-child]:ps-4 has-[>svg:last-child]:pe-4',
  lg: 'h-13 px-7 text-base has-[>svg:first-child]:ps-6 has-[>svg:last-child]:pe-6',
  // Solo para la acción principal de una pantalla.
  xl: 'h-15 px-9 text-lg has-[>svg:first-child]:ps-8 has-[>svg:last-child]:pe-8',
}

type Common = { variant?: Variant; size?: Size; className?: string; children: React.ReactNode }

export const buttonClasses = ({ variant = 'primario', size = 'md', className = '' }: Omit<Common, 'children'>) =>
  `${base} ${variants[variant]} ${sizes[size]} ${className}`.trim()

export function Button({
  variant,
  size,
  className,
  children,
  ...props
}: Common & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={buttonClasses({ variant, size, className })} {...props}>
      {children}
    </button>
  )
}

export function ButtonLink({
  variant,
  size,
  className,
  children,
  href,
  ...props
}: Common & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  return (
    <Link href={href} className={buttonClasses({ variant, size, className })} {...props}>
      {children}
    </Link>
  )
}
