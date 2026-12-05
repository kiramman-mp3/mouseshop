import { expect, test } from '@playwright/test'

test.describe('Frontend', () => {
  test('muestra la página de inicio de Mouse Shop', async ({ page }) => {
    await page.goto('http://localhost:3000')

    await expect(page).toHaveTitle(/Mouse Shop/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'es-EC')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Zapatillas Nike, Skechers y iPhone originales')

    const whatsapp = page.getByRole('link', { name: 'o pregúntanos por WhatsApp' }).first()
    await expect(whatsapp).toHaveAttribute('href', /wa\.me\/593996440430/)
  })

  test('muestra el sistema de diseño', async ({ page }) => {
    await page.goto('http://localhost:3000/estilos')

    await expect(page.getByRole('heading', { name: 'Sistema de diseño' })).toBeVisible()
    await expect(page.getByText('Última unidad')).toBeVisible()

    // Las tallas sin stock no se pueden elegir
    await expect(page.getByRole('button', { name: '40' })).toBeDisabled()
    await page.getByRole('button', { name: '38' }).click()
    await expect(page.getByRole('button', { name: '38' })).toHaveAttribute('aria-pressed', 'true')
  })
})
