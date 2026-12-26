import { expect, test, type Page } from '@playwright/test'
import { acceptProposal, appErrors, collectErrors, onboard } from './helpers'

/** 1.12 · «Repeticiones en ejercicios principales»: vista previa, dejarlo, usarlo, deshacer y qué pasa al entrenar (datos inventados). */

/** Termina la adaptación, como quien lleva meses entrenando. Con `known`, además da por conocidos todos los ejercicios. */
async function veteran(page: Page, known = true): Promise<void> {
  await page.evaluate((all_) => new Promise<void>((resolve) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => {
      const tx = r.result.transaction(['meta', 'routineVersions'], 'readwrite')
      const all = tx.objectStore('routineVersions').getAll()
      all.onsuccess = () => {
        const ids = new Set(all.result.flatMap((v: { days: { exercises: { exerciseId: string }[] }[] }) => v.days.flatMap((d) => d.exercises.map((e) => e.exerciseId))))
        tx.objectStore('meta').put({ key: 'program', value: { progressionSince: '2026-01-01', knownExercises: all_ ? Object.fromEntries([...ids].map((id) => [id, { at: 1, basis: 'prior' }])) : {} } })
      }
      tx.oncomplete = () => { r.result.close(); resolve() }
    }
  }), known)
  await page.reload()
}
type Ver = { id: string; version: number; changeNote: string; days: { name: string; exercises: { exerciseId: string; prescription: { repMin: number; repMax: number } }[] }[] }
/** La rutina abierta (por su dirección): sus versiones, de la primera a la última, y cuál está en uso. */
const routine = (page: Page): Promise<{ current: string; versions: Ver[] }> => page.evaluate(() => new Promise((res) => {
  const id = location.hash.split('/')[2]
  const r = indexedDB.open('forja')
  r.onsuccess = () => {
    const tx = r.result.transaction(['routines', 'routineVersions'], 'readonly')
    const rt = tx.objectStore('routines').get(id)
    const vs = tx.objectStore('routineVersions').getAll()
    tx.oncomplete = () => { r.result.close(); res({ current: rt.result.currentVersionId, versions: vs.result.filter((v: { routineId: string }) => v.routineId === id).sort((a: Ver, b: Ver) => a.version - b.version) }) }
  }
}))
async function openPref(page: Page) {
  await page.getByText('Repeticiones en ejercicios principales').first().click()
  return page.locator('details', { has: page.getByRole('group', { name: 'Repeticiones en ejercicios principales' }) })
}

test('Elegir 6–8: antes y después, «Mantener» no guarda nada, «Usar» crea una versión y se puede deshacer', async ({ page }) => {
  const errors = collectErrors(page)
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.goto('/#/rutinas/plantillas/sh4')
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page.getByRole('button', { name: 'Usar esta plantilla' })).toHaveCount(0)
  await veteran(page)
  await page.goto('/#/rutinas')
  await page.getByRole('region', { name: 'Tu rutina' }).getByRole('link', { name: 'Ver rutina' }).click()
  const box = await openPref(page)
  const before = await routine(page)
  await box.getByRole('button', { name: '6–8' }).click()
  const list = box.getByRole('list', { name: 'Ejercicios que cambian' })
  await expect(list.getByText(/8–10 → 6–8/).first()).toBeVisible()
  await expect(box.getByText('La primera vez con 6–8 eliges tú el peso: los kilos del otro rango no se pasan. Lo que ya hiciste no cambia.')).toBeVisible()
  await expect(box.getByText(/de unos \d+ a \d+ min\./)).toBeVisible()
  await box.getByText(/^Se quedan como están/).click()
  await expect(box.getByText(/Press de banca con barra \(.*\): es tu práctica de fuerza\./)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await box.getByRole('button', { name: 'Mantener' }).click()
  await expect(list).toHaveCount(0)
  expect(await routine(page)).toEqual(before)

  // Solo un ejercicio: los demás se quitan de la lista y no cambian.
  await box.getByRole('button', { name: '6–8' }).click()
  const checks = list.getByRole('checkbox')
  const n = await checks.count()
  expect(n).toBeGreaterThan(1)
  for (let i = 1; i < n; i++) await checks.nth(i).uncheck()
  await box.getByRole('button', { name: 'Usar', exact: true }).click()
  await expect(page.getByText('Un ejercicio a 6–8 repeticiones')).toBeVisible()
  const { versions: after } = await routine(page)
  expect(after).toHaveLength(before.versions.length + 1)
  const flat = (v: Ver) => v.days.flatMap((d) => d.exercises.map((e) => `${d.name}|${e.exerciseId}|${e.prescription.repMin}-${e.prescription.repMax}`))
  const changed = flat(after[after.length - 1]).filter((x, i) => x !== flat(after[after.length - 2])[i])
  expect(changed).toHaveLength(1)
  expect(changed[0]).toMatch(/\|6-8$/)
  expect(after[after.length - 1].changeNote).toBe('Principales a 6–8 repeticiones')
  await page.waitForTimeout(400) // un segundo toque en el mismo sitio en menos de 0,35 s no cuenta, a propósito
  await page.getByRole('button', { name: 'Deshacer', exact: true }).click()
  await expect(page.getByText(/Versiones guardadas/)).toBeVisible()
  await expect.poll(async () => (await routine(page)).current).toBe(before.current)
  expect(appErrors(errors)).toEqual([])
})

