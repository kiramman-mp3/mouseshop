/**
 * Lee las tallas del texto que se publicaba en WhatsApp y devuelve una lista ordenada y sin repetir.
 * Ejemplos: "Tallas disponibles en 36.5- 38.5 y 39EUR" → ["36.5 EUR", "38.5 EUR", "39 EUR"].
 * Si no reconoce ninguna, devuelve [] (producto de talla única).
 */
const LETTERS = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']

const uniq = (list: string[]) => [...new Set(list)]

export function parseSizes(raw: string): string[] {
  if (!raw) return []
  // Si el texto describe el producto antes de las tallas ("Pupillo NIKE…; Tallas en 33.5 - 35.5"), usar lo último.
  let t = raw.split(';').pop()!.replace(/\s+/g, ' ').trim()

  // Niños: "4-5 años", "Talla para 2 y 4 años"
  if (/años/i.test(t)) {
    const out: string[] = []
    t = t.replace(/(\d+)\s*-\s*(\d+)/g, (_, a, b) => {
      out.push(`${a}-${b} años`)
      return ' '
    })
    for (const m of t.matchAll(/\b(\d{1,2})\b/g)) out.push(`${m[1]} años`)
    return uniq(out)
  }

  // Jeans: "W24-L28", "30-30", "8S-W29", "0R-W25"
  const jeans = [...t.matchAll(/\b(W\d{2}-L\d{2}|\d{1,2}[A-Z]?-W\d{2}|\d{2}-\d{2})\b/gi)].map((m) => m[1].toUpperCase())
  if (jeans.length) return uniq(jeans)

  // Misma talla en dos medidas: "9US o 42.5EUR"
  const pair = t.match(/(\d+(?:\.\d)?)\s*US\s*o\s*(\d+(?:\.\d)?)\s*EUR/i)
  if (pair) return [`${pair[1]} US / ${pair[2]} EUR`]

  const unit = /EUR/i.test(t) ? 'EUR' : /\d\s*\.?\s*US\b/i.test(t) ? 'US' : ''
  // "6Y" (talla juvenil) va pegado y en mayúscula, para no confundirlo con la "y" de "38 y 39".
  const numbers = [...t.matchAll(/(\d+(?:\.\d)?)\.?(Y(?![a-zA-Z]))?/g)].map((m) => {
    const n = m[1]
    if (m[2]) return `${n}Y`
    return unit ? `${n} ${unit}` : n
  })
  if (numbers.length) {
    return uniq(numbers).sort((a, b) => parseFloat(a) - parseFloat(b))
  }

  // Letras: "XL - S y L", "SyM", "XS-S y M"
  const spaced = t.replace(/([A-Z])y([A-Z])/g, '$1 $2').replace(/-/g, ' ')
  const letters = [...spaced.matchAll(/\b(XXXL|XXL|XXS|XL|XS|S|M|L)\b/g)].map((m) => m[1])
  return uniq(letters).sort((a, b) => LETTERS.indexOf(a) - LETTERS.indexOf(b))
}

/**
 * Tallas para filtrar: "9 US / 42.5 EUR" cuenta como "9 US" y como "42.5 EUR".
 * Sin talla (talla única) no genera ninguna.
 */
export function sizeTokens(size: string | null | undefined): string[] {
  if (!size?.trim()) return []
  return size.split(' / ').map((s) => s.trim()).filter(Boolean)
}

export type SizeGroup = 'Letras' | 'EUR' | 'US' | 'Niños' | 'Otras'

export const SIZE_GROUP_ORDER: SizeGroup[] = ['Letras', 'EUR', 'US', 'Niños', 'Otras']

export function sizeGroup(token: string): SizeGroup {
  if (LETTERS.includes(token)) return 'Letras'
  if (/^\d+(\.\d)?\s*EUR$/.test(token)) return 'EUR'
  if (/^\d+(\.\d)?\s*US$/.test(token)) return 'US'
  if (/años$/.test(token) || /^\d+(\.\d)?Y$/.test(token)) return 'Niños'
  return 'Otras'
}

/** Ordena tallas dentro de su grupo: letras de XXS a XXXL, números de menor a mayor. */
export function compareSizes(a: string, b: string): number {
  const ga = SIZE_GROUP_ORDER.indexOf(sizeGroup(a))
  const gb = SIZE_GROUP_ORDER.indexOf(sizeGroup(b))
  if (ga !== gb) return ga - gb
  if (sizeGroup(a) === 'Letras') return LETTERS.indexOf(a) - LETTERS.indexOf(b)
  const na = parseFloat(a)
  const nb = parseFloat(b)
  if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb
  return a.localeCompare(b, 'es')
}

/** ¿Tiene el producto stock en esa talla? */
export function hasSizeInStock(variants: { size?: string | null; stock?: number | null }[] | null | undefined, token: string) {
  return (variants ?? []).some((v) => (v.stock ?? 0) > 0 && sizeTokens(v.size).includes(token))
}
