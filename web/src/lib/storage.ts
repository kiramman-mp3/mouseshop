/**
 * Fotos en la nube para producción. En local (sin S3_BUCKET) se guardan en web/media.
 * Funciona con cualquier almacenamiento compatible con S3: Cloudflare R2, AWS S3, Supabase...
 */
import { s3Storage } from '@payloadcms/storage-s3'
import type { Plugin } from 'payload'

type Env = Record<string, string | undefined>

/** Dirección pública de una foto cuando el bucket tiene dominio propio (por ejemplo, el de R2). */
export function publicFileURL(base: string, filename: string, prefix?: string) {
  return `${base.replace(/\/+$/, '')}/${[prefix, filename].filter((p): p is string => Boolean(p)).map((p) => encodeURIComponent(p)).join('/')}`
}

/**
 * Las variables mínimas para guardar en la nube; si falta alguna, se usa el disco.
 * S3_PUBLIC_URL es obligatoria: las fotos se sirven directo desde el bucket. Servirlas a través
 * de Next (/api/media/file) devolvía el cuerpo vacío en producción (probado el 5 de diciembre de 2026).
 */
export function storageEnabled(env: Env = process.env) {
  return Boolean(env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY && env.S3_PUBLIC_URL)
}

/**
 * El plugin se registra siempre (apagado en local) para que el mapa de componentes del panel
 * sea el mismo en desarrollo y en producción.
 */
export function storagePlugins(env: Env = process.env): Plugin[] {
  const publicUrl = env.S3_PUBLIC_URL ?? ''
  return [
    s3Storage({
      enabled: storageEnabled(env),
      // Agrega los campos del plugin aunque esté apagado: el esquema (y las migraciones) es el mismo en local y en producción.
      alwaysInsertFields: true,
      // El panel sube las fotos directo al bucket: en Vercel una petición no puede pasar de 4,5 MB.
      // Necesita CORS en el bucket para el dominio de la tienda (ver docs/despliegue.md).
      clientUploads: true,
      collections: {
        // Las fotos del catálogo se sirven directo desde el dominio público del bucket (más rápido y sin pasar por el servidor).
        media: {
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) => publicFileURL(publicUrl, filename, prefix),
        },
        // Los comprobantes y fotos privadas exigen sesión del personal y se abren con enlaces firmados temporales.
        'payment-proofs': {
          prefix: 'comprobantes',
          signedDownloads: true,
        },
      },
      bucket: env.S3_BUCKET ?? '',
      config: {
        endpoint: env.S3_ENDPOINT || undefined,
        region: env.S3_REGION || 'auto',
        forcePathStyle: Boolean(env.S3_ENDPOINT),
        credentials: { accessKeyId: env.S3_ACCESS_KEY_ID ?? '', secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? '' },
      },
    }),
  ]
}
