'use client'

import { CreditCard, Loader2, Lock } from 'lucide-react'
import { useActionState } from 'react'

import { Button } from '@/components/ui/Button'

import { payWithCard, type CardPayState } from './actions'

export function CardPayForm({ orderNumber, token, total }: { orderNumber: string; token: string; total: string }) {
  const [state, action, pending] = useActionState<CardPayState, FormData>(payWithCard, null)
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <input type="hidden" name="token" value={token} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <Loader2 className="size-5 animate-spin" /> : <CreditCard className="size-5" />}
        {pending ? 'Abriendo PayPhone…' : `Pagar ${total} con tarjeta`}
      </Button>
      <p className="flex items-center gap-1.5 text-sm text-raton">
        <Lock className="size-4 shrink-0" /> Pagas en la página segura de PayPhone. Aceptamos Visa, Mastercard, Diners y Discover.
      </p>
      {state?.error && (
        <p role="alert" className="text-sm font-semibold text-oferta">
          {state.error}
        </p>
      )}
    </form>
  )
}
