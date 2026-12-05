import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { es } from '@payloadcms/translations/languages/es'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Categories } from './collections/Categories'
import { Brands } from './collections/Brands'
import { Products } from './collections/Products'
import { Customers } from './collections/Customers'
import { Orders } from './collections/Orders'
import { Coupons } from './collections/Coupons'
import { MiamiRequests } from './collections/MiamiRequests'
import { Settings } from './globals/Settings'
import { storagePlugins } from './lib/storage'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' · Mouse Shop', icons: [{ rel: 'icon', type: 'image/svg+xml', url: '/brand/mouseshop-sello-negativo-fondo.svg' }] },
    components: {
      graphics: {
        Logo: '/components/admin/Graphics#AdminLogo',
        Icon: '/components/admin/Graphics#AdminIcon',
      },
      beforeDashboard: ['/components/admin/Dashboard#Dashboard'],
      afterNavLinks: ['/components/admin/review/ReviewNavLink#ReviewNavLink'],
      views: {
        revision: { Component: '/components/admin/review/ReviewView#ReviewView', path: '/revision' },
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Orders, MiamiRequests, Customers, Coupons, Products, Categories, Brands, Media, Users],
  globals: [Settings],
  editor: lexicalEditor(),
  // Correo real solo si hay servidor SMTP configurado; si no, Payload escribe los correos en la consola.
  email: process.env.SMTP_HOST
    ? nodemailerAdapter({
        defaultFromAddress: process.env.SMTP_FROM || 'avisos@mouseshop.ec',
        defaultFromName: 'Mouse Shop',
        transportOptions: {
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT) === 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        },
      })
    : undefined,
  i18n: {
    supportedLanguages: { es },
    fallbackLanguage: 'es',
  },
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    // En producción aplica las migraciones al arrancar; en desarrollo el esquema se sincroniza solo.
    prodMigrations: migrations,
  }),
  sharp,
  // Fotos en la nube solo si hay credenciales (producción); en local van a web/media.
  plugins: [...storagePlugins()],
})
