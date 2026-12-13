export default function CatalogoLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6" aria-busy="true" aria-label="Cargando catálogo">
      <div className="mb-4 h-4 w-36 animate-pulse rounded-full bg-hueso-oscuro" />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          <div className="h-11 w-72 animate-pulse rounded-2xl bg-hueso-oscuro" />
          <div className="h-5 w-96 max-w-full animate-pulse rounded-full bg-hueso-oscuro" />
        </div>
      </div>

      {/* Skeleton de la barra superior de búsqueda */}
      <div className="h-16 w-full animate-pulse rounded-tarjeta bg-blanco ring-1 ring-tinta/8" />

      {/* Skeleton sidebar fija + grilla */}
      <div className="mt-6 lg:grid lg:grid-cols-[276px_minmax(0,1fr)] lg:items-start lg:gap-7">
        <div className="hidden space-y-5 rounded-tarjeta bg-blanco p-5 ring-1 ring-tinta/8 lg:block">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2.5 border-b border-hueso-oscuro pb-4 last:border-0">
              <div className="h-3.5 w-24 animate-pulse rounded-full bg-hueso-oscuro" />
              <div className="h-4 w-full animate-pulse rounded-lg bg-hueso-oscuro" />
              <div className="h-4 w-4/5 animate-pulse rounded-lg bg-hueso-oscuro" />
              <div className="h-4 w-3/4 animate-pulse rounded-lg bg-hueso-oscuro" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-tarjeta bg-blanco shadow-tarjeta">
              <div className="aspect-square animate-pulse bg-hueso-oscuro" />
              <div className="space-y-2.5 p-4">
                <div className="h-3.5 w-16 animate-pulse rounded-full bg-hueso-oscuro" />
                <div className="h-4 w-4/5 animate-pulse rounded-full bg-hueso-oscuro" />
                <div className="h-5 w-20 animate-pulse rounded-full bg-hueso-oscuro" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
