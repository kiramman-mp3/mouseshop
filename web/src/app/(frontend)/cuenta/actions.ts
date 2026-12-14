'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { sanitizeNextPath } from '@/lib/customerAuth'
import {
  changeCustomerPassword,
  deleteCustomerAddress,
  loginCustomerAccount,
  registerCustomerAccount,
  requestCustomerPasswordReset,
  resendCustomerVerification,
  resetCustomerPasswordWithToken,
  saveCustomerAddress,
  setDefaultCustomerAddress,
  updateCustomerPreferences,
  updateCustomerProfile,
  type AddressInput,
  type CustomerAccountView,
} from '@/lib/store/customerAccount'
import { clearCustomerSessionCookie, getCurrentCustomer, setCustomerSessionCookie } from '@/lib/store/customerSession'
import { getPayloadClient } from '@/lib/store/payload'

export type AccountFormState = {
  ok?: boolean
  message?: string
  error?: string
  fieldErrors?: Record<string, string>
  customer?: CustomerAccountView
  devVerificationUrl?: string | null
  devResetUrl?: string | null
} | null

export async function loginAction(_: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const email = String(formData.get('email') ?? '')
  const password = String(formData.get('password') ?? '')
  const nextPath = sanitizeNextPath(String(formData.get('next') ?? ''), '/cuenta')

  const payload = await getPayloadClient()
  const result = await loginCustomerAccount(payload, { email, password })
  if (!result.ok) return { ok: false, error: result.error, fieldErrors: result.fieldErrors }

  await setCustomerSessionCookie(result.customer.id)
  revalidatePath('/', 'layout')
  redirect(nextPath)
}

export async function registerAction(_: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const name = String(formData.get('name') ?? '')
  const email = String(formData.get('email') ?? '')
  const phone = String(formData.get('phone') ?? '')
  const idNumber = String(formData.get('idNumber') ?? '')
  const password = String(formData.get('password') ?? '')
  const confirmPassword = String(formData.get('confirmPassword') ?? '')
  const nextPath = sanitizeNextPath(String(formData.get('next') ?? ''), '/cuenta')

  if (password !== confirmPassword) {
    return {
      ok: false,
      error: 'Las contraseñas no coinciden.',
      fieldErrors: { confirmPassword: 'Las contraseñas deben coincidir.' },
    }
  }

  const payload = await getPayloadClient()
  const result = await registerCustomerAccount(payload, { name, email, phone, idNumber, password })
  if (!result.ok) return { ok: false, error: result.error, fieldErrors: result.fieldErrors }

  await setCustomerSessionCookie(result.customer.id)
  revalidatePath('/', 'layout')
  redirect(nextPath === '/cuenta' ? '/cuenta?bienvenida=1' : nextPath)
}

