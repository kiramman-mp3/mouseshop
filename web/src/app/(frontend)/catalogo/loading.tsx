export default function CatalogoLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6" aria-busy="true" aria-label="Cargando catálogo">
      <div className="mb-4 h-4 w-36 animate-pulse rounded-full bg-hueso-oscuro" />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          <div className="h-12 w-72 animate-pulse rounded-2xl bg-hueso-oscuro" />
          <div className="h-5 w-96 max-w-full animate-pulse rounded-full bg-hueso-oscuro" />
        </div>
        <div className="h-5 w-24 animate-pulse rounded-full bg-hueso-oscuro" />
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-11 w-36 animate-pulse rounded-full bg-hueso-oscuro" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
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
  )
}
