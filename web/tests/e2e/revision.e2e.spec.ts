import { expect, test } from '@playwright/test'

import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'
import { createTestProduct, getTestPayload } from '../helpers/testProduct'

const NAME = `Zapatilla Revision ${Date.now()}`

test.describe('Revisión rápida del catálogo', () => {
  let product: Awaited<ReturnType<typeof createTestProduct>>

  test.beforeAll(async () => {
    await seedTestUser()
    const payload = await getTestPayload()
    product = await createTestProduct(payload, NAME)
    await payload.update({ collection: 'products', id: product.product.id, data: { price: null } })
  })

  test.afterAll(async () => {
    await product.cleanup()
    await cleanupTestUser()
  })

  test('pone precio y stock desde la lista y se guarda', async ({ page }) => {
    await login({ page, user: testUser })
    await page.goto(`http://localhost:3000/admin/revision?filtro=sin-precio&q=${encodeURIComponent(NAME)}`)
    await page.waitForLoadState('networkidle')

    const row = page.locator('.ms-review__row', { hasText: NAME })
    await expect(row).toBeVisible()
    const save = row.getByRole('button', { name: 'Guardar' })
    await expect(save).toBeDisabled()

    // Una oferta mayor que el precio se rechaza.
    await row.getByLabel('Precio').fill('45,50')
    await row.getByLabel('Oferta').fill('50')
    await save.click()
    await expect(row.getByText('La oferta tiene que ser menor que el precio.')).toBeVisible()

    await row.getByLabel('Oferta').fill('')
    await row.getByLabel('41 EUR').fill('3')
    await row.getByLabel('41 EUR').press('Enter')
    await expect(row.getByRole('status')).toHaveText('Guardado')

    const payload = await getTestPayload()
    const saved = await payload.findByID({ collection: 'products', id: product.product.id, depth: 0 })
    expect(saved.price).toBe(45.5)
    expect(saved.variants?.[0]).toMatchObject({ size: '41 EUR', stock: 3 })

    // Con precio ya no aparece en "Sin precio".
    await page.reload()
    await page.waitForLoadState('networkidle')
    await expect(page.locator('.ms-review__row', { hasText: NAME })).toHaveCount(0)
  })
})
