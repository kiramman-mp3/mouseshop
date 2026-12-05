const amountFormat = new Intl.NumberFormat('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Formatea un monto en dólares con el formato de Ecuador: 1250.5 → "$1.250,50". */
export const formatUSD = (amount: number): string => `$${amountFormat.format(amount)}`

/** % de descuento redondeado entre precio normal y de oferta. */
export const discountPct = (price: number, salePrice: number): number =>
  price > 0 && salePrice < price ? Math.round(((price - salePrice) / price) * 100) : 0
