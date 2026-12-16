import { expect, test, type Page } from '@playwright/test'
import { acceptProposal, appErrors, collectErrors, onboard, readAll, same, type SeedExercise, seedRoutine, type SeedSet, trainDay } from './helpers'

/**
 * 1.13 · Revisión científica y funcional: pesos de un rango abandonado, días flojos, lados sueltos, superseries, familiaridad
 * y series por músculo, con la app entera (datos inventados).
 */

const BENCH = { id: 'press_banca_barra', name: 'Press de banca con barra' }
const ROW = { id: 'remo_polea_baja', name: 'Remo en polea baja sentado', lt: 'cable' as const }
const heavy = (e: SeedExercise): SeedExercise => ({ ...e, reps: [4, 6] })
interface Row { weightKg: number | null; reps: number | null; completed: boolean }
interface Sess { id: string; status: string; exercises: { exerciseId: string; sets: (Row & { kind: string })[] }[] }
interface Ver { id: string; version: number; changeNote: string; days: { exercises: { uid: string; superset?: string; prescription: { sets: number; repMin: number; repMax: number; restSec: number } }[] }[] }
const open = async (page: Page, ex: string): Promise<Row[]> => ((await readAll<Sess>(page, 'sessions')).find((s) => s.status === 'active')?.exercises.find((e) => e.exerciseId === ex)?.sets ?? []).filter((s) => s.kind === 'work').map(({ weightKg, reps, completed }) => ({ weightKg, reps, completed }))
const done = async (page: Page) => JSON.stringify((await readAll<Sess>(page, 'sessions')).filter((s) => s.id.startsWith('hecha-')))
const version = async (page: Page): Promise<Ver> => {
  const r = (await readAll<{ id: string; currentVersionId: string }>(page, 'routines')).find((x) => x.id === 'seed-rt')!
  return (await readAll<Ver>(page, 'routineVersions')).find((v) => v.id === r.currentVersionId)!
}
const card = (page: Page, name: string) => page.locator('section.wk-ex', { hasText: name })
const kg = (page: Page, name: string, n: number, what = 'kg totales') => card(page, name).getByRole('textbox', { name: `${what}, serie ${n}`, exact: true })
const shown = (page: Page, name: string, n: number, what?: string) => kg(page, name, n, what).evaluate((i: HTMLInputElement) => [i.value, i.placeholder])
const tick = (page: Page, name: string, n: number) => card(page, name).getByRole('button', { name: `Marcar serie ${n} como hecha` }).click()

async function start(page: Page): Promise<string[]> {
  const errors = collectErrors(page)
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  return errors
}

test('Rango abandonado: a los 20 días basta un toque; a los 21 la carga se enseña con su fecha y solo se usa si la eliges', async ({ page }) => {
  const errors = await start(page)
  await seedRoutine(page, [
    { name: 'Fuerte', weekday: 0, exercises: [heavy(BENCH), heavy(ROW)] },
    { name: 'Volumen', weekday: 3, exercises: [BENCH, ROW] },
  ], [
    { ago: 21, day: 1, done: { 0: { sets: same(40, [12, 12, 12]) } } },
    { ago: 20, day: 1, done: { 1: { sets: same(50, [12, 12, 12]) } } },
    { ago: 3, day: 0, done: { 0: { sets: same(60, [5, 5, 5]) }, 1: { sets: same(70, [5, 5, 5]) } } },
  ])
  const before = await done(page)
  await trainDay(page, /Volumen/)
  // 20 días: la propuesta vale y se registra con un solo toque.
  await expect(card(page, ROW.name).locator('.wk-tip > summary')).toContainText('Sube a 52,5 kg × 8')
  await tick(page, ROW.name, 1)
  await expect.poll(async () => (await open(page, ROW.id))[0]).toEqual({ weightKg: 52.5, reps: 8, completed: true })
  // 21 días: la fecha y los kilos están a la vista, la casilla vacía y el ✓ los pide en vez de guardarlos.
  const bench = card(page, BENCH.name)
  await expect(bench.locator('.wk-tip > summary')).toContainText('Hace 21 días que no haces 8–12')
  await expect(bench.locator('.wk-last > summary')).toContainText(/Última vez con 8–12: 40×12 · 40×12 · 40×12/)
  expect(await shown(page, BENCH.name, 1)).toEqual(['', ''])
  await tick(page, BENCH.name, 1)
  await expect(page.getByText('Faltan los kilos (pon 0 si no llevas peso)')).toBeVisible()
  expect((await open(page, BENCH.id)).map((s) => [s.weightKg, s.completed])).toEqual([[null, false], [null, false], [null, false]])
  await expect(bench.getByRole('button', { name: /Probar|Subir/ })).toHaveCount(0)
  // Elegir el último peso es otro botón: rellena, no marca, y se puede quitar.
  await bench.getByRole('button', { name: 'Usar último peso (40 kg)' }).click()
  await expect.poll(async () => (await open(page, BENCH.id)).map((s) => [s.weightKg, s.completed])).toEqual([[40, false], [40, false], [40, false]])
  await page.waitForTimeout(800)
  await bench.getByRole('button', { name: 'Quitar ese peso' }).click()
  await expect.poll(async () => (await open(page, BENCH.id)).map((s) => s.weightKg)).toEqual([null, null, null])
  await page.waitForTimeout(800)
  await bench.getByRole('button', { name: 'Usar último peso (40 kg)' }).click()
  await page.reload()
  await page.waitForTimeout(700)
  await tick(page, BENCH.name, 1)
  await expect.poll(async () => (await open(page, BENCH.id))[0]).toEqual({ weightKg: 40, reps: 8, completed: true })
  await expect(bench.getByRole('button', { name: /último peso|Quitar ese peso/ })).toHaveCount(0)
  expect(await done(page)).toBe(before)
  expect(appErrors(errors)).toEqual([])
})

