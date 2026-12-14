'use client'

import { Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

import { cartCount } from '@/lib/cart/logic'
import { cart, useCart } from '@/lib/cart/store'

type Cat = { name: string; slug: string; children: { name: string; slug: string }[] }

export function HeaderClient({ categories, customerFirstName }: { categories: Cat[]; customerFirstName?: string | null }) {
  const pathname = usePathname()
  const router = useRouter()
  const { items, lastAdded } = useCart()
  const count = cartCount(items)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
  }, [menuOpen])

  const onSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const q = new FormData(e.currentTarget).get('q')?.toString().trim()
    setSearchOpen(false)
    router.push(q ? `/catalogo?q=${encodeURIComponent(q)}` : '/catalogo')
  }

  const nav = [
    { href: '/catalogo', label: 'Catálogo' },
    { href: '/catalogo/tecnologia', label: 'Tecnología' },
    { href: '/bajo-pedido', label: 'Bajo pedido' },
    { href: '/miami', label: 'Encargos Miami' },
    { href: '/tienda', label: 'Visítanos' },
  ]
  const isActive = (href: string) => (href === '/catalogo' ? pathname === '/catalogo' : pathname.startsWith(href))

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-tinta/95 text-hueso backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <button
          type="button"
          className="-ml-2 grid size-10 place-items-center rounded-full hover:bg-white/10 lg:hidden"
          onClick={() => setMenuOpen(true)}
          aria-label="Abrir menú"
        >
          <Menu className="size-5" />
        </button>

        <Link href="/" className="flex items-center gap-3" aria-label="Mouse Shop, ir al inicio">
          <Image src="/brand/mouseshop-logo-negativo.svg" alt="" width={44} height={44} priority unoptimized />
          <span className="hidden font-display text-xl leading-none text-blanco sm:block">
            Mouse Shop
          </span>
        </Link>

        <nav aria-label="Principal" className="ml-4 hidden items-center gap-0.5 lg:flex">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? 'page' : undefined}
              className="relative whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold text-hueso/80 transition hover:text-hueso aria-[current=page]:text-queso"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <form onSubmit={onSearch} role="search" className="relative hidden md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-hueso/50" />
            <input
              name="q"
              type="search"
              placeholder="Buscar zapatillas, iPhone…"
              aria-label="Buscar productos"
              className="h-10 w-64 rounded-full bg-white/10 pl-9 pr-4 text-sm text-hueso placeholder:text-hueso/50 outline-none transition focus:w-80 focus:bg-white/15"
            />
          </form>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full hover:bg-white/10 md:hidden"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Buscar"
            aria-expanded={searchOpen}
          >
            <Search className="size-5" />
          </button>
          <Link
            href={customerFirstName ? '/cuenta' : '/cuenta/entrar'}
            aria-label={customerFirstName ? `Mi cuenta (${customerFirstName})` : 'Iniciar sesión'}
            className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-hueso/85 transition hover:bg-white/10 hover:text-hueso"
          >
            <User className="size-4 shrink-0 text-queso" />
            <span className="hidden sm:inline">{customerFirstName ?? 'Entrar'}</span>
          </Link>
          <button
            type="button"
            onClick={cart.open}
            className="relative grid size-10 place-items-center rounded-full hover:bg-white/10"
            aria-label={`Abrir carrito, ${count} ${count === 1 ? 'producto' : 'productos'}`}
          >
            <ShoppingBag key={lastAdded} className={`size-5 ${lastAdded ? 'animate-[bump_.45s_var(--ease-salto)]' : ''}`} />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-queso px-1 text-[11px] font-bold leading-5 text-tinta">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>

      {searchOpen && (
        <form onSubmit={onSearch} role="search" className="border-t border-white/10 px-4 py-3 md:hidden">
          <input
            ref={searchRef}
            name="q"
            type="search"
            placeholder="Buscar zapatillas, iPhone…"
            aria-label="Buscar productos"
            className="h-11 w-full rounded-full bg-white/10 px-4 text-hueso placeholder:text-hueso/50 outline-none"
          />
        </form>
      )}

      {/* Menú del celular */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${menuOpen ? '' : 'pointer-events-none'}`}
        aria-hidden={!menuOpen}
      >
        <div
          className={`absolute inset-0 bg-black/60 transition-opacity ${menuOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setMenuOpen(false)}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menú"
          data-lenis-prevent
          className={`absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col overflow-y-auto overscroll-contain bg-tinta p-6 transition-transform duration-300 ease-salto ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="mb-8 flex items-center justify-between">
            <Image src="/brand/mouseshop-logo-negativo.svg" alt="Mouse Shop" width={56} height={56} unoptimized />
            <button type="button" onClick={() => setMenuOpen(false)} aria-label="Cerrar menú" className="grid size-10 place-items-center rounded-full hover:bg-white/10">
              <X className="size-5" />
            </button>
          </div>
          <nav aria-label="Menú del celular" className="flex flex-col gap-1">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 font-display text-2xl hover:bg-white/5" tabIndex={menuOpen ? 0 : -1}>
                {n.label}
              </Link>
            ))}
            <Link
              href={customerFirstName ? '/cuenta' : '/cuenta/entrar'}
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-3 py-3 font-display text-2xl text-queso hover:bg-white/5"
              tabIndex={menuOpen ? 0 : -1}
            >
              {customerFirstName ? `Mi cuenta (${customerFirstName})` : 'Iniciar sesión / Crear cuenta'}
            </Link>
          </nav>
          <div className="mt-8 border-t border-white/10 pt-6">
            <p className="mb-3 text-sm text-hueso/60">Categorías</p>
            <ul className="grid grid-cols-2 gap-2">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`/catalogo/${c.slug}`} onClick={() => setMenuOpen(false)} tabIndex={menuOpen ? 0 : -1} className="block rounded-xl bg-white/5 px-3 py-3 text-sm font-semibold hover:bg-white/10">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </header>
  )
}
