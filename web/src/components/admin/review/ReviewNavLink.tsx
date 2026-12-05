import Link from 'next/link'

/** Enlace a la revisión rápida en el menú lateral del panel. */
export function ReviewNavLink() {
  return (
    <Link href="/admin/revision" className="ms-nav-review">
      Revisión rápida de productos
    </Link>
  )
}