test('Molestó en este rango y luego se hizo otro sin molestia: ni peso propuesto ni botón para usarlo', async ({ page }) => {
  const errors = await start(page)
  await seedRoutine(page, [
    { name: 'Fuerte', weekday: 0, exercises: [heavy(BENCH)] },
    { name: 'Volumen', weekday: 3, exercises: [BENCH] },
  ], [
    { ago: 6, day: 1, done: { 0: { sets: same(40, [12, 12, 12]), pain: true } } },
    { ago: 2, day: 0, done: { 0: { sets: same(60, [5, 5, 5]) } } },
  ])
  await trainDay(page, /Volumen/)
  const bench = card(page, BENCH.name)
  await expect(bench.locator('.wk-tip > summary')).toContainText('No subas: te molestó')
  await bench.locator('.wk-tip > summary').click()
  await expect(bench.getByText(/marcaste molestia con 40 kg/)).toBeVisible()
  expect(await shown(page, BENCH.name, 1)).toEqual(['', ''])
  await expect(bench.locator('.wk-opt')).toHaveCount(0)
  expect(appErrors(errors)).toEqual([])
})

test('Un día flojo suelto y tres seguidos se cuentan distinto; bajar es una opción y un toque guarda el peso de siempre', async ({ page }) => {
  const errors = await start(page)
  await seedRoutine(page, [{ name: 'Torso', weekday: 0, exercises: [BENCH, ROW] }], [
    { ago: 9, day: 0, done: { 0: { sets: same(42.5, [9, 9, 8]) }, 1: { sets: same(50, [6, 6, 6], 1) } } },
    { ago: 6, day: 0, done: { 0: { sets: same(42.5, [9, 9, 8]) }, 1: { sets: same(50, [6, 6, 6], 1) } } },
    { ago: 3, day: 0, done: { 0: { sets: same(42.5, [6, 6, 5], 1) }, 1: { sets: same(50, [6, 6, 6], 1) } }, tolerance: { difficulty: 'very_hard' } },
  ])
  await trainDay(page, /Torso/)
  const bench = card(page, BENCH.name)
  await expect(bench.locator('.wk-tip > summary')).toContainText('Repite 42,5 kg o baja un poco')
  await bench.locator('.wk-tip > summary').click()
  await expect(bench.getByText(/Ese día dijiste que fue muy duro\. Repite como siempre antes de cambiar nada\./)).toBeVisible()
  await tick(page, BENCH.name, 1)
  await expect.poll(async () => (await open(page, BENCH.id))[0]).toEqual({ weightKg: 42.5, reps: 6, completed: true })
  const row = card(page, ROW.name)
  await expect(row.locator('.wk-tip > summary')).toContainText('Van 3 veces sin llegar a 8')
  expect(await shown(page, ROW.name, 1, 'kg de la polea')).toEqual(['', '50'])
  await row.getByRole('button', { name: 'Bajar a 47,5 kg' }).click()
  await expect.poll(async () => (await open(page, ROW.id)).map((s) => [s.weightKg, s.completed])).toEqual([[47.5, false], [47.5, false], [47.5, false]])
  expect(appErrors(errors)).toEqual([])
})

