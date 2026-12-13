import 'server-only'

import { cookies } from 'next/headers'
import { cache } from 'react'

import {
  CUSTOMER_SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  signCustomerSession,
  verifyCustomerSession,
} from '../customerAuth'
import { type CustomerAccountView, toCustomerAccountView } from './customerAccount'
import { getPayloadClient } from './payload'

/** Lee la sesión firmada de cliente (cookie separada del panel /admin) y carga su cuenta. */
export const getCurrentCustomer = cache(async (): Promise<CustomerAccountView | null> => {
  const store = await cookies()
  const raw = store.get(CUSTOMER_SESSION_COOKIE)?.value
  const customerId = verifyCustomerSession(raw)
  if (!customerId) return null

  const payload = await getPayloadClient()
  const doc = await payload
    .findByID({ collection: 'customers', id: customerId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!doc || !doc.hasAccount) return null
  return toCustomerAccountView(doc)
})

export async function setCustomerSessionCookie(customerId: number) {
  const store = await cookies()
  store.set(CUSTOMER_SESSION_COOKIE, signCustomerSession(customerId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
}

export async function clearCustomerSessionCookie() {
  const store = await cookies()
  store.delete(CUSTOMER_SESSION_COOKIE)
}
