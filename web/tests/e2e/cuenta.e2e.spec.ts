import { expect, test } from '@playwright/test'
import type { Payload } from 'payload'

import { createTestProduct, getTestPayload } from '../helpers/testProduct'

const EMAIL = `cuenta.e2e.${Date.now()}@ejemplo.test`
const PHONE = '0998877665'
const PASS = 'MouseShop2026'

test.describe('Cuentas de clientes y checkout guardado', () => {
  let payload: Payload
  let fixture: Awaited<ReturnType<typeof createTestProduct>>

  test.beforeAll(async () => {
    payload = await getTestPayload()
    fixture = await createTestProduct(payload, 'Zapatilla prueba cuenta e2e')
  })

  test.afterAll(async () => {
    const orders = await payload.find({ collection: 'orders', where: { 'items.product': { equals: fixture.product.id } }, depth: 0 })
    for (const o of orders.docs) {
      await payload.delete({ collection: 'orders', id: o.id, overrideAccess: true }).catch(() => undefined)
    }
    await payload.delete({ collection: 'customers', where: { email: { equals: EMAIL } }, overrideAccess: true }).catch(() => undefined)
    await fixture.cleanup()
  })

  test('crea cuenta, confirma correo, guarda dirección y preferencia, compra y ve el pedido en su cuenta', async ({ page }) => {
    // 1. Crear cuenta
    await page.goto('http://localhost:3000/cuenta/crear')
    await page.fill('input[name=name]', 'Sofía Prueba Cuenta')
    await page.fill('input[name=email]', EMAIL)
    await page.fill('input[name=phone]', PHONE)
    await page.fill('input[name=password]', PASS)
    await page.fill('input[name=confirmPassword]', PASS)
    await page.getByRole('button', { name: 'Crear cuenta' }).click()

    await page.waitForURL(/\/cuenta/)
    await expect(page.getByRole('heading', { name: /Hola, Sofía/ })).toBeVisible()
    await expect(page.getByText('Correo sin confirmar')).toBeVisible()

    // 2. Confirmar correo (enlace de demostración local sin SMTP)
    await page.getByRole('link', { name: 'Confirmar correo ahora' }).click()
    await expect(page.getByRole('heading', { name: '¡Correo confirmado!' })).toBeVisible()
    await page.getByRole('link', { name: 'Ir a mi cuenta' }).click()
    await page.waitForURL('http://localhost:3000/cuenta')
    await expect(page.getByText('Correo confirmado', { exact: true })).toBeVisible()

    // 3. Guardar dirección
    await page.getByPlaceholder('Casa, Trabajo, Oficina…').fill('Casa Ambato')
    await page.locator('select').selectOption('Tungurahua')
    await page.getByPlaceholder('Ambato, Quito, Guayaquil…').fill('Ambato')
    await page.getByPlaceholder('Calle principal, intersección y número de casa').fill('Av. Cevallos y Montalvo 204')
    await page.getByRole('button', { name: 'Guardar dirección' }).click()
    await expect(page.getByText('Casa Ambato')).toBeVisible()

    // 4. Guardar método de pago preferido
    await page.getByRole('button', { name: /Pago y entrega/ }).click()
    await page.getByRole('radio', { name: /Transferencia/ }).click()
    await page.getByRole('button', { name: 'Guardar preferencias' }).click()
    await expect(page.getByText('Preferencias guardadas.')).toBeVisible()

    // 5. Agregar producto al carrito e ir a checkout: datos, dirección y pago vienen listos
    await page.goto(`http://localhost:3000/producto/${fixture.product.slug}`)
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: '41 EUR' }).click()
    await page.getByRole('button', { name: 'Agregar al carrito' }).click()
    await page.getByRole('dialog', { name: /Tu carrito/ }).getByRole('link', { name: 'Continuar con la compra' }).click()

    await expect(page.getByText(/Comprando como Sofía Prueba Cuenta/)).toBeVisible()
    await expect(page.getByRole('radio', { name: /Casa Ambato/ })).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByRole('radio', { name: /Transferencia/ })).toHaveAttribute('aria-checked', 'true')

    await page.getByRole('button', { name: 'Hacer el pedido' }).click()
    await page.waitForURL(/\/pedido\/MS-/)
    const orderNumber = page.url().match(/MS-[\w-]+/)![0]

    // 6. El pedido aparece en Mi cuenta
    await page.goto('http://localhost:3000/cuenta')
    await expect(page.getByText(orderNumber)).toBeVisible()

    // 7. Cerrar sesión e iniciar sesión de nuevo
    await page.getByRole('button', { name: /Cerrar sesión/ }).click()
    await page.waitForURL('http://localhost:3000/')

    await page.goto('http://localhost:3000/cuenta/entrar')
    await page.fill('input[name=email]', EMAIL)
    await page.fill('input[name=password]', PASS)
    await page.getByRole('button', { name: 'Iniciar sesión' }).click()
    await page.waitForURL(/\/cuenta/)
    await expect(page.getByText(orderNumber)).toBeVisible()
  })
})
