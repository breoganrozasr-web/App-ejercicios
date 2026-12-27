import { expect, test, type Page } from '@playwright/test'
import { acceptProposal, appErrors, collectErrors, markDone, onboard, readAll, same, seedRoutine, type SeedExercise } from './helpers'

/** Forja 1.16: los fallos confirmados en la auditoría, cada uno con la prueba que fallaba antes. Datos inventados. */
type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
const RDL: SeedExercise = { id: 'peso_muerto_rumano_mancuernas', name: 'Peso muerto rumano con mancuernas', lt: 'dumbbell_each', sets: 4 }
const PRESS: SeedExercise = { id: 'press_banca_barra', name: 'Press de banca con barra', lt: 'barbell_total', sets: 4 }
const CURL: SeedExercise = { id: 'curl_mancuernas', name: 'Curl de bíceps con mancuernas', lt: 'dumbbell_each' }
const REMO: SeedExercise = { id: 'remo_polea_baja', name: 'Remo en polea baja sentado', lt: 'cable' }
const PRENSA: SeedExercise = { id: 'prensa_pierna', name: 'Prensa de piernas', lt: 'machine' }
const today0 = (new Date().getDay() + 6) % 7
const DAY = [{ name: 'Cuerpo completo', weekday: today0, exercises: [RDL, REMO, PRESS, PRENSA, CURL] }]
const ex = (page: Page, name: string) => page.locator('section.wk-ex').filter({ has: page.locator('h3', { hasText: name }) })
const sessionsOf = (page: Page) => readAll<Row>(page, 'sessions')
const active = async (page: Page) => (await sessionsOf(page)).find((s) => s.status === 'active') as Row

async function base(page: Page, sessions: Parameters<typeof seedRoutine>[2] = [], day = DAY) {
  await page.setViewportSize({ width: 390, height: 844 })
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await seedRoutine(page, day, sessions)
}
const begin = async (page: Page) => { await page.goto('/#/hoy'); await page.getByRole('button', { name: /^Empezar$/ }).click(); await expect(page.locator('section.wk-ex').first()).toBeVisible() }
/** Cambia lo guardado de la sesión abierta y recarga (como si hubiera pasado el tiempo). */
async function patchActive(page: Page, minutesAgo: number, sets: { ex: number; set: number; minutesAgo: number }[] = [], extra: Row = {}) {
  await page.goto('/#/ajustes')
  await page.evaluate(({ minutesAgo, sets, extra }) => new Promise<void>((ok, bad) => {
    Object.keys(localStorage).filter((k) => k.startsWith('forja-wal:')).forEach((k) => localStorage.removeItem(k))
    const r = indexedDB.open('forja')
    r.onerror = () => bad(r.error)
    r.onsuccess = () => {
      const tx = r.result.transaction('sessions', 'readwrite'); const os = tx.objectStore('sessions'); const g = os.getAll()
      g.onsuccess = () => {
        const s = g.result.find((x) => x.status === 'active'); const now = Date.now()
        s.startedAt = now - minutesAgo * 60000
        delete s.touchedAt
        const d = new Date(s.startedAt); s.date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        s.rest = null
        for (const x of sets) Object.assign(s.exercises[x.ex].sets.filter((y: Row) => y.kind === 'work')[x.set], { completed: true, completedAt: now - x.minutesAgo * 60000, weightKg: 20, reps: 10 })
        Object.assign(s, extra)
        os.put(s)
      }
      tx.oncomplete = () => { r.result.close(); ok() }
    }
  }), { minutesAgo, sets, extra })
  await page.reload()
}

