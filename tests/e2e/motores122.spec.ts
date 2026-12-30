import { expect, test, type Page } from '@playwright/test'
import { acceptProposal } from './helpers'

/** 1.22 · básicos, prioridades, avanzado y etapas de cardio, en pantalla. Datos inventados. */
async function profile(page: Page, patch: Record<string, unknown>): Promise<void> {
  await page.evaluate((x) => new Promise<void>((res) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => { const tx = r.result.transaction('profile', 'readwrite'), s = tx.objectStore('profile'); s.get('me').onsuccess = (e) => { s.put({ ...(e.target as IDBRequest).result, ...x }) }; tx.oncomplete = () => { r.result.close(); res() } }
  }), patch)
}
async function start(page: Page, patch: Record<string, unknown> = {}): Promise<void> {
  await page.goto('/')
  await page.getByRole('button', { name: /Empezar \(2 minutos\)/ }).click()
  await page.getByRole('button', { name: /^Intermedio/ }).click()
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('button', { name: 'Ver mi propuesta' }).click()
  await expect(page.locator('header .title', { hasText: 'Propuesta' })).toBeVisible()
  await profile(page, patch)
  await page.reload()
}
const POWER = { goal: 'mixed', days: [0, 1, 3, 4], minutesPerSession: 75 }
const SBD = ['sentadilla_barra', 'press_banca_barra', 'peso_muerto_convencional']
const card = (page: Page) => page.getByRole('region', { name: 'Tus básicos' })

test('Básicos: se eligen los tres de SBD en el perfil y la propuesta dice qué día es cada uno', async ({ page }) => {
  await start(page, POWER)
  await expect(card(page)).toContainText('Básicos elegidos por la app')
  await page.goto('/#/perfil')
  const pick = page.getByRole('group', { name: 'Básicos que quieres desarrollar' })
  await pick.getByRole('button', { name: /^SBD/ }).click()
  await expect(pick.getByRole('button', { name: /^3\. Peso muerto convencional/ })).toBeVisible()
  await page.getByRole('button', { name: 'Guardar perfil' }).click()
  await page.getByRole('button', { name: 'Ver propuesta' }).click()
  await expect(card(page)).toContainText('enfoque SBD')
  for (const n of ['Sentadilla con barra', 'Press de banca con barra', 'Peso muerto convencional']) await expect(card(page).getByRole('listitem').filter({ hasText: n })).toContainText('pesado')
  await acceptProposal(page)
  const week = await page.evaluate(() => new Promise<{ id: string; exposure?: string }[]>((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { r.result.transaction('routineVersions').objectStore('routineVersions').getAll().onsuccess = (e) => { const v = (e.target as IDBRequest).result.at(-1); res(v.days.flatMap((d: { exercises: { exerciseId: string; prescription: { exposure?: string } }[] }) => d.exercises.map((x) => ({ id: x.exerciseId, exposure: x.prescription.exposure })))) } } }))
  for (const id of SBD) expect(week.filter((x) => x.id === id && x.exposure === 'heavy')).toHaveLength(1)
})

test('Básicos: si uno no se puede, dice por qué y se cambia de un toque sin tocar el perfil', async ({ page }) => {
  await start(page, { ...POWER, strengthRefs: SBD, excludedExercises: ['press_banca_barra'] })
  await expect(card(page)).toContainText('Press de banca con barra no entra: lo tienes excluido en tu perfil.')
  await card(page).getByRole('button', { name: /^Poner press de banca con mancuernas/ }).click()
  await expect(card(page).getByRole('listitem').filter({ hasText: 'Press de banca con mancuernas' })).toContainText('pesado')
  await expect(card(page)).not.toContainText('no entra')
  await page.getByRole('button', { name: 'Volver a la propuesta original' }).click()
  await expect(card(page)).toContainText('no entra')
})

test('Fuerza con frecuencia alta: avisa del día pegado y ofrece otros repartos', async ({ page }) => {
  await start(page, { goal: 'strength', days: [0, 1, 2, 3, 4], minutesPerSession: 75, strengthRefs: SBD, frequency: 3 })
  await expect(page.getByRole('region', { name: 'Avisos de la propuesta' })).toContainText('el día pegado es ligero')
  await expect(card(page)).toContainText('técnica')
  await card(page).getByText('Otras maneras de repartirlos').click()
  await card(page).getByRole('button', { name: /^Sin repetirlos en días seguidos/ }).click()
  await expect(card(page)).not.toContainText('técnica')
})

