import { expect, test, type Page } from '@playwright/test'
import { acceptProposal, applyTemplate, collectErrors, markDone, onboard, readAll } from './helpers'

/** Lo que pasa en un gimnasio de verdad: el móvil lleno, la pantalla bloqueada, cambios de idea y copias a medias. */

type Saved = { exerciseId: string; sets: { completed: boolean; weightKg: number | null; kind: string }[] }[]
const saved = (page: Page): Promise<Saved> => page.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('forja')
  r.onsuccess = () => {
    const g = r.result.transaction('sessions').objectStore('sessions').getAll()
    g.onsuccess = () => { res((g.result as { status: string; exercises: Saved }[]).find((s) => s.status === 'active')!.exercises); r.result.close() }
  }
}))
const doneIn = async (page: Page) => (await saved(page)).flatMap((e) => e.sets).filter((s) => s.completed).length
const dump = (page: Page) => page.evaluate(() => Promise.all(['sessions', 'routines', 'routineVersions', 'profile', 'userExercises', 'bodyweight'].map((name) => new Promise<unknown>((res) => {
  const r = indexedDB.open('forja')
  r.onsuccess = () => {
    if (!r.result.objectStoreNames.contains(name)) { res([]); return }
    const g = r.result.transaction(name).objectStore(name).getAll()
    g.onsuccess = () => { res(g.result); r.result.close() }
  }
}))))

test('Si el móvil no deja guardar, se avisa, lo escrito sigue en pantalla y se guarda solo en cuanto puede', async ({ page }) => {
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...a: Parameters<typeof put>) {
      if ((window as unknown as { lleno?: boolean }).lleno && this.name === 'sessions') throw new DOMException('Sin espacio', 'QuotaExceededError')
      return put.apply(this, a)
    }
  })
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const ex = page.locator('section.wk-ex').first()
  await markDone(ex, 1, '50')
  await expect.poll(() => doneIn(page)).toBe(1)
  await page.evaluate(() => { (window as unknown as { lleno: boolean }).lleno = true })
  await page.waitForTimeout(700)
  await markDone(ex, 2, '50')
  const alert = page.getByRole('alert').filter({ hasText: 'No se ha guardado el último cambio' })
  await expect(alert).toBeVisible()
  await expect(ex.getByRole('button', { name: 'Desmarcar serie 2' })).toBeVisible()
  expect(await doneIn(page)).toBe(1)
  // Se libera espacio: sin tocar nada más, se guarda y el aviso se va
  await page.evaluate(() => { (window as unknown as { lleno: boolean }).lleno = false })
  await expect(alert).toHaveCount(0, { timeout: 10_000 })
  expect(await doneIn(page)).toBe(2)
  await page.reload()
  await expect(page.locator('section.wk-ex').first().getByRole('button', { name: 'Desmarcar serie 2' })).toBeVisible()
})

test('Si se cierra la app sin haber podido guardar, al abrirla se recupera lo anotado', async ({ page }) => {
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...a: Parameters<typeof put>) {
      if ((window as unknown as { lleno?: boolean }).lleno && this.name === 'sessions') throw new DOMException('Sin espacio', 'QuotaExceededError')
      return put.apply(this, a)
    }
  })
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await page.evaluate(() => { (window as unknown as { lleno: boolean }).lleno = true })
  await markDone(page.locator('section.wk-ex').first(), 1, '52,5')
  await expect(page.getByRole('alert').filter({ hasText: 'No se ha guardado' })).toBeVisible()
  expect(await doneIn(page)).toBe(0)
  await page.reload()
  await expect(page.locator('section.wk-ex').first().getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
  await expect(page.locator('section.wk-ex').first().getByRole('textbox', { name: /^kg.*, serie 1$/ })).toHaveValue('52,5')
  await expect.poll(() => doneIn(page)).toBe(1)
})