test('Tres de la izquierda y dos de la derecha: dos completas y una suelta, a la vista y sin tocar la sesión', async ({ page }) => {
  const errors = await start(page)
  const sides: SeedSet[] = [0, 1, 2, 3, 4].map((i) => ({ kg: 12, reps: 10, rir: 2, side: i % 2 ? 'right' : 'left' }))
  await seedRoutine(page, [{ name: 'Pierna', weekday: 0, exercises: [{ id: 'zancadas_mancuernas', name: 'Zancadas con mancuernas', lt: 'dumbbell_each', uni: true }] }], [{ ago: 0, day: 0, done: { 0: { sets: sides } } }])
  const before = await done(page)
  await page.goto('/#/progreso/sesion/hecha-0')
  await expect(page.getByText('Y 1 serie de un solo lado, sin pareja.')).toBeVisible()
  await expect(page.getByText('2 series completas y 1 solo del lado izquierdo.')).toBeVisible()
  await expect(page.getByText(/\(izq\.\)/)).toHaveCount(3)
  await expect(page.getByText(/\(dcho\.\)/)).toHaveCount(2)
  await page.goto('/#/progreso')
  await expect(page.getByText('2 series y 1 de un solo lado')).toBeVisible()
  await page.getByRole('button', { name: /^Cuádriceps/ }).click()
  await expect(page.getByText(/Zancadas con mancuernas · .*: 2 series y 1 solo del lado izquierdo/)).toBeVisible()
  await page.getByText('Series por músculo, en números').click()
  await expect(page.getByText('+ 1 de un solo lado, sin pareja').first()).toBeVisible()
  await expect(page.getByText(/hasta la 1\.10 se sumaban los dos lados, y en la 1\.11 y la 1\.12 valía el que más hizo\. Lo que apuntaste no ha cambiado\./)).toBeVisible()
  await page.getByRole('link', { name: 'Cuádriceps, semana a semana' }).click()
  await expect(page.getByRole('row', { name: /Esta semana 2 \+1 lado/ })).toBeVisible()
  expect(await done(page)).toBe(before)
  expect(appErrors(errors)).toEqual([])
})

test('Preferencia de repeticiones en una superserie: cambia solo la elegida y no da por dominado el ejercicio', async ({ page }) => {
  const errors = await start(page)
  await seedRoutine(page, [{ name: 'Torso', weekday: 0, exercises: [{ ...BENCH, superset: 's1' }, { ...ROW, superset: 's1', rest: 90 }, { id: 'prensa', name: 'Prensa de piernas', lt: 'machine' }] }])
  await page.goto('/#/rutinas/seed-rt')
  await page.getByText('Repeticiones en ejercicios principales').first().click()
  const box = page.locator('details', { has: page.getByRole('group', { name: 'Repeticiones en ejercicios principales' }) })
  await box.getByRole('button', { name: '6–8' }).click()
  const list = box.getByRole('list', { name: 'Ejercicios que cambian' })
  expect(await list.getByRole('checkbox').evaluateAll((l) => l.map((i) => (i as HTMLInputElement).checked))).toEqual([false, false, false])
  await expect(list.getByText('En superserie con Remo en polea baja sentado, que sigue con 8–12.')).toBeVisible()
  await list.getByRole('checkbox', { name: 'Cambiar Press de banca con barra, Torso' }).check()
  await box.getByRole('button', { name: 'Usar', exact: true }).click()
  await expect(page.getByText('Un ejercicio a 6–8 repeticiones')).toBeVisible()
  const v = await version(page)
  expect(v.days[0].exercises.map((e) => [e.superset, e.prescription.repMin, e.prescription.repMax, e.prescription.restSec, e.prescription.sets])).toEqual([['s1', 6, 8, 120, 3], ['s1', 8, 12, 90, 3], [undefined, 8, 12, 120, 3]])
  const program = (await readAll<{ key: string; value: { knownExercises?: object } }>(page, 'meta')).find((m) => m.key === 'program')!
  expect(program.value.knownExercises).toEqual({})
  // Entrenando siguen en pareja: al marcar la primera toca pasar al otro.
  await trainDay(page, /Torso/)
  await expect(card(page, BENCH.name).getByRole('button', { name: /Superserie A1 con Remo/ })).toBeVisible()
  await expect(card(page, BENCH.name).getByText(/3 × 6–8/)).toBeVisible()
  await expect(card(page, ROW.name).getByText(/3 × 8–12/)).toBeVisible()
  await kg(page, BENCH.name, 1).fill('40')
  await tick(page, BENCH.name, 1)
  await expect(page.getByRole('timer', { name: 'Transición de superserie' })).toBeVisible()
  expect(appErrors(errors)).toEqual([])
})