/** Los dos días de press de banca de la semana, ya hechos y con margen: 4–6 con 60 kg y 8–10 con 50 kg. */
async function benched(page: Page): Promise<void> {
  await page.evaluate(() => new Promise<void>((resolve) => {
    const routineId = location.hash.split('/')[2]
    const r = indexedDB.open('forja')
    r.onsuccess = () => {
      const tx = r.result.transaction(['routines', 'routineVersions', 'sessions'], 'readwrite')
      tx.objectStore('routines').get(routineId).onsuccess = (a) => {
        tx.objectStore('routineVersions').get((a.target as IDBRequest).result.currentVersionId).onsuccess = (b) => {
          const v = (b.target as IDBRequest).result
          v.days.forEach((d: { id: string; name: string; exercises: { exerciseId: string; prescription: { sets: number; repMax: number } }[] }, i: number) => d.exercises.filter((e) => e.exerciseId === 'press_banca_barra').forEach((e) => {
            const at = Date.now() - (8 - i) * 86_400_000
            const p = e.prescription
            tx.objectStore('sessions').put({
              id: `hecha-${i}`, status: 'completed', routineId, routineVersionId: v.id, dayId: d.id, title: d.name, date: new Date(at - new Date(at).getTimezoneOffset() * 60_000).toISOString().slice(0, 10), startedAt: at, endedAt: at + 3_600_000, pausedAt: null, pausedTotalMs: 0, notes: '', rampApplied: false, engineVersion: '2.5.0', updatedAt: at, rest: null,
              exercises: [{ uid: `h${i}`, exerciseId: e.exerciseId, nameSnapshot: 'Press de banca con barra', loadTypeSnapshot: 'barbell_total', unilateralSnapshot: false, prescription: p, notes: '', painFlag: false, sets: Array.from({ length: p.sets }, (_, n) => ({ id: `h${i}-${n}`, kind: 'work', weightKg: p.repMax === 6 ? 60 : 50, reps: p.repMax, rir: 3, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: true, completedAt: at })) }],
            })
          }))
        }
      }
      tx.oncomplete = () => { r.result.close(); resolve() }
    }
  }))
  await page.reload()
}

test('Caso 17 entrenando: con 6–8 el peso lo eliges tú; la banca de fuerza del lunes y el historial siguen igual', async ({ page }) => {
  const errors = collectErrors(page)
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.goto('/#/rutinas/plantillas/sh4')
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page.getByRole('button', { name: 'Usar esta plantilla' })).toHaveCount(0)
  await veteran(page)
  await page.goto('/#/rutinas')
  await page.getByRole('region', { name: 'Tu rutina' }).getByRole('link', { name: 'Ver rutina' }).click()
  await benched(page)
  const bench = page.locator('section.wk-ex', { hasText: 'Press de banca con barra' }).first()
  const line = bench.locator('.wk-tip > summary')
  const train = async (day: string) => {
    await page.goto('/#/hoy')
    await page.getByRole('button', { name: 'Cambiar día' }).click()
    await page.getByRole('dialog').getByRole('button', { name: new RegExp(day) }).click()
    await expect(bench).toBeVisible()
  }
  const open = () => page.evaluate(() => new Promise<{ weightKg: number | null; reps: number | null; completed: boolean }[]>((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const g = r.result.transaction('sessions', 'readonly').objectStore('sessions').getAll(); g.onsuccess = () => { r.result.close(); res(g.result.find((s: { status: string }) => s.status === 'active').exercises.find((e: { exerciseId: string }) => e.exerciseId === 'press_banca_barra').sets.filter((s: { kind: string }) => s.kind === 'work')) } } }))
  const past = () => page.evaluate(() => new Promise<string>((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const g = r.result.transaction('sessions', 'readonly').objectStore('sessions').getAll(); g.onsuccess = () => { r.result.close(); res(JSON.stringify(g.result.filter((s: { id: string }) => s.id.startsWith('hecha-')))) } } }))
  const before = await past()

  const box = await openPref(page)
  await box.getByRole('button', { name: '6–8' }).click()
  await box.getByRole('button', { name: 'Usar', exact: true }).click()
  await expect(page.getByText(/ejercicios a 6–8 repeticiones/)).toBeVisible()

  await train('banca y volumen')
  await expect(line).toContainText('Rango nuevo: elige el peso')
  const kg = bench.getByRole('textbox', { name: 'kg totales, serie 1', exact: true })
  expect(await kg.evaluate((i: HTMLInputElement) => [i.value, i.placeholder.replace(/\D/g, '')])).toEqual(['', ''])
  await bench.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
  expect((await open()).some((s) => s.completed)).toBe(false)
  await kg.fill('52,5')
  await page.waitForTimeout(700) // dos toques en el mismo ✓ en menos de 0,6 s cuentan como uno, a propósito
  await bench.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
  await expect.poll(async () => (await open())[0]).toMatchObject({ weightKg: 52.5, reps: 6, completed: true })
  await page.getByRole('button', { name: 'Terminar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Guardar así' }).click()
  await page.waitForTimeout(400)
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: 'Pasar a la siguiente' }).click()

  // El lunes sigue con lo suyo: 4–6 y su propia referencia.
  await train('banca de fuerza')
  await expect(line).toContainText('Sube a 62,5 kg × 4')
  expect(await past()).toBe(before)
  // Recargar o cambiar de pantalla corta los dibujos que se estaban guardando; Safari lo apunta en la consola.
  expect(appErrors(errors)).toEqual([])
})

