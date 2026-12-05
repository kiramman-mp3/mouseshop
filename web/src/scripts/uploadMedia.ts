/**
 * Sube las fotos de web/media al bucket de producción (Cloudflare R2, S3...).
 * Se usa una sola vez, al pasar la tienda de local a internet. No vuelve a subir las que ya están.
 *
 *   node --env-file=.env.production --import=tsx src/scripts/uploadMedia.ts
 *   DRY_RUN=1 ... (solo cuenta lo que subiría)
 */
import { HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { readdir, readFile } from 'fs/promises'
import path from 'path'

import { storageEnabled } from '../lib/storage'

const MEDIA_DIR = path.resolve(process.cwd(), 'media')
const CONCURRENCY = 6
const TYPES: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif' }

async function main() {
  if (!storageEnabled()) throw new Error('Faltan S3_BUCKET, S3_ACCESS_KEY_ID o S3_SECRET_ACCESS_KEY.')
  const dryRun = process.env.DRY_RUN === '1'
  const client = new S3Client({
    endpoint: process.env.S3_ENDPOINT || undefined,
    region: process.env.S3_REGION || 'auto',
    forcePathStyle: Boolean(process.env.S3_ENDPOINT),
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! },
  })
  const Bucket = process.env.S3_BUCKET!
  const files = (await readdir(MEDIA_DIR)).filter((f) => TYPES[path.extname(f).toLowerCase()])
  let uploaded = 0
  let skipped = 0
  let failed = 0

  const queue = [...files]
  async function worker() {
    for (let Key = queue.shift(); Key; Key = queue.shift()) {
      try {
        const exists = await client.send(new HeadObjectCommand({ Bucket, Key })).then(
          () => true,
          () => false,
        )
        if (exists) {
          skipped++
          continue
        }
        if (!dryRun) {
          await client.send(
            new PutObjectCommand({
              Bucket,
              Key,
              Body: await readFile(path.join(MEDIA_DIR, Key)),
              ContentType: TYPES[path.extname(Key).toLowerCase()],
              CacheControl: 'public, max-age=31536000, immutable',
            }),
          )
        }
        uploaded++
        if (uploaded % 100 === 0) console.log(`${uploaded} subidas...`)
      } catch (err) {
        failed++
        console.error(`No se pudo subir ${Key}:`, (err as Error).message)
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  console.log(`${dryRun ? '[simulación] ' : ''}${uploaded} subidas, ${skipped} ya estaban, ${failed} con error, de ${files.length} archivos.`)
  if (failed) process.exitCode = 1
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
