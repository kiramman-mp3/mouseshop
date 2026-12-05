'use client'

import { useState } from 'react'

import { formatUSD } from '@/lib/format'
import { calculateMiamiQuote } from '@/lib/miamiQuote'

type Defaults = { usTaxPct: number; courierRatePerLb: number; importTaxPct: number; marginPct: number; minMargin: number; depositPct: number }

const input = 'h-12 w-full rounded-xl border-2 border-white/20 bg-white/10 px-4 text-hueso outline-none focus:border-queso'

/** Calculadora orientativa: usa las tarifas de Configuración. La cotización real la hace la tienda. */
export function Estimator({ defaults }: { defaults: Defaults }) {
  const [price, setPrice] = useState('60')
  const [weight, setWeight] = useState('2')

  let quote: ReturnType<typeof calculateMiamiQuote> | null = null
  const p = Number(price.replace(',', '.'))
  const w = Number(weight.replace(',', '.'))
  if (p > 0 && w > 0) {
    try {
      quote = calculateMiamiQuote({ usPrice: p, quantity: 1, shippingToMiami: 0, weightLb: w, ...defaults })
    } catch {
      quote = null
    }
  }

  return (
    <section aria-labelledby="estimado" className="flex flex-col gap-5 rounded-tarjeta bg-tinta p-6 text-hueso">
      <div>
        <h2 id="estimado" className="text-2xl">Calcula un estimado</h2>
        <p className="mt-1 text-sm text-hueso/60">Una idea rápida del precio final. La cotización exacta te la enviamos nosotros.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Precio en la tienda (USD)
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className={input} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Peso aproximado (lb)
          <input value={weight} onChange={(e) => setWeight(e.target.value)} inputMode="decimal" className={input} />
        </label>
      </div>
      <p className="-mt-2 text-xs text-hueso/50">Zapatillas con caja: 2 a 3 lb. Una prenda: menos de 1 lb. Un celular: 1 lb.</p>
      {quote ? (
        <dl className="flex flex-col gap-2 border-t border-white/10 pt-4 text-sm" aria-live="polite">
          <div className="flex justify-between"><dt className="text-hueso/70">Producto con impuesto de EE. UU.</dt><dd>{formatUSD(quote.productCost + quote.usTax)}</dd></div>
          <div className="flex justify-between"><dt className="text-hueso/70">Flete a Ecuador</dt><dd>{formatUSD(quote.freight)}</dd></div>
          {quote.importTax > 0 && <div className="flex justify-between"><dt className="text-hueso/70">Impuestos de importación</dt><dd>{formatUSD(quote.importTax)}</dd></div>}
          <div className="flex justify-between"><dt className="text-hueso/70">Nuestro servicio</dt><dd>{formatUSD(quote.margin)}</dd></div>
          <div className="mt-2 flex items-baseline justify-between border-t border-white/10 pt-3">
            <dt className="font-semibold">Total estimado</dt>
            <dd className="text-3xl font-bold text-queso">{formatUSD(quote.total)}</dd>
          </div>
          <p className="text-hueso/60">Anticipo para comprarlo: {formatUSD(quote.deposit)}. El resto, al recibirlo.</p>
        </dl>
      ) : (
        <p className="text-sm text-hueso/60">Escribe el precio y el peso para ver el estimado.</p>
      )}
    </section>
  )
}
