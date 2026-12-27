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

test('P11 · volver atrás conserva búsqueda y filtros, y el editor no pierde lo que no se guardó', async ({ page }) => {
  await base(page)
  await page.goto('/#/ejercicios')
  await page.getByRole('searchbox').fill('press')
  await page.getByRole('button', { name: /^Músculo/ }).click()
  await page.getByRole('group', { name: 'Filtrar por músculo' }).getByRole('button', { name: 'Hombros' }).click()
  const n = await page.locator('.ex-row').count()
  await page.locator('.ex-row a').first().click()
  await expect(page).toHaveURL(/ejercicios\/.+/)
  await page.goBack()
  await expect(page.getByRole('searchbox')).toHaveValue('press')
  await expect(page.locator('.ex-row')).toHaveCount(n)
  await page.getByRole('button', { name: 'Ver todos' }).click()
  await expect(page.getByRole('searchbox')).toHaveValue('')
  // Editor: el gesto de volver no pregunta; al entrar otra vez, sigue el borrador. Descartarlo deja la rutina como estaba.
  await page.goto('/#/rutinas/seed-rt')
  await page.goto('/#/rutinas/seed-rt/editar')
  await page.getByLabel('Nombre', { exact: true }).fill('Con cambios')
  await page.goBack()
  await page.goto('/#/rutinas/seed-rt/editar')
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('Con cambios')
  await page.getByRole('button', { name: 'Descartarlos' }).click()
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('Rutina de prueba')
  expect((await readAll<Row>(page, 'routines')).find((r) => r.id === 'seed-rt')?.name).toBe('Rutina de prueba')
})

test('P05 · teclado: el valor sale seleccionado, coma y punto valen, vacío no es cero e Intro pasa a repeticiones', async ({ page }) => {
  await base(page, [{ ago: 5, day: 0, done: { 2: { sets: same(60, [8, 8, 8, 8]) } } }])
  await begin(page)
  const e = ex(page, PRESS.name)
  const kg = e.getByRole('textbox', { name: /^kg.*, serie 1$/ })
  const reps = e.getByRole('textbox', { name: 'Repeticiones, serie 1' })
  expect(await kg.getAttribute('inputmode')).toBe('decimal')
  expect(await reps.getAttribute('inputmode')).toBe('numeric')
  const saved = async () => (await active(page)).exercises.find((x: Row) => x.exerciseId === PRESS.id).sets.filter((x: Row) => x.kind === 'work')[0].weightKg
  for (const [typed, want] of [['2,5', 2.5], ['7.5', 7.5], ['12,5', 12.5], ['62,5', 62.5], ['102,5', 102.5], ['0', 0]] as const) {
    await kg.click()
    await page.waitForTimeout(80)
    await page.keyboard.type(typed) // sustituye lo que había, sin borrar antes
    await expect.poll(saved).toBe(want)
    await page.keyboard.press('Enter')
    await expect(reps).toBeFocused()
  }
  await kg.click()
  await page.waitForTimeout(80)
  await page.keyboard.type('62,') // a medias no se guarda otra cosa
  await expect(kg).toHaveValue('62,')
  await kg.fill('')
  await reps.focus()
  await expect.poll(saved).toBeNull()
  // Safari amplía la página si la letra de la casilla baja de 16 px; el zoom de accesibilidad sigue permitido.
  for (const size of await page.locator('input:visible, textarea:visible, select:visible').evaluateAll((l) => l.filter((x) => (x as HTMLInputElement).type !== 'checkbox').map((x) => parseFloat(getComputedStyle(x).fontSize)))) expect(size).toBeGreaterThanOrEqual(16)
  expect(await page.locator('meta[name=viewport]').getAttribute('content')).not.toMatch(/user-scalable=no|maximum-scale/)
})

test('P05 · deshacer una serie marcada sin querer devuelve el descanso que corría', async ({ page }) => {
  await base(page, [{ ago: 5, day: 0, done: { 0: { sets: same(20, [10, 10, 10, 10]) } } }])
  await begin(page)
  const e = ex(page, RDL.name)
  await e.getByRole('button', { name: 'Marcar serie 1 como hecha' }).click()
  await expect.poll(async () => (await active(page)).rest?.setId).toBeTruthy()
  const first = (await active(page)).rest
  await page.waitForTimeout(900)
  await e.getByRole('button', { name: 'Marcar serie 2 como hecha' }).click()
  await expect.poll(async () => (await active(page)).rest?.setId).not.toBe(first.setId)
  await page.locator('.wk-status').getByRole('button', { name: 'Deshacer' }).click()
  await expect.poll(async () => { const r = (await active(page)).rest; return r && [r.setId, r.startedAt] }).toEqual([first.setId, first.startedAt])
  await expect(page.getByRole('timer')).toHaveCount(1)
})

