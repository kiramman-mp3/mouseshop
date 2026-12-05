'use client'

import { useState } from 'react'

import { SizeTag } from '@/components/ui'

const sizes = [
  { label: '38', available: true },
  { label: '39', available: true },
  { label: '40', available: false },
  { label: '41', available: true },
  { label: '42', available: true },
]

export function SizePicker() {
  const [selected, setSelected] = useState('41')
  return (
    <div className="flex flex-wrap gap-2">
      {sizes.map((s) => (
        <SizeTag key={s.label} {...s} selected={selected === s.label} onClick={() => setSelected(s.label)} />
      ))}
    </div>
  )
}
