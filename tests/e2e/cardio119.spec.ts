import { expect, test, type Page } from '@playwright/test'
import { acceptProposal, appErrors, collectErrors, onboard, readAll } from './helpers'

interface V { id: string; days: { id: string; exercises: { exerciseId: string; prescription: { sets: number; timeMaxSec?: number; cardio?: { program?: { stage: number } } } }[] }[]; schedule: unknown[] }
const active = async (page: Page): Promise<V> => { const r = (await readAll<{ currentVersionId: string; status: string }>(page, 'routines')).filter((x) => x.status === 'active').pop()!; return (await readAll<V>(page, 'routineVersions')).find((v) => v.id === r.currentVersionId)! }
const weights = (v: V) => JSON.stringify(v.days.flatMap((d) => d.exercises.filter((e) => !e.prescription.cardio).map((e) => [e.exerciseId, e.prescription.sets])).sort())

/** Tres semanas inventadas de cardio con el esfuerzo dado, sobre la rutina que haya. */
async function trainCardio(page: Page, effort: number | null, pain = false) {
  await page.evaluate(({ effort, pain }) => new Promise<void>((res) => {
    const r = indexedDB.open('forja')
    r.onsuccess = () => {
      const db = r.result, tx = db.transaction(['routineVersions', 'routines', 'sessions'], 'readwrite')
      tx.objectStore('routines').getAll().onsuccess = (e) => {
        const rt = (e.target as IDBRequest).result.find((x: { status: string }) => x.status === 'active')
        tx.objectStore('routineVersions').get(rt.currentVersionId).onsuccess = (f) => {
          const v = (f.target as IDBRequest).result
          v.createdAt = Date.now() - 60 * 864e5
          tx.objectStore('routineVersions').put(v)
          let k = 0
          for (const d of v.days) for (const x of d.exercises.filter((y: { prescription: { cardio?: unknown } }) => y.prescription.cardio)) for (const ago of [17, 10, 3]) {
            const t = new Date(Date.now() - (ago - (k % 2)) * 864e5), iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
            tx.objectStore('sessions').put({ id: `c${k++}`, status: 'completed', routineId: rt.id, routineVersionId: v.id, dayId: d.id, title: d.name, date: iso, startedAt: +t, endedAt: +t + 24e5, pausedAt: null, pausedTotalMs: 0, notes: '', rampApplied: false, engineVersion: v.engineVersion, updatedAt: +t, rest: null, exercises: [{ uid: x.uid, exerciseId: x.exerciseId, nameSnapshot: 'Cardio', loadTypeSnapshot: 'time', unilateralSnapshot: false, prescription: x.prescription, notes: '', painFlag: pain, sets: [{ id: `s${k}`, kind: 'work', weightKg: null, reps: null, rir: null, durationSec: x.prescription.timeMaxSec, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: true, completedAt: 1, effort }] }] })
          }
          tx.oncomplete = () => res()
        }
      }
    }
  }), { effort, pain })
  await page.reload()
}

test('programa por etapas: se añade a la rutina sin tocar las pesas, se revisa y al aceptar pasa de etapa en una versión nueva', async ({ page }) => {
  const errors = collectErrors(page)
  await onboard(page)
  await acceptProposal(page)
  const before = await active(page)
  await page.goto('#/rutinas/programas')
  await page.getByRole('link', { name: /Correr 30 minutos seguidos/ }).click()
  await expect(page.getByText(/No constan carreras así de largas/)).toBeVisible()
  await expect(page.getByRole('region', { name: 'Cómo queda tu semana' })).toContainText('Descanso')
  await page.getByRole('button', { name: 'Añadir a mi rutina' }).click()
  await expect(page.getByText('Añadido a tu rutina. Las pesas no cambian')).toBeVisible()
  const added = await active(page)
  expect(weights(added)).toBe(weights(before))
  expect(added.days.flatMap((d) => d.exercises).filter((e) => e.prescription.cardio?.program).length).toBeGreaterThan(0)
  await trainCardio(page, 4)
  await page.goto('#/rutinas/revision')
  await expect(page.getByRole('heading', { name: 'Siguiente etapa' })).toBeVisible()
  await expect(page.getByText('Nada cambia hasta que lo aceptes.')).toBeVisible()
  await page.getByText('En qué se basa').click()
  await expect(page.getByText('Lo que no se sabe:')).toBeVisible()
  expect((await active(page)).id).toBe(added.id)
  await page.getByRole('button', { name: 'Aceptar propuesta' }).click()
  await expect(page.getByText(/Guardado como versión nueva/)).toBeVisible()
  const after = await active(page)
  expect(after.id).not.toBe(added.id)
  expect(new Set(after.days.flatMap((d) => d.exercises).map((e) => e.prescription.cardio?.program?.stage).filter((x) => x !== undefined))).toEqual(new Set([1]))
  expect(weights(after)).toBe(weights(before))
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect.poll(async () => (await active(page)).id).toBe(added.id)
  expect(appErrors(errors)).toEqual([])
})

test('revisión del cardio: sin esfuerzo no sube, con molestias baja, y «mantener» la quita de Hoy', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.goto('#/rutinas/programas/base')
  await page.getByRole('button', { name: '1', exact: true }).click()
  await page.getByRole('button', { name: 'Añadir a mi rutina' }).click()
  await expect(page.getByText(/Las pesas no cambian/)).toBeVisible()
  await page.goto('#/rutinas/revision')
  await expect(page.getByRole('heading', { name: 'Aún es pronto' })).toBeVisible()
  await trainCardio(page, null)
  await expect(page.getByRole('heading', { name: 'Mantener' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Aceptar propuesta' })).toHaveCount(0)
  await trainCardio(page, 4)
  await expect(page.getByRole('heading', { name: 'Siguiente etapa' })).toBeVisible()
  await page.getByRole('button', { name: 'Modificar' }).click()
  await page.getByRole('button', { name: 'Menos' }).click()
  await expect(page.getByText(/deja de seguir las etapas/)).toBeVisible()
  await page.getByRole('button', { name: 'Mantener mi plan' }).click()
  await expect(page.getByText('Sigues con el mismo cardio')).toBeVisible()
  await page.goto('#/hoy')
  await expect(page.getByRole('button', { name: /^Empezar$/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Revisar el cardio' })).toHaveCount(0)
})

test('plantilla larga: la versión corta dice lo que quita y se puede volver a la entera', async ({ page }) => {
  await onboard(page)
  await acceptProposal(page)
  await page.evaluate(() => new Promise<void>((res) => { const r = indexedDB.open('forja'); r.onsuccess = () => { const tx = r.result.transaction('profile', 'readwrite'), s = tx.objectStore('profile'); s.getAll().onsuccess = (e) => { const p = (e.target as IDBRequest).result[0]; s.put({ ...p, minutesPerSession: 45 }) }; tx.oncomplete = () => res() } }))
  await page.goto('#/rutinas/plantillas/hy_pb5')
  await page.reload()
  const box = page.getByRole('region', { name: 'Si no cabe en tu tiempo' })
  await box.getByRole('button', { name: /Versión corta, para 45 min/ }).click()
  await expect(box.getByText(/de \d+ a \d+ min/).first()).toBeVisible()
  await box.getByRole('button', { name: /Volver a la entera/ }).click()
  await expect(box.getByRole('button', { name: /Versión corta, para 45 min/ })).toBeVisible()
})
