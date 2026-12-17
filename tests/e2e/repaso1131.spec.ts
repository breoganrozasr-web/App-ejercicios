import { expect, test, type Page } from '@playwright/test'
import { acceptProposal, appErrors, collectErrors, onboard, readAll, same, seedRoutine, type SeedExercise, type SeedSet, trainDay } from './helpers'

/**
 * 1.13.1 · Repaso del encargo con la 1.13.0 delante: la molestia marcada hoy, los días flojos sin kilos, el lado de cada serie
 * guardada y las razones que no eran la de verdad. Con la app entera y datos inventados.
 */

const BENCH = { id: 'press_banca_barra', name: 'Press de banca con barra' }
const ROW = { id: 'remo_polea_baja', name: 'Remo en polea baja sentado', lt: 'cable' as const }
const CHIN: SeedExercise = { id: 'dominadas', name: 'Dominadas (agarre prono)', lt: 'bodyweight' }
const DIPS: SeedExercise = { id: 'fondos_asistidos', name: 'Fondos en máquina asistida', lt: 'assisted' }
const PUSH: SeedExercise = { id: 'flexiones', name: 'Flexiones', lt: 'bodyweight' }
interface Row { kind: string; weightKg: number | null; assistKg: number | null; addedKg: number | null; reps: number | null; completed: boolean }
interface Sess { id: string; status: string; exercises: { exerciseId: string; painFlag: boolean; painAt?: number; sets: Row[] }[] }
const active = async (page: Page, id: string) => (await readAll<Sess>(page, 'sessions')).find((s) => s.status === 'active')?.exercises.find((e) => e.exerciseId === id)
const rows = async (page: Page, id: string, k: 'weightKg' | 'assistKg' | 'addedKg' = 'weightKg') => ((await active(page, id))?.sets ?? []).filter((s) => s.kind === 'work').map((s) => [s[k], s.completed])
const done = async (page: Page) => JSON.stringify((await readAll<Sess>(page, 'sessions')).filter((s) => s.id.startsWith('hecha-')))
const card = (page: Page, name: string) => page.locator('section.wk-ex', { hasText: name })
const line = (page: Page, name: string) => card(page, name).locator('.wk-tip > summary')
const tick = (page: Page, name: string, n: number) => card(page, name).getByRole('button', { name: `Marcar serie ${n} como hecha` }).click()
const shown = (page: Page, name: string, what: string) => card(page, name).getByRole('textbox', { name: new RegExp(`^${what}.*, serie`) }).evaluateAll((l) => l.map((i) => [(i as HTMLInputElement).value, (i as HTMLInputElement).placeholder]))

async function start(page: Page): Promise<string[]> {
  const errors = collectErrors(page)
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  return errors
}

test('Molestia marcada hoy: lo que queda no lleva peso puesto, el que elijas vale para las siguientes y se puede deshacer', async ({ page }) => {
  const errors = await start(page)
  await seedRoutine(page, [{ name: 'Torso', weekday: 0, exercises: [BENCH, ROW] }], [{ ago: 3, day: 0, done: { 0: { sets: same(40, [10, 10, 10]) }, 1: { sets: same(50, [10, 10, 10]) } } }])
  const before = await done(page)
  await trainDay(page, /Torso/)
  await tick(page, BENCH.name, 1)
  await expect.poll(() => shown(page, BENCH.name, 'kg totales')).toEqual([['40', '40'], ['', '40'], ['', '40']])
  const mark = async () => {
    await page.getByRole('button', { name: `Opciones de ${BENCH.name}` }).click()
    await page.getByRole('button', { name: 'Marcar molestia o dolor' }).click()
  }
  await mark()
  await expect(line(page, BENCH.name)).toContainText('Te molesta: elige tú el peso')
  await expect.poll(() => shown(page, BENCH.name, 'kg totales')).toEqual([['40', ''], ['', ''], ['', '']])
  // El otro ejercicio sigue igual: un toque y hecho.
  await expect.poll(async () => (await shown(page, ROW.name, 'kg de la polea'))[0]).toEqual(['', '50'])
  // Por si fue sin querer.
  await page.getByRole('button', { name: 'Deshacer', exact: true }).click()
  await expect(line(page, BENCH.name)).not.toContainText('Te molesta')
  await expect.poll(() => shown(page, BENCH.name, 'kg totales')).toEqual([['40', '40'], ['', '40'], ['', '40']])
  await mark()
  await expect(line(page, BENCH.name)).toContainText('Te molesta: elige tú el peso')
  // El ✓ pide los kilos en vez de guardar los que molestaron.
  await page.waitForTimeout(700)
  await tick(page, BENCH.name, 2)
  await expect(page.getByText('Faltan los kilos (pon 0 si no llevas peso)')).toBeVisible()
  expect(await rows(page, BENCH.id)).toEqual([[40, true], [null, false], [null, false]])
  await card(page, BENCH.name).getByRole('button', { name: 'Serie', exact: true }).click()
  await expect.poll(async () => await rows(page, BENCH.id)).toEqual([[40, true], [null, false], [null, false], [null, false]])
  await page.reload()
  await page.waitForTimeout(700)
  await card(page, BENCH.name).getByRole('textbox', { name: 'kg totales, serie 2', exact: true }).fill('30')
  await tick(page, BENCH.name, 2)
  await expect.poll(async () => await rows(page, BENCH.id)).toEqual([[40, true], [30, true], [null, false], [null, false]])
  await expect.poll(async () => (await shown(page, BENCH.name, 'kg totales')).slice(2)).toEqual([['', '30'], ['', '30']])
  await page.waitForTimeout(700)
  await tick(page, BENCH.name, 3)
  await expect.poll(async () => await rows(page, BENCH.id)).toEqual([[40, true], [30, true], [30, true], [null, false]])
  expect((await active(page, BENCH.id))?.painFlag).toBe(true)
  // Desmarcar la primera, para repetirla, no devuelve los 40; la de 30, elegida después, conserva los suyos.
  await page.waitForTimeout(700)
  for (const n of [1, 2]) await card(page, BENCH.name).getByRole('button', { name: `Desmarcar serie ${n}`, exact: true }).click()
  await expect.poll(async () => await rows(page, BENCH.id)).toEqual([[null, false], [30, false], [30, true], [null, false]])
  expect(await done(page)).toBe(before)
  expect(appErrors(errors)).toEqual([])
})

