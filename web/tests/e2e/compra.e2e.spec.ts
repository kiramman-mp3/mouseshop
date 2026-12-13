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

    // El envío cambia dinámicamente según la provincia y contra entrega solo se habilita en Tungurahua.
    const provinceSelect = page.getByLabel('Provincia')
    const codButton = page.getByRole('radio', { name: /Contra entrega/ })
    await expect(codButton).toBeDisabled()

    await provinceSelect.selectOption('Pichincha')
    await expect(page.getByText('Servientrega · Zona Sierra')).toBeVisible()
    await expect(page.getByRole('complementary', { name: 'Resumen' })).toContainText('$5,00')
    await expect(codButton).toBeDisabled()

    await provinceSelect.selectOption('Galápagos')
    await expect(page.getByText('Servientrega · Zona Galápagos')).toBeVisible()
    await expect(page.getByRole('complementary', { name: 'Resumen' })).toContainText('$15,00')
    await expect(codButton).toBeDisabled()

    await provinceSelect.selectOption('Tungurahua')
    await expect(codButton).toBeEnabled()
    const cantonSelect = page.getByLabel('Cantón / Ciudad')
    await cantonSelect.selectOption('Ambato')
    await expect(page.getByRole('complementary', { name: 'Resumen' })).toContainText('Gratis')

    await cantonSelect.selectOption('Baños de Agua Santa')
    await expect(page.getByText(/Baños de Agua Santa/)).toBeVisible()
    await expect(page.getByRole('complementary', { name: 'Resumen' })).toContainText('$5,00')

    // Sin datos, el formulario marca los errores y no crea el pedido.
    await page.getByRole('button', { name: 'Hacer el pedido' }).click()
    await expect(page.getByText('Escribe tu nombre y apellido.')).toBeVisible()
    await expect(page).toHaveURL(/\/checkout/)
  })
})
