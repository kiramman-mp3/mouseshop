import { expect, test } from '@playwright/test'
import type { Payload } from 'payload'

import { getTestPayload } from '../helpers/testProduct'

const PHONE = '0990008822'

test.describe('Pedidos desde Miami', () => {
  let payload: Payload

  test.beforeAll(async () => {
    payload = await getTestPayload()
  })

  test.afterAll(async () => {
    await payload.delete({ collection: 'miami-requests', where: { phone: { equals: PHONE } } })
  })

  test('solicitud, cotización del dueño y seguimiento', async ({ page }) => {
    await page.goto('http://localhost:3000/miami')
    await page.fill('input[name=productUrl]', 'https://www.nike.com/t/air-force-1')
    await page.fill('textarea[name=productDescription]', 'Nike Air Force 1 blancas, prueba e2e')
    await page.fill('input[name=size]', '42')
    await page.fill('input[name=name]', 'Cliente Prueba Miami')
    await page.fill('input[name=phone]', PHONE)
    await page.getByRole('button', { name: 'Pedir cotización' }).click()
    await expect(page.getByRole('heading', { name: 'Recibimos tu pedido' })).toBeVisible()
    const code = (await page.getByText(/^MIA-/).textContent())!.trim()

    // El dueño cotiza desde el panel (aquí, con la API local).
    const { docs } = await payload.find({ collection: 'miami-requests', where: { trackingCode: { equals: code } }, depth: 0 })
    await payload.update({
      collection: 'miami-requests',
      id: docs[0].id,
      data: { status: 'cotizado', quote: { usPrice: 110, weightLb: 3 } },
    })

    await page.getByRole('link', { name: 'Ver el estado de mi pedido' }).click()
    await expect(page.getByRole('heading', { name: code })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Tu cotización' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Aceptar por WhatsApp' })).toHaveAttribute('href', new RegExp(code))

    // Con otro celular no se ve.
    await page.goto(`http://localhost:3000/miami/seguimiento?codigo=${code}&celular=0991234567`)
    await expect(page.getByText('No encontramos un pedido con ese código')).toBeVisible()
  })
})
