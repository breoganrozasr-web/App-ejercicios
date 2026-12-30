import { expect, test, type Page } from '@playwright/test'
import { appErrors, collectErrors, onboard, acceptProposal, readAll } from './helpers'

/** Toca un músculo del dibujo en un punto que sea suyo de verdad: las formas no llenan su recuadro. */
const tap = async (page: Page, muscle: string) => {
  await page.locator(`[data-muscle="${muscle}"]`).first().scrollIntoViewIfNeeded()
  const at = await page.evaluate((m) => {
    for (const g of document.querySelectorAll(`[data-muscle="${m}"]`)) {
      const r = g.getBoundingClientRect()
      for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) { const x = r.left + (r.width * i) / 12, y = r.top + (r.height * j) / 12; if (document.elementFromPoint(x, y)?.closest('[data-muscle]') === g) return { x, y } }
    }
    return null
  }, muscle)
  expect(at, muscle).toBeTruthy()
  await page.mouse.click(at!.x, at!.y)
}
const start = async (page: Page) => { await onboard(page); await acceptProposal(page) }

test('visor: pausa, velocidades, inicio, final, bucle, giro y pantalla completa', async ({ page }) => {
  const errors = collectErrors(page)
  await start(page)
  await page.goto('#/ejercicios/curl_bayesian')
  const bar = page.getByRole('group', { name: 'Mandos de la demostración' })
  await expect(page.getByRole('group', { name: 'Animación: Curl bayesian en polea' }).locator('canvas')).toBeVisible()
  await expect(bar.getByRole('button', { name: 'Pausa', exact: true })).toBeVisible()
  await bar.getByRole('button', { name: 'Pausa', exact: true }).click()
  await expect(bar.getByRole('button', { name: 'Reproducir' })).toBeVisible()
  const pixels = () => page.locator('.clip canvas').evaluate((c) => (c as HTMLCanvasElement).toDataURL())
  await page.waitForTimeout(150)
  const still = await pixels()
  await page.waitForTimeout(300)
  expect(await pixels()).toBe(still)
  await bar.getByRole('button', { name: 'Final' }).click()
  await expect(bar.getByRole('button', { name: 'Final' })).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(pixels).not.toBe(still)
  for (const v of ['0,75×', '0,5×', '1×']) { await bar.getByRole('button', { name: /^Velocidad/ }).click(); await expect(bar.getByRole('button', { name: /^Velocidad/ })).toHaveText(v) }
  const end = await pixels()
  await bar.getByRole('button', { name: /^Vista .* Girar$/ }).click()
  await expect.poll(pixels).not.toBe(end)
  await bar.getByRole('button', { name: 'Pantalla completa' }).click()
  const big = page.getByRole('dialog', { name: 'Demostración de Curl bayesian en polea' })
  await expect(big).toBeVisible()
  const box = (await big.boundingBox())!
  expect(Math.round(box.height)).toBe(page.viewportSize()!.height)
  await page.getByRole('button', { name: 'Cerrar la vista ampliada' }).click()
  await expect(big).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Curl bayesian en polea' })).toBeVisible()
  await bar.getByRole('button', { name: 'Repetir en bucle' }).click()
  await bar.getByRole('button', { name: 'Reproducir' }).click()
  await expect(bar.getByRole('button', { name: 'Reproducir' })).toBeVisible({ timeout: 9000 }) // sin bucle, se para sola
  expect(appErrors(errors)).toEqual([])
})

test('visor con vídeo: la velocidad llega al vídeo y «Final» enseña la imagen del final', async ({ page }) => {
  await start(page)
  await page.goto('#/ejercicios/press_convergente')
  const video = page.locator('.clip video')
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0)
  await page.getByRole('button', { name: /^Velocidad/ }).click()
  await page.getByRole('button', { name: /^Velocidad/ }).click()
  expect(await video.evaluate((v: HTMLVideoElement) => v.playbackRate)).toBe(0.5)
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true)
  await page.getByRole('button', { name: 'Final' }).click()
  await expect(page.locator('.clip-still')).toHaveAttribute('src', /press_convergente-2\.webp$/)
  await page.getByRole('button', { name: 'Reproducir' }).click()
  await expect(page.locator('.clip-still')).toHaveCount(0)
})

