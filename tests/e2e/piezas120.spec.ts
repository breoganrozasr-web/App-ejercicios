import { expect, test } from '@playwright/test'
import { acceptProposal, onboard } from './helpers'

test.use({ serviceWorkers: 'block' })
test('si el mapa o la animación no llegan, se dice en su sitio, la pantalla sigue y se puede reintentar', async ({ page }) => {
  let cut = true
  await page.route(/assets\/(BodyFigure|MotionCanvas)[^/]*\.js/, (r) => (cut ? r.abort() : r.continue()))
  await onboard(page)
  await acceptProposal(page)
  await page.goto('#/ejercicios/peso_muerto_convencional')
  await expect(page.getByText('El mapa no se ha podido cargar. Lo demás funciona igual.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Qué trabaja' })).toContainText('Glúteo mayor')
  cut = false
  await page.getByRole('button', { name: 'Reintentar' }).first().click()
  const map = page.getByRole('region', { name: 'Qué trabaja' }).locator('svg[role=img]').first(), reload = page.getByRole('button', { name: 'Recargar la app' }).first()
  await expect(map.or(reload).first()).toBeVisible()
  if (await reload.isVisible()) await reload.click() // Safari no vuelve a pedir un archivo que falló
  await expect(map).toBeVisible()
})
