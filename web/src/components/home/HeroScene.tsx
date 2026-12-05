'use client'

import { ContactShadows, Float, Image as DreiImage } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useRouter } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

import { loadSealTexture } from './sealTexture'
import { Sneaker } from './Sneaker'

export type FloatingProduct = { image: string; href: string; name: string }

const CARD_SLOTS: { position: [number, number, number]; rotation: number; scale: number }[] = [
  { position: [-2.4, 1.5, -1.4], rotation: 0.16, scale: 1.1 },
  { position: [2.6, -1.0, -0.8], rotation: -0.12, scale: 1.0 },
  { position: [-2.6, -1.35, -0.9], rotation: -0.1, scale: 0.9 },
  { position: [-0.2, 2.3, -3.2], rotation: 0.06, scale: 1.0 },
  { position: [3.3, 2.0, -3.4], rotation: -0.18, scale: 0.9 },
]

function SealCoin({ texture }: { texture: THREE.Texture }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.45
  })
  const side = new THREE.MeshStandardMaterial({ color: '#DCA82A', metalness: 0.55, roughness: 0.35 })
  const face = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.45, metalness: 0.1 })
  return (
    <group position={[2.1, 1.35, -2.2]} rotation={[0.1, 0, -0.12]}>
      <group ref={ref}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={[side, face, face]}>
          <cylinderGeometry args={[0.85, 0.85, 0.14, 72]} />
        </mesh>
      </group>
    </group>
  )
}

/** Gira el cilindro para que las caras miren a la cámara y anima la entrada de la escena. */
function Rig({ children, still }: { children: React.ReactNode; still: boolean }) {
  const group = useRef<THREE.Group>(null)
  const sneaker = useRef<THREE.Group>(null)
  const { pointer } = useThree()
  const intro = useRef(still ? 1 : 0)

  useFrame((state, dt) => {
    if (!group.current || !sneaker.current) return
    intro.current = Math.min(1, intro.current + dt * 0.7)
    const e = 1 - Math.pow(1 - intro.current, 3)
    group.current.scale.setScalar(0.75 + 0.25 * e)
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, pointer.x * 0.22, 0.05)
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, -pointer.y * 0.12, 0.05)
    if (!still) sneaker.current.rotation.y = -0.55 + Math.sin(state.clock.elapsedTime * 0.5) * 0.35 + (1 - e) * -2.2
  })

  return (
    <group ref={group}>
      <group ref={sneaker} position={[0, -0.35, 0.8]} rotation={[0.18, -0.55, 0.1]}>
        <Float speed={still ? 0 : 1.6} rotationIntensity={0.25} floatIntensity={0.6}>
          {children}
        </Float>
      </group>
    </group>
  )
}

function ProductCards({ products, still }: { products: FloatingProduct[]; still: boolean }) {
  const router = useRouter()
  const [hovered, setHovered] = useState<number | null>(null)
  useEffect(() => {
    document.body.style.cursor = hovered != null ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [hovered])

  return (
    <>
      {products.slice(0, CARD_SLOTS.length).map((p, i) => {
        const slot = CARD_SLOTS[i]
        return (
          <Float key={p.href} speed={still ? 0 : 1 + i * 0.25} rotationIntensity={0.3} floatIntensity={0.8}>
            <DreiImage
              url={p.image}
              position={slot.position}
              rotation={[0, 0, slot.rotation]}
              scale={[slot.scale * (hovered === i ? 1.08 : 1), slot.scale * 1.2 * (hovered === i ? 1.08 : 1)]}
              radius={0.08}
              onPointerOver={(e) => {
                e.stopPropagation()
                setHovered(i)
              }}
              onPointerOut={() => setHovered(null)}
              onClick={() => router.push(p.href)}
            />
          </Float>
        )
      })}
    </>
  )
}

function Scene({ products, still }: { products: FloatingProduct[]; still: boolean }) {
  const [seal, setSeal] = useState<THREE.Texture | null>(null)
  useEffect(() => {
    let alive = true
    loadSealTexture().then((t) => alive && setSeal(t))
    return () => {
      alive = false
    }
  }, [])

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} castShadow />
      <directionalLight position={[-5, 2, -3]} intensity={1.4} color="#F6C343" />
      <pointLight position={[0, -2, 3]} intensity={6} color="#E5482F" distance={8} />
      <Rig still={still}>
        <Sneaker seal={seal} scale={0.82} />
      </Rig>
      {seal && <SealCoin texture={seal} />}
      <Suspense fallback={null}>
        <ProductCards products={products} still={still} />
      </Suspense>
      <ContactShadows position={[0, -1.45, 0]} opacity={0.55} scale={9} blur={2.6} far={3} color="#000000" />
    </>
  )
}

export default function HeroScene({ products, onReady }: { products: FloatingProduct[]; onReady?: () => void }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const [still] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [compact] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768)

  // Si el inicio sale de la pantalla, la escena deja de dibujarse (ahorra batería en celulares).
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.01 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={wrap} className="absolute inset-0" aria-hidden="true">
      <Canvas
        shadows
        dpr={[1, compact ? 1.5 : 2]}
        frameloop={still ? 'demand' : visible ? 'always' : 'never'}
        camera={{ position: [0, 0.3, 8], fov: compact ? 44 : 38 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={() => onReady?.()}
      >
        <Scene products={compact ? products.slice(0, 3) : products} still={still} />
      </Canvas>
    </div>
  )
}
