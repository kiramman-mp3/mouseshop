import Image from 'next/image'

type Props = {
  variante?: 'principal' | 'negativo' | 'sello' | 'monograma'
  size?: number
  className?: string
  priority?: boolean
}

const files = {
  principal: '/brand/mouseshop-logo.svg',
  negativo: '/brand/mouseshop-logo-negativo.svg',
  sello: '/brand/mouseshop-sello.svg',
  monograma: '/brand/mouseshop-monograma.svg',
} as const

export function Logo({ variante = 'principal', size = 120, className, priority }: Props) {
  return (
    <Image
      src={files[variante]}
      alt="Mouse Shop"
      width={size}
      height={size}
      className={className}
      priority={priority}
      unoptimized
    />
  )
}
