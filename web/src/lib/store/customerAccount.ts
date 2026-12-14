import type { Payload } from 'payload'

import type { Customer, Order } from '@/payload-types'

import { normalizeEcuadorMobile } from '../checkout'
import {
  generateVerificationToken,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  PASSWORD_RESET_TTL_MS,
  validatePassword,
  VERIFICATION_TTL_MS,
  verifyPassword,
} from '../customerAuth'
import { PROVINCIAS } from '../ecuador'
import {
  accountVerificationNotice,
  accountWelcomeNotice,
  passwordChangedNotice,
  passwordResetNotice,
} from '../notifications'
import { sendNotice } from '../notify'

export type DeliveryMethod = 'servientrega' | 'retiro'
export type PaymentMethod = 'contra-entrega' | 'deuna' | 'transferencia' | 'local' | 'tarjeta'

export type SavedAddress = {
  id: string
  label: string
  recipientName: string
  phone: string
  province: NonNullable<Customer['province']>
  city: string
  address: string
  reference: string | null
  isDefault: boolean
}

export type CustomerAccountView = {
  id: number
  name: string
  email: string
  phone: string
  idNumber: string | null
  emailVerified: boolean
  emailVerifiedAt: string | null
  preferredDeliveryMethod: DeliveryMethod | null
  preferredPaymentMethod: PaymentMethod | null
  savedAddresses: SavedAddress[]
  /** Solo en modo local sin SMTP configurado, para probar el enlace de confirmación en vivo. */
  devVerificationUrl?: string | null
}

const site = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
const isLocalNoSmtp = () => !process.env.SMTP_HOST?.trim() && process.env.NODE_ENV !== 'test'

export function toCustomerAccountView(doc: Customer): CustomerAccountView {
  const addresses: SavedAddress[] = (doc.savedAddresses ?? []).map((a) => ({
    id: a.id ?? '',
    label: a.label,
    recipientName: a.recipientName,
    phone: a.phone,
    province: a.province,
    city: a.city,
    address: a.address,
    reference: a.reference ?? null,
    isDefault: Boolean(a.isDefault),
  }))

  const hasValidToken =
    !doc.emailVerified &&
    Boolean(doc.verificationToken) &&
    Boolean(doc.verificationExpires) &&
    new Date(doc.verificationExpires!).getTime() > Date.now()

  return {
    id: doc.id,
    name: doc.name,
    email: doc.email ?? '',
    phone: doc.phone,
    idNumber: doc.idNumber ?? null,
    emailVerified: Boolean(doc.emailVerified),
    emailVerifiedAt: doc.emailVerifiedAt ?? null,
    preferredDeliveryMethod: (doc.preferredDeliveryMethod as DeliveryMethod | null) ?? null,
    preferredPaymentMethod: (doc.preferredPaymentMethod as PaymentMethod | null) ?? null,
    savedAddresses: addresses,
    devVerificationUrl: isLocalNoSmtp() && hasValidToken ? `/cuenta/verificar?token=${doc.verificationToken}` : null,
  }
}

export type AuthActionResult =
  | { ok: true; customer: CustomerAccountView }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }

export type RegisterInput = {
  name: string
  email: string
  phone: string
  password: string
  idNumber?: string
}