test('Editar por encima de 12 series: antes de guardar se ve la semana, y no se impide', async ({ page }) => {
  const errors = await start(page)
  await seedRoutine(page, [{ name: 'Torso A', weekday: 0, exercises: [BENCH] }, { name: 'Torso B', weekday: 3, exercises: [{ id: 'press_pecho_maquina', name: 'Press de pecho en máquina', lt: 'machine' }] }])
  await page.goto('/#/rutinas/seed-rt/editar')
  await page.locator('main button[aria-expanded]').first().click()
  await page.getByRole('textbox', { name: 'Series' }).first().fill('11')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  const dialog = page.getByRole('alertdialog')
  await expect(dialog.getByText('Pecho: de 6 a 14 series a la semana, en 2 días: lunes 11 y jueves 3.')).toBeVisible()
  await expect(dialog.getByText(/^Torso A: de unos \d+ a \d+ min\.$/)).toBeVisible()
  await expect(dialog.getByText('Pecho: pasas de las 12 series que la app propone sola para un músculo. No es un máximo ni una meta: puedes hacerlas igual.')).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  expect((await version(page)).version).toBe(1)
  await page.waitForTimeout(400)
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await dialog.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect.poll(async () => (await version(page)).days[0].exercises[0].prescription.sets).toBe(11)
  expect(appErrors(errors)).toEqual([])
})