test('Prioridad: enseña qué cambia, con sus números', async ({ page }) => {
  await start(page, { goal: 'hypertrophy', days: [0, 1, 3, 4], minutesPerSession: 60, priorityRegions: ['back', 'biceps'] })
  await page.getByText('Qué cambia con tu prioridad').click()
  await expect(page.getByText(/Ya está en el límite previsto para tu nivel y tu objetivo: 12 series por semana\./)).toBeVisible()
  await expect(page.getByText(/^Bíceps: de \d+ a \d+ series$/)).toBeVisible()
})

test('Avanzado: decirlo abre ajustes y no suma nada; cambiarlos sí se nota', async ({ page }) => {
  await start(page, { goal: 'hypertrophy', days: [0, 1, 3, 4], minutesPerSession: 90 })
  await page.goto('/#/perfil')
  await expect(page.getByText('Ajustes de avanzado')).toHaveCount(0)
  await page.getByRole('button', { name: /^Avanzado/ }).click()
  await page.getByText('Ajustes de avanzado').click()
  await expect(page.getByText('Decir que eres avanzado no suma series, peso ni días: abre estos ajustes. Todo es opcional.')).toBeVisible()
  await page.getByRole('group', { name: 'Repeticiones en multiarticulares' }).getByRole('button', { name: '6–10' }).click()
  await page.getByRole('button', { name: 'Guardar perfil' }).click()
  await page.getByRole('button', { name: 'Ver propuesta' }).click()
  await expect(page.locator('main')).toContainText('6–10')
  // Se queda guardado.
  await page.goto('/#/perfil')
  await expect(page.getByRole('group', { name: 'Repeticiones en multiarticulares' }).getByRole('button', { name: '6–10' })).toHaveAttribute('aria-pressed', 'true')
})

test('Una rutina de powerbuilding de la 1.21 se compara con la nueva y no cambia hasta aceptarla', async ({ page }) => {
  await start(page, POWER)
  await acceptProposal(page)
  // Las versiones se guardan por un identificador al azar: la de antes se busca por el suyo, no por el sitio que ocupa.
  const read = (id?: string) => page.evaluate((id) => new Promise<{ n: number; id: string; days: string }>((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { r.result.transaction('routineVersions').objectStore('routineVersions').getAll().onsuccess = (e) => { const l = (e.target as IDBRequest).result, v = l.find((x: { id: string }) => x.id === id) ?? l[0]; res({ n: l.length, id: v.id, days: JSON.stringify(v.days) }) } } }), id)
  await page.evaluate(() => new Promise<void>((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const tx = r.result.transaction('routineVersions', 'readwrite'), s = tx.objectStore('routineVersions'); s.getAll().onsuccess = (e) => { for (const v of (e.target as IDBRequest).result) { v.engineVersion = '2.6.1'; for (const d of v.days) for (const x of d.exercises) { delete x.prescription.exposure; delete x.prescription.reference } s.put(v) } }; tx.oncomplete = () => res() } }))
  await page.reload()
  const before = await read()
  await page.getByRole('link', { name: 'Hay una propuesta más nueva' }).click()
  const box = page.getByRole('region', { name: 'Propuesta más nueva para tu rutina' })
  await box.getByRole('button', { name: 'Comparar', exact: true }).click()
  await expect(box).toContainText('Básicos, la tuya. Sin básicos marcados.')
  await expect(box).toContainText('Press de banca con barra')
  expect(await read(before.id)).toEqual(before)
  await box.getByRole('button', { name: 'Actualizar mi rutina' }).click()
  await expect(page.getByText('Rutina actualizada')).toBeVisible()
  const after = await read(before.id)
  expect(after.n).toBe(before.n + 1)
  expect(after.id).toBe(before.id)
  expect(after.days).toBe(before.days)
  await page.getByRole('button', { name: 'Deshacer' }).click()
})

test('Plantilla que se pasa por poco: no dice que cabe, dice por cuánto', async ({ page }) => {
  await start(page, { goal: 'mixed', modality: 'hybrid', sport: { focus: 'strength', cardioLevel: 'intermediate', cardioSince: 'now' }, days: [0, 1, 2, 3, 5], minutesPerSession: 60 })
  await page.goto('/#/rutinas/plantillas/hy_pb5')
  await expect(page.getByRole('region', { name: 'Qué no encaja' })).toContainText(/Se pasa un poco: la sesión más larga sale en unos 6\d min y tienes 60/)
  await expect(page.locator('main')).toContainText('Dominadas')
})

