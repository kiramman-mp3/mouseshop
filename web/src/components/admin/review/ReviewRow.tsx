'use client'
/* eslint-disable @next/next/no-img-element -- miniatura dentro del panel */

import { useState, useTransition } from 'react'

import { REVIEW_STATUSES, type ReviewInput } from '@/lib/review'

import { saveReview, type SaveReviewState } from './actions'

export type ReviewBranchOption = { id: number; name: string }

export type ReviewRowProduct = {
  id: number
  name: string
  category: string | null
  thumb: string | null
  price: number | null
  salePrice: number | null
  status: string
  views: number
  branchIds: number[]
  madeToOrder: boolean
  leadTime: string | null
  variants: { id: string; label: string; stock: number }[]
}

const STATUS_LABELS: Record<string, string> = {
  borrador: 'Borrador',
  publicado: 'Publicado',
  agotado: 'Agotado',
  archivado: 'Archivado',
}

const str = (n: number | null) => (n == null ? '' : String(n).replace('.', ','))

/** Una fila editable: se guarda con el botón o con Enter en cualquier campo. */
export function ReviewRow({ product, branches = [] }: { product: ReviewRowProduct; branches?: ReviewBranchOption[] }) {
  const initial: ReviewInput = {
    price: str(product.price),
    salePrice: str(product.salePrice),
    status: product.status,
    stocks: Object.fromEntries(product.variants.map((v) => [v.id, String(v.stock)])),
    branchIds: product.branchIds,
    madeToOrder: product.madeToOrder,
    leadTime: product.leadTime ?? '',
  }
  const [values, setValues] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [state, setState] = useState<SaveReviewState | null>(null)
  const [pending, startTransition] = useTransition()
  const dirty = JSON.stringify(values) !== JSON.stringify(saved)
  const err = state?.errors ?? {}

  const save = () =>
    startTransition(async () => {
      const result = await saveReview(product.id, values)
      setState(result)
      if (result.ok) setSaved(values)
    })

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (dirty && !pending) save()
    }
  }

  return (
    <li className={`ms-review__row${dirty ? ' is-dirty' : ''}`} onKeyDown={onKeyDown}>
      <a className="ms-review__photo" href={`/admin/collections/products/${product.id}`} title="Abrir la ficha completa">
        {product.thumb ? <img src={product.thumb} alt="" width={72} height={72} /> : <span />}
      </a>

      <div className="ms-review__info">
        <a className="ms-review__name" href={`/admin/collections/products/${product.id}`}>
          {product.name}
        </a>
        <span className="ms-review__meta">
          {product.category ?? 'Sin categoría'}
          {product.views > 0 ? ` · ${product.views} visita${product.views === 1 ? '' : 's'}` : ''}
        </span>
        <div className="ms-review__branches" aria-label="Sucursales y bajo pedido">
          {branches.map((b) => {
            const checked = (values.branchIds ?? []).includes(b.id)
            return (
              <label key={b.id} className={`ms-review__branch${checked ? ' is-on' : ''}`}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => {
                    const prev = values.branchIds ?? []
                    const next = e.target.checked ? [...prev, b.id] : prev.filter((id) => id !== b.id)
                    setValues({ ...values, branchIds: next })
                  }}
                />
                <span>{b.name}</span>
              </label>
            )
          })}
          <label className={`ms-review__branch${values.madeToOrder ? ' is-on' : ''}`}>
            <input
              type="checkbox"
              checked={Boolean(values.madeToOrder)}
              onChange={(e) => setValues({ ...values, madeToOrder: e.target.checked })}
            />
            <span>Bajo pedido</span>
          </label>
        </div>
        {values.madeToOrder && (
          <input
            type="text"
            placeholder="Plazo: ej. 7 a 12 días hábiles"
            aria-label="Tiempo estimado bajo pedido"
            value={values.leadTime ?? ''}
            onChange={(e) => setValues({ ...values, leadTime: e.target.value })}
            style={{ marginTop: '0.35rem', height: '1.9rem', fontSize: '0.78rem' }}
          />
        )}
      </div>

      <label className="ms-review__field ms-review__field--price">
        <span>Precio</span>
        <input
          inputMode="decimal"
          placeholder="Consultar"
          value={values.price}
          aria-invalid={Boolean(err.price)}
          title={err.price}
          onChange={(e) => setValues({ ...values, price: e.target.value })}
        />
      </label>

      <label className="ms-review__field ms-review__field--sale">
        <span>Oferta</span>
        <input
          inputMode="decimal"
          placeholder="—"
          value={values.salePrice}
          aria-invalid={Boolean(err.salePrice)}
          title={err.salePrice}
          onChange={(e) => setValues({ ...values, salePrice: e.target.value })}
        />
      </label>

      <fieldset className="ms-review__stocks">
        <legend>Stock por talla</legend>
        {product.variants.length === 0 && <span className="ms-review__meta">Sin tallas: ábrelo para agregarlas</span>}
        {product.variants.map((v) => (
          <label key={v.id} className="ms-review__stock">
            <span>{v.label}</span>
            <input
              inputMode="numeric"
              value={values.stocks[v.id] ?? ''}
              aria-invalid={Boolean(err[`stock-${v.id}`])}
              onChange={(e) => setValues({ ...values, stocks: { ...values.stocks, [v.id]: e.target.value } })}
            />
          </label>
        ))}
      </fieldset>

      <label className="ms-review__field ms-review__field--status">
        <span>Estado</span>
        <select value={values.status} onChange={(e) => setValues({ ...values, status: e.target.value })}>
          {REVIEW_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>

      <div className="ms-review__save">
        <button type="button" className="ms-btn ms-btn--primary" disabled={!dirty || pending} onClick={save}>
          {pending ? 'Guardando…' : 'Guardar'}
        </button>
        <span role="status" className={`ms-review__msg${state && !state.ok ? ' is-error' : ''}`}>
          {state && !dirty ? state.message : state && !state.ok ? state.message : ''}
        </span>
        {state && !state.ok && Object.values(err).length > 0 && <span className="ms-review__msg is-error">{Object.values(err)[0]}</span>}
      </div>
    </li>
  )
}
