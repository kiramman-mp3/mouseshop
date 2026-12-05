import { expect, test } from '@playwright/test'

test.describe('Compra', () => {
  test('elige talla, agrega al carrito y llega al checkout con el total', async ({ page }) => {
    await page.goto('http://localhost:3000/catalogo?conprecio=1')
    await page.locator('a[href^="/producto/"]').first().click()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.waitForLoadState('networkidle') // los botones responden cuando React ya activó la página

    // Si el producto tiene tallas, se elige la primera disponible.
    const sizes = page.locator('fieldset button:not([disabled])')
    if (await sizes.count()) await sizes.first().click()
    await page.getByRole('button', { name: 'Agregar al carrito' }).click()

    const drawer = page.getByRole('dialog', { name: /Tu carrito/ })
    await expect(drawer).toBeVisible()
    await drawer.getByRole('link', { name: 'Continuar con la compra' }).click()

    await expect(page.getByRole('heading', { name: 'Finalizar compra' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible()

    // Sin datos, el formulario marca los errores y no crea el pedido.
    await page.getByRole('button', { name: 'Hacer el pedido' }).click()
    await expect(page.getByText('Escribe tu nombre y apellido.')).toBeVisible()
    await expect(page).toHaveURL(/\/checkout/)
  })
})