test('P01 · sesión olvidada: se pregunta, no se cierra sola y termina en la última serie sin perder nada', async ({ page }) => {
  const errors = collectErrors(page)
  await base(page)
  await begin(page)
  await patchActive(page, 733, [{ ex: 0, set: 0, minutesAgo: 725 }, { ex: 0, set: 1, minutesAgo: 690 }])
  await page.goto('/#/hoy')
  await expect(page.getByText('¿Sigues entrenando?')).toBeVisible()
  await expect(page.getByText(/12 h 13 min/).first()).toBeVisible() // nada de «733:00»
  await page.getByRole('link', { name: /Revisar la sesión/ }).click()
  const sheet = page.getByRole('dialog', { name: '¿Sigues entrenando?' })
  await expect(sheet).toContainText('Empezaste')
  await expect(sheet).toContainText('Última serie')
  await expect(sheet).toContainText('43 min')
  // Cerrar la hoja no decide nada.
  await page.keyboard.press('Escape')
  expect((await active(page)).exercises[0].sets.filter((x: Row) => x.completed)).toHaveLength(2)
  await page.getByRole('button', { name: /Revisar la duración/ }).click()
  await sheet.getByRole('button', { name: /Terminar en la última serie/ }).click()
  await expect(page).toHaveURL(/progreso\/sesion/)
  const [s] = await sessionsOf(page)
  expect(s.status).toBe('partial')
  expect(Math.round((s.endedAt - s.startedAt) / 60000)).toBe(43)
  expect(s.endedAt).toBe(s.exercises[0].sets.filter((x: Row) => x.completed).at(-1).completedAt)
  expect(s.exercises[0].sets.filter((x: Row) => x.completed)).toHaveLength(2)
  await expect(page.locator('.brasa-hero')).toContainText('43 min')
  expect(appErrors(errors)).toEqual([])
})

test('P01 · seguir entrenando cuenta el hueco como pausa; corregir la duración pide minutos; sin series cambian las opciones', async ({ page }) => {
  await base(page)
  await begin(page)
  await patchActive(page, 200, [{ ex: 0, set: 0, minutesAgo: 170 }])
  await page.goto('/#/hoy')
  await page.getByRole('link', { name: /Revisar la sesión/ }).click()
  const sheet = page.getByRole('dialog', { name: '¿Sigues entrenando?' })
  await sheet.getByRole('button', { name: /Continuar entrenamiento/ }).click()
  await expect(sheet).toBeHidden()
  let s = await active(page)
  expect(Math.round(s.pausedTotalMs / 60000)).toBe(170)
  await page.reload()
  await expect(page.locator('section.wk-ex').first()).toBeVisible()
  await expect(sheet).toBeHidden() // ya se ha contestado
  // Otra vez olvidada: ahora se corrige a mano.
  await patchActive(page, 300, [{ ex: 0, set: 0, minutesAgo: 260 }], { pausedTotalMs: 0, reviewedAt: undefined })
  await page.goto('/#/hoy')
  await page.getByRole('link', { name: /Revisar la sesión/ }).click()
  await sheet.getByRole('button', { name: /Corregir la duración/ }).click()
  await sheet.getByRole('textbox', { name: 'Duración en minutos' }).fill('55')
  await sheet.getByRole('button', { name: 'Terminar con 55 min' }).click()
  await expect(page).toHaveURL(/progreso\/sesion/)
  s = (await sessionsOf(page))[0]
  expect(Math.round((s.endedAt - s.startedAt - s.pausedTotalMs) / 60000)).toBe(55)
})

test('P01 · sin series: continuar o descartar, y descartar se puede deshacer', async ({ page }) => {
  await base(page)
  await begin(page)
  await patchActive(page, 400)
  await page.goto('/#/hoy')
  await page.getByRole('link', { name: /Revisar la sesión/ }).click()
  const sheet = page.getByRole('dialog', { name: '¿Sigues entrenando?' })
  await expect(sheet.getByRole('button', { name: /Terminar en la última serie/ })).toHaveCount(0)
  await expect(sheet).toContainText('No hay ninguna serie')
  await sheet.getByRole('button', { name: /Descartar/ }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Descartar', exact: true }).click()
  await expect(page.getByText('Entrenamiento descartado')).toBeVisible()
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect.poll(async () => (await sessionsOf(page)).length).toBe(1)
})

test('P01 · una sesión ya guardada con 12 h se señala, no cuenta para lo que sueles tardar y se corrige desde el historial', async ({ page }) => {
  await base(page, [{ ago: 3, day: 0, done: { 0: { sets: same(20, [10, 10, 10, 10]) } } }])
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const tx = r.result.transaction('sessions', 'readwrite'); const os = tx.objectStore('sessions'); const g = os.get('hecha-0'); g.onsuccess = () => { const s = g.result; s.exercises[0].sets.forEach((x: Row, i: number) => { x.completedAt = s.startedAt + (i + 1) * 600000 }); s.endedAt = s.startedAt + 733 * 60000; os.put(s) }; tx.oncomplete = () => { r.result.close(); ok() } } }))
  await page.goto('/#/progreso/sesion/hecha-0')
  await page.reload()
  await expect(page.getByText(/parece que se quedó abierta/)).toBeVisible()
  await page.getByRole('button', { name: /Corregir la duración/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: /Usar 40 min/ }).click()
  await expect(page.locator('.brasa-hero')).toContainText('40 min')
  await page.getByRole('button', { name: 'Deshacer' }).first().click()
  await expect(page.locator('.brasa-hero')).toContainText('12 h 13 min')
})

