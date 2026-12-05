'use client'

import { Upload } from 'lucide-react'
import { useActionState, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { shrinkInputFile } from '@/lib/image/shrink'

import { uploadProof, type ProofState } from './actions'

export function ProofForm({ orderNumber, token }: { orderNumber: string; token: string }) {
  const [state, action, pending] = useActionState<ProofState, FormData>(uploadProof, null)
  const [fileName, setFileName] = useState('')
  const [preparing, setPreparing] = useState(false)
  if (state?.ok) return <p className="rounded-xl bg-queso p-4 font-semibold">{state.message}</p>
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <input type="hidden" name="token" value={token} />
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-hueso-oscuro bg-hueso p-6 text-center hover:border-tinta has-[:focus-visible]:border-tinta">
        <Upload className="size-6" />
        <span className="font-semibold">{fileName ? 'Foto lista para enviar' : 'Sube la foto o captura del comprobante'}</span>
        <span className="text-sm text-raton">{fileName || 'Toca aquí para elegirla de tu galería'}</span>
        <input
          type="file"
          name="proof"
          accept="image/*"
          required
          className="sr-only"
          onChange={async (e) => {
            const input = e.currentTarget
            setPreparing(true)
            const file = await shrinkInputFile(input)
            setFileName(file?.name ?? '')
            setPreparing(false)
          }}
        />
      </label>
      {state && !state.ok && <p role="alert" className="text-sm font-semibold text-oferta">{state.message}</p>}
      <Button type="submit" variant="secundario" disabled={pending || preparing}>
        {preparing ? 'Preparando foto…' : pending ? 'Subiendo…' : 'Enviar comprobante'}
      </Button>
    </form>
  )
}
