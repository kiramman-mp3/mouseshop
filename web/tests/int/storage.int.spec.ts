import { describe, expect, it } from 'vitest'

import { publicFileURL, storageEnabled, storagePlugins } from '@/lib/storage'

const full = { S3_BUCKET: 'fotos', S3_ACCESS_KEY_ID: 'id', S3_SECRET_ACCESS_KEY: 'secreto', S3_PUBLIC_URL: 'https://fotos.mouseshop.ec' }

describe('almacenamiento de fotos', () => {
  it('usa el disco si faltan las credenciales', () => {
    expect(storageEnabled({})).toBe(false)
    expect(storageEnabled({ S3_BUCKET: 'fotos' })).toBe(false)
    // Sin dominio público tampoco: servir fotos a través de Next no funciona.
    expect(storageEnabled({ ...full, S3_PUBLIC_URL: '' })).toBe(false)
    expect(storagePlugins({})).toHaveLength(1) // registrado pero apagado
  })

  it('activa la nube con bucket, credenciales y dominio público', () => {
    expect(storageEnabled(full)).toBe(true)
    expect(storagePlugins(full)).toHaveLength(1)
  })

  it('arma la dirección pública sin barras dobles y con el nombre codificado', () => {
    expect(publicFileURL('https://fotos.mouseshop.ec/', 'zapato 1.jpg')).toBe('https://fotos.mouseshop.ec/zapato%201.jpg')
    expect(publicFileURL('https://fotos.mouseshop.ec', 'a.jpg', 'media')).toBe('https://fotos.mouseshop.ec/media/a.jpg')
  })
})