test('Pecho semana a semana: lo que consta, una serie más con vista previa, y deshacerla', async ({ page }) => {
  const errors = await start(page)
  await seedRoutine(page, [{ name: 'Torso A', weekday: 0, exercises: [BENCH] }, { name: 'Torso B', weekday: 3, exercises: [{ id: 'press_pecho_maquina', name: 'Press de pecho en máquina', lt: 'machine' }] }], [
    { ago: 12, day: 0, done: { 0: { sets: same(40, [10, 10, 10]) } }, tolerance: { difficulty: 'normal' } },
    { ago: 9, day: 0, done: { 0: { sets: same(40, [10, 10, 10]) } }, tolerance: { difficulty: 'normal', enoughTime: false } },
    { ago: 5, day: 0, done: { 0: { sets: same(40, [10, 10, 10]) } } },
    { ago: 2, day: 0, done: { 0: { sets: same(40, [10, 10, 10]) } } },
  ])
  const before = await done(page)
  await page.goto('/#/rutinas/seed-rt')
  await page.getByRole('button', { name: /^Pecho/ }).click()
  await page.getByRole('link', { name: 'Cómo te va y cambiar sus series' }).click()
  await expect(page.getByRole('heading', { name: 'Pecho' })).toBeVisible()
  await expect(page.getByRole('row', { name: 'Tu rutina 6 0 2' })).toBeVisible()
  const how = page.getByRole('region', { name: 'Cómo te va' })
  await expect(how.getByRole('listitem').first()).toContainText('Press de banca con barra · 8–12igual, con 40 kgIgual')
  await expect(how.getByText('12 de las 12 que tocaban, en 4 entrenamientos')).toBeVisible()
  await expect(how.getByText('1 sin tiempo suficiente (lo apuntaste 2 días)')).toBeVisible()
  await expect(how.getByText('Ninguna apuntada')).toBeVisible()
  await expect(how.getByText(/Torso A, unos \d+ min/)).toBeVisible()
  const change = page.getByRole('region', { name: 'Cambiar las series' })
  await expect(change.getByRole('status')).toContainText('4 días sin mejorar en press de banca con barra, haciendo las series que tocan y sin molestias apuntadas.')
  // Mirarlo no guarda nada.
  await change.getByRole('button', { name: 'Una más' }).click()
  await change.getByRole('combobox').selectOption({ label: 'Press de banca con barra · Torso A' })
  await expect(change.getByText('Press de banca con barra: de 3 a 4 series cada vez.')).toBeVisible()
  await expect(change.getByText('Pecho: de 6 a 7 series a la semana, en 2 días: lunes 4 y jueves 3.')).toBeVisible()
  await expect(change.getByText(/^Torso A: de unos \d+ a \d+ min\.$/)).toBeVisible()
  expect((await version(page)).version).toBe(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await change.getByRole('button', { name: 'Guardar el cambio' }).click()
  await expect(page.getByText('Press de banca con barra: 4 series desde la próxima vez')).toBeVisible()
  expect((await version(page)).days[0].exercises[0].prescription.sets).toBe(4)
  await page.waitForTimeout(400)
  await page.getByRole('button', { name: 'Deshacer', exact: true }).click()
  await expect.poll(async () => (await version(page)).version).toBe(1)
  expect(await done(page)).toBe(before)
  expect(appErrors(errors)).toEqual([])
})

test('La pantalla del músculo enseña los datos, pero no ofrece cambiar series con un aviso de salud ni a menores', async ({ page }) => {
  await start(page)
  await seedRoutine(page, [{ name: 'Torso A', weekday: 0, exercises: [BENCH] }], [12, 8, 4].map((ago) => ({ ago, day: 0, done: { 0: { sets: same(40, [10, 10, 10]) } } })))
  const set = (patch: object) => page.evaluate((x) => new Promise<void>((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const tx = r.result.transaction('profile', 'readwrite'); const os = tx.objectStore('profile'); os.get('me').onsuccess = (e) => os.put({ ...(e.target as IDBRequest).result, ...x }); tx.oncomplete = () => { r.result.close(); res() } } }), patch)
  const change = page.getByRole('region', { name: 'Cambiar las series' })
  for (const [patch, text] of [[{ ageBand: '14to17' }, 'Los cambios se deciden con quien te supervisa.'], [{ ageBand: '18to39', limitations: { painNow: true, recentInjury: false, cardioMetabolic: false, pregnancy: false, otherCondition: false, notes: '', clearedByProfessional: false } }, 'Con un aviso de salud en tu perfil, la app no te propone cambiar las series.']] as const) {
    await set(patch)
    await page.goto('/#/progreso/musculo/chest')
    await page.reload()
    await expect(change.getByText(text)).toBeVisible()
    await expect(change.getByRole('button')).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Cómo te va' }).getByText('9 de las 9 que tocaban, en 3 entrenamientos')).toBeVisible()
  }
})

test('Cuatro días hechos no son un aprobado: la ficha lo cuenta y la técnica espera a que lo confirmes', async ({ page }) => {
  const errors = await start(page)
  const curl = { id: 'curl_polea', name: 'Curl de bíceps en polea', lt: 'cable' as const }
  await seedRoutine(page, [{ name: 'Brazo', weekday: 0, exercises: [curl] }], [12, 9, 6, 3].map((ago) => ({ ago, day: 0, done: { 0: { sets: same(15, [12, 12, 12]) } } })), { technique: true })
  await page.goto('/#/rutinas/seed-rt')
  await expect(page.getByText(/di en su ficha que lo haces con control/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Añadir a la rutina' })).toHaveCount(0)
  await page.goto('/#/ejercicios/curl_polea?vista=historial')
  const f = page.getByRole('region', { name: 'Tu familiaridad con este ejercicio' })
  await expect(f.getByText('4 días aquí')).toBeVisible()
  await expect(f.getByText('Hacerlo muchos días no dice si lo controlas: eso lo dices tú.')).toBeVisible()
  await f.getByRole('button', { name: 'Lo hago con control' }).click()
  await expect(f.getByText('Dijiste que lo haces con control.')).toBeVisible()
  await page.goto('/#/rutinas/seed-rt')
  await expect(page.getByRole('button', { name: 'Añadir a la rutina' })).toBeVisible()
  expect(appErrors(errors)).toEqual([])
})
