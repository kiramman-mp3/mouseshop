export default function ProductoLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6" aria-busy="true" aria-label="Cargando producto">
      <div className="mb-6 h-4 w-48 animate-pulse rounded-full bg-hueso-oscuro" />
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="aspect-square animate-pulse rounded-tarjeta bg-hueso-oscuro" />
        <div className="flex flex-col gap-6">
          <div className="space-y-3">
            <div className="h-4 w-24 animate-pulse rounded-full bg-hueso-oscuro" />
            <div className="h-12 w-5/6 animate-pulse rounded-2xl bg-hueso-oscuro" />
            <div className="h-8 w-32 animate-pulse rounded-full bg-hueso-oscuro" />
          </div>
          <div className="h-14 w-full animate-pulse rounded-full bg-hueso-oscuro" />
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-tarjeta bg-blanco" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
