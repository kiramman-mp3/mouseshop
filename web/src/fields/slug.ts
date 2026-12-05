import type { CollectionSlug, Field } from 'payload'

export const toSlug = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' y ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Devuelve `base`, o `base-2`, `base-3`… si ya está ocupado. */
export async function uniqueSlug(base: string, isTaken: (slug: string) => Promise<boolean>): Promise<string> {
  let candidate = base
  for (let n = 2; await isTaken(candidate); n++) candidate = `${base}-${n}`
  return candidate
}

/**
 * Campo slug que se completa solo a partir de otro campo (por defecto `name`).
 * Si el slug ya existe en la colección, agrega un número al final.
 */
export const slugField = (from = 'name'): Field => ({
  name: 'slug',
  type: 'text',
  index: true,
  unique: true,
  admin: { position: 'sidebar', description: 'Se genera solo a partir del nombre.' },
  hooks: {
    beforeValidate: [
      async ({ value, data, collection, originalDoc, req }) => {
        const source = typeof value === 'string' && value.trim() ? value : data?.[from]
        if (typeof source !== 'string' || !source.trim()) return value
        const base = toSlug(source)
        if (!collection) return base
        return uniqueSlug(base, async (slug) => {
          const found = await req.payload.find({
            collection: collection.slug as CollectionSlug,
            where: { slug: { equals: slug }, ...(originalDoc?.id ? { id: { not_equals: originalDoc.id } } : {}) },
            limit: 1,
            depth: 0,
            req,
          })
          return found.totalDocs > 0
        })
      },
    ],
  },
})
