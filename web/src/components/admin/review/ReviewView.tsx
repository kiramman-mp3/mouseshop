import { DefaultTemplate } from '@payloadcms/next/templates'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps, Where } from 'payload'

import { hasRole, type Role } from '@/access/roles'
import { parseReviewFilter, REVIEW_FILTERS, type ReviewFilter } from '@/lib/review'
import { mediaUrl } from '@/lib/store/media'
import type { Category, Media } from '@/payload-types'

import { ReviewRow, type ReviewRowProduct } from './ReviewRow'

const PER_PAGE = 20

function whereFor(filter: ReviewFilter, q: string): Where {
  const and: Where[] = [{ status: { not_equals: 'archivado' } }]
  if (filter === 'sin-precio') and.push({ price: { exists: false } })
  if (filter === 'sin-stock') and.push({ 'variants.stock': { less_than_equal: 0 } })
  if (filter === 'bajo-pedido') and.push({ madeToOrder: { equals: true } })
  if (filter === 'borradores') and.push({ status: { equals: 'borrador' } })
  if (filter === 'todos') and.length = 0
  if (q) and.push({ or: [{ name: { like: q } }, { 'brand.name': { like: q } }] })
  return and.length ? { and } : {}
}

const qs = (p: Record<string, string | number | undefined>) => {
  const s = new URLSearchParams(Object.entries(p).filter(([, v]) => v !== undefined && v !== '') as [string, string][]).toString()
  return s ? `?${s}` : ''
}

/** Revisión rápida: precio, stock y estado de muchos productos en una sola pantalla. */
export async function ReviewView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const { payload, user, i18n } = req
  if (!user) redirect('/admin/login?redirect=/admin/revision')

  const sp = (searchParams ?? {}) as Record<string, string | undefined>
  const filter = parseReviewFilter(sp.filtro)
  const q = (sp.q ?? '').trim().slice(0, 80)
  const page = Math.max(1, Number.parseInt(sp.pagina ?? '1', 10) || 1)
  const canEdit = hasRole(user as { role?: Role }, 'dueno', 'vendedor')

  const [result, branchesRes, ...counts] = await Promise.all([
    payload.find({
      collection: 'products',
      where: whereFor(filter, q),
      sort: ['-views', 'name'],
      limit: PER_PAGE,
      page,
      depth: 1,
      select: {
        name: true,
        price: true,
        salePrice: true,
        status: true,
        views: true,
        variants: true,
        branches: true,
        madeToOrder: true,
        leadTime: true,
        images: true,
        category: true,
      },
      user,
      overrideAccess: false,
    }),
    payload.find({
      collection: 'branches',
      where: { active: { equals: true } },
      sort: ['order', 'name'],
      pagination: false,
      depth: 0,
      user,
      overrideAccess: false,
    }),
    ...REVIEW_FILTERS.map((f) => payload.count({ collection: 'products', where: whereFor(f.value, ''), user, overrideAccess: false })),
  ])

  const branchOptions = branchesRes.docs.map((b) => ({ id: b.id, name: b.name }))

  const rows: ReviewRowProduct[] = result.docs.map((p) => {
    const first = Array.isArray(p.images) ? p.images[0] : null
    return {
      id: p.id,
      name: p.name,
      category: typeof p.category === 'object' && p.category ? (p.category as Category).name : null,
      thumb: typeof first === 'object' && first ? mediaUrl(first as Media, 'thumb') : null,
      price: p.price ?? null,
      salePrice: p.salePrice ?? null,
      status: p.status,
      views: p.views ?? 0,
      branchIds: (p.branches ?? []).map((b) => (typeof b === 'object' && b ? b.id : Number(b))).filter((n) => Number.isInteger(n)),
      madeToOrder: Boolean(p.madeToOrder),
      leadTime: p.leadTime ?? null,
      variants: (p.variants ?? []).map((v, i) => ({
        id: v.id ?? String(i),
        label: [v.size, v.color].filter(Boolean).join(' · ') || 'Única',
        stock: v.stock ?? 0,
      })),
    }
  })

  return (
    <DefaultTemplate
      i18n={i18n}
      locale={locale}
      params={params}
      payload={payload}
      permissions={permissions}
      searchParams={searchParams}
      user={user}
      visibleEntities={visibleEntities}
    >
      <section className="ms-review">
        <header className="ms-review__head">
          <div>
            <h1 className="ms-dash__title">Revisión rápida</h1>
            <p className="ms-dash__sub">
              Pon precio y stock sin abrir cada producto. Escribe y presiona <kbd>Enter</kbd> o <strong>Guardar</strong> en cada fila. Primero aparecen los más vistos.
            </p>
          </div>
          <form className="ms-review__search" action="/admin/revision">
            <input type="hidden" name="filtro" value={filter} />
            <input type="search" name="q" defaultValue={q} placeholder="Buscar por nombre o marca" aria-label="Buscar producto" />
            <button className="ms-btn" type="submit">Buscar</button>
          </form>
        </header>

        <nav className="ms-review__tabs" aria-label="Filtrar productos">
          {REVIEW_FILTERS.map((f, i) => (
            <Link key={f.value} href={`/admin/revision${qs({ filtro: f.value, q })}`} className={`ms-review__tab${f.value === filter ? ' is-active' : ''}`} aria-current={f.value === filter ? 'page' : undefined}>
              {f.label} <span>{counts[i].totalDocs}</span>
            </Link>
          ))}
        </nav>

        {!canEdit && <p className="ms-review__msg is-error">Tu usuario no puede editar productos.</p>}

        {rows.length === 0 ? (
          <p className="ms-review__empty">{q ? `No hay productos que coincidan con "${q}".` : '¡Listo! No queda nada en este filtro.'}</p>
        ) : (
          <ul className="ms-review__list">
            {rows.map((p) => (
              <ReviewRow key={p.id} product={p} branches={branchOptions} />
            ))}
          </ul>
        )}

        {result.totalPages > 1 && (
          <nav className="ms-review__pages" aria-label="Páginas">
            {result.hasPrevPage && <Link className="ms-btn" href={`/admin/revision${qs({ filtro: filter, q, pagina: page - 1 })}`}>Anterior</Link>}
            <span>
              Página {result.page} de {result.totalPages} · {result.totalDocs} productos
            </span>
            {result.hasNextPage && <Link className="ms-btn" href={`/admin/revision${qs({ filtro: filter, q, pagina: page + 1 })}`}>Siguiente</Link>}
          </nav>
        )}
      </section>
    </DefaultTemplate>
  )
}
