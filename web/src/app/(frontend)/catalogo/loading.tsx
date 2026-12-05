import { ProductGridSkeleton, Skeleton } from '@/components/ui'

/** Se muestra al entrar al catálogo o a una categoría mientras se consultan los productos. */
export default function CatalogLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6" role="status" aria-label="Cargando productos">
      <Skeleton className="mb-4 h-4 w-40 rounded-full" />
      <Skeleton className="mb-8 h-12 w-72 max-w-full rounded-2xl sm:h-16" />
      <div className="mb-6 flex flex-wrap gap-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-36 rounded-full" />
        ))}
      </div>
      <ProductGridSkeleton />
    </div>
  )
}
