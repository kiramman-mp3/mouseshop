import { expect, test } from '@playwright/test'
import type { Payload } from 'payload'

import { startFakePayphone } from '../helpers/fakePayphone'
import { createTestProduct, getTestPayload } from '../helpers/testProduct'

const PHONE = '0990006622'

// Necesita el servidor arrancado con PAYPHONE_TOKEN=TOKEN-PRUEBA y PAYPHONE_API_URL=http://localhost:9200/api/button.
test.describe('Pago con tarjeta (PayPhone simulado)', () => {
  test.skip(process.env.PAYPHONE_E2E !== '1', 'Solo con PAYPHONE_E2E=1 y el servidor apuntando al PayPhone simulado')

  let payload: Payload
  let fixture: Awaited<ReturnType<typeof createTestProduct>>
  const fake = startFakePayphone()

  test.beforeAll(async () => {
    await fake.listen()
    payload = await getTestPayload()
    fixture = await createTestProduct(payload, 'Zapatilla prueba tarjeta')
  })

  test.afterAll(async () => {
    await fake.close()
    const orders = await payload.find({ collection: 'orders', where: { 'items.product': { equals: fixture.product.id } }, depth: 0 })
    for (const o of orders.docs) await payload.delete({ collection: 'orders', id: o.id, context: { skipNotify: true } })
    await payload.delete({ collection: 'customers', where: { phone: { equals: PHONE } } })
    await fixture.cleanup()
  })

  test('cancela una vez, paga después y el pedido queda pagado', async ({ page }) => {
    await page.goto(`http://localhost:3000/producto/${fixture.product.slug}`)
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: '41 EUR' }).click()
    await page.getByRole('button', { name: 'Agregar al carrito' }).click()
    await page.getByRole('dialog', { name: /Tu carrito/ }).getByRole('link', { name: 'Continuar con la compra' }).click()

    await page.waitForLoadState('networkidle')
    await page.fill('input[name=name]', 'Cliente Prueba Tarjeta')
    await page.fill('input[name=phone]', PHONE)
    await page.getByRole('radio', { name: /Retiro en la tienda/ }).click()
    await page.getByRole('radio', { name: /Tarjeta/ }).click()
    await page.getByRole('button', { name: 'Hacer el pedido' }).click()

    await page.waitForURL(/\/pedido\/MS-/)
    const orderNumber = page.url().match(/MS-[\w-]+/)![0]
    await expect(page.getByRole('heading', { name: 'Paga con tarjeta' })).toBeVisible()

    // Primer intento: el cliente cancela en PayPhone y vuelve con el pedido reservado.
    await page.getByRole('button', { name: /Pagar \$40,00 con tarjeta/ }).click()
    await page.waitForURL(/localhost:9200\/pagar\//)
    await page.getByRole('link', { name: 'Cancelar pago' }).click()
    await expect(page.getByText('Cancelaste el pago')).toBeVisible()

    // Segundo intento: aprueba.
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: /Pagar \$40,00 con tarjeta/ }).click()
    await page.waitForURL(/localhost:9200\/pagar\//)
    await page.getByRole('link', { name: 'Aprobar pago' }).click()

    await page.waitForURL(/pago=aprobado/)
    await expect(page.getByText('¡Pago aprobado!')).toBeVisible()
    await expect(page.getByText('Visa terminada en 4242')).toBeVisible()

    const { docs } = await payload.find({ collection: 'orders', where: { orderNumber: { equals: orderNumber } }, depth: 0 })
    expect(docs[0].status).toBe('pagado')
    expect(docs[0].card).toMatchObject({ authorizationCode: 'W12345', lastDigits: '4242' })

    const prepares = fake.calls.filter((c) => c.path.endsWith('/Prepare'))
    expect(prepares).toHaveLength(2)
    expect(prepares[0].body).toMatchObject({ amount: 4000, amountWithoutTax: 4000, currency: 'USD', phoneNumber: '+593990006622' })
    expect(prepares[0].body.clientTransactionId).not.toBe(prepares[1].body.clientTransactionId)
    expect(fake.calls.filter((c) => c.path.endsWith('/Confirm'))).toHaveLength(1)
  })
})