test('Cardio por etapas: lo que enseña la revisión es lo que guarda, con el ritmo de ahora', async ({ page }) => {
  await start(page, { goal: 'hypertrophy', days: [0, 2, 4], minutesPerSession: 60 })
  await acceptProposal(page)
  await page.goto('/#/rutinas/programas/tenk')
  await page.getByRole('combobox', { name: 'Etapa' }).selectOption('4')
  await page.getByRole('button', { name: 'Añadir a mi rutina' }).click()
  await expect(page.getByText('Añadido a tu rutina. Las pesas no cambian')).toBeVisible()
  // Tres sesiones de la principal, a 6:00 por km: el programa las calculó a 7:30.
  const read = () => page.evaluate(() => new Promise<{ id: string; stage: number; slot: number; m?: number; hi: number }[]>((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { r.result.transaction('routineVersions').objectStore('routineVersions').getAll().onsuccess = (e) => { const v = (e.target as IDBRequest).result.sort((a: { version: number }, b: { version: number }) => a.version - b.version).at(-1); res(v.days.flatMap((d: { id: string; exercises: { prescription: { timeMaxSec: number; cardio?: { distanceM?: number; program?: { stage: number; slot: number } } } }[] }) => d.exercises.filter((x) => x.prescription.cardio?.program).map((x) => ({ id: d.id, stage: x.prescription.cardio!.program!.stage, slot: x.prescription.cardio!.program!.slot, m: x.prescription.cardio!.distanceM, hi: x.prescription.timeMaxSec / 60 })))) } } }))
  const main = (await read()).find((x) => x.slot === 0)!
  expect(main).toMatchObject({ stage: 4, m: 7200, hi: 59 })
  await page.evaluate(() => new Promise<void>((res) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => {
      const tx = r.result.transaction(['routineVersions', 'sessions', 'routines'], 'readwrite')
      tx.objectStore('routineVersions').getAll().onsuccess = (e) => {
        const v = (e.target as IDBRequest).result.sort((a: { version: number }, b: { version: number }) => a.version - b.version).at(-1)
        const d = v.days.find((x: { exercises: { prescription: { cardio?: { program?: { slot: number } } } }[] }) => x.exercises.some((y) => y.prescription.cardio?.program?.slot === 0)), x = d.exercises.find((y: { prescription: { cardio?: { program?: { slot: number } } } }) => y.prescription.cardio?.program?.slot === 0)
        for (const ago of [20, 13, 6]) { const t = new Date(Date.now() - ago * 864e5), iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
          tx.objectStore('sessions').put({ id: `t${ago}`, status: 'completed', routineId: v.routineId, routineVersionId: v.id, dayId: d.id, title: d.name, date: iso, startedAt: +t, endedAt: +t + 3e6, pausedAt: null, pausedTotalMs: 0, notes: '', rampApplied: false, engineVersion: 'x', updatedAt: 0, rest: null, exercises: [{ uid: x.uid, exerciseId: x.exerciseId, nameSnapshot: 'Correr', loadTypeSnapshot: 'time', unilateralSnapshot: false, prescription: x.prescription, notes: '', painFlag: false, sets: [{ id: 'k', kind: 'work', weightKg: null, reps: null, rir: null, durationSec: 2592, distanceM: 7200, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: true, completedAt: 1, effort: 4, cardio: {} }] }] }) }
      }
      tx.oncomplete = () => res()
    }
  }))
  await page.goto('/#/rutinas/revision')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Siguiente etapa' })).toBeVisible()
  await expect(page.getByText(/Los minutos salen de tu ritmo suave.*6:00 por km, de 3 sesiones/)).toBeVisible()
  const shown = await page.getByRole('list', { name: 'Cómo queda cada sesión' }).getByRole('listitem').allInnerTexts()
  expect(shown).toHaveLength(3)
  await page.getByRole('button', { name: 'Aceptar propuesta' }).click()
  await expect(page.getByText(/Guardado como versión nueva/)).toBeVisible()
  const saved = await read()
  expect(saved.every((x) => x.stage === 5)).toBe(true)
  const big = saved.find((x) => x.slot === 0)!
  expect(big.hi).toBe(52)
  expect(shown.join(' ')).toContain(`–${big.hi} min`)
})
