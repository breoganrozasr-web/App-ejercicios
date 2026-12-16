import { expect, test, type Page } from '@playwright/test'
import { acceptProposal, collectErrors, markDone, onboard } from './helpers'

/** 1.10 · El vídeo se ve dentro de la app, solo, en bucle y sin sonido; debajo, inicio y final. Nada saca a YouTube. */

const clip = (page: Page) => page.locator('.clip video').first()
const time = (page: Page) => clip(page).evaluate((v: HTMLVideoElement) => v.currentTime)

test('El vídeo arranca solo, sin sonido y en bucle; un toque lo para y otro lo sigue', async ({ page }) => {
  const errors = collectErrors(page)
  const outside: string[] = []
  page.on('request', (r) => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) outside.push(r.url()) })
  await onboard(page)
  await acceptProposal(page)
  await page.goto('/#/ejercicios/press_banca_barra')
  await expect.poll(() => time(page)).toBeGreaterThan(0)
  expect(await clip(page).evaluate((v: HTMLVideoElement) => [v.muted, v.loop, v.playsInline, v.videoWidth, v.videoHeight, v.currentSrc.startsWith('blob:')])).toEqual([true, true, true, 720, 540, true])
  await page.getByRole('button', { name: 'Parar el vídeo' }).click()
  await expect(page.getByRole('button', { name: 'Ver el vídeo' })).toBeVisible()
  const still = await time(page)
  await page.waitForTimeout(400)
  expect(await time(page)).toBeCloseTo(still, 1)
  await page.getByRole('button', { name: 'Ver el vídeo' }).click()
  await expect(page.getByRole('button', { name: 'Parar el vídeo' })).toBeVisible()
  await expect.poll(() => time(page)).not.toBeCloseTo(still, 1)
  // Dura 3,4 s: al rato sigue en marcha porque vuelve a empezar solo
  await page.waitForTimeout(4000)
  expect(await clip(page).evaluate((v: HTMLVideoElement) => v.paused)).toBe(false)
  await expect(page.getByRole('group', { name: 'Inicio y final: Press de banca con barra' }).locator('img')).toHaveCount(2)
  expect(outside).toEqual([])
  expect(errors).toEqual([])
})

test('Con «reducir movimiento» no arranca solo: se ve la primera imagen y se pulsa si se quiere', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, locale: 'es-ES' })
  const page = await ctx.newPage()
  await onboard(page)
  await acceptProposal(page)
  await page.goto('/#/ejercicios/sentadilla_barra')
  await expect(page.getByRole('button', { name: 'Ver el vídeo' })).toBeVisible()
  await page.waitForTimeout(700)
  expect(await time(page)).toBe(0)
  await page.getByRole('button', { name: 'Ver el vídeo' }).click()
  await expect.poll(() => time(page)).toBeGreaterThan(0)
  await ctx.close()
})

/**
 * En el iPhone el vídeo no carga nada hasta que se le pide reproducir, y con el ahorro de batería no deja arrancarlo solo.
 * Aquí se imita (no es un iPhone): sin carga previa, sin arranque automático y, en el segundo caso, rechazando `play()`.
 */
for (const saving of [false, true]) {
  test(saving ? 'Con el ahorro de batería se ve la primera imagen con el botón, y un toque lo pone' : 'Aunque el móvil no cargue el vídeo por adelantado, arranca solo', async ({ page }) => {
    await onboard(page)
    await acceptProposal(page)
    await page.addInitScript((block) => {
      const w = window as unknown as { tapped: boolean }
      w.tapped = !block
      addEventListener('pointerdown', () => { w.tapped = true }, true)
      const set = Element.prototype.setAttribute
      const play = HTMLMediaElement.prototype.play
      // La dirección se guarda aparte y no se pone hasta que se pide reproducir: antes no hay datos ni avisos de carga.
      HTMLVideoElement.prototype.setAttribute = function (n: string, v: string) { if (n === 'src') this.dataset.wait = v; else if (!/^autoplay$/i.test(n)) set.call(this, n, v) }
      HTMLMediaElement.prototype.play = function () {
        if (!w.tapped) return Promise.reject(new DOMException('Hace falta tocar', 'NotAllowedError'))
        if (this.dataset.wait) { set.call(this, 'src', this.dataset.wait); delete this.dataset.wait }
        return play.call(this)
      }
    }, saving)
    await page.goto('/#/ejercicios/press_banca_barra')
    await page.reload()
    if (saving) {
      await expect(page.locator('.clip-tap svg')).toBeVisible() // el triángulo, sobre la primera imagen
      expect(await page.locator('.clip img').evaluate((i: HTMLImageElement) => i.naturalWidth > 0)).toBe(true)
      expect(await time(page)).toBe(0)
      await page.getByRole('button', { name: 'Ver el vídeo' }).click()
    }
    await expect.poll(() => time(page)).toBeGreaterThan(0)
    await expect(page.getByRole('button', { name: 'Parar el vídeo' })).toBeVisible()
    await expect(clip(page)).toHaveCSS('opacity', '1')
  })
}