// Regla cambiada en la 1.13 (decisión 7 de la revisión): antes, marcarlo guardaba además que ya lo conocías.
test('Lo que has hecho pocos días sale sin marcar: marcarlo solo cambia sus repeticiones, no dice que lo domines, y se deshace', async ({ page }) => {
  const errors = collectErrors(page)
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await veteran(page, false)
  await page.goto('/#/rutinas')
  await page.getByRole('link', { name: 'Ver rutina' }).click()
  const known = () => page.evaluate(() => new Promise<string[]>((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const g = r.result.transaction('meta', 'readonly').objectStore('meta').get('program'); g.onsuccess = () => { r.result.close(); res(Object.keys(g.result.value.knownExercises ?? {})) } } }))
  const box = await openPref(page)
  const before = await routine(page)
  await box.getByRole('button', { name: '6–8' }).click()
  const checks = box.getByRole('list', { name: 'Ejercicios que cambian' }).getByRole('checkbox')
  expect(await checks.count()).toBeGreaterThan(1)
  expect(await checks.evaluateAll((l) => l.some((i) => (i as HTMLInputElement).checked))).toBe(false)
  await expect(box.getByText('Salen sin marcar los que has hecho aquí menos de cuatro días. Si marcas uno, solo cambian sus repeticiones.')).toBeVisible()
  await expect(box.getByRole('button', { name: 'Usar', exact: true })).toBeDisabled()
  await checks.first().check()
  await box.getByRole('button', { name: 'Usar', exact: true }).click()
  await expect(page.getByText('Un ejercicio a 6–8 repeticiones')).toBeVisible()
  expect((await routine(page)).current).not.toBe(before.current)
  expect(await known()).toEqual([])
  await page.waitForTimeout(400)
  await page.getByRole('button', { name: 'Deshacer', exact: true }).click()
  await expect.poll(async () => [(await routine(page)).current, (await known()).length]).toEqual([before.current, 0])
  expect(appErrors(errors)).toEqual([])
})

test('Con un entrenamiento abierto espera, y lo que hay abierto no cambia', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await veteran(page)
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await expect(page.locator('section.wk-ex').first()).toBeVisible()
  await page.goto('/#/rutinas')
  await page.getByRole('link', { name: 'Ver rutina' }).click()
  await page.getByText('Repeticiones en ejercicios principales').first().click()
  await expect(page.getByText('Podrás cambiarlas cuando termines el entrenamiento abierto.')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Repeticiones en ejercicios principales' })).toHaveCount(0)
})

test('Quien está aprendiendo no la elige todavía, y entre 14 y 17 años no sale', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.goto('/#/rutinas')
  await page.getByRole('link', { name: 'Ver rutina' }).click()
  await page.getByText('Repeticiones en ejercicios principales').first().click()
  await expect(page.getByText('Podrás elegirlas cuando acabes los días de aprendizaje.')).toBeVisible()
  await page.evaluate(() => new Promise<void>((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const tx = r.result.transaction('profile', 'readwrite'); const os = tx.objectStore('profile'); os.get('me').onsuccess = (e) => os.put({ ...(e.target as IDBRequest).result, ageBand: '14to17' }); tx.oncomplete = () => { r.result.close(); res() } } }))
  await page.reload()
  await expect(page.getByText(/Versiones guardadas/)).toBeVisible()
  await expect(page.getByText('Repeticiones en ejercicios principales')).toHaveCount(0)
})