test('Con el móvil bloqueado o en otra app, el descanso y el tiempo siguen contando y nada se pierde', async ({ page }) => {
  await page.clock.install()
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const ex = page.locator('section.wk-ex').first()
  await markDone(ex, 1, '50')
  const rest = page.getByRole('timer', { name: 'Descanso' })
  await expect(rest).toContainText(/1:5\d|2:00/)
  // Otra app delante; el móvil se bloquea minuto y medio y se vuelve
  const visible = (v: 'hidden' | 'visible') => page.evaluate((s) => { Object.defineProperty(document, 'visibilityState', { value: s, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }, v)
  await visible('hidden')
  await page.clock.fastForward(90_000)
  await visible('visible')
  await expect(rest).toContainText(/0:(2\d|30)/)
  await expect(ex.getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
  // Diez minutos más: el descanso terminó, el reloj de la sesión lo sabe y la serie sigue ahí tras recargar
  await visible('hidden')
  await page.clock.fastForward(180_000)
  await visible('visible')
  await expect(page.getByRole('timer')).toContainText('Listo: siguiente serie')
  await expect(page.locator('.wk-head')).toContainText(/4:[3-5]\d/)
  await page.reload()
  await expect(page.locator('section.wk-ex').first().getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
  expect(await doneIn(page)).toBe(1)
})

test('Sin sitio para guardarlo todo, dice cuántos ejercicios faltan, se puede entrenar y «Reintentar» completa solo los que faltan', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { sitio: number; guardados: string[] }
    w.sitio = 5
    w.guardados = []
    const put = Cache.prototype.put
    Cache.prototype.put = function (this: Cache, req: RequestInfo | URL, res: Response) {
      if (w.guardados.length >= w.sitio) return Promise.reject(new DOMException('Sin espacio', 'QuotaExceededError'))
      w.guardados.push(String(req))
      return put.call(this, req, res)
    }
  })
  const errors = collectErrors(page)
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  const line = page.getByTestId('offline-line')
  await expect(line).toContainText(/^Faltan \d+ ejercicios por guardar ·/, { timeout: 30_000 })
  const first = await page.evaluate(() => (window as unknown as { guardados: string[] }).guardados)
  expect(first).toHaveLength(5)
  await page.evaluate(() => { (window as unknown as { sitio: number }).sitio = 999 })
  await line.getByRole('button', { name: 'Reintentar' }).click()
  await expect(line).toHaveText('Lista sin conexión', { timeout: 20_000 })
  const all = await page.evaluate(() => (window as unknown as { guardados: string[] }).guardados)
  expect(new Set(all).size).toBe(all.length) // ninguno se baja dos veces
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '50')
  expect(errors).toEqual([])
})

test('Cambiar de ejercicio varias veces con series hechas: cancelar, solo hoy, siempre dos veces y volver al original', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '20')
  const names = async () => (await page.locator('section.wk-ex h3').allTextContents()).map((t) => t.replace(/^\d+\.\s*/, ''))
  const original = (await names())[1]
  const day = await names()
  const pick = async (from: string, to: string | number, choice: 'Solo hoy' | 'Siempre, también en mi rutina' | 'Cancelar') => {
    const card = page.locator('section.wk-ex').filter({ has: page.getByRole('button', { name: `Opciones de ${from}`, exact: true }) }).last()
    await card.getByRole('button', { name: `Opciones de ${from}`, exact: true }).click()
    await page.getByRole('button', { name: 'Cambiar por otro ejercicio' }).click()
    const sheet = page.getByRole('dialog')
    // Un número: la sugerencia que ocupa ese puesto. Un nombre: se busca en todo el catálogo.
    if (typeof to === 'string') { await sheet.getByRole('searchbox').or(sheet.getByRole('textbox')).first().fill(to); await page.waitForTimeout(250) }
    const item = typeof to === 'string' ? sheet.locator('.list-item').filter({ hasText: to }).first() : sheet.locator('.list-item').nth(to)
    await page.waitForTimeout(450) // a velocidad humana: dos toques seguidos en el mismo sitio se toman por un doble toque
    await item.click()
    const ask = page.getByRole('alertdialog')
    const name = ((await ask.locator('h2').textContent()) ?? '').replace(/^Cambiar por «|»$/g, '')
    await page.waitForTimeout(450)
    await ask.getByRole('button', { name: choice, exact: true }).click()
    await expect(ask).toHaveCount(0)
    await page.waitForTimeout(300)
    if (choice === 'Cancelar') await page.keyboard.press('Escape')
    return name
  }
  const routine = () => page.evaluate(() => new Promise<string[][]>((res) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => {
      const tx = r.result.transaction(['routines', 'routineVersions'])
      const a = tx.objectStore('routines').getAll(), b = tx.objectStore('routineVersions').getAll()
      tx.oncomplete = () => { const cur = (a.result as { activeVersionId?: string; currentVersionId?: string; id: string }[])[0]; const v = (b.result as { id: string; routineId: string; number?: number; createdAt: number; days: { exercises: { exerciseId: string }[] }[] }[]).filter((x) => x.routineId === cur.id).sort((x, y) => y.createdAt - x.createdAt)[0]; res(v.days.map((d) => d.exercises.map((e) => e.exerciseId))); r.result.close() }
    }
  }))
  const before = await routine()
  // Cancelar no cambia nada
  await pick(original, 0, 'Cancelar')
  expect(await names()).toEqual(day)
  expect(await routine()).toEqual(before)
  // 40 kg hechos en el original: se quedan en el original
  await page.locator('.scrim').waitFor({ state: 'detached' })
  await markDone(page.locator('section.wk-ex').nth(1), 1, '40')
  const today = await pick(original, 0, 'Solo hoy')
  expect(await routine()).toEqual(before)
  const now = await saved(page)
  expect(now[1].sets.some((s) => s.completed && s.weightKg === 40)).toBe(true)
  expect(now.flatMap((e, i) => (i === 1 ? [] : e.sets)).some((s) => s.weightKg === 40)).toBe(false)
  expect(await names()).toContain(today)
  // Siempre, dos veces seguidas, y vuelta al original
  const two = (await names())[3]
  const one = await pick(two, 0, 'Siempre, también en mi rutina')
  const again = await pick(one, 1, 'Siempre, también en mi rutina')
  expect(new Set([two, one, again]).size).toBe(3)
  const changed = await routine()
  expect(changed.flat().filter((id, i) => id !== before.flat()[i])).toHaveLength(1)
  // «Solo hoy» encima de un «siempre», y otra vez «siempre»: la app sigue sabiendo qué hueco de la rutina es
  const onlyNow = await pick(again, 0, 'Solo hoy')
  expect(await routine()).toEqual(changed)
  await pick(onlyNow, two, 'Siempre, también en mi rutina')
  expect(await routine()).toEqual(before)
  // Cerrar, recargar y hacer ese mismo día otra vez: sale la rutina, no lo de «solo hoy»
  await page.reload()
  await expect(page.getByRole('button', { name: 'Terminar' })).toBeVisible()
  await page.getByRole('button', { name: 'Terminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar así' }).click()
  await page.getByRole('button', { name: 'Repetirla otro día' }).click()
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: 'Otro día de la rutina' }).click()
  await page.getByRole('dialog').getByRole('button').filter({ hasText: 'Día A' }).click()
  await expect(page.getByRole('button', { name: 'Terminar' })).toBeVisible()
  expect(await names()).toEqual(day)
})