test('Entrenando: la foto abre vídeo, inicio y final; y «uno por pantalla» enseña el vídeo sin alejar la serie', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.goto('/#/rutinas/plantillas/sh4')
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const first = page.locator('section.wk-ex').first()
  await first.getByRole('button', { name: 'Ver cómo se hace' }).click()
  const sheet = page.locator('.sheet')
  await expect(sheet.locator('.clip video')).toBeVisible()
  await expect.poll(() => sheet.locator('.clip video').evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0)
  await expect(sheet.locator('.frames-static img')).toHaveCount(2)
  await expect(sheet.locator('a[href*="youtube"], a[href*="musclewiki"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Cerrar' }).click()
  await expect(page.locator('video')).toHaveCount(0) // al cerrar se suelta
  await page.evaluate(() => localStorage.setItem('forja-workout-view', 'focus'))
  await page.reload()
  const one = page.locator('section.wk-ex')
  await expect(one).toHaveCount(1)
  await expect(one.locator('.clip video')).toBeVisible()
  const box = await one.getByRole('button', { name: /^Marcar .* como hech/ }).first().boundingBox()
  expect(box!.y + box!.height).toBeLessThan(844)
  await markDone(one, 1, '40')
  await one.getByRole('button', { name: 'Ver cómo se hace' }).click()
  await expect(page.locator('.sheet .frames-static img')).toHaveCount(2)
})

test('En ninguna ficha hay un enlace que saque a YouTube o a buscar vídeos', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  // Con vídeo propio, con dibujo solo, con vídeo de YouTube dentro, de casa, cardio y cuerpo libre
  for (const id of ['press_banca_barra', 'contractor_pecho', 'press_pecho_maquina', 'curl_banda', 'cinta', 'flexiones', 'peso_muerto_convencional', 'hip_thrust_barra', 'plancha_frontal']) {
    await page.goto(`/#/ejercicios/${id}`)
    await expect(page.getByRole('button', { name: 'Poner mi vídeo' })).toBeVisible()
    await expect(page.locator('a[href*="youtube"], a[href*="youtu.be"], a[href*="musclewiki"], a[href*="acefitness"], a[href*="puregym"]'), id).toHaveCount(0)
    await expect(page.locator('iframe')).toHaveCount(0)
  }
  // Las fuentes de técnica se citan con su página, no con el vídeo de YouTube
  await page.goto('/#/aprender/fuentes')
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible()
  await expect(page.locator('a[href*="youtube"]')).toHaveCount(0)
})

test('Si el vídeo falla, se dice, quedan las imágenes y al reintentar sale', async ({ page }) => {
  let mode: 'corte' | 'basura' | 'bien' = 'corte'
  await page.route('**/media/vd/*.mp4', (r) => (mode === 'corte' ? r.abort() : mode === 'basura' ? r.fulfill({ status: 200, contentType: 'video/mp4', body: 'esto no es un vídeo' }) : r.continue()))
  await page.addInitScript(() => { Object.defineProperty(navigator, 'serviceWorker', { value: undefined, configurable: true }) })
  await onboard(page)
  await acceptProposal(page)
  await page.goto('/#/ejercicios/prensa')
  await expect(page.getByText('No se pudo cargar el vídeo.')).toBeVisible()
  await expect(page.locator('.frames-static img')).toHaveCount(2)
  mode = 'bien'
  // Vuelve a intentarlo solo; el botón es por si no se quiere esperar
  await expect.poll(() => page.locator('.clip video').evaluateAll((l) => (l as HTMLVideoElement[])[0]?.currentTime ?? 0), { timeout: 15_000 }).toBeGreaterThan(0)
  mode = 'basura'
  await page.goto('/#/ejercicios/sentadilla_hack')
  await expect(page.getByText('Este navegador no puede reproducir el vídeo.')).toBeVisible()
  await expect(page.locator('.frames-static img')).toHaveCount(2)
})

test('Abrir una ficha una vez con conexión deja su vídeo guardado', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright corta también el service worker al simular «sin conexión» en WebKit')
  await onboard(page)
  await acceptProposal(page)
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.reload()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.goto('/#/ejercicios/peso_muerto_sumo')
  await expect.poll(() => time(page)).toBeGreaterThan(0)
  await page.goto('/#/hoy')
  await context.setOffline(true)
  await page.reload()
  await page.goto('/#/ejercicios/peso_muerto_sumo')
  await expect.poll(() => time(page)).toBeGreaterThan(0)
  // Un navegador que pida el vídeo a trozos también lo recibe de lo guardado
  const part = await page.evaluate(async () => { const r = await fetch('/media/vd/peso_muerto_sumo.mp4', { headers: { Range: 'bytes=0-99' } }); return [r.status, (await r.arrayBuffer()).byteLength, r.headers.get('content-range')] })
  expect(part[0]).toBe(206)
  expect(part[1]).toBe(100)
  await context.setOffline(false)
})

test('El vídeo de YouTube de los que no tienen el suyo se abre aquí dentro y se cierra', async ({ page }) => {
  await page.route(/youtube-nocookie\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>vídeo</p>' }))
  await onboard(page)
  await acceptProposal(page)
  await page.goto('/#/ejercicios/puente_gluteo')
  await page.getByRole('button', { name: 'Ver vídeo' }).click()
  await expect(page.locator('iframe[title="Vídeo: Puente de glúteo en el suelo"]')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/Z3cY3d3BBo4/)
  await page.getByRole('button', { name: 'Cerrar este vídeo' }).click()
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Ver vídeo' })).toBeVisible()
})
