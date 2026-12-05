/** Formas de carga con el brillo del sistema (utilidad esqueleto). Se anuncian una sola vez a los lectores de pantalla. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`esqueleto ${className}`} />
}

/** Rejilla de tarjetas de producto mientras llega el catálogo. Misma forma que ProductCard para que nada salte. */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="overflow-hidden rounded-tarjeta bg-blanco shadow-tarjeta">
          <Skeleton className="aspect-square" />
          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-4 w-3/4 rounded-full" />
            <Skeleton className="h-4 w-1/3 rounded-full" />
          </div>
        </li>
      ))}
    </ul>
  )
}
