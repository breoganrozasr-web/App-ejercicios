import { expect, test } from '@playwright/test'
import { acceptProposal, onboard } from './helpers'

/**
 * Modo avión de verdad: con la rutina en máquinas (muchos dibujos de RepDB), «Lista sin conexión» tiene que significar que
 * TODOS sus dibujos se ven sin red, en la ficha y durante el entrenamiento.
 */
test('En modo avión se ven todos los dibujos de la rutina, también los de color', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright corta también el service worker al simular «sin conexión» en WebKit')
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.goto('/#/rutinas/plantillas/guided4')
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await page.goto('/#/hoy')
  await expect(page.getByTestId('offline-line')).toHaveText('Lista sin conexión', { timeout: 25_000 })
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.reload() // como al abrirla otro día: ya la sirve el service worker
  await expect(page.getByTestId('offline-line')).toHaveText('Lista sin conexión')
  const ids: string[] = await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const g = r.result.transaction('routineVersions', 'readonly').objectStore('routineVersions').getAll(); g.onsuccess = () => res([...new Set((g.result as { createdAt: number; days: { exercises: { exerciseId: string }[] }[] }[]).sort((a, b) => b.createdAt - a.createdAt)[0].days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))]) } }))
  expect(ids).toContain('sentadilla_hack')
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByTestId('offline-line')).toContainText('Lista sin conexión')
  const broken: string[] = []
  let seen = 0
  for (const id of ids) {
    await page.goto(`/#/ejercicios/${id}`)
    await expect(page.locator('main h1, main h2').first()).toBeVisible()
    await page.waitForTimeout(350)
    if (await page.getByText('No se pudo cargar el dibujo').count()) broken.push(`${id}: no se pudo cargar`)
    const imgs = await page.locator('.demo img').evaluateAll((l) => (l as HTMLImageElement[]).map((i) => [i.getAttribute('src'), i.complete && i.naturalWidth > 0] as const))
    seen += imgs.length
    for (const [src, ok] of imgs) if (!ok) broken.push(`${id}: ${src}`)
  }
  expect(broken).toEqual([])
  expect(seen).toBeGreaterThan(15)
  // Y en el entrenamiento, las miniaturas
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await expect(page.getByRole('button', { name: 'Terminar' })).toBeVisible()
  await page.waitForTimeout(600)
  expect(await page.locator('section.wk-ex img').evaluateAll((l) => (l as HTMLImageElement[]).filter((i) => i.complete && !i.naturalWidth).map((i) => i.getAttribute('src')))).toEqual([])
  await context.setOffline(false)
})

test('Ajustes cuenta bien los dibujos al borrarlos y al volver a guardarlos', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await expect(page.getByTestId('offline-line')).toHaveText('Lista sin conexión', { timeout: 25_000 })
  await page.goto('/#/ajustes/demos')
  const row = page.locator('#s-demos')
  await expect(row.locator('summary').first()).toContainText('Lista')
  await row.getByRole('button', { name: /Borrar los guardados/ }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Borrar' }).click()
  await expect(row.locator('summary').first()).toContainText(/Faltan \d+ dibujos/)
  // Borrados a propósito: no se vuelven a bajar solos
  await page.goto('/#/hoy')
  await page.waitForTimeout(1500)
  await page.goto('/#/ajustes/demos')
  await expect(row.locator('summary').first()).toContainText(/Faltan \d+ dibujos/)
  await row.getByRole('button', { name: 'Guardar los que faltan' }).click()
  await expect(row.locator('summary').first()).toContainText('Lista', { timeout: 20_000 })
})
