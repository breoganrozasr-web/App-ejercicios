import { expect, type Locator, type Page } from '@playwright/test'

export async function onboard(page: Page, opts: { days?: string[]; freq?: string; home?: boolean; level?: 'Intermedio' | 'Vuelvo tras una pausa' } = {}) {
  await page.goto('/')
  await page.getByRole('button', { name: /Empezar \(2 minutos\)/ }).click()
  if (opts.level) await page.getByRole('button', { name: new RegExp(opts.level) }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  if (opts.days) {
    for (const d of ['lunes', 'miércoles', 'viernes']) await page.getByRole('button', { name: d, exact: true }).click()
    for (const d of opts.days) await page.getByRole('button', { name: d, exact: true }).click()
  }
  await page.getByRole('button', { name: 'Continuar' }).click()
  if (opts.home) {
    await page.getByRole('button', { name: 'Gimnasio', exact: true }).click()
    await page.getByRole('button', { name: 'Casa', exact: true }).click()
  }
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  if (opts.freq) await page.getByRole('group', { name: 'Frecuencia' }).getByRole('button', { name: opts.freq }).click()
  await page.getByRole('button', { name: 'Ver mi propuesta' }).click()
  await expect(page.locator('header .title', { hasText: 'Propuesta' })).toBeVisible()
}

export async function acceptProposal(page: Page) {
  await page.getByRole('button', { name: 'Usar esta rutina' }).click()
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
}

/** Usa la plantilla abierta y espera a que la app lo confirme: irse antes a otra pantalla es una carrera con el guardado. */
export async function applyTemplate(page: Page) {
  await page.getByRole('button', { name: 'Usar esta plantilla' }).click()
  await expect(page.getByText('Tu rutina ahora es')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible()
}

export async function countSessions(page: Page, status?: string): Promise<number> {
  return page.evaluate(async (st) => {
    return await new Promise<number>((resolve, reject) => {
      const req = indexedDB.open('forja')
      req.onsuccess = () => {
        const tx = req.result.transaction('sessions', 'readonly')
        const all = tx.objectStore('sessions').getAll()
        all.onsuccess = () => resolve((all.result as { status: string }[]).filter((s) => !st || s.status === st).length)
        all.onerror = () => reject(all.error)
      }
      req.onerror = () => reject(req.error)
    })
  }, status)
}

export function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED|net::ERR/.test(m.text())) errors.push(m.text()) })
  return errors
}

/** Los errores que cuentan. Recargar corta los dibujos que se estaban guardando, y Safari lo apunta en la consola: eso no es un fallo. */
export const appErrors = (errors: string[]) => errors.filter((e) => !/\/media\/|Context is stopped/.test(e))

/** Editor de rutinas (1.9): cada ejercicio ocupa una línea; al tocarla salen sus campos. */
export async function openInEditor(page: Page, n = 0): Promise<Locator> {
  const card = page.locator('main .card.flat.tight').filter({ has: page.locator('button[aria-expanded]') }).nth(n)
  await card.locator('button[aria-expanded]').click()
  return card
}

/**
 * Completa la serie n (1.6): un toque basta si la fila enseña kilos y repeticiones, escritos o propuestos. La primera vez
 * que se hace un ejercicio no hay kilos que proponer: la app los pide, se escriben y se vuelve a tocar.
 */
export async function markDone(scope: Page | Locator, n: number | string, kg = '20'): Promise<void> {
  const page = 'page' in scope && typeof scope.page === 'function' ? (scope as Locator).page() : (scope as Page)
  const name = typeof n === 'number' ? `serie ${n}` : n
  const b = scope.getByRole('button', { name: `Marcar ${name} como hecha` })
  await b.first().click()
  const done = scope.getByRole('button', { name: `Desmarcar ${name}` })
  if (!(await done.count())) {
    const box = scope.getByRole('textbox', { name: new RegExp(`^(kg|Asistencia en kg).*, ${name}$`) })
    if ((await box.count()) && !(await box.first().inputValue())) await box.first().fill(kg)
    await page.waitForTimeout(700)
    await b.first().click()
  }
  await expect(done.first()).toBeVisible()
}

// ───────────────────────── Rutina e historial a medida (1.13) ─────────────────────────

export interface SeedExercise {
  id: string
  name: string
  lt?: 'barbell_total' | 'dumbbell_each' | 'machine' | 'cable' | 'bodyweight' | 'assisted' | 'time'
  uni?: boolean
  sets?: number
  reps?: [number, number]
  rir?: [number, number]
  rest?: number
  superset?: string
}
/** Una serie hecha: kilos, repeticiones, RIR y, si hace falta, el lado o que quedó sin hacer. */
export type SeedSet = { kg?: number | null; reps?: number | null; rir?: number | null; side?: 'left' | 'right'; todo?: boolean }
export interface SeedSession {
  /** Hace cuántos días. */
  ago: number
  day: number
  /** Por ejercicio del día (su posición): las series y, si cambian, la ficha de ese día y las marcas. */
  done: Record<number, { sets: SeedSet[]; reps?: [number, number]; n?: number; pain?: boolean }>
  tolerance?: { difficulty?: string; limitingDiscomfort?: boolean; enoughTime?: boolean }
  status?: 'completed' | 'partial'
}

/**
 * Sustituye la rutina actual por una hecha a medida y escribe su historial (datos inventados). Pide antes `onboard` y
 * `acceptProposal`. Deja el programa en Progresión: los días de aprendizaje llevan media dosis y aquí estorbarían.
 */
