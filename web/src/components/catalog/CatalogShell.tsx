'use client'

import { Check, ChevronDown, ChevronRight, Clock, MapPin, Search, SlidersHorizontal, Tag, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import React, { useEffect, useMemo, useState, useTransition } from 'react'

export type CatalogBrandOption = { value: string; name: string; count: number }
export type CatalogBranchOption = { value: string; name: string; city: string; isPrimary?: boolean }
export type CatalogOption = { value: string; label: string }
export type CatalogSizeGroup = { group: string; sizes: { value: string; count: number }[] }
export type CatalogCategoryItem = {
  slug: string
  name: string
  children: { slug: string; name: string }[]
}
export type CatalogCurrent = {
  q: string
  marca: string
  sucursal: string
  publico: string
  talla: string
  orden: string
  conprecio: string
  oferta: string
  bajopedido: string
  min: string
  max: string
}

const SORTS: CatalogOption[] = [
  { value: 'nuevos', label: 'Más recientes' },
  { value: 'precio-asc', label: 'Precio: menor a mayor' },
  { value: 'precio-desc', label: 'Precio: mayor a menor' },
  { value: 'nombre', label: 'Nombre (A–Z)' },
]

const PRICE_RANGES: { id: string; label: string; min: string; max: string }[] = [
  { id: 'all', label: 'Cualquier precio', min: '', max: '' },
  { id: 'u40', label: 'Hasta $40', min: '', max: '40' },
  { id: '40-80', label: '$40 a $80', min: '40', max: '80' },
  { id: '80-150', label: '$80 a $150', min: '80', max: '150' },
  { id: 'o150', label: 'Más de $150', min: '150', max: '' },
]

type Props = {
  categories: CatalogCategoryItem[]
  activeCategorySlug?: string
  activeMainSlug?: string
  branches?: CatalogBranchOption[]
  brands: CatalogBrandOption[]
  audiences: CatalogOption[]
  sizes: CatalogSizeGroup[]
  current: CatalogCurrent
  totalDocs: number
  isMadeToOrderPage?: boolean
  children: React.ReactNode
}

function buildSearchParams(next: CatalogCurrent): URLSearchParams {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(next)) {
    if (v && !(k === 'orden' && v === 'nuevos')) sp.set(k, v)
  }
  return sp
}