test('abrir la demostración a pantalla completa en mitad del entreno no toca series, reloj, sitio ni lo que se escribía', async ({ page }) => {
  await start(page)
  await page.goto('#/hoy')
  await page.getByRole('button', { name: /^Empezar/ }).first().click()
  await expect(page.locator('.wk-ex').first()).toBeVisible()
  const kg = page.locator('.wk-ex input').first()
  await kg.click(); await kg.fill('42,5')
  await page.evaluate(() => window.scrollTo(0, 160))
  await page.getByRole('button', { name: 'Ver cómo se hace' }).first().scrollIntoViewIfNeeded()
  // Al escribir, la app lleva la casilla a la vista con un movimiento suave: se mide cuando la página ya está quieta.
  await page.evaluate(() => new Promise<void>((ok) => { let last = -1, still = 0; const t = setInterval(() => { still = window.scrollY === last ? still + 1 : 0; last = window.scrollY; if (still >= 8) { clearInterval(t); ok() } }, 50) }))
  const y = await page.evaluate(() => window.scrollY), before = (await readAll<{ status: string; startedAt: number }>(page, 'sessions')).find((s) => s.status === 'active' || s.status === 'in_progress')
  await page.getByRole('button', { name: 'Ver cómo se hace' }).first().click()
  await page.getByRole('button', { name: 'Pantalla completa' }).click()
  await expect(page.getByRole('dialog', { name: /^Demostración de/ })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: /^Demostración de/ })).toHaveCount(0)
  await expect(page.locator('.sheet')).toBeVisible() // Escape cierra solo lo de delante
  await page.locator('.sheet').getByRole('button', { name: 'Cerrar', exact: true }).click()
  await expect(kg).toHaveValue('42,5')
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(3)
  const after = (await readAll<{ status: string; startedAt: number }>(page, 'sessions')).find((s) => s.status === 'active' || s.status === 'in_progress')
  expect(after?.startedAt).toBe(before?.startedAt)
})

test('mapa: se amplía, los números casan con la lista y tocar un músculo lo señala', async ({ page }) => {
  await start(page)
  await page.goto('#/ejercicios/remo_polea_baja')
  const works = page.getByRole('region', { name: 'Qué trabaja' })
  await expect(works.getByRole('img', { name: /Dorsal ancho \(principal\).*Romboides \(principal\)/ })).toBeVisible()
  await works.getByRole('button', { name: 'Ampliar' }).click()
  await expect(works.getByRole('button', { name: 'Espalda', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await tap(page, 'lats')
  await expect(works.getByRole('button', { name: /Dorsal ancho/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(works.getByText('Lleva el codo hacia atrás.').first()).toBeVisible()
  // Lo profundo va con línea discontinua, no como un músculo más de la superficie.
  await expect(works.locator('[data-muscle="rhomboids"] path').first()).toHaveAttribute('stroke-dasharray', /\d/)
  await works.getByRole('button', { name: 'Entero' }).click()
  await tap(page, 'tibialis')
  await expect(works.getByText('Tibial anterior: no tiene un papel destacado aquí.')).toBeVisible()
})

test('buscar tocando el cuerpo: principal y ayuda por separado, filtros y lista para quien no puede tocar', async ({ page }) => {
  await start(page)
  await page.goto('#/ejercicios')
  await page.getByRole('link', { name: 'Buscar tocando el cuerpo' }).click()
  await tap(page, 'delt_side')
  await expect(page.getByRole('region', { name: 'Principal' }).getByRole('link', { name: /Elevaciones laterales con mancuernas/ })).toBeVisible()
  await page.getByRole('combobox', { name: 'Músculo' }).selectOption({ label: 'Tibial anterior' })
  await expect(page.getByRole('region', { name: 'Principal' }).getByRole('link')).toHaveCount(1)
  await page.getByRole('region', { name: 'Principal' }).getByRole('link').click()
  await expect(page.getByRole('heading', { name: /Elevación de puntas/ })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('combobox', { name: 'Músculo' })).toHaveValue('tibialis')
  await page.getByRole('button', { name: 'Favoritos', exact: true }).click()
  await expect(page.getByText('Ninguno con esos filtros.')).toBeVisible()
})
