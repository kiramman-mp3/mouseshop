import { describe, expect, it } from 'vitest'

import { brandDisplayName, mapCatalogRow, parseTech, type CatalogRow } from '@/lib/catalogImport'

const row = (over: Partial<CatalogRow>): CatalogRow => ({
  id: 1,
  categoria: 'Calzado',
  subcategoria: 'Zapatillas',
  publico: 'Mujer',
  marca: 'GUK',
  producto: 'Zapatilla GUK para dama',
  tallas: 'Tallas disponibles en 36.5- 38.5 y 39EUR',
  precio_usd: null,
  descripcion_chat: 'Zapatilla GUK para dama / Tallas…',
  notas_foto: '',
  fecha_publicacion: '6/7/26',
  foto: 'fotos/Calzado/Zapatillas/001-guk.jpg',
  ...over,
})

describe('brandDisplayName', () => {
  it('pasa a formato título y respeta siglas y apóstrofos', () => {
    expect(brandDisplayName("VICTORIA'S SECRET")).toBe("Victoria's Secret")
    expect(brandDisplayName('MARX & DUTCH')).toBe('Marx & Dutch')
    expect(brandDisplayName('HP')).toBe('HP')
    expect(brandDisplayName('5.11')).toBe('5.11')
    expect(brandDisplayName("LEVI'S")).toBe("Levi's")
  })
})

describe('parseTech', () => {
  it('lee capacidad, batería, chip y condición de un celular usado', () => {
    expect(parseTech('TECNOLOGIA celular iPhone 16 Pro Max 256GB bateria 87% chip virtual', 'Celulares')).toEqual({
      storage: '256 GB',
      batteryHealth: 87,
      sim: 'esim',
      condition: 'usado',
      specs: 'iPhone 16 Pro Max 256GB bateria 87% chip virtual',
    })
  })

  it('reconoce sellado y lo que incluye', () => {
    const t = parseTech('TECNOLOGIA celular iPhone 17 Pro Max 256GB bateria 100% naranja, incluye caja y cable; "Precio BOMBA"', 'Celulares')
    expect(t.condition).toBeUndefined()
    expect(t.includes).toBe('caja y cable')
    expect(parseTech('Samsung Galaxy S25 FE sellado 512GB negro', 'Celulares').condition).toBe('sellado')
  })

  it('en laptops no confunde la RAM con la capacidad', () => {
    const t = parseTech('TECNOLOGIA laptop HP Victus 16 i7-11800H RTX 3060 6GB 16GB RAM', 'Laptops')
    expect(t.storage).toBeUndefined()
    expect(t.specs).toContain('RTX 3060')
  })
})

describe('mapCatalogRow', () => {
  it('mapea un producto general como borrador sin precio', () => {
    const p = mapCatalogRow(row({}))!
    expect(p.name).toBe('Zapatilla GUK para dama')
    expect(p.brandName).toBe('GUK')
    expect(p.audience).toBe('mujer')
    expect(p.kind).toBe('general')
    expect(p.price).toBeNull()
    expect(p.tech).toBeNull()
    expect(p.source.sizes).toBe('Tallas disponibles en 36.5- 38.5 y 39EUR')
  })

  it('marca tecnología y conserva el precio leído de la etiqueta', () => {
    const p = mapCatalogRow(
      row({ categoria: 'Tecnología', subcategoria: 'Accesorios tech', publico: '', marca: 'AMAZON', producto: 'Amazon Fire TV Stick 4K', precio_usd: 45, notas_foto: 'TECNOLOGIA Amazon Fire TV Stick 4K' }),
    )!
    expect(p.kind).toBe('tecnologia')
    expect(p.price).toBe(45)
    expect(p.audience).toBeNull()
    expect(p.brandName).toBe('Amazon')
    expect(p.tech?.specs).toBe('Amazon Fire TV Stick 4K')
  })

  it('escribe la marca del nombre en formato título', () => {
    const p = mapCatalogRow(row({ marca: "VICTORIA'S SECRET", producto: "Perfume VICTORIA'S SECRET XO Victoria 50ml dama" }))!
    expect(p.name).toBe("Perfume Victoria's Secret XO Victoria 50ml dama")
  })

  it('no cambia "iPhone" por "IPhone" y pone mayúscula inicial al resto', () => {
    expect(mapCatalogRow(row({ marca: 'APPLE', producto: 'iPhone 15 Pro 256GB' }))!.name).toBe('iPhone 15 Pro 256GB')
    expect(mapCatalogRow(row({ marca: '', producto: 'cubo cargador USB-C' }))!.name).toBe('Cubo cargador USB-C')
  })

  it('omite afiches y anuncios', () => {
    expect(mapCatalogRow(row({ categoria: 'No es producto' }))).toBeNull()
  })
})