export function CatalogShell({
  categories,
  activeCategorySlug,
  activeMainSlug,
  branches = [],
  brands,
  audiences,
  sizes,
  current,
  totalDocs,
  isMadeToOrderPage = false,
  children,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()
  const [mobileOpen, setMobileOpen] = useState(false)

  // Controles locales sincronizados con URL (sin useEffect: se resetean cuando cambia el valor en URL)
  const [searchDraft, setSearchDraft] = useState<{ base: string; value: string }>(() => ({ base: current.q, value: current.q }))
  const [priceDraft, setPriceDraft] = useState<{ base: string; min: string; max: string }>(() => ({
    base: `${current.min}|${current.max}`,
    min: current.min,
    max: current.max,
  }))
  const [brandQuery, setBrandQuery] = useState('')
  const [showAllBrands, setShowAllBrands] = useState(false)
  const [expandedSizeGroups, setExpandedSizeGroups] = useState<Record<string, boolean>>({})

  const searchInput = searchDraft.base === current.q ? searchDraft.value : current.q
  const priceKey = `${current.min}|${current.max}`
  const minInput = priceDraft.base === priceKey ? priceDraft.min : current.min
  const maxInput = priceDraft.base === priceKey ? priceDraft.max : current.max

  useEffect(() => {
    if (!mobileOpen) return
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [mobileOpen])

  const apply = (changes: Partial<CatalogCurrent>) => {
    const next = { ...current, ...changes }
    const sp = buildSearchParams(next)
    startTransition(() => router.replace(sp.size ? `${pathname}?${sp}` : pathname, { scroll: false }))
  }

  const clearAll = () => {
    setSearchDraft({ base: '', value: '' })
    setPriceDraft({ base: '|', min: '', max: '' })
    startTransition(() => router.replace(pathname, { scroll: false }))
  }

  /** Enlace para cambiar de categoría conservando búsqueda y filtros generales (sin talla incompatible). */
  const categoryHref = (slug?: string) => {
    const base = slug ? `/catalogo/${slug}` : '/catalogo'
    const sp = buildSearchParams({
      ...current,
      talla: '',
      bajopedido: slug ? (isMadeToOrderPage ? '1' : current.bajopedido) : '',
    })
    return sp.size ? `${base}?${sp}` : base
  }

  const priceChipLabel = useMemo(() => {
    if (current.min && current.max) return `$${current.min} – $${current.max}`
    if (current.min) return `Desde $${current.min}`
    if (current.max) return `Hasta $${current.max}`
    return null
  }, [current.min, current.max])

  const activeFilters = useMemo(() => {
    const list: { id: string; label: string; clear: () => void }[] = []
    if (current.q) list.push({ id: 'q', label: `“${current.q}”`, clear: () => apply({ q: '' }) })
    if (current.marca) {
      const name = brands.find((b) => b.value === current.marca)?.name ?? current.marca
      list.push({ id: 'marca', label: name, clear: () => apply({ marca: '' }) })
    }
    if (current.sucursal) {
      const name = branches.find((b) => b.value === current.sucursal)?.name ?? current.sucursal
      list.push({ id: 'sucursal', label: `Disponible en ${name}`, clear: () => apply({ sucursal: '' }) })
    }
    if (current.publico) {
      const label = audiences.find((a) => a.value === current.publico)?.label ?? current.publico
      list.push({ id: 'publico', label, clear: () => apply({ publico: '' }) })
    }
    if (current.talla) {
      list.push({ id: 'talla', label: `Talla ${current.talla}`, clear: () => apply({ talla: '' }) })
    }
    if (priceChipLabel) {
      list.push({ id: 'precio', label: priceChipLabel, clear: () => apply({ min: '', max: '' }) })
    }
    if (current.conprecio === '1') {
      list.push({ id: 'conprecio', label: 'Con precio', clear: () => apply({ conprecio: '' }) })
    }
    if (current.oferta === '1') {
      list.push({ id: 'oferta', label: 'En oferta', clear: () => apply({ oferta: '' }) })
    }
    if (!isMadeToOrderPage && current.bajopedido === '1') {
      list.push({ id: 'bajopedido', label: 'Bajo pedido', clear: () => apply({ bajopedido: '' }) })
    }
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, brands, branches, audiences, priceChipLabel, isMadeToOrderPage])

  const filteredBrands = useMemo(() => {
    const term = brandQuery.trim().toLowerCase()
    if (!term) return brands
    return brands.filter((b) => b.name.toLowerCase().includes(term))
  }, [brands, brandQuery])

  const visibleBrands = useMemo(() => {
    if (brandQuery.trim() || showAllBrands) return filteredBrands
    const top = filteredBrands.slice(0, 8)
    if (current.marca && !top.some((b) => b.value === current.marca)) {
      const chosen = filteredBrands.find((b) => b.value === current.marca)
      if (chosen) return [chosen, ...top]
    }
    return top
  }, [filteredBrands, brandQuery, showAllBrands, current.marca])

  const onSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    apply({ q: searchInput.trim() })
  }

  const onCustomPriceSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const clean = (s: string) => {
      const n = Number(s.replace(',', '.'))
      return s.trim() && Number.isFinite(n) && n >= 0 ? String(Math.round(n * 100) / 100) : ''
    }
    apply({ min: clean(minInput), max: clean(maxInput) })
  }

  const sidebarContent = (
    <div className="divide-y divide-hueso-oscuro">
      {/* Encabezado de filtros */}
      <div className="flex items-center justify-between pb-3.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-tinta" aria-hidden="true" />
          <span className="font-display text-lg">Filtros</span>
          {activeFilters.length > 0 && (
            <span className="grid min-w-5 place-items-center rounded-full bg-queso px-1.5 text-[11px] font-bold leading-5 text-tinta tabular-nums">
              {activeFilters.length}
            </span>
          )}
        </div>
        {activeFilters.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-semibold text-raton underline decoration-tinta/30 underline-offset-4 transition hover:text-tinta"
          >
            Limpiar
          </button>
        )}
      </div>

      {/* 1. Categorías / Departamentos */}
      <section aria-labelledby="filtro-categorias" className="py-4">
        <h2 id="filtro-categorias" className="mb-2.5 font-sans text-xs font-bold uppercase tracking-wider text-raton">
          Categorías
        </h2>
        <ul className="flex flex-col gap-0.5 text-sm">
          <li>
            <Link
              href={categoryHref()}
              onClick={() => setMobileOpen(false)}
              aria-current={!activeCategorySlug && !isMadeToOrderPage ? 'page' : undefined}
              className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 transition ${
                !activeCategorySlug && !isMadeToOrderPage
                  ? 'bg-queso/35 font-bold text-tinta'
                  : 'text-tinta/85 hover:bg-hueso hover:text-tinta'
              }`}
            >
              <span>Todo el catálogo</span>
              {!activeCategorySlug && !isMadeToOrderPage && <Check className="size-3.5 shrink-0 text-tinta" aria-hidden="true" />}
            </Link>
          </li>
          <li>
            <Link
              href="/bajo-pedido"
              onClick={() => setMobileOpen(false)}
              aria-current={isMadeToOrderPage ? 'page' : undefined}
              className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 transition ${
                isMadeToOrderPage
                  ? 'bg-queso/35 font-bold text-tinta'
                  : 'text-tinta/85 hover:bg-hueso hover:text-tinta'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Clock className="size-3.5 shrink-0 text-tinta/70" aria-hidden="true" />
                Bajo pedido
              </span>
              {isMadeToOrderPage && <Check className="size-3.5 shrink-0 text-tinta" aria-hidden="true" />}
            </Link>
          </li>
          {categories.map((cat) => {
            const isMainActive = activeCategorySlug === cat.slug
            const isBranchOpen = activeMainSlug === cat.slug
            return (
              <li key={cat.slug}>
                <Link
                  href={categoryHref(cat.slug)}
                  onClick={() => setMobileOpen(false)}
                  aria-current={isMainActive ? 'page' : undefined}
                  className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 transition ${
                    isMainActive
                      ? 'bg-queso/35 font-bold text-tinta'
                      : isBranchOpen
                        ? 'font-bold text-tinta hover:bg-hueso'
                        : 'text-tinta/85 hover:bg-hueso hover:text-tinta'
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  {cat.children.length > 0 && (
                    <ChevronRight
                      className={`size-3.5 shrink-0 text-raton transition-transform ${isBranchOpen ? 'rotate-90 text-tinta' : ''}`}
                      aria-hidden="true"
                    />
                  )}
                </Link>
                {isBranchOpen && cat.children.length > 0 && (
                  <ul className="ml-3 mt-1 flex flex-col gap-0.5 border-l-2 border-queso pl-2.5">
                    {cat.children.map((sub) => {
                      const isSubActive = activeCategorySlug === sub.slug
                      return (
                        <li key={sub.slug}>
                          <Link
                            href={categoryHref(sub.slug)}
                            onClick={() => setMobileOpen(false)}
                            aria-current={isSubActive ? 'page' : undefined}
                            className={`block truncate rounded-md px-2 py-1 text-[13px] transition ${
                              isSubActive
                                ? 'bg-tinta font-semibold text-hueso'
                                : 'text-raton hover:bg-hueso hover:text-tinta'
                            }`}
                          >
                            {sub.name}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      {/* 1b. Disponibilidad por sucursal */}
      {branches.length > 0 && (
        <section aria-labelledby="filtro-sucursal" className="py-4">
          <h2 id="filtro-sucursal" className="mb-2.5 flex items-center gap-1.5 font-sans text-xs font-bold uppercase tracking-wider text-raton">
            <MapPin className="size-3.5" aria-hidden="true" /> Disponible en local
          </h2>
          <ul className="flex flex-col gap-0.5 text-sm">
            <li>
              <button
                type="button"
                onClick={() => apply({ sucursal: '' })}
                aria-pressed={!current.sucursal}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition ${
                  !current.sucursal ? 'bg-queso/35 font-bold text-tinta' : 'text-tinta/85 hover:bg-hueso hover:text-tinta'
                }`}
              >
                <span>Todas las sucursales</span>
                {!current.sucursal && <Check className="size-3.5 shrink-0" aria-hidden="true" />}
              </button>
            </li>
            {branches.map((b) => {
              const selected = current.sucursal === b.value
              return (
                <li key={b.value}>
                  <button
                    type="button"
                    onClick={() => apply({ sucursal: selected ? '' : b.value })}
                    aria-pressed={selected}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition ${
                      selected ? 'bg-queso/35 font-bold text-tinta' : 'text-tinta/85 hover:bg-hueso hover:text-tinta'
                    }`}
                  >
                    <span className="truncate">
                      {b.name}
                      {b.isPrimary && <span className="ml-1.5 text-[11px] font-normal text-raton">(Matriz)</span>}
                    </span>
                    {selected && <Check className="size-3.5 shrink-0" aria-hidden="true" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* 2. Precio y ofertas */}
      <section aria-labelledby="filtro-precio" className="py-4">
        <h2 id="filtro-precio" className="mb-2.5 font-sans text-xs font-bold uppercase tracking-wider text-raton">
          Precio (USD)
        </h2>
        <ul className="flex flex-col gap-0.5 text-sm">
          {PRICE_RANGES.map((r) => {
            const selected = current.min === r.min && current.max === r.max
            return (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => apply({ min: r.min, max: r.max })}
                  aria-pressed={selected}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition ${
                    selected ? 'bg-queso/35 font-bold text-tinta' : 'text-tinta/85 hover:bg-hueso hover:text-tinta'
                  }`}
                >
                  <span>{r.label}</span>
                  {selected && <Check className="size-3.5 shrink-0" aria-hidden="true" />}
                </button>
              </li>
            )
          })}
        </ul>

        <form onSubmit={onCustomPriceSubmit} className="mt-3 flex items-center gap-1.5">
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={minInput}
            onChange={(e) => setPriceDraft({ base: priceKey, min: e.target.value, max: maxInput })}
            placeholder="$ Mín"
            aria-label="Precio mínimo en dólares"
            className="h-9 w-full min-w-0 rounded-lg border border-tinta/15 bg-hueso/50 px-2.5 text-xs font-medium tabular-nums outline-none transition focus:border-tinta focus:bg-blanco"
          />
          <span className="text-xs text-raton">–</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={maxInput}
            onChange={(e) => setPriceDraft({ base: priceKey, min: minInput, max: e.target.value })}
            placeholder="$ Máx"
            aria-label="Precio máximo en dólares"
            className="h-9 w-full min-w-0 rounded-lg border border-tinta/15 bg-hueso/50 px-2.5 text-xs font-medium tabular-nums outline-none transition focus:border-tinta focus:bg-blanco"
          />
          <button
            type="submit"
            className="h-9 shrink-0 rounded-lg bg-tinta px-3 text-xs font-semibold text-hueso transition hover:bg-tinta/85"
          >
            Ir
          </button>
        </form>

        <div className="mt-3.5 flex flex-col gap-2 border-t border-hueso-oscuro/70 pt-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-tinta">
            <input
              type="checkbox"
              checked={current.conprecio === '1'}
              onChange={(e) => apply({ conprecio: e.target.checked ? '1' : '' })}
              className="size-4 rounded accent-[var(--color-tinta)]"
            />
            <span>Solo con precio</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-tinta">
            <input
              type="checkbox"
              checked={current.oferta === '1'}
              onChange={(e) => apply({ oferta: e.target.checked ? '1' : '' })}
              className="size-4 rounded accent-[var(--color-tinta)]"
            />
            <span className="inline-flex items-center gap-1.5">
              Solo en oferta
              <span className="inline-flex items-center gap-0.5 rounded-full bg-oferta/15 px-2 py-0.5 text-[11px] font-bold text-oferta">
                <Tag className="size-3" aria-hidden="true" /> Promo
              </span>
            </span>
          </label>
          {!isMadeToOrderPage && (
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-tinta">
              <input
                type="checkbox"
                checked={current.bajopedido === '1'}
                onChange={(e) => apply({ bajopedido: e.target.checked ? '1' : '' })}
                className="size-4 rounded accent-[var(--color-tinta)]"
              />
              <span className="inline-flex items-center gap-1.5">
                Solo bajo pedido
                <span className="inline-flex items-center gap-0.5 rounded-full bg-tinta px-2 py-0.5 text-[11px] font-bold text-queso">
                  <Clock className="size-3" aria-hidden="true" /> Directo
                </span>
              </span>
            </label>
          )}
        </div>
      </section>

      {/* 3. Público */}
      <section aria-labelledby="filtro-publico" className="py-4">
        <h2 id="filtro-publico" className="mb-2.5 font-sans text-xs font-bold uppercase tracking-wider text-raton">
          Público
        </h2>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => apply({ publico: '' })}
            aria-pressed={!current.publico}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              !current.publico
                ? 'border-tinta bg-tinta text-hueso'
                : 'border-tinta/15 bg-hueso/50 text-tinta hover:border-tinta/40 hover:bg-blanco'
            }`}
          >
            Todos
          </button>
          {audiences.map((a) => {
            const active = current.publico === a.value
            return (
              <button
                key={a.value}
                type="button"
                onClick={() => apply({ publico: active ? '' : a.value })}
                aria-pressed={active}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'border-tinta bg-tinta text-hueso'
                    : 'border-tinta/15 bg-hueso/50 text-tinta hover:border-tinta/40 hover:bg-blanco'
                }`}
              >
                {a.label}
              </button>
            )
          })}
        </div>
      </section>

      {/* 4. Tallas (botones tipo Amazon) */}
      {sizes.length > 0 && (
        <section aria-labelledby="filtro-talla" className="py-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 id="filtro-talla" className="font-sans text-xs font-bold uppercase tracking-wider text-raton">
              Talla
            </h2>
            {current.talla && (
              <button
                type="button"
                onClick={() => apply({ talla: '' })}
                className="text-xs font-semibold text-raton hover:text-tinta"
              >
                Todas
              </button>
            )}
          </div>
          <div className="flex flex-col gap-4">
            {sizes.map((g) => {
              const groupLabel = g.group === 'Niños' ? 'Niños (edad)' : g.group
              const hasActiveBeyondFold = g.sizes.findIndex((s) => s.value === current.talla) >= 12
              const expanded = Boolean(expandedSizeGroups[g.group]) || hasActiveBeyondFold
              const items = expanded ? g.sizes : g.sizes.slice(0, 12)
              return (
                <div key={g.group}>
                  {sizes.length > 1 && <p className="mb-1.5 text-xs font-semibold text-raton">{groupLabel}</p>}
                  <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={`Tallas de ${groupLabel}`}>
                    {items.map((s) => {
                      const active = current.talla === s.value
                      return (
                        <button
                          key={s.value}
                          type="button"
                          onClick={() => apply({ talla: active ? '' : s.value })}
                          aria-pressed={active}
                          aria-label={`Talla ${s.value} (${s.count})`}
                          className={`flex flex-col items-center justify-center rounded-lg border px-1.5 py-1.5 text-center leading-tight transition ${
                            active
                              ? 'border-tinta bg-tinta font-bold text-hueso'
                              : 'border-tinta/15 bg-hueso/50 text-tinta hover:border-tinta hover:bg-blanco'
                          }`}
                        >
                          <span className="truncate text-xs font-semibold">{s.value}</span>
                          <span className={`text-[10px] tabular-nums ${active ? 'text-queso' : 'text-raton'}`}>({s.count})</span>
                        </button>
                      )
                    })}
                  </div>
                  {g.sizes.length > 12 && (
                    <button
                      type="button"
                      onClick={() => setExpandedSizeGroups((prev) => ({ ...prev, [g.group]: !expanded }))}
                      className="mt-2 text-xs font-semibold text-tinta underline decoration-queso decoration-2 underline-offset-4 hover:decoration-tinta"
                    >
                      {expanded ? 'Ver menos tallas' : `Ver todas (${g.sizes.length})`}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* 5. Marcas */}
      {brands.length > 0 && (
        <section aria-labelledby="filtro-marca" className="pt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 id="filtro-marca" className="font-sans text-xs font-bold uppercase tracking-wider text-raton">
              Marca
            </h2>
            {current.marca && (
              <button
                type="button"
                onClick={() => apply({ marca: '' })}
                className="text-xs font-semibold text-raton hover:text-tinta"
              >
                Todas
              </button>
            )}
          </div>
          {brands.length > 8 && (
            <div className="relative mb-2.5">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-raton" aria-hidden="true" />
              <input
                type="search"
                value={brandQuery}
                onChange={(e) => setBrandQuery(e.target.value)}
                placeholder="Buscar marca…"
                aria-label="Filtrar lista de marcas"
                className="h-8 w-full rounded-lg border border-tinta/15 bg-hueso/50 pl-8 pr-2.5 text-xs outline-none transition focus:border-tinta focus:bg-blanco"
              />
            </div>
          )}
          <ul className="flex flex-col gap-0.5 text-sm">
            {visibleBrands.map((b) => {
              const active = current.marca === b.value
              return (
                <li key={b.value}>
                  <button
                    type="button"
                    onClick={() => apply({ marca: active ? '' : b.value })}
                    aria-pressed={active}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition ${
                      active ? 'bg-queso/35 font-bold text-tinta' : 'text-tinta/85 hover:bg-hueso hover:text-tinta'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={`grid size-4 shrink-0 place-items-center rounded border ${
                          active ? 'border-tinta bg-tinta text-hueso' : 'border-tinta/25 bg-blanco'
                        }`}
                        aria-hidden="true"
                      >
                        {active && <Check className="size-3" />}
                      </span>
                      <span className="truncate">{b.name}</span>
                    </span>
                    <span className="shrink-0 text-xs text-raton tabular-nums">{b.count}</span>
                  </button>
                </li>
              )
            })}
            {visibleBrands.length === 0 && (
              <li className="px-2 py-2 text-xs text-raton">No hay marcas con ese nombre.</li>
            )}
          </ul>
          {!brandQuery.trim() && filteredBrands.length > 8 && (
            <button
              type="button"
              onClick={() => setShowAllBrands((v) => !v)}
              className="mt-2.5 text-xs font-semibold text-tinta underline decoration-queso decoration-2 underline-offset-4 hover:decoration-tinta"
            >
              {showAllBrands ? 'Ver menos marcas' : `Ver más marcas (${filteredBrands.length - 8})`}
            </button>
          )}
        </section>
      )}
    </div>
  )

  return (
    <div className={`transition-opacity ${pending ? 'opacity-65' : ''}`} aria-busy={pending}>
      {/* Barra superior integrada: búsqueda + ordenar + botón de filtros en móvil */}
      <div className="rounded-tarjeta bg-blanco p-2.5 ring-1 ring-tinta/10 shadow-tarjeta sm:p-3">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
          <form onSubmit={onSearchSubmit} role="search" className="flex min-w-0 flex-1 items-stretch overflow-hidden rounded-full border-2 border-tinta/15 bg-hueso/45 transition focus-within:border-tinta focus-within:bg-blanco">
            <label htmlFor="catalog-search-input" className="sr-only">
              Buscar en el catálogo
            </label>
            <span className="grid pl-3.5 pr-1 place-items-center text-raton" aria-hidden="true">
              <Search className="size-4" />
            </span>
            <input
              id="catalog-search-input"
              name="q"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchDraft({ base: current.q, value: e.target.value })}
              placeholder="Buscar zapatillas, iPhone, Nike, chompas…"
              aria-label="Buscar en el catálogo"
              className="h-10 min-w-0 flex-1 bg-transparent px-2 text-sm text-tinta placeholder:text-raton/80 outline-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchDraft({ base: current.q, value: '' })
                  if (current.q) apply({ q: '' })
                }}
                aria-label="Borrar búsqueda"
                className="grid px-2.5 place-items-center text-raton hover:text-tinta"
              >
                <X className="size-4" />
              </button>
            )}
            <button
              type="submit"
              className="shrink-0 bg-queso px-5 text-sm font-bold text-tinta transition hover:bg-queso-oscuro"
            >
              Buscar
            </button>
          </form>

          <div className="flex items-center justify-between gap-2 md:justify-end">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-tinta px-4 text-sm font-semibold text-hueso lg:hidden"
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Filtros
              {activeFilters.length > 0 && (
                <span className="grid min-w-5 place-items-center rounded-full bg-queso px-1 text-[11px] font-bold leading-5 text-tinta tabular-nums">
                  {activeFilters.length}
                </span>
              )}
            </button>

            <div className="flex items-center gap-2">
              <span className="hidden text-xs font-medium text-raton tabular-nums xl:inline" aria-live="polite">
                {totalDocs} {totalDocs === 1 ? 'resultado' : 'resultados'}
              </span>
              <span className="relative inline-flex items-center">
                <select
                  aria-label="Ordenar"
                  value={current.orden}
                  onChange={(e) => apply({ orden: e.target.value })}
                  className="h-10 cursor-pointer appearance-none rounded-full border border-tinta/15 bg-hueso/50 pl-3.5 pr-9 text-sm font-semibold text-tinta outline-none transition hover:border-tinta/40 focus:border-tinta focus:bg-blanco"
                >
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 size-4 text-raton" aria-hidden="true" />
              </span>
            </div>
          </div>
        </div>

        {/* Chips de filtros activos */}
        {activeFilters.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-hueso-oscuro pt-2.5">
            <span className="mr-1 text-xs font-semibold text-raton">Activos:</span>
            <ul className="flex flex-wrap gap-1.5" aria-label="Filtros activos">
              {activeFilters.map((f) => (
                <li key={f.id}>
                  <button
                    type="button"
                    onClick={f.clear}
                    className="inline-flex items-center gap-1.5 rounded-full bg-queso px-3 py-1 text-xs font-bold text-tinta transition hover:bg-queso-oscuro"
                    aria-label={`Quitar filtro ${f.label}`}
                  >
                    {f.label} <X className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            {activeFilters.length > 1 && (
              <button
                type="button"
                onClick={clearAll}
                className="ml-auto text-xs font-semibold text-raton underline decoration-tinta/30 underline-offset-4 hover:text-tinta"
              >
                Limpiar todo
              </button>
            )}
          </div>
        )}
      </div>

      {/* Cuerpo estilo Amazon: barra lateral fija a la izquierda + grilla de productos */}
      <div className="mt-6 lg:grid lg:grid-cols-[276px_minmax(0,1fr)] lg:items-start lg:gap-7">
        <aside
          aria-label="Filtros del catálogo"
          data-lenis-prevent
          className="catalog-sidebar-scroll hidden overscroll-contain rounded-tarjeta bg-blanco p-5 ring-1 ring-tinta/8 shadow-tarjeta lg:sticky lg:top-20 lg:block lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto"
        >
          {sidebarContent}
        </aside>

        <div className="min-w-0">{children}</div>
      </div>

      {/* Cajón lateral de filtros en celular/tablet */}
      <div className={`fixed inset-0 z-50 lg:hidden ${mobileOpen ? '' : 'pointer-events-none'}`} aria-hidden={!mobileOpen}>
        <div
          className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${mobileOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setMobileOpen(false)}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Filtros del catálogo"
          className={`absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-blanco shadow-2xl transition-transform duration-300 ease-salto ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-hueso-oscuro px-5 py-4">
            <span className="font-display text-xl">Filtrar catálogo</span>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Cerrar filtros"
              tabIndex={mobileOpen ? 0 : -1}
              className="grid size-9 place-items-center rounded-full hover:bg-hueso"
            >
              <X className="size-5" />
            </button>
          </div>
          <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">{sidebarContent}</div>
          <div className="border-t border-hueso-oscuro bg-hueso/60 p-4">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              tabIndex={mobileOpen ? 0 : -1}
              className="h-11 w-full rounded-full bg-tinta font-semibold text-hueso"
            >
              Ver {totalDocs} {totalDocs === 1 ? 'producto' : 'productos'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
