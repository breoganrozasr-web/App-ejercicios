import { expect, test } from '@playwright/test'
import { acceptProposal, applyTemplate, onboard } from './helpers'

/**
 * Modo avión de verdad: con la rutina en máquinas (muchos dibujos de RepDB), «Lista sin conexión» tiene que significar que
 * TODAS sus imágenes se ven y TODOS sus vídeos se mueven sin red, en la ficha y durante el entrenamiento.
 */
test('En modo avión se ven todas las imágenes y todos los vídeos de la rutina', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright corta también el service worker al simular «sin conexión» en WebKit')
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.goto('/#/rutinas/plantillas/guided4')
  await applyTemplate(page)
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
  let clips = 0
  for (const id of ids) {
    await page.goto(`/#/ejercicios/${id}`)
    await expect(page.locator('main h1, main h2').first()).toBeVisible()
    await page.waitForTimeout(350)
    if (await page.getByText('No se pudieron cargar las imágenes').count()) broken.push(`${id}: no se pudo cargar`)
    // Lo que no tiene vídeo lleva la animación propia: tiene que moverse igual sin conexión.
    if (await page.locator('.clip.motion').count()) {
      const frame = () => page.locator('.clip.motion canvas').evaluate((c) => (c as HTMLCanvasElement).toDataURL())
      const one = await frame()
      await expect.poll(frame, { message: `${id}: animación`, timeout: 5000 }).not.toBe(one)
    }
    if (await page.locator('.clip:not(.motion)').count()) {
      clips++
      await page.waitForFunction(() => (document.querySelector('.clip video') as HTMLVideoElement | null)?.currentTime, null, { timeout: 5000 }).catch(() => broken.push(`${id}: el vídeo no se mueve`))
    }
    const imgs = await page.locator('.demo img').evaluateAll((l) => (l as HTMLImageElement[]).map((i) => [i.getAttribute('src'), i.complete && i.naturalWidth > 0] as const))
    seen += imgs.length
    for (const [src, ok] of imgs) if (!ok) broken.push(`${id}: ${src}`)
  }
  expect(broken).toEqual([])
  expect(seen).toBeGreaterThan(15)
  expect(clips).toBeGreaterThan(8)
  // Y en el entrenamiento, las miniaturas
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await expect(page.getByRole('button', { name: 'Terminar' })).toBeVisible()
  await page.waitForTimeout(600)
  expect(await page.locator('section.wk-ex img').evaluateAll((l) => (l as HTMLImageElement[]).filter((i) => i.complete && !i.naturalWidth).map((i) => i.getAttribute('src')))).toEqual([])
  await context.setOffline(false)
})

test('Ajustes cuenta bien lo guardado al borrarlo y al volver a guardarlo', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await expect(page.getByTestId('offline-line')).toHaveText('Lista sin conexión', { timeout: 25_000 })
  await page.goto('/#/ajustes/demos')
  const row = page.locator('#s-demos')
  await expect(row.locator('summary').first()).toContainText('Lista')
  await row.getByRole('button', { name: /Borrar lo guardado/ }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Borrar' }).click()
  await expect(row.locator('summary').first()).toContainText(/Faltan \d+/)
  // Borrados a propósito: no se vuelven a bajar solos
  await page.goto('/#/hoy')
  await page.waitForTimeout(1500)
  await page.goto('/#/ajustes/demos')
  await expect(row.locator('summary').first()).toContainText(/Faltan \d+/)
  await row.getByRole('button', { name: /^Guardar lo que falta/ }).click()
  await expect(row.locator('summary').first()).toContainText('Lista', { timeout: 20_000 })
})
