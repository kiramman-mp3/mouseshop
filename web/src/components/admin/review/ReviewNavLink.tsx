import Link from 'next/link'

/** Enlaces rápidos del personal en el menú lateral del panel. */
export function ReviewNavLink() {
  return (
    <div className="ms-nav-quick">
      <Link href="/admin/caja" className="ms-nav-review">
        Caja, POS e inventario
      </Link>
      <Link href="/admin/revision" className="ms-nav-review ms-nav-review--ghost">
        Revisión rápida de productos
      </Link>
      <Link href="/admin/estudio" className="ms-nav-review ms-nav-review--ghost">
        Estudio de fotos
      </Link>
    </div>
  )
}
