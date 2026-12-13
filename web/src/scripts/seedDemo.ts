/**
 * Prepara la DEMO local:
 *  1. Publica los productos importados que siguen en borrador, con una variante por talla (stock 1).
 *  2. Marca como destacados los 12 ingresos más recientes.
 *  3. Carga en Configuración valores de ejemplo marcados "POR CONFIRMAR".
 *
 * Uso (desde web/): npm run seed:demo
 * Solo toca productos en borrador sin variantes y campos de Configuración vacíos: se puede repetir.
 */
import { getPayload } from 'payload'

import config from '@payload-config'
import { parseSizes } from '../lib/sizes'

const payload = await getPayload({ config })

// 1 y 2. Productos
const { docs } = await payload.find({
  collection: 'products',
  where: { and: [{ status: { equals: 'borrador' } }, { 'source.photoId': { exists: true } }] },
  pagination: false,
  depth: 0,
  sort: '-source.photoId',
})

let published = 0
for (const [i, p] of docs.entries()) {
  if (p.variants && p.variants.length > 0) continue
  const sizes = parseSizes(p.source?.sizes ?? '')
  const variants = sizes.length ? sizes.map((size) => ({ size, stock: 1 })) : [{ stock: 1 }]
  await payload.update({
    collection: 'products',
    id: p.id,
    data: { variants, status: 'publicado', featured: i < 12 },
    depth: 0,
  })
  published++
}
console.log(`Productos publicados: ${published}`)

// 3. Configuración de ejemplo
const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
const POR_CONFIRMAR = 'POR CONFIRMAR'
await payload.updateGlobal({
  slug: 'settings',
  data: {
    whatsapp: settings.whatsapp || '0996440430',
    hours: settings.hours || `Lunes a sábado, 9:00 a 19:00 (${POR_CONFIRMAR})`,
    social: {
      facebook: settings.social?.facebook || 'https://www.facebook.com/share/1CKVrTre2y/',
      tiktok: settings.social?.tiktok || 'https://www.tiktok.com/@mouseshopquero',
      instagram: settings.social?.instagram || '',
    },
    deuna: {
      holder: settings.deuna?.holder || `Mouse Shop (${POR_CONFIRMAR})`,
      phone: settings.deuna?.phone || `0996440430 (${POR_CONFIRMAR})`,
    },
    bankAccounts: settings.bankAccounts?.length
      ? settings.bankAccounts
      : [{ bank: `Banco Pichincha (${POR_CONFIRMAR})`, type: 'ahorros', number: '0000000000', holder: POR_CONFIRMAR }],
    freeShippingFrom: settings.freeShippingFrom ?? null,
    shippingZones: settings.shippingZones?.length
      ? settings.shippingZones
      : [
          { name: 'Tungurahua', price: 0, days: '1 a 2 días', provinces: ['Tungurahua'] },
          {
            name: 'Sierra',
            price: 5,
            days: '1 a 3 días',
            provinces: ['Azuay', 'Bolívar', 'Cañar', 'Carchi', 'Chimborazo', 'Cotopaxi', 'Imbabura', 'Loja', 'Pichincha', 'Santo Domingo de los Tsáchilas'],
          },
          { name: 'Costa', price: 6, days: '2 a 3 días', provinces: ['El Oro', 'Esmeraldas', 'Guayas', 'Los Ríos', 'Manabí', 'Santa Elena'] },
          { name: 'Amazonía', price: 7, days: '2 a 4 días', provinces: ['Morona Santiago', 'Napo', 'Orellana', 'Pastaza', 'Sucumbíos', 'Zamora Chinchipe'] },
          { name: 'Galápagos', price: 15, days: '4 a 7 días', provinces: ['Galápagos'] },
        ],
    miami: {
      enabled: settings.miami?.enabled ?? true,
      courierName: settings.miami?.courierName || POR_CONFIRMAR,
      courierRatePerLb: settings.miami?.courierRatePerLb ?? 5.5,
      usTaxPct: settings.miami?.usTaxPct ?? 7,
      importTaxPct: settings.miami?.importTaxPct ?? 0,
      marginPct: settings.miami?.marginPct ?? 15,
      minMargin: settings.miami?.minMargin ?? 10,
      depositPct: settings.miami?.depositPct ?? 50,
      quoteValidHours: settings.miami?.quoteValidHours ?? 48,
      deliveryTime: settings.miami?.deliveryTime || '10 a 15 días hábiles',
      terms:
        settings.miami?.terms ||
        `Cotizamos en máximo 24 horas. Para comprar pedimos un anticipo y el saldo se paga al recibir. Los precios de las tiendas de EE. UU. cambian, por eso cada cotización tiene vigencia. Condiciones de anticipo y devoluciones: ${POR_CONFIRMAR}.`,
    },
  },
})
console.log('Configuración de ejemplo cargada')
process.exit(0)