export async function logoutAction() {
  await clearCustomerSessionCookie()
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function requestPasswordResetAction(_: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const email = String(formData.get('email') ?? '')
  const payload = await getPayloadClient()
  const res = await requestCustomerPasswordReset(payload, email)
  if (!res.ok) return { ok: false, error: res.error, fieldErrors: { email: res.error } }
  return {
    ok: true,
    message: 'Si existe una cuenta registrada con ese correo, te enviamos un enlace para restablecer tu contraseña (válido por 1 hora).',
    devResetUrl: res.devResetUrl ?? null,
  }
}

export async function resetPasswordAction(_: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const token = String(formData.get('token') ?? '')
  const password = String(formData.get('password') ?? '')
  const confirmPassword = String(formData.get('confirmPassword') ?? '')

  if (password !== confirmPassword) {
    return {
      ok: false,
      error: 'Las contraseñas no coinciden.',
      fieldErrors: { confirmPassword: 'Las contraseñas deben coincidir.' },
    }
  }

  const payload = await getPayloadClient()
  const res = await resetCustomerPasswordWithToken(payload, { token, newPassword: password })
  if (!res.ok) return { ok: false, error: res.error, fieldErrors: res.fieldErrors }

  await setCustomerSessionCookie(res.customer.id)
  revalidatePath('/', 'layout')
  redirect('/cuenta?clave=actualizada')
}

export async function resendVerificationAction(): Promise<AccountFormState> {
  const current = await getCurrentCustomer()
  if (!current) return { ok: false, error: 'Inicia sesión para reenviar la confirmación.' }
  const payload = await getPayloadClient()
  const res = await resendCustomerVerification(payload, current.id)
  if (!res.ok) return { ok: false, error: res.error }
  revalidatePath('/cuenta')
  return {
    ok: true,
    message: `Enviamos un nuevo correo de confirmación a ${current.email}.`,
    devVerificationUrl: res.devVerificationUrl ?? null,
  }
}

export async function updateProfileAction(input: { name: string; phone: string; idNumber?: string }): Promise<AccountFormState> {
  const current = await getCurrentCustomer()
  if (!current) return { ok: false, error: 'Tu sesión expiró. Vuelve a iniciar sesión.' }
  const payload = await getPayloadClient()
  const res = await updateCustomerProfile(payload, current.id, input)
  if (!res.ok) return { ok: false, error: res.error, fieldErrors: res.fieldErrors }
  revalidatePath('/cuenta')
  revalidatePath('/checkout')
  return { ok: true, message: 'Datos actualizados.', customer: res.customer }
}

export async function changePasswordAction(input: { currentPassword: string; newPassword: string }): Promise<AccountFormState> {
  const current = await getCurrentCustomer()
  if (!current) return { ok: false, error: 'Tu sesión expiró. Vuelve a iniciar sesión.' }
  const payload = await getPayloadClient()
  const res = await changeCustomerPassword(payload, current.id, input)
  if (!res.ok) return { ok: false, error: res.error }
  return { ok: true, message: 'Contraseña actualizada.' }
}

export async function updatePreferencesAction(input: {
  preferredDeliveryMethod?: string | null
  preferredPaymentMethod?: string | null
}): Promise<AccountFormState> {
  const current = await getCurrentCustomer()
  if (!current) return { ok: false, error: 'Tu sesión expiró. Vuelve a iniciar sesión.' }
  const payload = await getPayloadClient()
  const res = await updateCustomerPreferences(payload, current.id, input)
  if (!res.ok) return { ok: false, error: res.error }
  revalidatePath('/cuenta')
  revalidatePath('/checkout')
  return { ok: true, message: 'Preferencias guardadas.', customer: res.customer }
}

export async function saveAddressAction(input: AddressInput): Promise<AccountFormState> {
  const current = await getCurrentCustomer()
  if (!current) return { ok: false, error: 'Tu sesión expiró. Vuelve a iniciar sesión.' }
  const payload = await getPayloadClient()
  const res = await saveCustomerAddress(payload, current.id, input)
  if (!res.ok) return { ok: false, error: res.error, fieldErrors: res.fieldErrors }
  revalidatePath('/cuenta')
  revalidatePath('/checkout')
  return { ok: true, message: input.id ? 'Dirección actualizada.' : 'Dirección guardada.', customer: res.customer }
}

export async function deleteAddressAction(addressId: string): Promise<AccountFormState> {
  const current = await getCurrentCustomer()
  if (!current) return { ok: false, error: 'Tu sesión expiró. Vuelve a iniciar sesión.' }
  const payload = await getPayloadClient()
  const res = await deleteCustomerAddress(payload, current.id, addressId)
  if (!res.ok) return { ok: false, error: res.error }
  revalidatePath('/cuenta')
  revalidatePath('/checkout')
  return { ok: true, message: 'Dirección eliminada.', customer: res.customer }
}

export async function setDefaultAddressAction(addressId: string): Promise<AccountFormState> {
  const current = await getCurrentCustomer()
  if (!current) return { ok: false, error: 'Tu sesión expiró. Vuelve a iniciar sesión.' }
  const payload = await getPayloadClient()
  const res = await setDefaultCustomerAddress(payload, current.id, addressId)
  if (!res.ok) return { ok: false, error: res.error }
  revalidatePath('/cuenta')
  revalidatePath('/checkout')
  return { ok: true, message: 'Dirección principal actualizada.', customer: res.customer }
}
