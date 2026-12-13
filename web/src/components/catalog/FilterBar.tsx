'use client'

import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

type Option = { value: string; label: string }
type Current = { q: string; marca: string; publico: string; talla: string; orden: string; conprecio: string }
type SizeGroup = { group: string; sizes: { value: string; count: number }[] }

const SORTS: Option[] = [
  { value: 'nuevos', label: 'Más recientes' },
  { value: 'precio-asc', label: 'Precio: menor a mayor' },
  { value: 'precio-desc', label: 'Precio: mayor a menor' },
  { value: 'nombre', label: 'Nombre (A–Z)' },
]

const selectClass =
  'h-11 w-full cursor-pointer appearance-none rounded-full border border-tinta/15 bg-blanco pl-4 pr-10 text-sm font-semibold text-tinta outline-none transition hover:border-tinta/40 focus:border-tinta'

function SelectWrap({ className = '', children }: { className?: string; children: React.ReactNode }) {
  return (
    <span className={`relative inline-flex items-center ${className}`}>
      {children}
      <ChevronDown className="pointer-events-none absolute right-3.5 size-4 text-raton" aria-hidden="true" />
    </span>
  )
}

export function FilterBar({ brands, audiences, sizes, current }: { brands: Option[]; audiences: Option[]; sizes: SizeGroup[]; current: Current }) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()
  const [openMobile, setOpenMobile] = useState(false)

  const apply = (changes: Partial<Current>) => {
    const next = { ...current, ...changes }
    const sp = new URLSearchParams()
    for (const [k, v] of Object.entries(next)) if (v && !(k === 'orden' && v === 'nuevos')) sp.set(k, v)
    startTransition(() => router.replace(sp.size ? `${pathname}?${sp}` : pathname, { scroll: false }))
  }

  const active = [
    current.q && { key: 'q' as const, label: `“${current.q}”` },
    current.marca && { key: 'marca' as const, label: brands.find((b) => b.value === current.marca)?.label.replace(/ \(\d+\)$/, '') ?? current.marca },
    current.publico && { key: 'publico' as const, label: audiences.find((a) => a.value === current.publico)?.label ?? current.publico },
    current.talla && { key: 'talla' as const, label: `Talla ${current.talla}` },
    current.conprecio && { key: 'conprecio' as const, label: 'Con precio' },
  ].filter(Boolean) as { key: keyof Current; label: string }[]

  const controls = (
    <>
      <form
        role="search"
        className="relative min-w-0 flex-1 sm:max-w-xs"
        onSubmit={(e) => {
          e.preventDefault()
          apply({ q: new FormData(e.currentTarget).get('q')?.toString().trim() ?? '' })
        }}
      >
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-raton" />
        <input
          key={current.q}
          name="q"
          type="search"
          defaultValue={current.q}
          placeholder="Buscar en el catálogo"
          aria-label="Buscar en el catálogo"
          className="h-11 w-full rounded-full border border-tinta/15 bg-blanco pl-10 pr-4 text-sm outline-none transition hover:border-tinta/40 focus:border-tinta"
        />
      </form>
      <SelectWrap>
        <select aria-label="Público" value={current.publico} onChange={(e) => apply({ publico: e.target.value })} className={selectClass}>
          <option value="">Para todos</option>
          {audiences.map((a) => (
            <option key={a.value} value={a.value}>{a.label}</option>
          ))}
        </select>
      </SelectWrap>
      {sizes.length > 0 && (
        <SelectWrap className="md:max-w-48">
          <select aria-label="Talla" value={current.talla} onChange={(e) => apply({ talla: e.target.value })} className={selectClass}>
            <option value="">Todas las tallas</option>
            {sizes.map((g) => (
              <optgroup key={g.group} label={g.group === 'Niños' ? 'Niños (edad)' : g.group}>
                {g.sizes.map((s) => (
                  <option key={s.value} value={s.value}>{`${s.value} (${s.count})`}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </SelectWrap>
      )}
      <SelectWrap className="md:max-w-56">
        <select aria-label="Marca" value={current.marca} onChange={(e) => apply({ marca: e.target.value })} className={selectClass}>
          <option value="">Todas las marcas</option>
          {brands.map((b) => (
            <option key={b.value} value={b.value}>{b.label}</option>
          ))}
        </select>
      </SelectWrap>
      <label className="flex h-11 cursor-pointer items-center gap-2 rounded-full border border-tinta/15 bg-blanco px-4 text-sm font-semibold transition hover:border-tinta/40 has-[:checked]:border-tinta">
        <input type="checkbox" checked={current.conprecio === '1'} onChange={(e) => apply({ conprecio: e.target.checked ? '1' : '' })} className="size-4 accent-[var(--color-tinta)]" />
        Solo con precio
      </label>
      <SelectWrap className="sm:ml-auto">
        <select aria-label="Ordenar" value={current.orden} onChange={(e) => apply({ orden: e.target.value })} className={selectClass}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </SelectWrap>
    </>
  )

  return (
    <div className={`transition-opacity ${pending ? 'opacity-60' : ''}`} aria-busy={pending}>
      <div className="hidden flex-wrap items-center gap-2 md:flex">{controls}</div>

      <div className="flex gap-2 md:hidden">
        <button
          type="button"
          onClick={() => setOpenMobile((v) => !v)}
          aria-expanded={openMobile}
          className="flex h-11 items-center gap-2 rounded-full bg-tinta px-5 text-sm font-semibold text-hueso"
        >
          <SlidersHorizontal className="size-4" /> Filtrar y ordenar {active.length > 0 && `(${active.length})`}
        </button>
      </div>
      {openMobile && <div className="mt-3 flex flex-col gap-2 md:hidden [&>*]:w-full [&_select]:w-full">{controls}</div>}

      {active.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Filtros activos">
          {active.map((f) => (
            <li key={f.key}>
              <button
                type="button"
                onClick={() => apply({ [f.key]: '' })}
                className="flex items-center gap-1.5 rounded-full bg-queso px-3 py-1.5 text-sm font-semibold"
                aria-label={`Quitar filtro ${f.label}`}
              >
                {f.label} <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