test('P05 · si el ejercicio que toca no se ve, hay vuelta; la pantalla no se mueve sola', async ({ page }) => {
  await base(page)
  await begin(page)
  await page.waitForTimeout(1200)
  await page.evaluate(() => window.scrollTo(0, 2200))
  await page.waitForTimeout(1500)
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(1500)
  await page.getByRole('button', { name: /^Volver a lo que toca/ }).click()
  await expect(ex(page, RDL.name).locator('h3')).toBeInViewport()
  await expect(page.locator('.go-back')).toHaveCount(0)
})

test('P07 · 26 semanas: se amplía el periodo tocado, los días miden 44 px y los descansos no salen como fallos', async ({ page }) => {
  await base(page, [{ ago: 70, day: 0, done: { 0: { sets: same(20, [10, 10]) } } }, { ago: 2, day: 0, status: 'partial', done: { 0: { sets: same(20, [10]) } } }])
  await page.goto('/#/progreso/calendario')
  await page.getByRole('button', { name: '26 semanas' }).click()
  const box = (await page.locator('.heat').boundingBox())!
  const title = page.getByRole('heading', { name: /^Del / })
  const before = await title.textContent()
  await page.mouse.click(box.x + box.width * 0.62, box.y + box.height / 2)
  await expect(title).not.toHaveText(before ?? '')
  const day = page.getByRole('button', { name: /entrenamiento, 2 series/ })
  await expect(day).toBeVisible()
  const d = (await day.boundingBox())!
  expect(Math.min(d.width, d.height)).toBeGreaterThanOrEqual(43.5)
  await day.click()
  await page.getByRole('region', { name: 'Calendario de sesiones' }).getByRole('link').click()
  await expect(page).toHaveURL(/progreso\/sesion\/hecha-0/)
  await expect(page.locator('.brasa-hero.summary')).toBeVisible()
  await page.goBack()
  await page.getByRole('button', { name: '26 semanas' }).click()
  await expect(page.getByRole('button', { name: /a medias, 1 serie$/ })).toBeVisible()
})

test('P15 · la copia dice qué lleva, y restaurarla deja lo mismo que había', async ({ page }) => {
  await base(page, [{ ago: 3, day: 0, done: { 0: { sets: same(20, [10, 10]) } } }])
  await page.goto('/#/ajustes/copias')
  await expect(page.getByTestId('backup-guess')).toContainText('1 entrenamiento')
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Exportar copia completa/ }).click()])
  await expect(page.getByTestId('last-backup')).toContainText('Llevaba 1 entrenamiento, sin fotos')
  const tables = ['sessions', 'routines', 'routineVersions', 'profile', 'gyms', 'machines', 'goals', 'bodyweight', 'measurements', 'exerciseSettings']
  const all = async () => JSON.stringify(await Promise.all(tables.map((t) => readAll(page, t))))
  const before = await all()
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const tx = r.result.transaction('sessions', 'readwrite'); tx.objectStore('sessions').clear(); tx.oncomplete = () => { r.result.close(); ok() } } }))
  await page.locator('input[type=file][accept*=json]').setInputFiles((await dl.path())!)
  await page.getByRole('button', { name: 'Reemplazar mis datos' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Reemplazar' }).click()
  await expect(page.getByText('Datos reemplazados por la copia')).toBeVisible()
  expect(await all()).toBe(before)
})

test('P15 · si queda poco sitio, se avisa en Hoy con acceso a la copia', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'storage', { configurable: true, value: { estimate: async () => ({ usage: 95e6, quota: 100e6 }), persisted: async () => false, persist: async () => false } }) })
  await base(page, [{ ago: 3, day: 0, done: { 0: { sets: same(20, [10, 10]) } } }])
  await page.goto('/#/hoy')
  await expect(page.getByRole('alert', { name: 'Poco espacio' })).toBeVisible()
  await page.getByRole('alert', { name: 'Poco espacio' }).getByRole('link', { name: 'Hacerla' }).click()
  await expect(page.getByText(/Queda poco sitio para la app/)).toBeVisible()
})

