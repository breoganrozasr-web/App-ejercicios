import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup, mergeMeta, parseBackupText, restoreBackup } from '../../src/data/backup'
import { TABLES, db, useDatabase } from '../../src/data/db'
import { createRoutine, getRoutineBundle, saveSession, startSessionFromDay } from '../../src/data/repo'
import { generateRoutine } from '../../src/domain/engine/generator'
import { defaultProfile } from '../../src/domain/profile'

let n = 0
const fresh = () => useDatabase(`c121-${Date.now()}-${n++}`)
beforeEach(fresh)

/** Una base con algo en todas las tablas y en todo lo guardado en meta desde la 1.15. Todo inventado. */
async function fill() {
  const p = { ...defaultProfile(0), level: 'intermediate' as const, days: [0, 2, 4], modality: 'hybrid' as const, sport: { focus: 'balanced' as const, activities: ['bici'] }, priorityRegions: ['back' as const], excludedExercises: ['sentadilla_barra'] }
  await db().profile.put(p)
  const g = generateRoutine(p)
  if (g.status !== 'ok') throw new Error(g.status)
  const r = await createRoutine(g.draft)
  const v = (await getRoutineBundle(r.id))!.version
  const s = await startSessionFromDay(r.id, v.days[0].id)
  Object.assign(s.exercises[0].sets.find((x) => x.kind === 'work')!, { completed: true, completedAt: 1, weightKg: 52.5, reps: 9, rir: 0 })
  Object.assign(s.exercises[0], { form: 'better', gymId: 'g2', machineId: 'm1', equipmentContext: 'Prensa A', painFlag: true, painAt: 5 })
  Object.assign(s, { gymId: 'g2', gymName: 'Otro', readiness: { sleep: 3, energy: 4, soreness: 2, at: 1, quick: 'good', motivation: 4, lastHard: 'ok' } })
  s.exercises.push({ ...structuredClone(s.exercises[0]), uid: 'cardio', exerciseId: 'bici', nameSnapshot: 'Bici', loadTypeSnapshot: 'time', sets: [{ ...structuredClone(s.exercises[0].sets[0]), id: 'cs', completed: true, durationSec: 1200, distanceM: 8000, effort: 6, cardio: { watts: 140, hrAvg: 150, intervals: { plan: { warmupSec: 300, workSec: 60, recoverSec: 60, reps: 4, blocks: 1, blockRestSec: 0, cooldownSec: 300 }, done: 4, partial: false, workSec: 240, meters: [400, null, 410, 400] } } } as never] })
  await saveSession(s)
  const D = db()
  await D.gyms.put({ id: 'g2', name: 'Otro', equipment: ['barbell'], createdAt: 1, updatedAt: 1 } as never)
  await D.machines.put({ id: 'm1', gymId: 'g2', name: 'Prensa A', exerciseIds: ['prensa_pierna'], seat: '4', incrementKg: 5, createdAt: 1, updatedAt: 1 } as never)
  await D.machinePhotos.put({ id: 'm1', dataUrl: 'data:image/jpeg;base64,AAAA', thumb: 'data:image/jpeg;base64,BBBB', bytes: 3, createdAt: 1 } as never)
  await D.photos.put({ id: 'f1', date: '2026-12-01', pose: 'front', dataUrl: 'data:image/jpeg;base64,AAAA', thumb: 'data:image/jpeg;base64,BBBB', bytes: 3, createdAt: 1 } as never)
  await D.goals.put({ id: 'o1', kind: 'race', exerciseId: 'carrera_exterior', meters: 5000, sec: 1500, from: '2026-12-01', status: 'active', createdAt: 1, updatedAt: 1 })
  await D.bodyweight.put({ id: 'b1', date: '2026-12-01', kg: 74.5 })
  await D.measurements.put({ id: 'd1', date: '2026-12-01', site: 'test_ankle', cm: 9.5 } as never)
  await D.overrides.put({ id: 'v1', routineId: r.id, fromDate: '2026-12-28', toDate: '2026-12-29', dayId: v.days[0].id })
  await D.exerciseSettings.put({ exerciseId: 'press_banca_barra', restSec: 200, note: 'Agarre' })
  await D.customExercises.put({ id: 'propio_1', name: 'Mío', synonyms: [], primary: ['chest'], secondary: [], stabilizers: [], equipment: [], pattern: 'push_h', category: 'isolation', loadType: 'machine', unilateral: false, minLevel: 'beginner', custom: true, instructions: [], mistakes: [], demoStatus: 'pendiente' } as never)
  await D.userMedia.put({ id: 'u1', exerciseId: 'propio_1', kind: 'youtube', value: 'https://youtu.be/abcdefghijk', createdAt: 1 } as never)
  await D.meta.bulkPut([
    { key: 'prefs', value: { accent: 'oro', oled: true, celebrate: true, tips: false, timeLeft: true, milestones: false, home: ['goal', 'km'] } },
    { key: 'personal', value: { on: false, from: 123 } },
    { key: 'exercisePrefs', value: { prensa_pierna: { comfortable: true }, fondos_paralelas: { avoid: { why: 'pain', since: '2026-12-01', until: null } } } },
    { key: 'indicators', value: [{ kind: 'weight' }, { kind: 'race', meters: 5000 }] },
    { key: 'bodyGoals', value: [{ id: 'g', site: 'weight', target: 72, from: '2026-12-01', start: null, status: 'active', doneAt: null, createdAt: 1, updatedAt: 1 }] },
    { key: 'weekExtras', value: [{ id: 'x', routineId: r.id, date: '2026-12-30', kind: 'cardio', title: 'Bici', items: [{ exerciseId: 'bici', prescription: v.days[0].exercises[0].prescription }] }] },
    { key: 'favoriteExercises', value: ['dominadas'] },
    { key: 'plates', value: [20, 10, 5] },
    { key: 'program', value: { progressionSince: '2026-11-01', cardioReview: { decision: 'later', on: '2026-12-20', versionId: v.id, until: '2027-01-01' }, weekReviewSeen: '2026-12-21' } },
  ])
}
const LOCAL = new Set(['persistRequested', 'lastBackupAt', 'sessionsSinceBackup', 'backupSnoozeUntil', 'installHintDismissed', 'lastBackupInfo'])
async function dump() {
  const out: Record<string, unknown[]> = {}
  for (const t of TABLES) if (t !== 'changelog') out[t] = (await db().table(t).toArray()).filter((x: { key?: string }) => !(t === 'meta' && LOCAL.has(x.key ?? '')))
  return out
}

