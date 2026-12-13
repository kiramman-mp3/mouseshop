import { expect, test } from '@playwright/test'
import type { Payload } from 'payload'

import { startFakeDeuna } from '../helpers/fakeDeuna'
import { createTestProduct, getTestPayload } from '../helpers/testProduct'

const PHONE = '0990006633'

// Necesita el servidor arrancado con las credenciales de prueba y DEUNA_API_URL=http://localhost:9300 (ver fakeDeuna.ts).
test.describe('Pago con DeUna! (API simulada)', () => {
  test.skip(process.env.DEUNA_E2E !== '1', 'Solo con DEUNA_E2E=1 y el servidor apuntando al DeUna simulado')

  let payload: Payload
  let fixture: Awaited<ReturnType<typeof createTestProduct>>
  const fake = startFakeDeuna()

  test.beforeAll(async () => {
    await fake.listen()
    payload = await getTestPayload()
    fixture = await createTestProduct(payload, 'Zapatilla prueba DeUna')
  })

  test.afterAll(async () => {
    await fake.close()
    const orders = await payload.find({ collection: 'orders', where: { 'items.product': { equals: fixture.product.id } }, depth: 0 })
    for (const o of orders.docs) await payload.delete({ collection: 'orders', id: o.id, context: { skipNotify: true } })
    await payload.delete({ collection: 'customers', where: { phone: { equals: PHONE } } })
    await fixture.cleanup()
  })

  test('abre el cobro, el cliente paga en la app y el pedido queda pagado', async ({ page }) => {
    await page.goto(`http://localhost:3000/producto/${fixture.product.slug}`)
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: '41 EUR' }).click()
    await page.getByRole('button', { name: 'Agregar al carrito' }).click()
    await page.getByRole('dialog', { name: /Tu carrito/ }).getByRole('link', { name: 'Continuar con la compra' }).click()

    await page.waitForLoadState('networkidle')
    await page.fill('input[name=name]', 'Cliente Prueba DeUna')
    await page.fill('input[name=phone]', PHONE)
    await page.getByRole('radio', { name: /Retiro en la tienda/ }).click()
    await expect(page.getByText('Pagas en la app DeUna! y se confirma solo.')).toBeVisible()
    await page.getByRole('radio', { name: /DeUna!/ }).click()
    await page.getByRole('button', { name: 'Hacer el pedido' }).click()

    await page.waitForURL(/\/pedido\/MS-/)
    const orderNumber = page.url().match(/MS-[\w-]+/)![0]
    await expect(page.getByRole('heading', { name: 'Paga con DeUna!' })).toBeVisible()
    // Con la API activa no se pide comprobante.
    await expect(page.getByText(/comprobante/i)).toHaveCount(0)

    await page.getByRole('button', { name: /Pagar \$40,00 con DeUna!/ }).click()
    await expect(page.getByRole('img', { name: 'Código QR para pagar con DeUna!' })).toBeVisible()
    await expect(page.getByText('482913')).toBeVisible()
    await expect(page.getByText(/Vence en \d+:\d{2}/)).toBeVisible()

    // Recargar no crea otro cobro: se muestra el mismo.
    await page.reload()
    await expect(page.getByText('482913')).toBeVisible()
    expect(fake.calls.filter((c) => c.path.endsWith('/payment/request'))).toHaveLength(1)

    // En el celular, el botón abre la app de DeUna! con el cobro.
    await page.setViewportSize({ width: 390, height: 844 })
    const openApp = page.getByRole('link', { name: /Abrir DeUna! y pagar \$40,00/ })
    await expect(openApp).toBeVisible()
    await expect(openApp).toHaveAttribute('href', /localhost:9300\/app\//)
    await page.setViewportSize({ width: 1280, height: 720 })

    // El cliente paga en la app y toca "Ya pagué".
    fake.approve(fake.lastTransactionId()!)
    await page.getByRole('button', { name: 'Ya pagué' }).click()
    await expect(page.getByRole('heading', { name: 'Pagado con DeUna!' })).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('Transferencia 987654')).toBeVisible()

    const { docs } = await payload.find({ collection: 'orders', where: { orderNumber: { equals: orderNumber } }, depth: 0 })
    expect(docs[0].status).toBe('pagado')
    expect(docs[0].deunaPay).toMatchObject({ transferNumber: '987654' })
    const request = fake.calls.find((c) => c.path.endsWith('/payment/request'))!
    expect(request.body).toMatchObject({ amount: 40, pointOfSale: '462', qrType: 'dynamic', format: '4' })
  })
})
