import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'

import { hasRole, type Role } from '@/access/roles'
import { activeAiProvider } from '@/lib/aiStudio'
import { mediaUrl } from '@/lib/store/media'
import type { Brand, Category, Media } from '@/payload-types'

import { EstudioClient, type StudioOption, type StudioProductOption } from './EstudioClient'

/** Estudio de fotos Mouse Shop: marca de agua para catálogo y flyers/historias para WhatsApp e Instagram. */
export async function EstudioView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const { payload, user, i18n } = req
  if (!user) redirect('/admin/login?redirect=/admin/estudio')

  const isAllowed = hasRole(user as { role?: Role }, 'dueno', 'vendedor')
  if (!isAllowed) redirect('/admin')

  const [productsRes, categoriesRes, brandsRes, settings] = await Promise.all([
    payload.find({
      collection: 'products',
      where: { status: { not_equals: 'archivado' } },
      sort: '-updatedAt',
      limit: 200,
      depth: 1,
      select: {
        name: true,
        brand: true,
        category: true,
        price: true,
        salePrice: true,
        variants: true,
        madeToOrder: true,
        leadTime: true,
        images: true,
      },
      user,
      overrideAccess: false,
    }),
    payload.find({
      collection: 'categories',
      pagination: false,
      sort: ['order', 'name'],
      depth: 1,
      user,
      overrideAccess: false,
    }),
    payload.find({
      collection: 'brands',
      pagination: false,
      sort: 'name',
      depth: 0,
      user,
      overrideAccess: false,
    }),
    payload.findGlobal({ slug: 'settings', depth: 0, overrideAccess: true }),
  ])

  const products: StudioProductOption[] = productsRes.docs.map((p) => {
    const first = Array.isArray(p.images) ? p.images[0] : null
    const brandObj = p.brand && typeof p.brand === 'object' ? (p.brand as Brand) : null
    const catId = p.category && typeof p.category === 'object' ? (p.category as Category).id : Number(p.category)
    const sizes = (p.variants ?? [])
      .map((v) => [v.size, v.color].filter(Boolean).join(' '))
      .filter(Boolean)
      .join(' · ')
    return {
      id: p.id,
      name: p.name,
      brand: brandObj?.name ?? null,
      brandId: brandObj?.id ?? null,
      categoryId: Number.isInteger(catId) ? catId : null,
      price: p.price ?? null,
      salePrice: p.salePrice ?? null,
      sizes,
      madeToOrder: Boolean(p.madeToOrder),
      leadTime: p.leadTime ?? null,
      imageUrl: typeof first === 'object' && first ? mediaUrl(first as Media, 'full') ?? mediaUrl(first as Media, 'card') : null,
    }
  })

  const categories: StudioOption[] = categoriesRes.docs.map((c) => {
    const parent = c.parent && typeof c.parent === 'object' ? (c.parent as Category).name : null
    return { id: c.id, name: parent ? `${parent} › ${c.name}` : c.name }
  })

  const brands: StudioOption[] = brandsRes.docs.map((b) => ({ id: b.id, name: b.name }))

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
      <section className="ms-pos">
        <header className="ms-pos__head">
          <div>
            <h1 className="ms-dash__title">Estudio de fotos Mouse Shop</h1>
            <p className="ms-dash__sub">
              Prepara fotos con la identidad oficial de la tienda en modo limpio para catálogo o como flyer e historia
              con precio y tallas para WhatsApp e Instagram.
            </p>
          </div>
        </header>

        <EstudioClient
          products={products}
          categories={categories}
          brands={brands}
          whatsapp={settings.whatsapp || '0996440430'}
          aiProvider={activeAiProvider()}
          siteUrl={process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}
        />
      </section>
    </DefaultTemplate>
  )
}