test('Mirar una copia y cancelar no cambia la base; con datos inválidos dentro, tampoco', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.goto('/#/ajustes/copias')
  const dl = page.waitForEvent('download')
  await page.getByRole('button', { name: /Exportar copia completa/ }).click()
  const fs = await import('node:fs')
  const copy = JSON.parse(fs.readFileSync((await (await dl).path())!, 'utf8'))
  await page.waitForTimeout(300)
  const before = await dump(page)
  const input = page.locator('#s-copias input[type=file]')
  await input.setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...copy, tables: { ...copy.tables, routines: [] } })) })
  await expect(page.getByText('Vista previa de la copia')).toBeVisible()
  await page.getByRole('button', { name: 'Reemplazar mis datos' }).click()
  await page.waitForTimeout(400) // la app ignora un segundo toque en el mismo sitio antes de 0,35 s
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click()
  await page.locator('#s-copias').getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByText('Vista previa de la copia')).toHaveCount(0)
  expect(await dump(page)).toEqual(before)
  // Una rutina rota dentro de una copia que por fuera parece buena
  const bad = structuredClone(copy)
  bad.tables.routineVersions[0].days[0].exercises[0].prescription = { sets: -3 }
  await input.setInputFiles({ name: 'rota.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(bad)) })
  await expect(page.getByRole('alert')).toContainText('No se ha restaurado nada')
  expect(await dump(page)).toEqual(before)
})

test('Si el móvil no deja guardar una rutina, lo dice y todo sigue como estaba; al volver a probar, se guarda', async ({ page }) => {
  await page.addInitScript(() => {
    const add = IDBObjectStore.prototype.add
    IDBObjectStore.prototype.add = function (this: IDBObjectStore, ...a: Parameters<typeof add>) {
      if ((window as unknown as { lleno?: boolean }).lleno && this.name === 'routineVersions') throw new DOMException('Sin espacio', 'QuotaExceededError')
      return add.apply(this, a)
    }
  })
  const full = (on: boolean) => page.evaluate((x) => { (window as unknown as { lleno: boolean }).lleno = x }, on)
  const names = async () => (await readAll<{ name: string }>(page, 'routines')).map((r) => r.name)
  const said = page.getByRole('status').filter({ hasText: 'No se pudo guardar. Prueba otra vez.' })
  await onboard(page, { level: 'Intermedio' })
  // La propuesta
  await full(true)
  await page.getByRole('button', { name: 'Usar esta rutina' }).click()
  await expect(said).toBeVisible()
  await expect(page.locator('header .title', { hasText: 'Propuesta' })).toBeVisible()
  expect(await names()).toEqual([])
  await full(false)
  await acceptProposal(page)
  expect(await names()).toHaveLength(1)
  // Una plantilla: la rutina de antes sigue siendo la actual hasta que la nueva se guarda de verdad
  const before = (await readAll<{ key: string; value: unknown }>(page, 'meta')).find((m) => m.key === 'currentRoutineId')!.value
  await page.goto('/#/rutinas/plantillas/sh4')
  await full(true)
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(said).toBeVisible()
  await expect(page.getByRole('button', { name: 'Usar esta plantilla' })).toBeVisible()
  expect(await names()).toHaveLength(1)
  expect((await readAll<{ key: string; value: unknown }>(page, 'meta')).find((m) => m.key === 'currentRoutineId')!.value).toBe(before)
  await full(false)
  await applyTemplate(page)
  expect(await names()).toHaveLength(2)
})

test('Un doble toque al elegir una rutina guarda una sola', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await page.getByRole('button', { name: 'Usar esta rutina' }).dblclick()
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
  await page.waitForTimeout(400)
  expect(await readAll(page, 'routines')).toHaveLength(1)
  await page.goto('/#/rutinas/plantillas/sh4')
  await page.getByRole('button', { name: 'Usar esta plantilla' }).dblclick()
  await expect(page.getByText('Tu rutina ahora es')).toBeVisible()
  await page.waitForTimeout(400)
  expect(await readAll(page, 'routines')).toHaveLength(2)
})
