/**
 * Convierte una fila de catalogo/catalogo.json (extraída del grupo de WhatsApp)
 * en los datos de un producto del panel. Función pura: sin acceso a la base.
 */

export type CatalogRow = {
  id: number
  categoria: string
  subcategoria: string
  publico: string
  marca: string
  producto: string
  tallas: string
  precio_usd: number | null
  descripcion_chat: string
  notas_foto: string
  fecha_publicacion: string
  foto: string
}

export type Audience = 'hombre' | 'mujer' | 'unisex' | 'nino' | 'nina' | 'ninos' | 'bebe'
export type TechCondition = 'nuevo' | 'sellado' | 'open-box' | 'usado'
export type Sim = 'fisico' | 'esim' | 'ambos' | 'no-aplica'

export type MappedProduct = {
  photoId: number
  name: string
  brandName: string | null
  category: { main: string; sub: string }
  audience: Audience | null
  kind: 'general' | 'tecnologia'
  price: number | null
  tech: {
    condition?: TechCondition
    storage?: string
    batteryHealth?: number
    sim?: Sim
    includes?: string
    specs?: string
  } | null
  source: { photoId: number; publishedAt: string; caption: string; sizes: string; notes: string }
  photoPath: string
}

/** Categorías que no se importan (afiches, anuncios). */
export const SKIPPED_CATEGORIES = ['No es producto', 'Por revisar']

/** Orden de las categorías principales en la web. */
export const CATEGORY_ORDER = ['Calzado', 'Ropa', 'Tecnología', 'Accesorios', 'Perfumes y cuidado personal', 'Deportes']

const AUDIENCE: Record<string, Audience> = {
  Hombre: 'hombre',
  Mujer: 'mujer',
  Unisex: 'unisex',
  Niño: 'nino',
  Niña: 'nina',
  'Niños (unisex)': 'ninos',
  Bebé: 'bebe',
}

/** Marcas que se escriben en mayúsculas. */
const UPPERCASE_BRANDS = new Set(['HP', 'GUK', 'INC', 'GAP', 'ASUS', 'HFX'])

/** "VICTORIA'S SECRET" → "Victoria's Secret"; respeta siglas como HP. */
export function brandDisplayName(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (UPPERCASE_BRANDS.has(word) || !/[A-Z]/.test(word)) return word
      return word.charAt(0) + word.slice(1).toLowerCase()
    })
    .join(' ')
}

const clean = (s: string) => s.replace(/\s+/g, ' ').trim()

/** Nombre del producto con la primera letra en mayúscula y sin espacios dobles. */
export function productName(row: CatalogRow): string {
  let name = clean(row.producto) || clean(`${row.subcategoria} ${row.marca}`) || `Producto ${row.id}`
  // "Perfume VICTORIA'S SECRET XO" → "Perfume Victoria's Secret XO"
  const brand = row.marca.trim()
  if (brand) name = name.split(brand).join(brandDisplayName(brand))
  // No tocar marcas como iPhone o iPad (minúscula seguida de mayúscula).
  if (/^[a-z][A-Z]/.test(name)) return name
  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** Lee los datos de tecnología que se anotaron en la foto o en el texto. */
export function parseTech(text: string, sub: string): NonNullable<MappedProduct['tech']> {
  const t = text.replace(/^TECNOLOGIA\s+(celular|laptop|tablet|smartwatch|consola|accesorio:?)?\s*/i, '')
  const tech: NonNullable<MappedProduct['tech']> = {}

  const battery = t.match(/bater[ií]a\s*(\d{2,3})\s*%/i)
  if (battery) tech.batteryHealth = Math.min(100, Number(battery[1]))

  // En laptops el primer "GB" suele ser la RAM: la capacidad queda en especificaciones.
  if (sub !== 'Laptops') {
    const storage = t.match(/(\d+)\s?(GB|TB)\b/i)
    if (storage) tech.storage = `${storage[1]} ${storage[2].toUpperCase()}`
  }

  if (/chip virtual|e-?sim/i.test(t)) tech.sim = 'esim'
  else if (/chip f[ií]sico/i.test(t)) tech.sim = 'fisico'

  if (/sellad/i.test(t)) tech.condition = 'sellado'
  else if (/open\s?box/i.test(t)) tech.condition = 'open-box'
  else if (tech.batteryHealth != null && tech.batteryHealth < 100) tech.condition = 'usado'

  const includes = t.match(/incluye\s+([^;"]+)/i)
  if (includes) tech.includes = clean(includes[1]).replace(/[.,]$/, '')

  const specs = clean(t.split(';')[0])
  if (specs) tech.specs = specs
  return tech
}

export function mapCatalogRow(row: CatalogRow): MappedProduct | null {
  if (SKIPPED_CATEGORIES.includes(row.categoria)) return null
  const isTech = row.categoria === 'Tecnología'
  const name = productName(row)
  return {
    photoId: row.id,
    name,
    brandName: row.marca.trim() ? brandDisplayName(row.marca) : null,
    category: { main: row.categoria, sub: row.subcategoria },
    audience: AUDIENCE[row.publico] ?? null,
    kind: isTech ? 'tecnologia' : 'general',
    price: typeof row.precio_usd === 'number' && row.precio_usd > 0 ? row.precio_usd : null,
    tech: isTech ? parseTech(row.notas_foto || row.producto, row.subcategoria) : null,
    source: {
      photoId: row.id,
      publishedAt: row.fecha_publicacion,
      caption: row.descripcion_chat.trim(),
      sizes: clean(row.tallas),
      notes: row.notas_foto.trim(),
    },
    photoPath: row.foto,
  }
}
