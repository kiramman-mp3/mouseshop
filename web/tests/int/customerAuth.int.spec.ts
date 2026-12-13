import type { Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import {
  hashPassword,
  sanitizeNextPath,
  signCustomerSession,
  verifyCustomerSession,
  verifyPassword,
} from '@/lib/customerAuth'
import { accountVerificationNotice, accountWelcomeNotice } from '@/lib/notifications'
import {
  changeCustomerPassword,
  deleteCustomerAddress,
  loginCustomerAccount,
  registerCustomerAccount,
  saveCustomerAddress,
  setDefaultCustomerAddress,
  updateCustomerPreferences,
  updateCustomerProfile,
  verifyCustomerEmailToken,
} from '@/lib/store/customerAccount'

import { getTestPayload } from '../helpers/testProduct'

describe('customerAuth helpers', () => {
  it('hashea y verifica contraseñas con scrypt', () => {
    const hash = hashPassword('ClaveSegura123')
    expect(hash).toMatch(/^scrypt\$[a-f0-9]+\$[a-f0-9]+$/)
    expect(verifyPassword('ClaveSegura123', hash)).toBe(true)
    expect(verifyPassword('otra-clave', hash)).toBe(false)
    expect(verifyPassword('ClaveSegura123', 'formato-invalido')).toBe(false)
  })

  it('firma y valida sesiones de cliente y rechaza tokens alterados o vencidos', () => {
    const now = Date.UTC(2026, 11, 12, 12, 0, 0)
    const token = signCustomerSession(42, now)
    expect(verifyCustomerSession(token, now + 1000)).toBe(42)
    expect(verifyCustomerSession(token.replace('42.', '99.'), now + 1000)).toBeNull()
    expect(verifyCustomerSession(token, now + 1000 * 60 * 60 * 24 * 31)).toBeNull()
  })

  it('sanitiza redirecciones para evitar open redirects', () => {
    expect(sanitizeNextPath('/checkout')).toBe('/checkout')
    expect(sanitizeNextPath('https://evil.test')).toBe('/cuenta')
    expect(sanitizeNextPath('//evil.test')).toBe('/cuenta')
    expect(sanitizeNextPath(undefined, '/cuenta')).toBe('/cuenta')
  })

  it('arma avisos de confirmación de correo y bienvenida', () => {
    const v = accountVerificationNotice({ customerName: 'María López', url: 'https://mouseshop.ec/cuenta/verificar?token=abc' })
    expect(v.subject).toContain('Confirma tu correo')
    expect(v.cta?.url).toContain('/cuenta/verificar?token=abc')
    const w = accountWelcomeNotice({ customerName: 'María López', accountUrl: 'https://mouseshop.ec/cuenta' })
    expect(w.subject).toContain('confirmada')
  })
})

describe('cuentas de clientes en base de datos', () => {
  const EMAIL = `cliente.int.${Date.now()}@ejemplo.test`
  const PHONE = '0991122334'
  let payload: Payload
  let customerId = 0

  beforeAll(async () => {
    payload = await getTestPayload()
    vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined as never)
  })

  afterAll(async () => {
    vi.restoreAllMocks()
    if (customerId) {
      await payload.delete({ collection: 'customers', id: customerId, overrideAccess: true }).catch(() => undefined)
    }
  })

  it('registra cuenta, verifica correo, guarda direcciones y preferencias y cambia contraseña', async () => {
    const reg = await registerCustomerAccount(payload, {
      name: 'María Prueba',
      email: EMAIL,
      phone: PHONE,
      password: 'Password123',
    })
    expect(reg.ok).toBe(true)
    if (!reg.ok) return
    customerId = reg.customer.id
    expect(reg.customer.emailVerified).toBe(false)

    // Rechaza correo duplicado.
    const dup = await registerCustomerAccount(payload, {
      name: 'Otra Persona',
      email: EMAIL,
      phone: '0990001112',
      password: 'Password123',
    })
    expect(dup.ok).toBe(false)

    // Login con contraseña correcta e incorrecta.
    expect((await loginCustomerAccount(payload, { email: EMAIL, password: 'wrong' })).ok).toBe(false)
    expect((await loginCustomerAccount(payload, { email: EMAIL, password: 'Password123' })).ok).toBe(true)

    // Confirmación de correo con el token guardado en BD.
    const rawDoc = await payload.findByID({ collection: 'customers', id: customerId, depth: 0, overrideAccess: true })
    expect(rawDoc.verificationToken).toBeTruthy()
    const verified = await verifyCustomerEmailToken(payload, rawDoc.verificationToken!)
    expect(verified.ok).toBe(true)
    if (verified.ok) expect(verified.customer.emailVerified).toBe(true)

    // Direcciones guardadas: agregar dos, cambiar principal y eliminar una.
    const a1 = await saveCustomerAddress(payload, customerId, {
      label: 'Casa',
      recipientName: 'María Prueba',
      phone: PHONE,
      province: 'Tungurahua',
      city: 'Ambato',
      address: 'Av. Cevallos y Montalvo 123',
      isDefault: true,
    })
    expect(a1.ok).toBe(true)

    const a2 = await saveCustomerAddress(payload, customerId, {
      label: 'Trabajo',
      recipientName: 'María Prueba',
      phone: PHONE,
      province: 'Pichincha',
      city: 'Quito',
      address: 'Av. Amazonas N34-120',
      isDefault: false,
    })
    expect(a2.ok).toBe(true)
    if (!a2.ok) return
    expect(a2.customer.savedAddresses).toHaveLength(2)

    const secondId = a2.customer.savedAddresses[1].id
    const switched = await setDefaultCustomerAddress(payload, customerId, secondId)
    expect(switched.ok).toBe(true)
    if (switched.ok) {
      expect(switched.customer.savedAddresses.find((x) => x.id === secondId)?.isDefault).toBe(true)
    }

    const afterDel = await deleteCustomerAddress(payload, customerId, secondId)
    expect(afterDel.ok).toBe(true)
    if (afterDel.ok) {
      expect(afterDel.customer.savedAddresses).toHaveLength(1)
      expect(afterDel.customer.savedAddresses[0].isDefault).toBe(true)
    }

    // Preferencias y perfil.
    const prefs = await updateCustomerPreferences(payload, customerId, {
      preferredDeliveryMethod: 'servientrega',
      preferredPaymentMethod: 'transferencia',
    })
    expect(prefs.ok).toBe(true)
    if (prefs.ok) expect(prefs.customer.preferredPaymentMethod).toBe('transferencia')

    const prof = await updateCustomerProfile(payload, customerId, {
      name: 'María Prueba Actualizada',
      phone: PHONE,
      idNumber: '1801234567',
    })
    expect(prof.ok).toBe(true)
    if (prof.ok) expect(prof.customer.idNumber).toBe('1801234567')

    // Cambio de contraseña.
    const ch = await changeCustomerPassword(payload, customerId, {
      currentPassword: 'Password123',
      newPassword: 'NuevaPassword456',
    })
    expect(ch.ok).toBe(true)
    expect((await loginCustomerAccount(payload, { email: EMAIL, password: 'NuevaPassword456' })).ok).toBe(true)
  })
})
