import { expect, test } from '@playwright/test'

test('filtra el calzado desde la barra lateral fija y busca arriba', async ({ page }) => {
  await page.goto('http://localhost:3000/catalogo/calzado')
  await page.waitForLoadState('networkidle') // el filtro responde cuando React ya activó la página

  const sidebar = page.getByRole('complementary', { name: 'Filtros del catálogo' })
  await expect(sidebar).toBeVisible()

  // El scroll con la rueda del ratón dentro de la barra lateral funciona (no lo bloquea Lenis).
  const box = (await sidebar.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.wheel(0, 400)
  await expect.poll(() => sidebar.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await sidebar.evaluate((el) => {
    el.scrollTop = 0
  })

  // Elige una talla desde los botones de la barra lateral.
  const firstSize = sidebar.locator('button[aria-label^="Talla "]').first()
  const label = (await firstSize.getAttribute('aria-label'))!
  const value = label.replace(/^Talla /, '').replace(/ \(\d+\)$/, '')
  await firstSize.click()

  await expect(page).toHaveURL(/talla=/)
  await expect(page.getByRole('button', { name: `Quitar filtro Talla ${value}` })).toBeVisible()
  await expect(page.locator('a[href^="/producto/"]').first()).toBeVisible()

  await page.getByRole('button', { name: `Quitar filtro Talla ${value}` }).click()
  await expect(page).not.toHaveURL(/talla=/)

  // Prueba rango de precio desde la barra lateral.
  await sidebar.getByRole('button', { name: '$40 a $80' }).click()
  await expect(page).toHaveURL(/min=40/)
  await expect(page).toHaveURL(/max=80/)
  await page.getByRole('button', { name: 'Quitar filtro $40 – $80' }).click()
  await expect(page).not.toHaveURL(/min=40/)

  // Prueba la barra de búsqueda integrada arriba.
  const searchInput = page.getByRole('searchbox', { name: 'Buscar en el catálogo' })
  await searchInput.fill('Nike')
  await searchInput.press('Enter')
  await expect(page).toHaveURL(/q=Nike/)
})
