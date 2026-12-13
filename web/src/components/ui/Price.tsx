import { discountPct, formatUSD } from '@/lib/format'

type Props = { price?: number | null; salePrice?: number | null; size?: 'sm' | 'lg' }

export function Price({ price, salePrice, size = 'sm' }: Props) {
  const big = size === 'lg'
  if (price == null) {
    return <span className={`font-semibold text-raton ${big ? 'text-lg' : 'text-sm'}`}>Consultar precio</span>
  }
  const onSale = salePrice != null && salePrice < price
  return (
    <span className="inline-flex items-baseline gap-2 tabular-nums">
      <span className={`font-bold ${onSale ? 'text-oferta' : ''} ${big ? 'text-3xl' : 'text-lg'}`}>
        {formatUSD(onSale ? salePrice : price)}
      </span>
      {onSale && (
        <>
          <s className={`text-raton ${big ? 'text-lg' : 'text-sm'}`}>{formatUSD(price)}</s>
          <span className="sr-only">Descuento de {discountPct(price, salePrice)} %</span>
        </>
      )}
    </span>
  )
}