test('Un bloque descendente tampoco recupera el peso que acaba de molestar', async ({ page }) => {
  const errors = await start(page)
  const ext: SeedExercise = { id: 'extension_cuadriceps', name: 'Extensión de cuádriceps', lt: 'machine' }
  await seedRoutine(page, [{ name: 'Pierna', weekday: 0, exercises: [ext] }], [{ ago: 3, day: 0, done: { 0: { sets: same(40, [10, 10, 10]) } } }])
  await trainDay(page, /Pierna/)
  const c = page.locator('section.wk-ex').first()
  await c.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
  await c.getByRole('button', { name: 'Opciones de serie 3' }).click()
  await page.getByRole('button', { name: /Bajar el peso y seguir/ }).click()
  const load = c.getByRole('textbox', { name: /tramo inicial del bloque 3$/ }).first()
  await expect(load).toHaveAttribute('placeholder', '40')
  await load.fill('35')
  await c.getByRole('button', { name: /^Opciones de Extensión/ }).click()
  await page.getByRole('button', { name: 'Marcar molestia o dolor' }).click()
  await expect(load).toHaveAttribute('placeholder', '')
  await expect(load).toHaveValue('')
  await c.getByRole('textbox', { name: /^Repeticiones, tramo inicial/ }).fill('10')
  await c.getByRole('button', { name: 'Registrar tramo' }).click()
  await expect(page.getByText('Faltan los kilos (pon 0 si no llevas peso)')).toBeVisible()
  await load.fill('25')
  await page.waitForTimeout(800)
  await c.getByRole('button', { name: 'Registrar tramo' }).click()
  await expect(c.getByRole('button', { name: 'Continuar bajada' })).toBeVisible()
  // Con el peso nuevo, la bajada vuelve a salir sola.
  await expect(c.getByText(/Baja a 20 kg \(−20 %\) y sigue\./)).toBeVisible()
  expect(appErrors(errors)).toEqual([])
})

