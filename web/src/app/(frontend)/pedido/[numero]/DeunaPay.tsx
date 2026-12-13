'use client'

import { Loader2, RefreshCw, Smartphone } from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState, useTransition } from 'react'

import { Button } from '@/components/ui/Button'
import type { DeunaCharge } from '@/lib/store/deunaPayment'

import { checkDeuna, startDeuna } from './actions'

// DeUna permite 3 consultas por minuto por cobro.
const POLL_MS = 20_000

type Props = { orderNumber: string; token: string; total: string; initialCharge: DeunaCharge | null }

const remaining = (expiresAt: string, now: number) => Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000))
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/** Cobro directo con DeUna!: abre la app en el celular o muestra el QR en la computadora, y espera la aprobación. */
export function DeunaPay({ orderNumber, token, total, initialCharge }: Props) {
  const router = useRouter()
  const [charge, setCharge] = useState(initialCharge)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [starting, startTransition] = useTransition()
  const [checking, setChecking] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const secondsLeft = charge ? remaining(charge.expiresAt, now) : 0
  const expired = Boolean(charge) && secondsLeft === 0

  const create = () =>
    startTransition(async () => {
      setError('')
      setNotice('')
      const res = await startDeuna(orderNumber, token)
      if (res.ok) setCharge(res.charge)
      else setError(res.error)
    })

  const check = useCallback(
    async (fromButton = false) => {
      setChecking(true)
      const res = await checkDeuna(orderNumber, token)
      setChecking(false)
      if (res.status === 'pagado') {
        setNotice('¡Pago aprobado!')
        router.refresh()
      } else if (res.status === 'reversado') {
        setNotice('DeUna! reversó este pago. Genera un cobro nuevo o escríbenos por WhatsApp.')
      } else if (fromButton) {
        setNotice(res.status === 'error' ? res.reason : 'Todavía no vemos el pago. Si ya lo hiciste, espera unos segundos.')
      }
    },
    [orderNumber, token, router],
  )

  // Reloj de la cuenta regresiva.
  useEffect(() => {
    if (!charge) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [charge])

  // Consulta periódica, y al volver de la app de DeUna (la pestaña vuelve a estar visible).
  useEffect(() => {
    if (!charge || expired) return
    const id = setInterval(() => void check(), POLL_MS)
    const onVisible = () => document.visibilityState === 'visible' && void check()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [charge, expired, check])

  if (!charge || expired) {
    return (
      <div className="flex flex-col gap-3">
        {expired && <p className="text-sm font-semibold text-oferta">El cobro anterior venció. Genera uno nuevo para pagar.</p>}
        <Button size="lg" onClick={create} disabled={starting}>
          {starting ? <Loader2 className="size-5 animate-spin" /> : <Smartphone className="size-5" />}
          {starting ? 'Preparando el cobro…' : `Pagar ${total} con DeUna!`}
        </Button>
        <p className="text-sm text-raton">Se abre la app DeUna! con el monto listo. Tu pedido se confirma solo al pagar.</p>
        {error && (
          <p role="alert" className="text-sm font-semibold text-oferta">
            {error}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {charge.deeplink && (
        <a
          href={charge.deeplink}
          className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-queso px-7 font-semibold text-tinta transition hover:-translate-y-0.5 hover:bg-queso-oscuro md:hidden"
        >
          <Smartphone className="size-5" /> Abrir DeUna! y pagar {total}
        </a>
      )}

      <div className="flex flex-wrap items-center gap-5">
        {charge.qr && (
          <Image
            src={charge.qr}
            alt="Código QR para pagar con DeUna!"
            width={176}
            height={176}
            unoptimized
            className={`rounded-xl bg-blanco ${charge.deeplink ? 'hidden md:block' : ''}`}
          />
        )}
        <div className="flex flex-col gap-1">
          <p className="hidden text-raton md:block">Escanea el código con la app DeUna! en tu celular.</p>
          <p className="text-raton md:hidden">¿Pagas desde otro celular? Usa el código:</p>
          {charge.numericCode && (
            <p>
              Código <span className="font-display text-2xl tracking-widest tabular-nums">{charge.numericCode}</span>
            </p>
          )}
          <p className="text-sm text-raton" aria-live="off">
            Vence en <span className="tabular-nums">{mmss(secondsLeft)}</span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="fantasma" onClick={() => void check(true)} disabled={checking}>
          {checking ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Ya pagué
        </Button>
        {charge.deeplink?.startsWith('http://localhost') && (
          <a
            href={charge.deeplink}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-11 items-center gap-2 rounded-full bg-queso px-5 text-sm font-semibold text-tinta transition hover:bg-queso-oscuro md:inline-flex"
          >
            <Smartphone className="size-4" /> Simular pago en DeUna!
          </a>
        )}
        <p className="flex items-center gap-2 text-sm text-raton">
          <span className="size-2 animate-pulse rounded-full bg-queso" aria-hidden /> Esperando el pago…
        </p>
      </div>
      {notice && (
        <p role="status" className="text-sm font-semibold">
          {notice}
        </p>
      )}
    </div>
  )
}