describe('Todo lo que se guarda va y vuelve', () => {
  it('con una sesión abierta y algo en cada tabla: exportar, móvil limpio y restaurar deja lo mismo', async () => {
    await fill()
    const before = await dump()
    for (const t of Object.keys(before)) expect(before[t].length, `la prueba no cubre la tabla ${t}`).toBeGreaterThan(0)
    const text = JSON.stringify(await exportBackup({ includePhotos: true }))
    fresh()
    await restoreBackup(parseBackupText(text), 'replace')
    expect(await dump()).toEqual(before)
  })
  it('fusionar dos veces la misma copia no cambia nada ni duplica', async () => {
    await fill()
    const text = JSON.stringify(await exportBackup({ includePhotos: true })), before = await dump()
    for (let i = 0; i < 2; i++) await restoreBackup(parseBackupText(text), 'merge')
    expect(await dump()).toEqual(before)
  })
  it('fusionar suma las listas de los dos móviles y manda lo de aquí', async () => {
    await fill()
    const text = JSON.stringify(await exportBackup())
    fresh()
    await db().meta.bulkPut([
      { key: 'favoriteExercises', value: ['prensa_pierna'] },
      { key: 'exercisePrefs', value: { prensa_pierna: { other: true } } },
      { key: 'indicators', value: [{ kind: 'week_km' }] },
      { key: 'bodyGoals', value: [{ id: 'g', site: 'weight', target: 70, from: '2026-12-01', start: null, status: 'active', doneAt: null, createdAt: 1, updatedAt: 9 }, { id: 'h', site: 'waist', target: 80, from: '2026-12-01', start: null, status: 'active', doneAt: null, createdAt: 1, updatedAt: 1 }] },
      { key: 'personal', value: { on: true, from: null } },
    ])
    await restoreBackup(parseBackupText(text), 'merge')
    const m = async (k: string) => (await db().meta.get(k))!.value
    expect(await m('favoriteExercises')).toEqual(['prensa_pierna', 'dominadas'])
    expect(await m('exercisePrefs')).toEqual({ prensa_pierna: { other: true }, fondos_paralelas: { avoid: { why: 'pain', since: '2026-12-01', until: null } } })
    expect(await m('indicators')).toEqual([{ kind: 'week_km' }, { kind: 'weight' }, { kind: 'race', meters: 5000 }])
    expect(((await m('bodyGoals')) as { id: string; target: number }[]).map((x) => [x.id, x.target])).toEqual([['g', 70], ['h', 80]])
    expect(await m('personal')).toEqual({ on: true, from: null })
    expect(((await m('weekExtras')) as unknown[]).length).toBe(1)
  })
  it('lo desconocido no se toca', () => {
    expect(mergeMeta('prefs', { accent: 'oro' }, { accent: 'acero' })).toBeUndefined()
    expect(mergeMeta('favoriteExercises', ['a'], ['a'])).toBeUndefined()
  })
})
