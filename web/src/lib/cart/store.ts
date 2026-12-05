'use client'

import { useSyncExternalStore } from 'react'

import { addItem, type CartItem, removeItem, setQuantity } from './logic'

const STORAGE_KEY = 'mouseshop-cart-v1'

type State = { items: CartItem[]; open: boolean; lastAdded: number }

let state: State = { items: [], open: false, lastAdded: 0 }
let hydrated = false
const listeners = new Set<() => void>()

function emit(next: Partial<State>) {
  state = { ...state, ...next }
  if (next.items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items))
    } catch {
      // modo privado o almacenamiento lleno: el carrito sigue funcionando en memoria
    }
  }
  listeners.forEach((l) => l())
}

function hydrate() {
  if (hydrated || typeof window === 'undefined') return
  hydrated = true
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (Array.isArray(saved)) state = { ...state, items: saved }
  } catch {
    // datos corruptos: se empieza con el carrito vacío
  }
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      try {
        emit({ items: JSON.parse(e.newValue ?? '[]') })
      } catch {
        /* ignorar */
      }
    }
  })
}

const subscribe = (l: () => void) => {
  hydrate()
  listeners.add(l)
  return () => listeners.delete(l)
}

const SERVER_STATE: State = { items: [], open: false, lastAdded: 0 }

export function useCart() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => {
      hydrate()
      return state
    },
    () => SERVER_STATE,
  )
  return snapshot
}

export const cart = {
  add: (item: CartItem) => emit({ items: addItem(state.items, item), open: true, lastAdded: Date.now() }),
  setQuantity: (key: string, quantity: number) => emit({ items: setQuantity(state.items, key, quantity) }),
  remove: (key: string) => emit({ items: removeItem(state.items, key) }),
  clear: () => emit({ items: [] }),
  open: () => emit({ open: true }),
  close: () => emit({ open: false }),
}
