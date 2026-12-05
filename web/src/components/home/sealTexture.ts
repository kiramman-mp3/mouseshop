import * as THREE from 'three'

/** Dibuja el sello de la marca sobre fondo queso en un canvas y lo devuelve como textura. */
export function loadSealTexture(src = '/brand/mouseshop-sello.svg', background = '#F6C343'): Promise<THREE.CanvasTexture> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const size = 1024
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = background
      ctx.beginPath()
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
      ctx.fill()
      const pad = size * 0.04
      ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2)
      const texture = new THREE.CanvasTexture(canvas)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = 8
      resolve(texture)
    }
    img.onerror = reject
    img.src = src
  })
}