test('P16 · textos: singular y plural, decimales con coma y nada interno a la vista', async ({ page }) => {
  test.setTimeout(120_000)
  // Un historial mínimo, que es donde fallan los singulares.
  await base(page, [{ ago: 3, day: 0, done: { 0: { sets: [{ kg: 22.5, reps: 1, rir: 1 }] } } }], [{ name: 'Día suelto', weekday: today0, exercises: [{ ...RDL, sets: 1 }] }])
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const tx = r.result.transaction(['bodyweight', 'measurements'], 'readwrite'); tx.objectStore('bodyweight').put({ id: 'b1', date: '2026-12-01', kg: 71.5 }); tx.objectStore('measurements').put({ id: 'm1', date: '2026-12-01', site: 'waist', cm: 80.5 }); tx.oncomplete = () => { r.result.close(); ok() } } }))
  const routes = ['hoy', 'rutinas', 'rutinas/seed-rt', 'rutinas/seed-rt/editar', 'rutinas/plantillas', 'rutinas/plantillas/sh4', 'rutinas/generar', 'ejercicios', `ejercicios/${RDL.id}`, `ejercicios/${RDL.id}?vista=historial`, 'progreso', 'progreso?vista=ejercicios', 'progreso?vista=cuerpo', 'progreso/calendario', 'progreso/objetivos', 'progreso/anual', 'progreso/comparar', 'progreso/fase', 'progreso/musculo/hamstrings', 'progreso/sesion/hecha-0', 'ajustes', 'ajustes/copias', 'ajustes/entreno', 'ajustes/gimnasios', 'perfil']
  const wrong: string[] = []
  const look = async (where: string) => {
    await page.waitForTimeout(200)
    const text = (await page.locator('body').innerText()).replace(/\u00a0/g, ' ')
    const aria = (await page.locator('[aria-label]').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')).join(' \n '))).replace(/\u00a0/g, ' ')
    for (const [what, re] of [
      ['plural con 1', /(?<![\d.,–-])1 (series|ejercicios|repeticiones|entrenamientos|sesiones|días|semanas|minutos|kilos|rutinas|marcas|fotos|medidas|bloques|veces|músculos)\b/g],
      ['singular con varios', /\b([2-9]|\d{2,}) (serie|ejercicio|repetición|entrenamiento|sesión|día|semana|minuto|rutina|marca|foto|bloque|vez)\b/g],
      ['decimal con punto', /\d\.\d{1,2} ?(kg|cm|min|MB)\b/g], ['valor interno', /\b(undefined|NaN|null|\[object)\b/g], ['espacio antes de signo', /[a-záéíóú] [,;:](?!\))/g], ['palabra repetida', /\b(de|la|el|en|con|que|por) \1\b/g],
    ] as const) for (const m of `${text}\n${aria}`.matchAll(re)) wrong.push(`${where} · ${what}: «${`${text}\n${aria}`.slice(Math.max(0, m.index - 20), m.index + 30).replace(/\n/g, '⏎')}»`)
  }
  for (const r of routes) { await page.goto(`/#/${r}`); await look(r) }
  await begin(page)
  await look('entreno')
  await page.locator('.wk-title').click()
  await look('lista de la sesión')
  expect([...new Set(wrong)]).toEqual([])
})

test('P12 · repetir una sesión y «Lo que tengo» miran el gimnasio de ahora, no el de siempre', async ({ page }) => {
  await base(page, [{ ago: 3, day: 0, done: { 0: { sets: same(20, [10]) }, 1: { sets: same(50, [10]) } } }])
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const tx = r.result.transaction(['gyms', 'meta'], 'readwrite'); tx.objectStore('gyms').put({ id: 'casa', name: 'Casa', equipment: ['dumbbell', 'bench', 'chair'], createdAt: 1, updatedAt: 1 }); tx.objectStore('meta').put({ key: 'currentGymId', value: 'casa' }); tx.oncomplete = () => { r.result.close(); ok() } } }))
  await page.goto('/#/progreso/sesion/hecha-0')
  await page.reload()
  await page.getByRole('button', { name: 'Repetir', exact: true }).click()
  const row = page.getByRole('dialog').locator('li, .row, .list-item').filter({ hasText: REMO.name }).first()
  await expect(row).toContainText(/material/i)
  await page.goto('/#/ejercicios')
  await page.getByRole('button', { name: /^Material/ }).click()
  await page.getByRole('button', { name: 'Lo que tengo' }).click()
  await page.getByRole('searchbox').fill('polea')
  await expect(page.getByText(/No hay ningún ejercicio con «polea»/)).toBeVisible()
})

test('P17 · Abajo del todo mientras corre el descanso, la página no sube sola cada segundo', async ({ page }) => {
  await onboard(page, { level: 'Intermedio' })
  await acceptProposal(page)
  await page.getByRole('button', { name: /^Empezar$/ }).click()
  await markDone(page.locator('section.wk-ex').first(), 1, '50')
  await expect(page.locator('.restbar')).toBeVisible()
  await page.waitForTimeout(1500) // se pliegan los calentamientos que no se han hecho
  const moves = await page.evaluate(async () => {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
    // Hasta que la altura no cambia: lo que aún no se había pintado se mide al llegar.
    for (let k = 0, before = -1; k < 25 && before !== document.documentElement.scrollHeight; k++) { before = document.documentElement.scrollHeight; scrollTo(0, before); await wait(250) }
    scrollTo(0, document.documentElement.scrollHeight)
    const at = Math.round(scrollY)
    const seen = new Set<number>()
    for (let i = 0; i < 160; i++) { await wait(20); seen.add(Math.round(scrollY) - at) }
    return [...seen]
  })
  expect(moves).toEqual([0])
})
