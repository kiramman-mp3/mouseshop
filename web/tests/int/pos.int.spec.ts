import { describe, expect, it } from 'vitest'

import { saleNumber } from '@/lib/codes'
import { buildCashFlowCsv, calculateInStoreSale, parsePosPeriod, summarizeCashFlow } from '@/lib/pos'

describe('ventas en local y descuentos en mostrador', () => {
  it('calcula descuentos por ítem (precio real menor al de catálogo) y descuento extra', () => {
    const res = calculateInStoreSale(
      [
        { quantity: 1, listPrice: 95, soldPrice: 80 }, // $15 de descuento en mostrador
        { quantity: 2, listPrice: 30, soldPrice: 25 }, // $10 de descuento (2 × $5)
      ],
      5, // $5 extra al total
    )
    expect(res.listSubtotal).toBe(155)
    expect(res.soldSubtotal).toBe(130)
    expect(res.itemDiscount).toBe(25)
    expect(res.extraDiscount).toBe(5)
    expect(res.totalDiscount).toBe(30)
    expect(res.total).toBe(125)
    expect(res.items[0].lineDiscount).toBe(15)
    expect(res.items[1].lineTotal).toBe(50)
  })

  it('no genera descuento negativo si se vende por encima del precio catálogo y evita totales negativos', () => {
    const res = calculateInStoreSale([{ quantity: 1, listPrice: 40, soldPrice: 45 }], 999)
    expect(res.itemDiscount).toBe(0)
    expect(res.extraDiscount).toBe(45)
    expect(res.total).toBe(0)
  })

  it('genera códigos LOC-AAMMDD-XXXX para ventas físicas', () => {
    expect(saleNumber(new Date('2026-12-13T15:00:00Z'))).toMatch(/^LOC-261213-[2-9A-HJ-NP-Z]{4}$/)
  })
})

describe('flujo de caja interno', () => {
  it('consolida ventas locales, pedidos web e ingresos/egresos manuales excluyendo anuladas y cancelados', () => {
    const summary = summarizeCashFlow({
      inStoreSales: [
        { total: 80, totalDiscount: 15, paymentMethod: 'efectivo', status: 'completada' },
        { total: 65, totalDiscount: 5, paymentMethod: 'deuna', status: 'completada' },
        { total: 200, totalDiscount: 0, paymentMethod: 'efectivo', status: 'anulada' },
      ],
      webOrders: [
        { total: 110, paymentMethod: 'transferencia', status: 'pagado' },
        { total: 50, paymentMethod: 'local', status: 'entregado' },
        { total: 90, paymentMethod: 'tarjeta', status: 'cancelado' },
      ],
      manualEntries: [
        { type: 'egreso', amount: 25, paymentMethod: 'efectivo' },
        { type: 'ingreso', amount: 40, paymentMethod: 'transferencia' },
      ],
    })

    expect(summary.localSalesTotal).toBe(145)
    expect(summary.localSalesCount).toBe(2)
    expect(summary.localDiscountsTotal).toBe(20)
    expect(summary.webOrdersTotal).toBe(160)
    expect(summary.webOrdersCount).toBe(2)
    expect(summary.manualIncomeTotal).toBe(40)
    expect(summary.manualExpenseTotal).toBe(25)
    expect(summary.grossIncome).toBe(345)
    expect(summary.netCashFlow).toBe(320)
    expect(summary.byPaymentMethod).toEqual({
      efectivo: 105, // 80 local + 50 web local - 25 egreso
      deuna: 65,
      transferencia: 150, // 110 web + 40 ingreso manual
      tarjeta: 0,
      'contra-entrega': 0,
    })
  })

  it('exporta CSV válido con BOM UTF-8 y escapa comas y comillas', () => {
    const csv = buildCashFlowCsv([
      {
        id: '1',
        date: '2026-12-13',
        source: 'Venta local',
        reference: 'LOC-261213-ABCD',
        description: 'Cliente "VIP", rebaja',
        paymentMethod: 'efectivo',
        discount: 15,
        amount: 80,
      },
    ])
    expect(csv.startsWith('\uFEFFFecha,Origen,Referencia')).toBe(true)
    expect(csv).toContain('"Cliente ""VIP"", rebaja"')
    expect(csv).toContain('15.00,80.00')
  })

  it('parsea periodos de caja con valor por defecto mes', () => {
    expect(parsePosPeriod('hoy')).toBe('hoy')
    expect(parsePosPeriod('7d')).toBe('7d')
    expect(parsePosPeriod('todo')).toBe('todo')
    expect(parsePosPeriod('invalido')).toBe('mes')
  })
})