test('P02 · «Después» abre justo el ejercicio tocado, sin marcar ni reordenar nada', async ({ page }) => {
  await base(page)
  await begin(page)
  await markDone(ex(page, RDL.name), 1)
  const before = (await active(page)).exercises.map((e: Row) => [e.exerciseId, e.sets.filter((x: Row) => x.completed).length])
  await page.goto('/#/hoy')
  for (const name of [PRESS.name, REMO.name]) {
    await page.goto('/#/hoy')
    await page.getByRole('region', { name: 'Después' }).getByRole('link', { name: new RegExp(name) }).click()
    const card = ex(page, name)
    await page.waitForTimeout(1400) // más de lo que dura el ajuste automático
    const at = await card.evaluate((el) => { const head = document.querySelector('.wk-head')!.getBoundingClientRect().bottom; return { top: el.getBoundingClientRect().top - head, row: el.querySelector('.set-line')!.getBoundingClientRect().bottom, vh: window.innerHeight } })
    expect(at.top).toBeGreaterThanOrEqual(-2)
    expect(at.top).toBeLessThan(140)
    expect(at.row).toBeLessThan(at.vh)
  }
  expect((await active(page)).exercises.map((e: Row) => [e.exerciseId, e.sets.filter((x: Row) => x.completed).length])).toEqual(before)
})

test('P02 · una marca de Progreso abre la sesión en su serie, señalada', async ({ page }) => {
  await base(page, [{ ago: 4, day: 0, done: { 0: { sets: same(20, [10, 10, 10, 10]) }, 1: { sets: same(50, [10, 10, 9]) }, 2: { sets: same(60, [8, 8, 6]) }, 3: { sets: same(100, [10, 10, 10]) }, 4: { sets: same(12, [12, 12, 12]) } } }])
  await page.goto(`/#/ejercicios/${CURL.id}?vista=historial`)
  await page.getByRole('link', { name: /12 repeticiones/ }).first().click()
  await expect(page).toHaveURL(/serie=/)
  await expect(page.locator('.row-mark')).toBeInViewport()
  await expect(page.locator('section.card').filter({ has: page.locator('.row-mark') })).toContainText(CURL.name)
})

test('P03 · gimnasio sin configurar: un solo aviso con arreglo directo, no uno por ejercicio', async ({ page }) => {
  await base(page)
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const tx = r.result.transaction('profile', 'readwrite'); const os = tx.objectStore('profile'); const g = os.get('me'); g.onsuccess = () => os.put({ ...g.result, equipment: [] }); tx.oncomplete = () => { r.result.close(); ok() } } }))
  await page.reload()
  await begin(page)
  await expect(page.getByText('Aquí no tienes el material de este ejercicio.')).toHaveCount(0)
  await expect(page.getByTestId('material-note')).toHaveCount(1)
  await expect(page.getByTestId('material-note')).toContainText('Falta decir qué material hay')
  await page.getByTestId('material-note').getByRole('button', { name: 'Elegir material' }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByRole('button', { name: /^Gimnasio completo/ }).click()
  await sheet.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByTestId('material-note')).toHaveCount(0)
  expect((await readAll<Row>(page, 'profile'))[0].equipment).toContain('cable')
})

test('P03 · cambiar de sitio en el perfil no borra el material que ya habías ajustado', async ({ page }) => {
  await base(page)
  await page.goto('/#/perfil')
  await page.getByRole('button', { name: 'Multipower', exact: true }).click()
  await page.getByRole('button', { name: 'Exterior / parque' }).click()
  await expect(page.getByRole('button', { name: 'Multipower', exact: true })).toHaveAttribute('aria-pressed', 'false')
})
