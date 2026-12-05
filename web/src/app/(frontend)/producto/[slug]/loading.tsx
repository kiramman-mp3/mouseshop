import { Skeleton } from '@/components/ui'

/** Ficha de producto mientras carga: foto, título, precio y botón en su lugar definitivo. */
export default function ProductLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6" role="status" aria-label="Cargando producto">
      <Skeleton className="mb-6 h-4 w-56 rounded-full" />
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <Skeleton className="aspect-square rounded-tarjeta" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-4 w-24 rounded-full" />
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-12 w-2/3 rounded-2xl" />
          <Skeleton className="h-9 w-32 rounded-full" />
          <div className="mt-2 flex gap-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-11 w-16 rounded-lg" />
            ))}
          </div>
          <Skeleton className="mt-2 h-13 w-full rounded-full" />
          <Skeleton className="h-13 w-full rounded-full" />
        </div>
      </div>
    </div>
  )
}
