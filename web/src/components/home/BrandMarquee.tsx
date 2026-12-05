import Link from 'next/link'

/** Cinta de marcas que se desplaza sola; se detiene al pasar el mouse o con "reducir movimiento". */
export function BrandMarquee({ brands }: { brands: { name: string; slug: string }[] }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-12 pr-12" aria-hidden={hidden || undefined}>
      {brands.map((b) => (
        <li key={b.slug}>
          <Link
            href={`/catalogo?marca=${b.slug}`}
            tabIndex={hidden ? -1 : undefined}
            className="font-display text-4xl whitespace-nowrap text-tinta/80 transition-colors hover:text-oferta sm:text-5xl"
          >
            {b.name}
          </Link>
        </li>
      ))}
    </ul>
  )
  return (
    <section aria-label="Marcas" className="group overflow-hidden border-y-2 border-tinta bg-queso py-6">
      <div className="flex w-max animate-[marquee_45s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </div>
    </section>
  )
}