export async function registerCustomerAccount(payload: Payload, input: RegisterInput): Promise<AuthActionResult> {
  const fieldErrors: Record<string, string> = {}
  const name = input.name.trim()
  const email = normalizeEmail(input.email)
  const phone = normalizeEcuadorMobile(input.phone)
  const idNumber = input.idNumber?.replace(/\D/g, '') || ''
  const passErr = validatePassword(input.password)

  if (name.length < 3) fieldErrors.name = 'Escribe tu nombre y apellido.'
  if (!isValidEmail(email)) fieldErrors.email = 'Escribe un correo electrónico válido.'
  if (!phone) fieldErrors.phone = 'Escribe un celular de 10 dígitos, por ejemplo 0991234567.'
  if (passErr) fieldErrors.password = passErr
  if (idNumber && !/^\d{10}(\d{3})?$/.test(idNumber)) fieldErrors.idNumber = 'La cédula tiene 10 dígitos y el RUC 13.'

  if (Object.keys(fieldErrors).length || !phone) {
    return { ok: false, error: 'Revisa los datos marcados.', fieldErrors }
  }

  // Verificar si ya existe una cuenta con ese correo.
  const byEmail = await payload.find({
    collection: 'customers',
    where: { email: { equals: email } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const existingEmailDoc = byEmail.docs[0]
  if (existingEmailDoc?.hasAccount) {
    return {
      ok: false,
      error: 'Ya existe una cuenta registrada con ese correo. Inicia sesión para continuar.',
      fieldErrors: { email: 'Este correo ya tiene una cuenta.' },
    }
  }

  // Si no había registro por correo, revisar si había un cliente invitado con el mismo celular.
  let targetDoc: Customer | undefined = existingEmailDoc
  if (!targetDoc) {
    const byPhone = await payload.find({
      collection: 'customers',
      where: { phone: { equals: phone } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (byPhone.docs[0] && !byPhone.docs[0].hasAccount) {
      targetDoc = byPhone.docs[0]
    }
  }

  const verificationToken = generateVerificationToken()
  const verificationExpires = new Date(Date.now() + VERIFICATION_TTL_MS).toISOString()
  const passwordHash = hashPassword(input.password)

  // Si el cliente invitado ya tenía una dirección de un pedido anterior, migrarla como dirección guardada principal.
  const migratedAddresses =
    targetDoc && !targetDoc.savedAddresses?.length && targetDoc.province && targetDoc.city && targetDoc.address
      ? [
          {
            label: 'Principal',
            recipientName: name,
            phone,
            province: targetDoc.province,
            city: targetDoc.city,
            address: targetDoc.address,
            isDefault: true,
          },
        ]
      : undefined

  const data = {
    name,
    email,
    phone,
    idNumber: idNumber || targetDoc?.idNumber || undefined,
    hasAccount: true,
    emailVerified: false,
    emailVerifiedAt: null,
    passwordHash,
    verificationToken,
    verificationExpires,
    ...(migratedAddresses ? { savedAddresses: migratedAddresses } : {}),
  }

  const customer = targetDoc
    ? await payload.update({ collection: 'customers', id: targetDoc.id, data, depth: 0, overrideAccess: true })
    : await payload.create({ collection: 'customers', data, depth: 0, overrideAccess: true })

  const verifyUrl = `${site()}/cuenta/verificar?token=${verificationToken}`
  void sendNotice(payload, email, accountVerificationNotice({ customerName: name, url: verifyUrl }))

  return { ok: true, customer: toCustomerAccountView(customer) }
}

export async function loginCustomerAccount(
  payload: Payload,
  input: { email: string; password: string },
): Promise<AuthActionResult> {
  const email = normalizeEmail(input.email)
  if (!isValidEmail(email) || !input.password) {
    return { ok: false, error: 'Escribe tu correo y contraseña.' }
  }

  const { docs } = await payload.find({
    collection: 'customers',
    where: { and: [{ email: { equals: email } }, { hasAccount: { equals: true } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const doc = docs[0]
  if (!doc || !verifyPassword(input.password, doc.passwordHash)) {
    return { ok: false, error: 'Correo o contraseña incorrectos.' }
  }
  return { ok: true, customer: toCustomerAccountView(doc) }
}

export async function verifyCustomerEmailToken(
  payload: Payload,
  token: string,
): Promise<{ ok: true; customer: CustomerAccountView } | { ok: false; error: string }> {
  const clean = token.trim()
  if (!/^[a-f0-9]{64}$/.test(clean)) {
    return { ok: false, error: 'El enlace de confirmación no es válido.' }
  }

  const { docs } = await payload.find({
    collection: 'customers',
    where: { and: [{ verificationToken: { equals: clean } }, { hasAccount: { equals: true } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const doc = docs[0]
  if (!doc) {
    return { ok: false, error: 'Este enlace ya fue usado o expiró. Puedes pedir uno nuevo desde tu cuenta.' }
  }
  if (doc.verificationExpires && new Date(doc.verificationExpires).getTime() < Date.now()) {
    return { ok: false, error: 'El enlace de confirmación venció. Solicita uno nuevo desde tu cuenta.' }
  }

  const updated = await payload.update({
    collection: 'customers',
    id: doc.id,
    data: {
      emailVerified: true,
      emailVerifiedAt: new Date().toISOString(),
      verificationToken: null,
      verificationExpires: null,
    },
    depth: 0,
    overrideAccess: true,
  })

  void sendNotice(payload, updated.email, accountWelcomeNotice({ customerName: updated.name, accountUrl: `${site()}/cuenta` }))
  return { ok: true, customer: toCustomerAccountView(updated) }
}

export async function resendCustomerVerification(
  payload: Payload,
  customerId: number,
): Promise<{ ok: true; devVerificationUrl?: string | null } | { ok: false; error: string }> {
  const doc = await payload.findByID({ collection: 'customers', id: customerId, depth: 0, overrideAccess: true }).catch(() => null)
  if (!doc || !doc.hasAccount || !doc.email) return { ok: false, error: 'No encontramos tu cuenta.' }
  if (doc.emailVerified) return { ok: false, error: 'Tu correo ya está confirmado.' }

  const verificationToken = generateVerificationToken()
  const verificationExpires = new Date(Date.now() + VERIFICATION_TTL_MS).toISOString()

  await payload.update({
    collection: 'customers',
    id: doc.id,
    data: { verificationToken, verificationExpires },
    depth: 0,
    overrideAccess: true,
  })

  const verifyUrl = `${site()}/cuenta/verificar?token=${verificationToken}`
  void sendNotice(payload, doc.email, accountVerificationNotice({ customerName: doc.name, url: verifyUrl }))
  return { ok: true, devVerificationUrl: isLocalNoSmtp() ? `/cuenta/verificar?token=${verificationToken}` : null }
}

export async function updateCustomerProfile(
  payload: Payload,
  customerId: number,
  input: { name: string; phone: string; idNumber?: string },
): Promise<AuthActionResult> {
  const fieldErrors: Record<string, string> = {}
  const name = input.name.trim()
  const phone = normalizeEcuadorMobile(input.phone)
  const idNumber = input.idNumber?.replace(/\D/g, '') || ''

  if (name.length < 3) fieldErrors.name = 'Escribe tu nombre y apellido.'
  if (!phone) fieldErrors.phone = 'Escribe un celular de 10 dígitos, por ejemplo 0991234567.'
  if (idNumber && !/^\d{10}(\d{3})?$/.test(idNumber)) fieldErrors.idNumber = 'La cédula tiene 10 dígitos y el RUC 13.'
  if (Object.keys(fieldErrors).length || !phone) return { ok: false, error: 'Revisa los datos marcados.', fieldErrors }

  const updated = await payload.update({
    collection: 'customers',
    id: customerId,
    data: { name, phone, idNumber: idNumber || null },
    depth: 0,
    overrideAccess: true,
  })
  return { ok: true, customer: toCustomerAccountView(updated) }
}

export async function changeCustomerPassword(
  payload: Payload,
  customerId: number,
  input: { currentPassword: string; newPassword: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const passErr = validatePassword(input.newPassword)
  if (passErr) return { ok: false, error: passErr }
  const doc = await payload.findByID({ collection: 'customers', id: customerId, depth: 0, overrideAccess: true }).catch(() => null)
  if (!doc || !doc.hasAccount) return { ok: false, error: 'No encontramos tu cuenta.' }
  if (!verifyPassword(input.currentPassword, doc.passwordHash)) {
    return { ok: false, error: 'La contraseña actual no coincide.' }
  }
  await payload.update({
    collection: 'customers',
    id: customerId,
    data: { passwordHash: hashPassword(input.newPassword) },
    depth: 0,
    overrideAccess: true,
  })
  return { ok: true }
}

/**
 * Genera un token de recuperación de contraseña de un solo uso (válido por 1 hora)
 * y envía el correo correspondiente. Siempre responde con mensaje neutral para no revelar correos registrados.
 */
export async function requestCustomerPasswordReset(
  payload: Payload,
  rawEmail: string,
): Promise<{ ok: true; devResetUrl?: string | null } | { ok: false; error: string }> {
  const email = normalizeEmail(rawEmail)
  if (!isValidEmail(email)) {
    return { ok: false, error: 'Escribe un correo electrónico válido.' }
  }

  const { docs } = await payload.find({
    collection: 'customers',
    where: { and: [{ email: { equals: email } }, { hasAccount: { equals: true } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const doc = docs[0]
  if (!doc) {
    return { ok: true, devResetUrl: null }
  }

  const resetToken = generateVerificationToken()
  const resetExpires = new Date(Date.now() + PASSWORD_RESET_TTL_MS).toISOString()

  await payload.update({
    collection: 'customers',
    id: doc.id,
    data: {
      resetPasswordToken: resetToken,
      resetPasswordExpires: resetExpires,
    },
    depth: 0,
    overrideAccess: true,
  })

  const resetUrl = `${site()}/cuenta/restablecer?token=${resetToken}`
  void sendNotice(payload, email, passwordResetNotice({ customerName: doc.name, url: resetUrl }))

  return {
    ok: true,
    devResetUrl: isLocalNoSmtp() ? `/cuenta/restablecer?token=${resetToken}` : null,
  }
}

export async function validatePasswordResetToken(
  payload: Payload,
  token: string,
): Promise<{ valid: true; email: string } | { valid: false; error: string }> {
  const clean = token.trim()
  if (!/^[a-f0-9]{64}$/.test(clean)) {
    return { valid: false, error: 'El enlace de recuperación no es válido.' }
  }

  const { docs } = await payload.find({
    collection: 'customers',
    where: { and: [{ resetPasswordToken: { equals: clean } }, { hasAccount: { equals: true } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const doc = docs[0]
  if (!doc) {
    return { valid: false, error: 'Este enlace ya fue usado o no es válido. Solicita uno nuevo.' }
  }
  if (!doc.resetPasswordExpires || new Date(doc.resetPasswordExpires).getTime() < Date.now()) {
    return { valid: false, error: 'Este enlace venció (dura 1 hora). Solicita uno nuevo para restablecer tu contraseña.' }
  }
  return { valid: true, email: doc.email ?? '' }
}

export async function resetCustomerPasswordWithToken(
  payload: Payload,
  input: { token: string; newPassword: string },
): Promise<AuthActionResult> {
  const clean = input.token.trim()
  if (!/^[a-f0-9]{64}$/.test(clean)) {
    return { ok: false, error: 'El enlace de recuperación no es válido.' }
  }

  const passErr = validatePassword(input.newPassword)
  if (passErr) {
    return { ok: false, error: passErr, fieldErrors: { password: passErr } }
  }

  const { docs } = await payload.find({
    collection: 'customers',
    where: { and: [{ resetPasswordToken: { equals: clean } }, { hasAccount: { equals: true } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const doc = docs[0]
  if (!doc) {
    return { ok: false, error: 'Este enlace ya fue usado o no es válido. Solicita uno nuevo.' }
  }
  if (!doc.resetPasswordExpires || new Date(doc.resetPasswordExpires).getTime() < Date.now()) {
    return { ok: false, error: 'Este enlace venció. Solicita uno nuevo para cambiar tu contraseña.' }
  }

  const updated = await payload.update({
    collection: 'customers',
    id: doc.id,
    data: {
      passwordHash: hashPassword(input.newPassword),
      resetPasswordToken: null,
      resetPasswordExpires: null,
    },
    depth: 0,
    overrideAccess: true,
  })

  void sendNotice(
    payload,
    updated.email,
    passwordChangedNotice({ customerName: updated.name, accountUrl: `${site()}/cuenta` }),
  )

  return { ok: true, customer: toCustomerAccountView(updated) }
}

const VALID_DELIVERY: DeliveryMethod[] = ['servientrega', 'retiro']
const VALID_PAYMENT: PaymentMethod[] = ['contra-entrega', 'deuna', 'transferencia', 'local', 'tarjeta']

export async function updateCustomerPreferences(
  payload: Payload,
  customerId: number,
  input: { preferredDeliveryMethod?: string | null; preferredPaymentMethod?: string | null },
): Promise<AuthActionResult> {
  const delivery = VALID_DELIVERY.includes(input.preferredDeliveryMethod as DeliveryMethod)
    ? (input.preferredDeliveryMethod as DeliveryMethod)
    : null
  const payment = VALID_PAYMENT.includes(input.preferredPaymentMethod as PaymentMethod)
    ? (input.preferredPaymentMethod as PaymentMethod)
    : null

  const updated = await payload.update({
    collection: 'customers',
    id: customerId,
    data: {
      preferredDeliveryMethod: delivery,
      preferredPaymentMethod: payment,
    },
    depth: 0,
    overrideAccess: true,
  })
  return { ok: true, customer: toCustomerAccountView(updated) }
}

export type AddressInput = {
  id?: string
  label: string
  recipientName: string
  phone: string
  province: string
  city: string
  address: string
  reference?: string
  isDefault?: boolean
}

export async function saveCustomerAddress(
  payload: Payload,
  customerId: number,
  input: AddressInput,
): Promise<AuthActionResult> {
  const fieldErrors: Record<string, string> = {}
  const label = input.label.trim().slice(0, 40)
  const recipientName = input.recipientName.trim().slice(0, 120)
  const phone = normalizeEcuadorMobile(input.phone)
  const city = input.city.trim().slice(0, 80)
  const address = input.address.trim().slice(0, 300)
  const reference = input.reference?.trim().slice(0, 160) || undefined

  if (label.length < 2) fieldErrors.label = 'Pon un nombre corto, por ejemplo Casa o Trabajo.'
  if (recipientName.length < 3) fieldErrors.recipientName = 'Escribe quién recibe el paquete.'
  if (!phone) fieldErrors.phone = 'Escribe un celular de 10 dígitos.'
  if (!(PROVINCIAS as readonly string[]).includes(input.province)) fieldErrors.province = 'Elige una provincia.'
  if (city.length < 2) fieldErrors.city = 'Escribe la ciudad.'
  if (address.length < 8) fieldErrors.address = 'Escribe la dirección completa.'

  if (Object.keys(fieldErrors).length) return { ok: false, error: 'Revisa los datos de la dirección.', fieldErrors }

  const doc = await payload.findByID({ collection: 'customers', id: customerId, depth: 0, overrideAccess: true })
  const current = [...(doc.savedAddresses ?? [])]
  const makeDefault = Boolean(input.isDefault) || current.length === 0

  const nextList = current.map((a) => ({
    id: a.id ?? undefined,
    label: a.label,
    recipientName: a.recipientName,
    phone: a.phone,
    province: a.province,
    city: a.city,
    address: a.address,
    reference: a.reference ?? undefined,
    isDefault: makeDefault ? false : Boolean(a.isDefault),
  }))

  const payloadRow = {
    label,
    recipientName,
    phone: phone!,
    province: input.province as NonNullable<Customer['province']>,
    city,
    address,
    reference,
    isDefault: makeDefault,
  }

  const editIdx = input.id ? nextList.findIndex((a) => a.id === input.id) : -1
  if (editIdx >= 0) {
    nextList[editIdx] = { ...payloadRow, id: nextList[editIdx].id }
  } else {
    if (nextList.length >= 10) return { ok: false, error: 'Puedes guardar hasta 10 direcciones en tu cuenta.' }
    nextList.push({ ...payloadRow, id: undefined })
  }

  // Asegurar que al menos una dirección quede marcada como principal.
  if (!nextList.some((a) => a.isDefault) && nextList.length > 0) {
    nextList[0].isDefault = true
  }

  const primary = nextList.find((a) => a.isDefault) ?? nextList[0]
  const updated = await payload.update({
    collection: 'customers',
    id: customerId,
    data: {
      savedAddresses: nextList,
      province: primary?.province ?? doc.province,
      city: primary?.city ?? doc.city,
      address: primary?.address ?? doc.address,
    },
    depth: 0,
    overrideAccess: true,
  })
  return { ok: true, customer: toCustomerAccountView(updated) }
}

export async function deleteCustomerAddress(
  payload: Payload,
  customerId: number,
  addressId: string,
): Promise<AuthActionResult> {
  const doc = await payload.findByID({ collection: 'customers', id: customerId, depth: 0, overrideAccess: true })
  const remaining = (doc.savedAddresses ?? [])
    .filter((a) => a.id !== addressId)
    .map((a) => ({
      id: a.id ?? undefined,
      label: a.label,
      recipientName: a.recipientName,
      phone: a.phone,
      province: a.province,
      city: a.city,
      address: a.address,
      reference: a.reference ?? undefined,
      isDefault: Boolean(a.isDefault),
    }))
  if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
    remaining[0].isDefault = true
  }
  const updated = await payload.update({
    collection: 'customers',
    id: customerId,
    data: { savedAddresses: remaining },
    depth: 0,
    overrideAccess: true,
  })
  return { ok: true, customer: toCustomerAccountView(updated) }
}

export async function setDefaultCustomerAddress(
  payload: Payload,
  customerId: number,
  addressId: string,
): Promise<AuthActionResult> {
  const doc = await payload.findByID({ collection: 'customers', id: customerId, depth: 0, overrideAccess: true })
  const nextList = (doc.savedAddresses ?? []).map((a) => ({
    id: a.id ?? undefined,
    label: a.label,
    recipientName: a.recipientName,
    phone: a.phone,
    province: a.province,
    city: a.city,
    address: a.address,
    reference: a.reference ?? undefined,
    isDefault: a.id === addressId,
  }))
  const primary = nextList.find((a) => a.isDefault)
  const updated = await payload.update({
    collection: 'customers',
    id: customerId,
    data: {
      savedAddresses: nextList,
      ...(primary ? { province: primary.province, city: primary.city, address: primary.address } : {}),
    },
    depth: 0,
    overrideAccess: true,
  })
  return { ok: true, customer: toCustomerAccountView(updated) }
}

export type CustomerOrderSummary = {
  id: number
  orderNumber: string
  accessToken: string | null
  status: Order['status']
  paymentMethod: Order['paymentMethod']
  total: number
  createdAt: string
  itemCount: number
  trackingNumber: string | null
}

export async function getCustomerOrders(payload: Payload, customerId: number): Promise<CustomerOrderSummary[]> {
  const { docs } = await payload.find({
    collection: 'orders',
    where: { customer: { equals: customerId } },
    sort: '-createdAt',
    limit: 30,
    depth: 0,
    overrideAccess: true,
  })
  return docs.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber ?? String(o.id),
    accessToken: o.accessToken ?? null,
    status: o.status,
    paymentMethod: o.paymentMethod,
    total: o.total ?? 0,
    createdAt: o.createdAt,
    itemCount: (o.items ?? []).reduce((s, i) => s + (i.quantity ?? 1), 0),
    trackingNumber: o.shipping?.trackingNumber ?? null,
  }))
}
