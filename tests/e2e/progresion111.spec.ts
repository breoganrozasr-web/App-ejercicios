import { readFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { acceptProposal, collectErrors, onboard } from './helpers'

/**
 * 1.11 · Lo que de verdad se guarda al entrenar (casos 05, 14, 16, 19 y 20 del encargo científico). Datos inventados: se
 * prepara un entrenamiento abierto y sus días anteriores directamente en la base del navegador de pruebas.
 */

interface Rx { sets: number; repMin: number; repMax: number; rirMin: number; rirMax: number; restSec: number; warmupSets: number }
const RX: Rx = { sets: 3, repMin: 8, repMax: 12, rirMin: 2, rirMax: 3, restSec: 120, warmupSets: 2 }
interface Ex { id: string; name: string; lt: string; rx?: Partial<Rx>; /** Sus días anteriores se hicieron con ayuda. Hoy no se ha elegido nada. */ helped?: boolean }
/** [carga, repeticiones, RIR] de cada serie de trabajo. La carga va en su casilla según el ejercicio. */
type Done = [number | null, number | null, number | null]
interface Past { ago: number; sets: Done[][] }
const BENCH: Ex = { id: 'press_banca_barra', name: 'Press de banca con barra', lt: 'barbell_total' }

async function prepare(page: Page, exs: Ex[], past: Past[]): Promise<void> {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await expect(page.locator('section.wk-ex').first()).toBeVisible()
  // Fuera de la pantalla de entrenar: si no, al recargar volvería a guardar lo que tiene en memoria.
  const workout = page.url().split('#')[1]
  await page.goto('/#/hoy')
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
  await page.evaluate(([list, before, rx]) => new Promise<void>((resolve, reject) => {
    const r = indexedDB.open('forja')
    r.onerror = () => reject(r.error)
    r.onsuccess = () => {
      const tx = r.result.transaction('sessions', 'readwrite')
      const os = tx.objectStore('sessions')
      let n = 0
      const set = (kind: string, lt: string, v: Done | null, assist: boolean, at: number) => ({
        id: `p${n++}`, kind, reps: v?.[1] ?? null, rir: v?.[2] ?? null, durationSec: null, distanceM: null, bandLabel: null, side: 'both', completed: !!v, completedAt: v ? at : null,
        weightKg: ['assisted', 'bodyweight'].includes(lt) ? null : v?.[0] ?? null, assistKg: lt === 'assisted' || assist ? v?.[0] ?? null : null, addedKg: lt === 'bodyweight' && !assist ? v?.[0] ?? null : null,
      })
      const exercise = (e: Ex, done: Done[] | null, at: number) => {
        const p = { ...rx, ...e.rx }
        return {
          uid: `u${n++}`, exerciseId: e.id, nameSnapshot: e.name, loadTypeSnapshot: e.lt, unilateralSnapshot: false, prescription: p, notes: '', painFlag: false, ...(e.helped && done ? { bwMode: 'assist' } : {}),
          sets: [...Array.from({ length: p.warmupSets }, () => set('warmup', e.lt, null, false, at)), ...(done ? done.map((v) => set('work', e.lt, v, !!e.helped, at)) : Array.from({ length: p.sets }, () => set('work', e.lt, null, false, at)))],
        }
      }
      os.getAll().onsuccess = (ev) => {
        const open = (ev.target as IDBRequest).result.find((s: { status: string }) => s.status === 'active')
        os.put({ ...open, exercises: list.map((e) => exercise(e, null, 0)) })
        before.forEach((b, i) => {
          const start = Date.now() - b.ago * 86_400_000
          const date = new Date(start - new Date(start).getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
          os.put({ ...open, id: `pasada-${i}`, status: 'completed', startedAt: start, endedAt: start + 3_600_000, pausedTotalMs: 0, date, exercises: list.map((e, j) => exercise(e, b.sets[j], start)) })
        })
      }
      tx.oncomplete = () => { r.result.close(); resolve() }
      tx.onerror = () => reject(tx.error)
    }
  }), [exs, past, RX] as [Ex[], Past[], Rx])
  await page.goto(`/#${workout}`)
  await page.reload()
  await expect(page.locator('section.wk-ex')).toHaveCount(exs.length)
}

type Raw = { kind: string; completed: boolean; weightKg: number | null; assistKg: number | null; addedKg: number | null; reps: number | null; rir: number | null; blank?: string[] }
/** Series de trabajo guardadas en el entrenamiento abierto. */
const saved = (page: Page, ex = 0): Promise<Raw[]> => page.evaluate((i) => new Promise((res) => {
  const r = indexedDB.open('forja')
  r.onsuccess = () => {
    const g = r.result.transaction('sessions', 'readonly').objectStore('sessions').getAll()
    g.onsuccess = () => { r.result.close(); res(g.result.find((s: { status: string }) => s.status === 'active').exercises[i].sets.filter((x: Raw) => x.kind === 'work')) }
  }
}), ex)
const ex = (page: Page, n = 0) => page.locator('section.wk-ex').nth(n)
const kg = (s: Locator, n: number) => s.getByRole('textbox', { name: `kg totales, serie ${n}`, exact: true })
const reps = (s: Locator, n: number) => s.getByRole('textbox', { name: `Repeticiones, serie ${n}`, exact: true })
const tick = (s: Locator, n: number) => s.getByRole('button', { name: `Marcar serie ${n} como hecha` })
const line = (s: Locator) => s.locator('.wk-tip > summary')
/** Lo que se ve en una casilla: lo escrito o lo propuesto en gris. */
const seen = (l: Locator) => l.evaluate((i: HTMLInputElement) => i.value || i.placeholder)

test('Sin saber el margen, el ✓ guarda 40 kg; «Probar 42,5» va aparte, no marca nada y se puede dejar', async ({ page }) => {
  const errors = collectErrors(page)
  await prepare(page, [BENCH], [{ ago: 3, sets: [[[40, 12, null], [40, 12, null], [40, 12, null]]] }])
  const s = ex(page)
  await expect(line(s)).toContainText('Hoy 40 kg. ¿Te quedó margen?')
  expect([await seen(kg(s, 1)), await seen(reps(s, 1))]).toEqual(['40', '12'])
  await tick(s, 1).click()
  await expect(s.getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
  expect((await saved(page))[0]).toMatchObject({ weightKg: 40, reps: 12, rir: null, completed: true })

  // La opción cambia solo las que faltan. Ni marca una serie ni anota repeticiones o RIR.
  await s.getByRole('button', { name: 'Probar 42,5 kg' }).click()
  await expect(line(s)).toContainText('Hoy pruebas 42,5 kg')
  expect([await seen(kg(s, 1)), await seen(kg(s, 2)), await seen(kg(s, 3))]).toEqual(['40', '42,5', '42,5'])
  expect(await seen(reps(s, 2))).toBe('8')
  expect((await saved(page)).map((x) => [x.weightKg, x.reps, x.rir, x.completed])).toEqual([[40, 12, null, true], [42.5, null, null, false], [42.5, null, null, false]])

  // Tras recargar, la decisión sigue ahí.
  await page.reload()
  await expect(line(s)).toContainText('Hoy pruebas 42,5 kg')
  await tick(s, 2).click()
  await expect(s.getByRole('button', { name: 'Desmarcar serie 2' })).toBeVisible()
  expect((await saved(page))[1]).toMatchObject({ weightKg: 42.5, reps: 8, completed: true })

  // Volver a 40 no toca la que ya está hecha.
  await s.getByRole('button', { name: 'Volver a 40 kg' }).click()
  expect((await saved(page)).map((x) => [x.weightKg, x.completed])).toEqual([[40, true], [42.5, true], [40, false]])
  await expect(s.getByRole('button', { name: 'Probar 42,5 kg' })).toBeVisible()
  expect(errors).toEqual([])
})

test('Discos, calentamiento y filas leen la misma decisión; un doble toque no la pone y la quita; otro peso a mano manda', async ({ page }) => {
  await prepare(page, [BENCH], [{ ago: 3, sets: [[[80, 12, null], [80, 12, null], [80, 12, null]]] }])
  const s = ex(page)
  const warm = () => s.getByRole('textbox', { name: /^kg totales, calentamiento/ }).evaluateAll((l) => l.map((i) => (i as HTMLInputElement).value || (i as HTMLInputElement).placeholder))
  const plates = async () => {
    await s.getByRole('button', { name: 'Discos' }).click()
    const v = await page.getByRole('textbox', { name: 'Peso total en kg' }).inputValue()
    await page.getByRole('button', { name: 'Cerrar' }).click()
    await expect(page.locator('.scrim')).toHaveCount(0)
    return v
  }
  const before = await warm()
  expect(await plates()).toBe('80')
  // Un calentamiento ya hecho se queda como se hizo.
  await s.getByRole('button', { name: 'Marcar calentamiento 1 como hecha' }).click()
  await s.getByRole('button', { name: 'Probar 82,5 kg' }).dblclick()
  await expect(line(s)).toContainText('Hoy pruebas 82,5 kg')
  expect(await plates()).toBe('82,5')
  const after = await warm()
  expect(after[0]).toBe(before[0])
  expect((await saved(page)).filter((x) => x.completed)).toHaveLength(0)
  // Con otro peso escrito a mano, la opción desaparece y manda lo escrito, también tras recargar.
  await kg(s, 1).fill('70')
  await page.keyboard.press('Tab')
  await expect(s.locator('.wk-opt')).toHaveCount(0)
  await page.reload()
  expect(await seen(kg(s, 1))).toBe('70')
  await expect(s.locator('.wk-opt')).toHaveCount(0)
  await tick(s, 1).click()
  await expect.poll(async () => (await saved(page))[0]).toMatchObject({ weightKg: 70, completed: true })
})

test('12/11/10 se proponen en sus filas y un toque suma una repetición solo en la suya', async ({ page }) => {
  await prepare(page, [BENCH], [{ ago: 3, sets: [[[40, 12, 2], [40, 11, 2], [40, 10, 2]]] }])
  const s = ex(page)
  await expect(line(s)).toContainText('Hoy 40 kg: suma repeticiones')
  expect([await seen(reps(s, 1)), await seen(reps(s, 2)), await seen(reps(s, 3))]).toEqual(['12', '11', '10'])
  await reps(s, 2).click()
  await expect(s.getByText('la última vez, 40×11')).toBeVisible()
  await s.getByRole('button', { name: 'Una repetición más, serie 2' }).click()
  await expect(reps(s, 2)).toHaveValue('12')
  await expect(reps(s, 2)).toBeFocused()
  expect((await saved(page)).map((x) => [x.weightKg, x.reps, x.completed])).toEqual([[null, null, false], [null, 12, false], [null, null, false]])
  expect([await seen(reps(s, 1)), await seen(reps(s, 3))]).toEqual(['12', '10'])
  // Con más peso, se empieza por abajo.
  await kg(s, 3).fill('45')
  expect(await seen(reps(s, 3))).toBe('8')
})

test('Un peso borrado a propósito no vuelve solo, ni al recargar; el ✓ lo pide', async ({ page }) => {
  await prepare(page, [BENCH], [{ ago: 3, sets: [[[40, 12, 2], [40, 11, 2], [40, 10, 2]]] }])
  const s = ex(page)
  await kg(s, 1).fill('45')
  await kg(s, 1).fill('')
  expect(await seen(kg(s, 1))).toBe('')
  await page.reload()
  await expect(kg(s, 2)).toBeVisible()
  expect([await seen(kg(s, 1)), await seen(kg(s, 2))]).toEqual(['', '40'])
  await tick(s, 1).click()
  await expect(page.getByText('Faltan los kilos')).toBeVisible()
  expect((await saved(page))[0].completed).toBe(false)
  await kg(s, 1).fill('45')
  await page.waitForTimeout(700)
  await tick(s, 1).click()
  await expect.poll(async () => (await saved(page))[0]).toMatchObject({ weightKg: 45, completed: true })
  expect((await saved(page))[0]).not.toHaveProperty('blank')
})

test('Pesos distintos en las series: cada fila propone el suyo y no hay una subida común', async ({ page }) => {
  await prepare(page, [BENCH], [{ ago: 3, sets: [[[45, 12, 3], [42.5, 12, 3], [40, 12, 3]]] }])
  const s = ex(page)
  await expect(line(s)).toContainText('Cada serie, con su peso')
  await expect(s.locator('.wk-opt')).toHaveCount(0)
  expect([await seen(kg(s, 1)), await seen(kg(s, 2)), await seen(kg(s, 3))]).toEqual(['45', '42,5', '40'])
  for (const n of [1, 2, 3]) { await tick(s, n).click(); await expect(s.getByRole('button', { name: `Desmarcar serie ${n}` })).toBeVisible() }
  expect((await saved(page)).map((x) => [x.weightKg, x.reps])).toEqual([[45, 12], [42.5, 12], [40, 12]])
})

test('Asistencia, lastre y mancuernas: el ✓ conserva lo de la última vez si subir es opcional', async ({ page }) => {
  await prepare(page, [
    { id: 'fondos_asistidos', name: 'Fondos asistidos en máquina', lt: 'assisted', rx: { warmupSets: 0 } },
    { id: 'dominadas', name: 'Dominadas', lt: 'bodyweight', rx: { warmupSets: 0 } },
    { id: 'press_hombro_mancuernas', name: 'Press de hombros con mancuernas', lt: 'dumbbell_each', rx: { warmupSets: 0 } },
    { id: 'dominadas_supinas', name: 'Dominadas supinas', lt: 'bodyweight', rx: { warmupSets: 0 }, helped: true },
  ], [{ ago: 3, sets: [[[30, 12, null], [30, 12, null], [30, 12, null]], [[10, 12, null], [10, 12, null], [10, 12, null]], [[22.5, 12, null], [22.5, 12, null], [22.5, 12, null]], [[20, 12, null], [20, 12, null], [20, 12, null]]] }])
  for (let i = 0; i < 4; i++) {
    await tick(ex(page, i), 1).click()
    await expect(ex(page, i).getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
  }
  expect((await saved(page, 0))[0]).toMatchObject({ assistKg: 30, weightKg: null, reps: 12 })
  expect((await saved(page, 1))[0]).toMatchObject({ addedKg: 10, weightKg: null, assistKg: null, reps: 12 })
  expect((await saved(page, 2))[0]).toMatchObject({ weightKg: 22.5, reps: 12 })
  // Dominadas con ayuda: la casilla ya es la de la ayuda, sin tener que volver a elegirlo.
  expect((await saved(page, 3))[0]).toMatchObject({ assistKg: 20, addedKg: null, weightKg: null, reps: 12 })
  await expect(ex(page, 0).getByRole('button', { name: /^Probar con \d+ kg de ayuda$/ })).toBeVisible()
  await expect(ex(page, 1).getByRole('button', { name: /^Probar \+/ })).toBeVisible()
  // Quitar el lastre de una serie es quitarlo: no se vuelve a poner solo al marcarla.
  const belt = ex(page, 1).getByRole('textbox', { name: 'Lastre en kg (opcional), serie 2' })
  await belt.fill('5')
  await belt.fill('')
  await page.waitForTimeout(400)
  await tick(ex(page, 1), 2).click()
  await expect.poll(async () => (await saved(page, 1))[1]).toMatchObject({ addedKg: 0, completed: true })
})

test('A los 20 días propone subir; a los 21 no propone peso, enseña el último con su fecha y lo eliges tú', async ({ page }) => {
  await prepare(page, [BENCH], [{ ago: 20, sets: [[[40, 12, 2], [40, 12, 2], [40, 12, 2]]] }])
  const s = ex(page)
  await expect(line(s)).toContainText('Sube a 42,5 kg × 8')
  expect(await seen(kg(s, 1))).toBe('42,5')
  await page.evaluate(() => new Promise<void>((res) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => {
      const tx = r.result.transaction('sessions', 'readwrite')
      const os = tx.objectStore('sessions')
      os.get('pasada-0').onsuccess = (e) => {
        const x = (e.target as IDBRequest).result
        const d = new Date(`${x.date}T12:00:00`)
        d.setDate(d.getDate() - 1)
        os.put({ ...x, date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })
      }
      tx.oncomplete = () => { r.result.close(); res() }
    }
  }))
  await page.reload()
  await expect(line(s)).toContainText('Hace 21 días. Elige el peso')
  expect([await seen(kg(s, 1)), await seen(kg(s, 2))]).toEqual(['', ''])
  await expect(s.getByText(/40×12/).first()).toBeVisible()
  await tick(s, 1).click()
  await expect(page.getByText('Faltan los kilos')).toBeVisible()
  expect((await saved(page))[0].completed).toBe(false)
  // Si quiere lo de siempre, lo pone con su propio toque.
  await line(s).click()
  await s.getByRole('button', { name: 'Repetir lo de la última vez' }).click()
  expect((await saved(page)).map((x) => [x.weightKg, x.reps, x.completed])).toEqual([[40, 12, false], [40, 12, false], [40, 12, false]])
})

test('Un día flojo no deja la subida puesta: repite el peso y subir es un toque aparte', async ({ page }) => {
  await prepare(page, [BENCH], [{ ago: 3, sets: [[[40, 12, 2], [40, 12, 2], [40, 12, 2]]] }])
  const s = ex(page)
  expect(await seen(kg(s, 1))).toBe('42,5')
  await page.getByText('¿Cómo llegas hoy?').click()
  for (const what of ['Sueño', 'Energía', 'Agujetas']) {
    const g = page.getByRole('group', { name: new RegExp(what, 'i') })
    if (await g.count()) await g.getByRole('button', { name: new RegExp(`${what === 'Agujetas' ? 5 : 1}$`) }).click()
  }
  await page.locator('.wk-ready').getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Hoy vas con menos margen')).toBeVisible()
  await expect(line(s)).toContainText('Hoy repite 40 kg')
  expect(await seen(kg(s, 1))).toBe('40')
  await expect(s.getByRole('button', { name: 'Probar 42,5 kg' })).toBeVisible()
  await tick(s, 1).click()
  await expect.poll(async () => (await saved(page))[0]).toMatchObject({ weightKg: 40, reps: 12, completed: true })
})

for (const scheme of ['light', 'dark'] as const) {
  test(`390 × 844 en ${scheme === 'light' ? 'claro' : 'oscuro'}: con la opción a la vista, la primera serie se ve sin deslizar y los toques no se pisan`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', colorScheme: scheme })
    const page = await ctx.newPage()
    await prepare(page, [BENCH], [{ ago: 7, sets: [[[40, 12, null], [40, 11, null], [40, 10, null]]] }, { ago: 3, sets: [[[40, 12, null], [40, 12, null], [40, 12, null]]] }])
    const s = ex(page)
    await expect(s.locator('details.wk-tip')).not.toHaveAttribute('open', '')
    const opt = (await s.getByRole('button', { name: 'Probar 42,5 kg' }).boundingBox())!
    const row = (await tick(s, 1).boundingBox())!
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    expect(row.y + row.height).toBeLessThan(844)
    expect(opt.height).toBeGreaterThanOrEqual(44)
    expect(opt.width).toBeGreaterThanOrEqual(44)
    // La primera fila de la tabla (aunque sea un calentamiento) queda separada de la opción.
    const first = (await s.locator('.set-line').first().boundingBox())!
    expect(first.y - (opt.y + opt.height)).toBeGreaterThanOrEqual(8)
    // El resto de la ficha no se mueve al elegirla: el dedo no cae en otra cosa.
    await page.touchscreen.tap(opt.x + opt.width / 2, opt.y + opt.height / 2)
    await expect(line(s)).toContainText('Hoy pruebas 42,5 kg')
    expect((await tick(s, 1).boundingBox())!.y).toBeCloseTo(row.y, 0)
    expect((await saved(page)).every((x) => !x.completed)).toBe(true)
    await ctx.close()
  })
}

test('Dos rangos del mismo ejercicio: «Última vez con 4–6», lo de 8–10 aparte y cada uno con sus kilos', async ({ page }) => {
  const heavy = { ...BENCH, rx: { repMin: 4, repMax: 6, restSec: 180 } }
  const light = { ...BENCH, rx: { repMin: 8, repMax: 10 } }
  await prepare(page, [heavy, light], [{ ago: 7, sets: [[[60, 6, 2], [60, 6, 2], [60, 5, 2]], [[50, 10, 2], [50, 9, 2], [50, 8, 2]]] }])
  const [a, b] = [ex(page, 0), ex(page, 1)]
  await expect(a.getByText(/Última vez con 4–6:/)).toBeVisible()
  await expect(a.locator('.wk-last')).toContainText('60×6 · 60×6 · 60×5')
  expect([await seen(kg(a, 1)), await seen(kg(b, 1))]).toEqual(['60', '50'])
  expect([await seen(reps(a, 3)), await seen(reps(b, 3))]).toEqual(['5', '8'])
  await a.locator('.wk-last > summary').click()
  await expect(a.getByRole('list', { name: 'Últimas veces' })).toContainText(/También a 8–10 repeticiones · .*50×10 · 50×9 · 50×8/)
})

test('Qué es el RIR y por qué esas series se leen encima de la serie y se cierran en el mismo sitio', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.goto('/#/rutinas/plantillas/sh4')
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  const s = ex(page, 0)
  // El RIR: un ejemplo y la opción de no saberlo.
  await s.getByRole('button', { name: /^RIR serie 1/ }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toContainText('Si con la misma técnica te saldrían otras dos, marca 2. Si no te saldría otra, marca 0. Si dudas, déjalo en blanco.')
  await sheet.getByRole('button', { name: 'No lo sé' }).click()
  await expect(page.locator('.scrim')).toHaveCount(0)
  expect((await saved(page))[0].rir).toBeNull()
  // «Por qué 3 series»: datos de su rutina, vista previa y cerrar sin cambiar nada ni moverse de sitio.
  if (await s.locator('details.wk-tip').getAttribute('open') === null) await line(s).click()
  await s.getByRole('button', { name: /^Por qué \d series$/ }).click()
  await expect(sheet).toContainText(/a la semana en 2 días, contando las \d de aquí/)
  const before = await page.evaluate(() => window.scrollY)
  await sheet.getByRole('button', { name: '¿Y con una serie más?' }).click()
  await expect(sheet).toContainText(/la semana quedaría en 11 de pecho \(ahora 10\) y el día pasaría de unos \d+ a \d+ min/)
  await sheet.getByRole('button', { name: 'Dejarlo como está' }).click()
  await page.getByRole('button', { name: 'Cerrar' }).click()
  await expect(page.locator('.scrim')).toHaveCount(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
  expect((await saved(page)).length).toBe(3)
})

test('Flujo completo sin conexión: 52,5 kg, RIR 0, RIR vacío y kg por mancuerna; deshacer una no toca la otra; la copia lo devuelve igual', async ({ page, context, browserName }) => {
  const errors = collectErrors(page)
  await prepare(page, [BENCH, { id: 'press_hombro_mancuernas', name: 'Press de hombros con mancuernas', lt: 'dumbbell_each', rx: { warmupSets: 0 } }], [{ ago: 3, sets: [[[50, 10, 2], [50, 9, 2], [50, 8, 2]], [[20, 10, 2], [20, 9, 2], [20, 8, 2]]] }])
  const s = ex(page, 0)
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.reload()
  // En WebKit, simular «sin conexión» corta también la app guardada: ahí el mismo recorrido se hace con red.
  if (browserName === 'chromium') {
    await page.waitForFunction(() => navigator.serviceWorker.controller != null)
    await context.setOffline(true)
  }
  await kg(s, 1).fill('52,5')
  await reps(s, 1).fill('9')
  await s.getByRole('button', { name: /^RIR serie 1/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: '0', exact: true }).click()
  await tick(s, 1).click()
  await expect(page.getByRole('timer', { name: 'Descanso' })).toBeVisible()
  await page.waitForTimeout(700)
  await tick(s, 2).click()
  await page.waitForTimeout(400)
  await tick(ex(page, 1), 1).click()
  await expect(ex(page, 1).getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
  await page.reload()
  await expect(s.getByRole('button', { name: 'Desmarcar serie 2' })).toBeVisible()
  // Deshacer la última no toca las demás.
  await ex(page, 1).getByRole('button', { name: 'Desmarcar serie 1' }).click()
  await expect(tick(ex(page, 1), 1)).toBeVisible()
  expect((await saved(page, 0)).map((x) => [x.weightKg, x.reps, x.rir, x.completed])).toEqual([[52.5, 9, 0, true], [52.5, 8, null, true], [null, null, null, false]])
  await page.waitForTimeout(700)
  await tick(ex(page, 1), 1).click()
  await expect(ex(page, 1).getByRole('button', { name: 'Desmarcar serie 1' })).toBeVisible()
  expect((await saved(page, 1))[0]).toMatchObject({ weightKg: 20, reps: 10, rir: null, completed: true })
  await page.getByRole('button', { name: 'Terminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar así' }).click()
  await expect(page.getByLabel('Resumen de la sesión')).toBeVisible()
  const read = () => page.evaluate(() => new Promise<unknown>((res) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => {
      const g = r.result.transaction('sessions', 'readonly').objectStore('sessions').getAll()
      g.onsuccess = () => { r.result.close(); res(g.result.filter((x: { status: string }) => x.status === 'partial').flatMap((x: { exercises: { loadTypeSnapshot: string; sets: Raw[] }[] }) => x.exercises.map((e) => [e.loadTypeSnapshot, e.sets.filter((z) => z.kind === 'work').map((z) => [z.weightKg, z.reps, z.rir, z.completed])]))) }
    }
  }))
  const before = await read()
  expect(before).toEqual([['barbell_total', [[52.5, 9, 0, true], [52.5, 8, null, true], [null, null, null, false]]], ['dumbbell_each', [[20, 10, null, true], [null, null, null, false], [null, null, null, false]]]])
  // Copia, borrado de la sesión y restauración.
  await page.goto('/#/ajustes/copias')
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Exportar copia/ }).first().click()])
  const path = await file.path()
  await page.evaluate(() => new Promise<void>((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const tx = r.result.transaction('sessions', 'readwrite'); tx.objectStore('sessions').clear(); tx.oncomplete = () => { r.result.close(); res() } } }))
  expect(await read()).toEqual([])
  await page.locator('#s-copias input[type=file]').setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer: readFileSync(path) })
  await page.getByRole('button', { name: 'Reemplazar mis datos' }).click()
  await page.waitForTimeout(400) // la app ignora un segundo toque en el mismo sitio antes de 0,35 s
  await page.getByRole('alertdialog').getByRole('button', { name: 'Reemplazar' }).click()
  await expect.poll(read).toEqual(before)
  if (browserName === 'chromium') await context.setOffline(false)
  // Recargar o cambiar de pantalla corta los dibujos que se estaban guardando; Safari lo apunta en la consola.
  expect(errors.filter((e) => !/\/media\/|Context is stopped/.test(e))).toEqual([])
})
