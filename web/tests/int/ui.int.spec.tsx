import { cleanup, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'

import { Price } from '@/components/ui/Price'
import { ProductCard } from '@/components/ui/ProductCard'

afterEach(cleanup)

const card = {
  href: '/producto/samba',
  name: 'Adidas Samba',
  brand: 'Adidas',
  image: { src: '/brand/mouseshop-sello.svg', alt: 'Adidas Samba' },
  price: 125,
}

describe('Price', () => {
  it('muestra "Consultar precio" si no hay precio', () => {
    render(<Price price={null} />)
    expect(screen.getByText('Consultar precio')).toBeTruthy()
  })

  it('muestra la oferta y tacha el precio normal', () => {
    render(<Price price={125} salePrice={100} />)
    expect(screen.getByText('$100,00')).toBeTruthy()
    expect(screen.getByText('$125,00').tagName).toBe('S')
  })
})

describe('ProductCard', () => {
  it('muestra nombre, precio y enlace, sin repetir la marca que ya dice el nombre', () => {
    render(<ProductCard {...card} />)
    expect(screen.getByRole('link').getAttribute('href')).toBe('/producto/samba')
    expect(screen.getByRole('heading', { name: 'Adidas Samba' })).toBeTruthy()
    expect(screen.queryByText('Adidas')).toBeNull()
    expect(screen.getByText('$125,00')).toBeTruthy()
  })

  it('muestra la marca cuando el nombre no la dice', () => {
    render(<ProductCard {...card} name="Zapatilla Samba" />)
    expect(screen.getByText('Adidas')).toBeTruthy()
  })

  it('muestra el % de descuento y "Última unidad"', () => {
    render(<ProductCard {...card} salePrice={100} stockLeft={1} />)
    expect(screen.getByText('-20 %')).toBeTruthy()
    expect(screen.getByText('Última unidad')).toBeTruthy()
  })

  it('si está agotado no muestra oferta ni stock', () => {
    render(<ProductCard {...card} salePrice={100} stockLeft={1} soldOut />)
    expect(screen.getByText('Agotado')).toBeTruthy()
    expect(screen.queryByText('-20 %')).toBeNull()
    expect(screen.queryByText('Última unidad')).toBeNull()
  })
})
