import { expect, test } from '@playwright/test'

test('filtra el calzado por talla', async ({ page }) => {
  await page.goto('http://localhost:3000/catalogo/calzado')
  await page.waitForLoadState('networkidle') // el filtro responde cuando React ya activó la página
  const select = page.getByRole('combobox', { name: 'Talla' }).first()
  const option = select.locator('option').nth(1)
  const value = (await option.getAttribute('value'))!
  await select.selectOption(value)

  await expect(page).toHaveURL(/talla=/)
  await expect(page.getByRole('button', { name: `Quitar filtro Talla ${value}` })).toBeVisible()
  await expect(page.locator('a[href^="/producto/"]').first()).toBeVisible()

  await page.getByRole('button', { name: `Quitar filtro Talla ${value}` }).click()
  await expect(page).not.toHaveURL(/talla=/)
})
