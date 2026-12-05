'use client'

import { useMemo } from 'react'
import * as THREE from 'three'

/**
 * Zapatilla "Mouse Shop runner", modelada a mano con formas extruidas (sin modelos de terceros).
 * Eje X: largo (talón -1.6, punta +1.6). Eje Y: alto. Eje Z: ancho.
 */
const COLORS = {
  upper: '#F3EFE6',
  midsole: '#FFFFFF',
  outsole: '#2A2A28',
  accent: '#F6C343',
  lining: '#E5482F',
  laces: '#121212',
}

function extrude(shape: THREE.Shape, depth: number, bevel: number, segments = 5) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.9,
    bevelSegments: segments,
    curveSegments: 28,
  })
  geo.translate(0, 0, -depth / 2)
  geo.computeVertexNormals()
  return geo
}

function useGeometries() {
  return useMemo(() => {
    const midsole = new THREE.Shape()
    midsole.moveTo(-1.5, 0)
    midsole.lineTo(1.15, 0)
    midsole.quadraticCurveTo(1.6, 0.02, 1.64, 0.26)
    midsole.lineTo(1.56, 0.33)
    midsole.lineTo(-1.42, 0.44)
    midsole.quadraticCurveTo(-1.64, 0.42, -1.62, 0.2)
    midsole.quadraticCurveTo(-1.6, 0, -1.5, 0)

    const outsole = new THREE.Shape()
    outsole.moveTo(-1.5, -0.08)
    outsole.lineTo(1.15, -0.08)
    outsole.quadraticCurveTo(1.66, -0.06, 1.7, 0.2)
    outsole.lineTo(1.62, 0.22)
    outsole.quadraticCurveTo(1.55, 0.02, 1.1, 0.02)
    outsole.lineTo(-1.5, 0.02)
    outsole.quadraticCurveTo(-1.66, 0.02, -1.6, -0.08)

    const upper = new THREE.Shape()
    upper.moveTo(-1.42, 0.36)
    upper.bezierCurveTo(-1.62, 0.72, -1.62, 1.18, -1.36, 1.3)
    upper.lineTo(-0.58, 1.14)
    upper.quadraticCurveTo(0.35, 1.02, 1.05, 0.7)
    upper.quadraticCurveTo(1.58, 0.5, 1.5, 0.3)
    upper.lineTo(-1.42, 0.36)

    const heel = new THREE.Shape()
    heel.moveTo(-1.42, 0.36)
    heel.bezierCurveTo(-1.6, 0.66, -1.6, 0.92, -1.5, 1.0)
    heel.lineTo(-0.95, 0.86)
    heel.quadraticCurveTo(-0.78, 0.6, -0.82, 0.38)
    heel.lineTo(-1.42, 0.36)

    const toe = new THREE.Shape()
    toe.moveTo(0.88, 0.34)
    toe.lineTo(1.5, 0.3)
    toe.quadraticCurveTo(1.5, 0.46, 1.04, 0.62)
    toe.quadraticCurveTo(0.9, 0.62, 0.88, 0.34)

    const tongue = new THREE.Shape()
    tongue.moveTo(-0.72, 1.0)
    tongue.quadraticCurveTo(-0.78, 1.42, -0.62, 1.5)
    tongue.quadraticCurveTo(-0.45, 1.52, -0.38, 1.36)
    tongue.lineTo(-0.1, 1.0)
    tongue.lineTo(-0.72, 1.0)

    return {
      tongue: extrude(tongue, 0.42, 0.08, 5),
      midsole: extrude(midsole, 1.0, 0.06),
      outsole: extrude(outsole, 1.1, 0.05),
      upper: extrude(upper, 0.74, 0.13, 7),
      heel: extrude(heel, 0.78, 0.13, 7),
      toe: extrude(toe, 0.78, 0.13, 7),
    }
  }, [])
}

export function Sneaker({ seal, ...props }: { seal?: THREE.Texture | null } & React.ComponentProps<'group'>) {
  const g = useGeometries()

  // Cordones repartidos sobre el empeine, siguiendo la pendiente.
  const laces = useMemo(() => {
    const from = new THREE.Vector2(-0.42, 1.27)
    const to = new THREE.Vector2(0.62, 0.95)
    const angle = Math.atan2(to.y - from.y, to.x - from.x)
    return Array.from({ length: 5 }, (_, i) => {
      const t = i / 4
      return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, angle }
    })
  }, [])

  return (
    <group {...props}>
      <mesh geometry={g.outsole} castShadow>
        <meshStandardMaterial color={COLORS.outsole} roughness={0.9} />
      </mesh>
      <mesh geometry={g.midsole} castShadow>
        <meshStandardMaterial color={COLORS.midsole} roughness={0.75} />
      </mesh>
      <mesh geometry={g.upper} castShadow>
        <meshStandardMaterial color={COLORS.upper} roughness={0.65} />
      </mesh>
      <mesh geometry={g.tongue} castShadow>
        <meshStandardMaterial color="#E6E0D3" roughness={0.8} />
      </mesh>
      <mesh geometry={g.heel} castShadow>
        <meshStandardMaterial color={COLORS.accent} roughness={0.5} />
      </mesh>
      <mesh geometry={g.toe} castShadow>
        <meshStandardMaterial color={COLORS.accent} roughness={0.5} />
      </mesh>

      {/* Boca de la zapatilla: forro rojo y hueco oscuro */}
      <group position={[-0.98, 1.27, 0]} rotation={[0, 0, -0.17]}>
        <mesh scale={[1.55, 1, 1]}>
          <torusGeometry args={[0.3, 0.07, 14, 40]} />
          <meshStandardMaterial color={COLORS.lining} roughness={0.7} />
        </mesh>
        <mesh scale={[1.55, 1, 1]} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <circleGeometry args={[0.3, 40]} />
          <meshStandardMaterial color="#141414" roughness={1} />
        </mesh>
      </group>

      {laces.map((l, i) => (
        <mesh key={i} position={[l.x, l.y, 0]} rotation={[Math.PI / 2, 0, l.angle]}>
          <capsuleGeometry args={[0.035, 0.56, 4, 10]} />
          <meshStandardMaterial color={COLORS.laces} roughness={0.8} />
        </mesh>
      ))}

      {/* Sello de la tienda en el talón, a ambos lados */}
      {seal &&
        [1, -1].map((side) => (
          <mesh key={side} position={[-1.18, 0.66, side * 0.526]} rotation={[0, side === 1 ? 0 : Math.PI, 0]}>
            <circleGeometry args={[0.17, 40]} />
            <meshStandardMaterial map={seal} roughness={0.5} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
        ))}
    </group>
  )
}
