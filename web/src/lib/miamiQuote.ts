/**
 * Cotización de pedidos desde Miami.
 * Los porcentajes van en tanto por ciento (7 = 7 %). Los montos, en USD.
 * Los impuestos de importación son una ESTIMACIÓN: el valor real depende de la
 * categoría de courier vigente en Ecuador y debe confirmarse con el courier.
 */
export type MiamiQuoteInput = {
  usPrice: number // precio unitario en la tienda de EE. UU.
  quantity: number
  usTaxPct: number // impuesto de venta del estado (Florida ~6–7 %)
  shippingToMiami: number // envío de la tienda al casillero en Miami
  weightLb: number // peso total estimado
  courierRatePerLb: number // flete del courier por libra
  importTaxPct: number // impuestos de importación estimados sobre el valor
  marginPct: number // ganancia de la tienda sobre el costo
  minMargin?: number // ganancia mínima por pedido
  depositPct: number // anticipo que se cobra al aceptar
}

export type MiamiQuote = {
  productCost: number
  usTax: number
  shippingToMiami: number
  freight: number
  importTax: number
  cost: number
  margin: number
  total: number
  deposit: number
  balance: number
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

export function calculateMiamiQuote(input: MiamiQuoteInput): MiamiQuote {
  const numbers = Object.entries(input).filter(([, v]) => v !== undefined)
  for (const [key, value] of numbers) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new Error(`Valor inválido en "${key}": debe ser un número mayor o igual a 0.`)
    }
  }
  if (input.quantity < 1 || !Number.isInteger(input.quantity)) {
    throw new Error('La cantidad debe ser un número entero mayor o igual a 1.')
  }
  if (input.depositPct > 100) throw new Error('El anticipo no puede ser mayor al 100 %.')

  const productCost = round2(input.usPrice * input.quantity)
  const usTax = round2((productCost * input.usTaxPct) / 100)
  const shippingToMiami = round2(input.shippingToMiami)
  const freight = round2(input.weightLb * input.courierRatePerLb)
  // Base aproximada tipo CIF: valor de la mercadería + impuesto + envío hasta Miami + flete
  const importTax = round2(((productCost + usTax + shippingToMiami + freight) * input.importTaxPct) / 100)
  const cost = round2(productCost + usTax + shippingToMiami + freight + importTax)
  const margin = round2(Math.max((cost * input.marginPct) / 100, input.minMargin ?? 0))
  const total = round2(cost + margin)
  const deposit = round2((total * input.depositPct) / 100)

  return {
    productCost,
    usTax,
    shippingToMiami,
    freight,
    importTax,
    cost,
    margin,
    total,
    deposit,
    balance: round2(total - deposit),
  }
}