export async function seedRoutine(page: Page, days: { name: string; weekday: number; exercises: SeedExercise[] }[], sessions: SeedSession[] = [], o: { known?: string[]; technique?: boolean } = {}): Promise<void> {
  await page.evaluate(({ days, sessions, o }) => new Promise<void>((resolve, reject) => {
    const rx = (e: SeedExercise, reps = e.reps, n = e.sets) => (e.lt === 'time'
      ? { sets: n ?? 3, repMin: 0, repMax: 0, rirMin: 0, rirMax: 0, restSec: e.rest ?? 60, warmupSets: 0, unit: 'time', timeMinSec: reps?.[0] ?? 20, timeMaxSec: reps?.[1] ?? 40 }
      : { sets: n ?? 3, repMin: reps?.[0] ?? 8, repMax: reps?.[1] ?? 12, rirMin: e.rir?.[0] ?? 1, rirMax: e.rir?.[1] ?? 3, restSec: e.rest ?? 120, warmupSets: 0 })
    const r = indexedDB.open('forja')
    r.onerror = () => reject(r.error)
    r.onsuccess = () => {
      const tx = r.result.transaction(['meta', 'routines', 'routineVersions', 'sessions'], 'readwrite')
      const now = Date.now()
      const list = days.map((d, i) => ({ id: `sd${i}`, name: d.name, focus: 'custom', exercises: d.exercises.map((e, j) => ({ uid: `se${i}${j}`, exerciseId: e.id, prescription: rx(e), ...(e.superset ? { superset: e.superset } : {}) })) }))
      tx.objectStore('routines').put({ id: 'seed-rt', name: 'Rutina de prueba', kind: 'custom', status: 'active', currentVersionId: 'seed-rv', createdAt: now, updatedAt: now, startedOn: '2026-01-01' })
      tx.objectStore('routineVersions').put({ id: 'seed-rv', routineId: 'seed-rt', version: 1, createdAt: now, engineVersion: '2.5.1', days: list, schedule: days.map((d, i) => ({ weekday: d.weekday, dayId: `sd${i}` })), rampWeeks: 0, rationale: [], warnings: [], changeNote: 'Creada a mano' })
      tx.objectStore('meta').put({ key: 'currentRoutineId', value: 'seed-rt' })
      tx.objectStore('meta').put({ key: 'program', value: { progressionSince: '2026-01-01', ...(o.technique ? { techniquesConsent: true } : {}), knownExercises: Object.fromEntries((o.known ?? []).map((id) => [id, { at: 1, basis: 'prior' }])) } })
      sessions.forEach((x, k) => {
        const d = new Date()
        d.setDate(d.getDate() - x.ago)
        d.setHours(8, 0, k, 0)
        const at = d.getTime()
        const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        tx.objectStore('sessions').put({
          id: `hecha-${k}`, status: x.status ?? 'completed', routineId: 'seed-rt', routineVersionId: 'seed-rv', dayId: `sd${x.day}`, title: days[x.day].name, date, startedAt: at, endedAt: at + 3_600_000, pausedAt: null, pausedTotalMs: 0, notes: '', rampApplied: false, engineVersion: '2.5.1', updatedAt: at, rest: null,
          ...(x.tolerance ? { tolerance: x.tolerance } : {}),
          exercises: Object.entries(x.done).map(([j, w]) => {
            const e = days[x.day].exercises[Number(j)]
            const lt = e.lt ?? 'barbell_total'
            return {
              uid: `h${k}-${j}`, exerciseId: e.id, nameSnapshot: e.name, loadTypeSnapshot: lt, unilateralSnapshot: !!e.uni, prescription: rx(e, w.reps, w.n), notes: '', painFlag: !!w.pain, ...(e.superset ? { superset: e.superset } : {}),
              sets: w.sets.map((z, q) => ({ id: `h${k}-${j}-${q}`, kind: 'work', weightKg: lt === 'bodyweight' || lt === 'assisted' || lt === 'time' ? null : z.kg ?? null, reps: lt === 'time' ? null : z.reps ?? null, rir: z.rir ?? null, durationSec: lt === 'time' ? z.reps ?? null : null, distanceM: null, assistKg: lt === 'assisted' ? z.kg ?? null : null, addedKg: lt === 'bodyweight' ? z.kg ?? null : null, bandLabel: null, side: z.side ?? 'both', completed: !z.todo, completedAt: z.todo ? null : at + 180_000 * (q + 1) })),
            }
          }),
        })
      })
      tx.oncomplete = () => { r.result.close(); resolve() }
      tx.onerror = () => reject(tx.error)
    }
  }), { days, sessions, o })
  await page.reload()
}
/** Tres series iguales, o las repeticiones que se digan. */
export const same = (kg: number | null, reps: number[], rir: number | null = 2): SeedSet[] => reps.map((n) => ({ kg, reps: n, rir }))

/** Lo guardado de una tabla de la app. */
export const readAll = <T,>(page: Page, store: string): Promise<T[]> => page.evaluate((name) => new Promise<T[]>((res, rej) => {
  const r = indexedDB.open('forja')
  r.onerror = () => rej(r.error)
  r.onsuccess = () => { const g = r.result.transaction(name, 'readonly').objectStore(name).getAll(); g.onsuccess = () => { r.result.close(); res(g.result as T[]) } }
}), store)

/** Empieza el día de la rutina cuyo nombre se dice. */
export async function trainDay(page: Page, name: string | RegExp): Promise<void> {
  await page.goto('/#/hoy')
  await page.getByRole('button', { name: 'Cambiar día' }).click()
  await page.getByRole('dialog').getByRole('button', { name }).click()
  await expect(page.locator('section.wk-ex').first()).toBeVisible()
}
