import { expect, test } from '@playwright/test'
import type { Payload } from 'payload'

import { createTestProduct, getTestPayload, pngBuffer } from '../helpers/testProduct'

const PHONE = '0990009911'

test.describe('Pedido completo', () => {
  let payload: Payload
  let fixture: Awaited<ReturnType<typeof createTestProduct>>

  test.beforeAll(async () => {
    payload = await getTestPayload()
    fixture = await createTestProduct(payload, 'Zapatilla prueba pedido completo')
  })

  test.afterAll(async () => {
    const orders = await payload.find({ collection: 'orders', where: { 'items.product': { equals: fixture.product.id } }, depth: 0 })
    for (const o of orders.docs) {
      if (o.paymentProof) await payload.delete({ collection: 'payment-proofs', id: o.paymentProof as number }).catch(() => undefined)
      await payload.delete({ collection: 'orders', id: o.id })
    }
    await payload.delete({ collection: 'customers', where: { phone: { equals: PHONE } } })
    await fixture.cleanup()
  })

  test('compra con DeUna!, sube el comprobante y al cancelar vuelve el stock', async ({ page }) => {
    await page.goto(`http://localhost:3000/producto/${fixture.product.slug}`)
    await page.waitForLoadState('networkidle') // los botones responden cuando React ya activó la página
    await page.getByRole('button', { name: '41 EUR' }).click()
    await page.getByRole('button', { name: 'Agregar al carrito' }).click()
    await page.getByRole('dialog', { name: /Tu carrito/ }).getByRole('link', { name: 'Continuar con la compra' }).click()

    await page.fill('input[name=name]', 'Cliente Prueba Completa')
    await page.fill('input[name=phone]', PHONE)
    await page.getByRole('radio', { name: /Retiro en la tienda/ }).click()
    await page.getByRole('radio', { name: /DeUna/ }).click()
    await expect(page.getByText('$40,00').last()).toBeVisible()
    await page.getByRole('button', { name: 'Hacer el pedido' }).click()

    await page.waitForURL(/\/pedido\/MS-/)
    await expect(page.getByRole('heading', { name: 'Cómo pagar' })).toBeVisible()
    const orderNumber = page.url().match(/MS-[\w-]+/)![0]

    // El stock quedó reservado.
    const reserved = await payload.findByID({ collection: 'products', id: fixture.product.id, depth: 0 })
    expect(reserved.variants![0].stock).toBe(0)

    await page.locator('input[name=proof]').setInputFiles({ name: 'comprobante.png', mimeType: 'image/png', buffer: await pngBuffer('#121212') })
    await expect(page.getByText('Foto lista para enviar')).toBeVisible()
    await page.getByRole('button', { name: 'Enviar comprobante', exact: true }).click()
    await expect(page.getByText('Recibimos tu comprobante')).toBeVisible()

    const { docs } = await payload.find({ collection: 'orders', where: { orderNumber: { equals: orderNumber } }, depth: 0 })
    expect(docs[0].status).toBe('por-confirmar')
    expect(docs[0].paymentProof).toBeTruthy()

    // El dueño cancela: el stock vuelve.
    await payload.update({ collection: 'orders', id: docs[0].id, data: { status: 'cancelado' } })
    const restored = await payload.findByID({ collection: 'products', id: fixture.product.id, depth: 0 })
    expect(restored.variants![0].stock).toBe(1)
  })
})
