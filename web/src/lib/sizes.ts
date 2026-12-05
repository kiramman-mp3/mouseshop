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
