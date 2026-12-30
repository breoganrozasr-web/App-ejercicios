import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'
import { acceptProposal, applyTemplate, collectErrors, onboard } from './helpers'

/**
 * La PWA de verdad: servida en /App-ejercicios/ con su service worker, desde un servidor propio que se puede apagar (modo
 * avión real, también en WebKit) o cambiar de versión (actualización real). Se omite sin estas carpetas:
 *   FORJA_SUB        dist actual:     BASE=/App-ejercicios/ npx vite build --outDir <carpeta>
 *   FORJA_150_SUB    dist de e6507b5 construido con la misma BASE
 */
const SUB = '/App-ejercicios/'
const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' }

class Site {
  private server?: Server
  private port = 0
  /** Se añade al service worker: para el navegador es una versión nueva. */
  extra = ''
  constructor(public dir: string) {}
  async start() {
    this.server = createServer((req, res) => {
      const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)
      if (!path.startsWith(SUB)) { res.writeHead(404).end(); return }
      const rel = path.slice(SUB.length) || 'index.html'
      readFile(join(this.dir, rel)).then((b) => res.writeHead(200, { 'content-type': MIME[extname(rel)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(rel === 'sw.js' ? `${b}${this.extra}` : b), () => res.writeHead(404).end())
    })
    await new Promise<void>((ok) => this.server!.listen(this.port, '127.0.0.1', ok))
    this.port = (this.server.address() as AddressInfo).port
  }
  async stop() { this.server?.closeAllConnections(); await new Promise((ok) => this.server?.close(ok)) }
  get url() { return `http://127.0.0.1:${this.port}${SUB}` }
}
const ready = (page: Page) => page.evaluate(async () => { await navigator.serviceWorker.ready })
const dump = (page: Page) => page.evaluate(() => Promise.all(['sessions', 'routines', 'routineVersions', 'profile'].map((name) => new Promise<unknown[]>((res) => {
  const r = indexedDB.open('forja'); r.onsuccess = () => { const g = r.result.transaction(name).objectStore(name).getAll(); g.onsuccess = () => { res(g.result); r.result.close() } }
}))))

test.describe('PWA real en la subruta', () => {
  let site: Site
  test.beforeEach(async () => { test.skip(!process.env.FORJA_SUB, 'Requiere FORJA_SUB'); site = new Site(process.env.FORJA_SUB!); await site.start() })
  test.afterEach(async () => { await site?.stop() })

  test('manifiesto, alcance, iconos y rutas en /App-ejercicios/; con el servidor apagado abre, enseña vídeos e imágenes y guarda', async ({ page, request }) => {
    const errors = collectErrors(page)
    const man = await (await request.get(site.url + 'manifest.webmanifest')).json()
    const at = (u: string) => new URL(u, site.url + 'manifest.webmanifest').pathname
    expect([at(man.start_url), at(man.scope)]).toEqual([SUB, SUB])
    for (const i of man.icons) expect((await request.get(new URL(i.src, site.url).href)).status(), i.src).toBe(200)
    await page.goto(site.url)
    await start(page, site.url)
    await page.goto(site.url + '#/rutinas/plantillas/guided4')
    await applyTemplate(page)
    await expect(page.getByTestId('offline-line')).toHaveText('Lista sin conexión', { timeout: 25_000 })
    await ready(page)
    await page.reload()
    await expect(page.getByTestId('offline-line')).toHaveText('Lista sin conexión')
    await site.stop()
    await page.reload()
    await expect(page.getByRole('button', { name: /^Empezar$/ })).toBeVisible()
    for (const id of ['sentadilla_hack', 'remo_maquina', 'press_pecho_maquina', 'prensa']) {
      await page.goto(`${site.url}#/ejercicios/${id}`)
      await expect(page.locator('.demo img').first()).toBeVisible()
      await expect.poll(() => page.locator('.demo img').evaluateAll((l) => (l as HTMLImageElement[]).every((i) => i.complete && i.naturalWidth > 0)), { message: id }).toBe(true)
      await expect(page.getByText('No se pudieron cargar las imágenes')).toHaveCount(0)
      if (await page.locator('.clip:not(.motion)').count()) await expect.poll(() => page.locator('.clip video').evaluateAll((l) => (l as HTMLVideoElement[])[0]?.currentTime ?? 0), { message: `${id}: vídeo` }).toBeGreaterThan(0)
    }
    // Entrenar sin red: se anota, se recarga y sigue ahí
    await page.goto(site.url + '#/hoy')
    await page.getByRole('button', { name: /^Empezar$/ }).click()
    const ex = page.locator('section.wk-ex').first()
    await ex.getByRole('textbox', { name: /^kg.*, serie 1$/ }).fill('47,5')
    await ex.getByRole('textbox', { name: 'Repeticiones, serie 1' }).fill('9')
    await page.waitForTimeout(700)
    await ex.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
    await expect(ex.getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
    await page.reload()
    await expect(page.locator('section.wk-ex').first().getByRole('textbox', { name: /^kg.*, serie 1$/ })).toHaveValue('47,5')
    // Vuelve la red
    await site.start()
    await page.reload()
    await expect(page.locator('section.wk-ex').first().getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
    // Sin red, las miniaturas de alternativas que no son de la rutina no están guardadas (sale un icono): no es un fallo.
    expect(errors.filter((e) => !e.includes('/media/'))).toEqual([])
  })

  test('con el servidor apagado, cualquier pantalla se abre a la primera, sin esperar a que la app la haya traído', async ({ page }) => {
    const errors = collectErrors(page)
    await start(page, site.url)
    await ready(page)
    await page.reload()
    await page.waitForFunction(() => navigator.serviceWorker.controller != null)
    const routine = await page.evaluate(() => new Promise<string>((ok) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const g = r.result.transaction('routines').objectStore('routines').getAll(); g.onsuccess = () => { ok(g.result[0].id); r.result.close() } } }))
    await site.stop()
    for (const [to, seen] of [
      ['rutinas', 'Rutinas'], [`rutinas/${routine}`, null], [`rutinas/${routine}/editar`, null], ['rutinas/semana', 'Organizar la semana'], ['rutinas/plantillas/sh4', 'Fuerza + hipertrofia · 4 días'], ['rutinas/programas', null],
      ['ejercicios', 'Ejercicios'], ['ejercicios/cuerpo', null], ['ejercicios/peso_muerto_convencional', 'Peso muerto convencional con barra'], ['progreso', 'Progreso'], ['progreso/semana', null], ['progreso/calendario', null],
      ['progreso/objetivos', null], ['progreso/rendimiento', null], ['progreso/anual', null], ['ajustes', 'Ajustes'], ['ajustes/gimnasios', null], ['ajustes/deportes', null], ['perfil', null], ['aprender', null],
    ] as [string, string | null][]) {
      await page.goto('about:blank')
      await page.goto(`${site.url}#/${to}`) // cada una, recién abierta la app
      if (seen) await expect(page.getByRole('heading', { name: seen }).or(page.getByText(seen, { exact: true })).first(), to).toBeVisible()
      await expect(page.locator('main, .page').first(), to).toBeVisible()
      await expect(page.locator('.page[aria-busy=true]'), to).toHaveCount(0)
      await expect(page.getByText('Esta pantalla no se ha podido abrir.'), to).toHaveCount(0)
    }
    await expect(page.getByText('El mapa no se ha podido cargar')).toHaveCount(0)
    expect(errors.filter((e) => !e.includes('/media/'))).toEqual([])
  })

  test('actualización real desde la 1.5.0 con un entrenamiento abierto: sin recarga forzada, sin mezclar versiones y con todo igual', async ({ page }) => {
    const old = process.env.FORJA_150_SUB
    test.skip(!old, 'Requiere FORJA_150_SUB')
    const current = site.dir
    site.dir = old!
    const errors = collectErrors(page)
    await start(page, site.url)
    await page.getByRole('button', { name: /^Empezar$/ }).click()
    const ex = page.locator('section.wk-ex').first()
    await ex.getByRole('textbox', { name: /^kg.*, serie 1$/ }).fill('52,5')
    await ex.getByRole('textbox', { name: 'Repeticiones, serie 1' }).fill('9')
    await ex.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
    await expect(ex.getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
    await ready(page)
    await page.waitForTimeout(1500)
    const before = await dump(page)
    const url = page.url()
    // Sale la versión nueva mientras se entrena
    site.dir = current
    await page.reload()
    await expect(page.getByText('Hay una versión nueva de la app')).toBeVisible({ timeout: 20_000 })
    await page.waitForTimeout(3000)
    expect(page.url()).toBe(url)
    await expect(page.locator('section.wk-ex').first().getByRole('textbox', { name: /^kg.*, serie 1$/ })).toHaveValue('52,5')
    await page.getByRole('button', { name: 'Terminar' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: /^Guardar/ }).click()
    await page.getByRole('button', { name: 'Actualizar ahora' }).click()
    await page.waitForTimeout(3000)
    await page.goto(site.url + '#/ajustes/licencias')
    await expect(page.getByTestId('build-commit')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText(/^App \d+\.\d+\.\d+\. Sin anuncios/)).toBeVisible()
    await expect(page.getByText(/App 1\.5\.0/)).toHaveCount(0)
    const after = await dump(page)
    const sets = (d: unknown[][]) => (d[0] as { id: string; exercises: { exerciseId: string; sets: { id: string; weightKg: number | null; reps: number | null; completed: boolean }[] }[] }[]).map((s) => [s.id, s.exercises.map((e) => [e.exerciseId, e.sets.map((x) => [x.id, x.weightKg, x.reps, x.completed])])])
    expect(sets(after)).toEqual(sets(before))
    expect(after.slice(1)).toEqual(before.slice(1))
    // Una sola versión guardada, y la página usa justo esa
    const mixed = await page.evaluate(async () => {
      const keys = (await caches.keys()).filter((k) => k.includes('precache'))
      const js = (await (await caches.open(keys[0])).keys()).map((r) => new URL(r.url).pathname).filter((p) => p.endsWith('.js') && p.includes('/assets/index'))
      return { caches: keys.length, js: js.length, used: js.includes(new URL((document.querySelector('script[type=module]') as HTMLScriptElement).src).pathname) }
    })
    expect(mixed).toEqual({ caches: 1, js: 1, used: true })
    expect(errors).toEqual([])
  })

  test('con la app abierta por detrás, al volver una hora después busca la versión nueva; entrenando solo avisa', async ({ page }) => {
    await start(page, site.url)
    await ready(page)
    await page.reload()
    await page.getByRole('button', { name: /^Empezar$/ }).click()
    await expect(page.getByRole('button', { name: 'Terminar' })).toBeVisible()
    const url = page.url()
    await page.evaluate(() => { (window as unknown as { misma: boolean }).misma = true })
    await page.waitForTimeout(3000) // el navegador hace su propia comprobación un poco después de abrir
    site.extra = '\n// versión siguiente'
    const back = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    const notice = page.getByText('Hay una versión nueva de la app')
    // Recién abierta no pregunta otra vez
    await back()
    await page.waitForTimeout(1500)
    await expect(notice).toHaveCount(0)
    await page.evaluate(() => { const now = Date.now.bind(Date); Date.now = () => now() + 2 * 3600_000 })
    await back()
    await expect(notice).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText('Se aplicará cuando termines el entrenamiento en curso', { exact: false })).toBeVisible()
    await page.waitForTimeout(1500)
    expect(page.url()).toBe(url)
    expect(await page.evaluate(() => (window as unknown as { misma?: boolean }).misma)).toBe(true) // no se ha recargado
  })
})

/** Alta con la interfaz (vale para la 1.5 y para la actual), en la dirección del servidor propio. */
async function start(page: Page, url: string) {
  const goto = page.goto.bind(page)
  page.goto = ((u: string, o?: object) => goto(u === '/' ? url : u, o)) as Page['goto']
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
}
