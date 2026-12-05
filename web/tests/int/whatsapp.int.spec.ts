import { describe, expect, it } from 'vitest'

import { toInternational, whatsappLink } from '@/lib/whatsapp'

describe('whatsapp', () => {
  it('convierte números de Ecuador', () => {
    expect(toInternational('0996440430')).toBe('593996440430')
    expect(toInternational('099 644 0430 (POR CONFIRMAR)')).toBe('593996440430')
    expect(toInternational('+593 99 644 0430')).toBe('593996440430')
  })

  it('arma el enlace con el mensaje codificado', () => {
    expect(whatsappLink('0996440430', 'Hola, ¿tienen talla 40?')).toBe(
      'https://wa.me/593996440430?text=Hola%2C%20%C2%BFtienen%20talla%2040%3F',
    )
  })
})