test('Por debajo del rango con lastre, con ayuda y sin nada: se dice, y lo más fácil es un toque aparte', async ({ page }) => {
  const errors = await start(page)
  await seedRoutine(page, [{ name: 'Torso', weekday: 0, exercises: [CHIN, DIPS, PUSH] }], [6, 3].map((ago) => ({ ago, day: 0, done: { 0: { sets: same(10, [5, 5, 4], 1) }, 1: { sets: same(20, [5, 5, 4], 1) }, 2: { sets: same(null, [5, 5, 4], 1) } } })))
  await trainDay(page, /Torso/)
  for (const x of [CHIN, DIPS, PUSH]) await expect(line(page, x.name)).toContainText('Van 2 veces sin llegar a 8')
  // Lastre: menos lastre. Un toque lo pone, otro marca la serie.
  await card(page, CHIN.name).getByRole('button', { name: 'Bajar a +8 kg' }).click()
  await expect.poll(async () => await rows(page, CHIN.id, 'addedKg')).toEqual([[8, false], [8, false], [8, false]])
  await tick(page, CHIN.name, 1)
  await expect.poll(async () => (await rows(page, CHIN.id, 'addedKg'))[0]).toEqual([8, true])
  // Ayuda: más ayuda, no «bajar». Y si no la tocas, el ✓ guarda la de siempre.
  await expect(card(page, DIPS.name).getByRole('button', { name: 'Subir la ayuda a 25 kg' })).toBeVisible()
  await tick(page, DIPS.name, 1)
  await expect.poll(async () => (await rows(page, DIPS.id, 'assistKg'))[0]).toEqual([20, true])
  // Sin kilos: otra variante, con su botón y su pregunta de siempre.
  await line(page, PUSH.name).click()
  await expect(card(page, PUSH.name).getByText(/Puedes pasar a «Flexiones con rodillas apoyadas» y buscar 8 con margen/)).toBeVisible()
  await card(page, PUSH.name).getByRole('button', { name: 'Cambiar a flexiones con rodillas apoyadas…' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cambiar', exact: true }).click()
  await expect(card(page, 'Flexiones con rodillas apoyadas')).toBeVisible()
  expect(appErrors(errors)).toEqual([])
})

test('La sesión guardada dice de qué lado es cada serie, también sin kilos y al corregirla', async ({ page }) => {
  const errors = await start(page)
  const sides = (n: number): SeedSet[] => Array.from({ length: n }, (_, i) => ({ kg: null, reps: 20 + i, side: i % 2 ? 'right' : 'left' }))
  await seedRoutine(page, [{ name: 'Pierna', weekday: 0, exercises: [{ id: 'zancada_atras_peso_corporal', name: 'Zancada atrás con peso corporal', lt: 'bodyweight', uni: true }, { id: 'plancha_lateral', name: 'Plancha lateral', lt: 'time', uni: true }] }], [{ ago: 0, day: 0, done: { 0: { sets: sides(5) }, 1: { sets: sides(2) } } }])
  await page.goto('/#/progreso/sesion/hecha-0')
  const lunge = page.locator('section.card', { hasText: 'Zancada atrás con peso corporal' })
  await expect(lunge.getByText('20 rep (izq.)')).toBeVisible()
  await expect(lunge.getByText(/\(izq\.\)/)).toHaveCount(3)
  await expect(lunge.getByText(/\(dcho\.\)/)).toHaveCount(2)
  await expect(lunge.getByText('2 series completas y 1 solo del lado izquierdo.')).toBeVisible()
  await expect(page.getByText('21 s (dcho.)')).toBeVisible()
  await page.getByRole('button', { name: 'Editar sesión' }).click()
  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  await expect(lunge.getByText('dcho.', { exact: true })).toHaveCount(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('textbox', { name: 'Repeticiones Serie 2 (dcho.)' }).fill('33')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('Zancada atrás con peso corporal, serie 2 (dcho.): 21 → 33 rep')).toBeVisible()
  await page.getByRole('button', { name: 'Guardar corrección' }).click()
  await expect(lunge.getByText('33 rep (dcho.)')).toBeVisible()
  expect(appErrors(errors)).toEqual([])
})

test('Preferencia de repeticiones: si hace tiempo de ese rango, la vista previa ya avisa de que el peso lo eliges tú', async ({ page }) => {
  const errors = await start(page)
  await seedRoutine(page, [{ name: 'Torso', weekday: 0, exercises: [BENCH, ROW] }], [
    { ago: 40, day: 0, done: { 0: { sets: same(50, [8, 8, 8]), reps: [6, 8] } } },
    { ago: 8, day: 0, done: { 1: { sets: same(50, [8, 8, 8]), reps: [6, 8] } } },
    { ago: 3, day: 0, done: { 0: { sets: same(40, [10, 10, 10]) }, 1: { sets: same(40, [10, 10, 10]) } } },
  ], { known: [BENCH.id, ROW.id] })
  await page.goto('/#/rutinas/seed-rt')
  await page.getByText('Repeticiones en ejercicios principales').first().click()
  const box = page.locator('details', { has: page.getByRole('group', { name: 'Repeticiones en ejercicios principales' }) })
  await box.getByRole('button', { name: '6–8' }).click()
  await expect(box.getByText(/La última vez con 6–8 fue el .*: hace tiempo, así que el peso lo eliges tú\./)).toBeVisible()
  await expect(box.getByText(/Sigues desde el .*, la última vez con 6–8\./)).toBeVisible()
  await box.getByRole('button', { name: 'Usar', exact: true }).click()
  await expect(page.getByText('2 ejercicios a 6–8 repeticiones')).toBeVisible()
  // Y al entrenar dice lo mismo.
  await trainDay(page, /Torso/)
  await expect(line(page, BENCH.name)).toContainText('Hace 40 días que no haces 6–8')
  await expect(line(page, ROW.name)).toContainText('Sube a 52,5 kg × 6')
  expect(appErrors(errors)).toEqual([])
})

test('Si un ejercicio molestó, «una menos» empieza por él, «una más» por otro, y se puede ir a cambiarlo', async ({ page }) => {
  const errors = await start(page)
  const cross: SeedExercise = { id: 'cruce_poleas', name: 'Cruce de poleas', lt: 'cable' }
  await seedRoutine(page, [{ name: 'Torso', weekday: 0, exercises: [{ ...BENCH, sets: 4 }, cross] }], [7, 3].map((ago) => ({ ago, day: 0, done: { 0: { sets: same(40, [10, 10, 10, 10]) }, 1: { sets: same(10, [12, 12, 12]), pain: true } } })))
  await page.goto('/#/progreso/musculo/chest')
  const change = page.getByRole('region', { name: 'Cambiar las series' })
  await expect(change.getByRole('status')).toContainText('Cruce de poleas te molestó 2 días. Lo primero es cambiar ese ejercicio')
  const picked = () => change.getByRole('combobox').evaluate((s: HTMLSelectElement) => s.selectedOptions[0].textContent)
  await change.getByRole('button', { name: 'Una menos' }).click()
  expect(await picked()).toBe('Cruce de poleas · Torso')
  await change.getByRole('button', { name: 'Una más' }).click()
  expect(await picked()).toBe('Press de banca con barra · Torso')
  await change.getByRole('link', { name: 'Cambiar ese ejercicio en la rutina' }).click()
  await expect(page.getByRole('button', { name: 'Guardar cambios' })).toBeVisible()
  expect(appErrors(errors)).toEqual([])
})

test('Revisión de fase: con los datos a favor y tiempo de sobra ofrece la serie, en vez de decir que no cabe', async ({ page }) => {
  const errors = await start(page)
  // Seis semanas con lo mismo: tres series de banca de 40 × 10, todas hechas, y pecho como prioridad.
  await seedRoutine(page, [{ name: 'Torso', weekday: 0, exercises: [BENCH, ROW] }], Array.from({ length: 15 }, (_, i) => ({ ago: 45 - i * 3, day: 0, done: { 0: { sets: same(40, [10, 10, 10]) }, 1: { sets: same(50, [10, 10, 10]) } } })))
  await page.evaluate(() => new Promise<void>((res, rej) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => {
      const tx = r.result.transaction(['profile', 'meta'], 'readwrite')
      const os = tx.objectStore('profile')
      os.get('me').onsuccess = (e) => os.put({ ...(e.target as IDBRequest).result, priorityRegions: ['chest'], goal: 'hypertrophy', minutesPerSession: 60 })
      tx.objectStore('meta').put({ key: 'program', value: {} })
      tx.oncomplete = () => { r.result.close(); res() }
      tx.onerror = () => rej(tx.error)
    }
  }))
  await page.goto('/#/progreso/fase')
  await page.reload()
  for (const q of ['¿Haces los ejercicios con control?', '¿Te recuperas bien y sin molestias?', '¿Sigues teniendo el mismo tiempo?']) await page.getByRole('group', { name: q }).getByRole('button', { name: 'Sí' }).click()
  await expect(page.getByText(/No cabe/)).toHaveCount(0)
  await page.getByRole('checkbox', { name: 'Añadir una serie semanal de pecho' }).check()
  await expect(page.getByText(/pecho pasa de 3 a 4 series por semana y el día, de \d+ a \d+ min/)).toBeVisible()
  await page.getByRole('button', { name: 'Aceptar y pasar a Progresión' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Aceptar', exact: true }).click()
  await expect(page.getByText('Ya estás en Progresión')).toBeVisible()
  const r = (await readAll<{ id: string; currentVersionId: string }>(page, 'routines')).find((x) => x.id === 'seed-rt')!
  const v = (await readAll<{ id: string; days: { exercises: { prescription: { sets: number } }[] }[] }>(page, 'routineVersions')).find((x) => x.id === r.currentVersionId)!
  expect(v.days[0].exercises.map((e) => e.prescription.sets)).toEqual([4, 3])
  expect(appErrors(errors)).toEqual([])
})
