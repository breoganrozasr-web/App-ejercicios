import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup, parseBackupText, restoreBackup } from '../../src/data/backup'
import { db, useDatabase } from '../../src/data/db'
import { archiveGym, currentGym, listGyms, saveGym, saveMachine, setCurrentGym } from '../../src/data/places'
import { createRoutine, finishSession, getRoutineBundle, makeSessionExercise, repeatSession, saveProfile, startSessionFromDay } from '../../src/data/repo'
import { getExercise } from '../../src/domain/catalog'
import { effortDone, effortSec, pauseEffort, prepLeft, resumeEffort, startEffort, takeEffort, toggleSessionPause } from '../../src/domain/effort'
import { generateRoutine } from '../../src/domain/engine/generator'
import { BASE_GYM, changeMaterial, contextAt, fitText, moveSession, profileAt, uniqueContext } from '../../src/domain/places'
import { DEFAULT_INCREMENTS, defaultProfile } from '../../src/domain/profile'
import { priorSets, setRecord } from '../../src/domain/records'
import { hasPlannedExtra, repeatDraft, repeatPreview } from '../../src/domain/repeat'
import { restoreTrimmed, rushPlan } from '../../src/domain/rush'
import { completionRatio, doNow, sessionWorkSummary } from '../../src/domain/sessions'
import { endClock, ownPace, pendingMinutes, timeLeft } from '../../src/domain/timeLeft'
import type { Gym, Prescription, Session, SessionExercise, SetEntry } from '../../src/domain/types'

/** Brasa Plus, fase 5 (M01–M07): criterios de aceptación con datos inventados. */
let n = 0
const RX: Prescription = { sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 120, warmupSets: 0 }
const st = (p: Partial<SetEntry> = {}): SetEntry => ({ id: `w${n++}`, kind: 'work', weightKg: null, reps: null, rir: null, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: false, completedAt: null, ...p })
const ok = (kg: number, reps = 10, p: Partial<SetEntry> = {}) => st({ weightKg: kg, reps, completed: true, completedAt: 1000 + n, ...p })
const exo = (id: string, sets: SetEntry[], p: Partial<SessionExercise> = {}): SessionExercise => ({ uid: `u${n++}`, exerciseId: id, nameSnapshot: getExercise(id)!.name, loadTypeSnapshot: getExercise(id)!.loadType, unilateralSnapshot: false, prescription: { ...RX, sets: sets.filter((x) => x.kind === 'work').length }, sets, notes: '', painFlag: false, ...p })
const T0 = Date.parse('2026-12-14T18:00:00')
const ses = (exercises: SessionExercise[], p: Partial<Session> = {}): Session => ({ id: `s${n++}`, status: 'active', routineId: 'r', routineVersionId: 'v', dayId: 'd', title: 'Torso', date: '2026-12-14', startedAt: T0, endedAt: null, pausedAt: null, pausedTotalMs: 0, exercises, notes: '', rampApplied: false, engineVersion: '2.6.1', updatedAt: 1, rest: null, ...p })
const gymB: Gym = { id: 'g2', name: 'Gimnasio B', equipment: ['dumbbell', 'cable', 'bench'], increments: { ...DEFAULT_INCREMENTS, cableKg: 5 }, createdAt: 1, updatedAt: 1 }

beforeEach(() => { useDatabase(`brasa-${Date.now()}-${n++}`) })

async function routine() {
  await saveProfile({ ...defaultProfile(0), days: [0, 2, 4] })
  const r = generateRoutine({ ...defaultProfile(0), days: [0, 2, 4] })
  if (r.status !== 'ok') throw new Error('sin rutina')
  const rt = await createRoutine(r.draft)
  return (await getRoutineBundle(rt.id))!
}

describe('M01 · gimnasios', () => {
  it('quien solo usa uno no nota nada: sin contexto nuevo en ningún ejercicio', async () => {
    const b = await routine()
    const s = await startSessionFromDay(b.routine.id, b.version.days[0].id)
    expect(s.exercises.every((e) => e.equipmentContext === undefined && e.gymId === undefined && e.machineId === undefined)).toBe(true)
    expect(s.gymId).toBe(BASE_GYM)
    expect(await listGyms()).toHaveLength(1)
  })
  it('cambiar de A a B a media sesión: lo hecho se queda en A, lo pendiente pasa a B sin kilos y el original no se toca', () => {
    const s = ses([exo('jalon_pecho', [ok(50), ok(50), st({ weightKg: 50, reps: 9 })]), exo('press_banca_mancuernas', [st({ weightKg: 20 })]), exo('press_banca_barra', [st()])])
    const copy = structuredClone(s)
    const { session, lines } = moveSession(s, gymB, gymB.equipment!)
    expect(s).toEqual(copy) // cancelar deja todo igual
    const [a, b, mancuernas] = session.exercises
    expect([a.equipmentContext, a.sets.map((x) => x.weightKg)]).toEqual([undefined, [50, 50]])
    expect([b.equipmentContext, b.gymId, b.sets.length, b.sets[0].weightKg]).toEqual(['Gimnasio B', 'g2', 1, null])
    // Una mancuerna pesa igual en todas partes: se compara como siempre.
    expect(mancuernas.equipmentContext).toBeUndefined()
    expect(lines.find((l) => l.name === getExercise('press_banca_barra')!.name)?.what).toBe('missing')
  })
  it('archivar no borra el historial, y siempre queda un lugar', async () => {
    const g = await saveGym({ id: 'g2', name: 'Casa', equipment: ['dumbbell'] })
    await setCurrentGym(g.id)
    await db().sessions.put(ses([exo('curl_mancuernas', [ok(10)])], { status: 'completed', gymId: g.id, gymName: g.name }))
    expect(await archiveGym(g.id, true)).toBe(true)
    expect((await currentGym()).id).toBe(BASE_GYM)
    expect((await db().sessions.toArray())[0].gymName).toBe('Casa')
    expect(await archiveGym(BASE_GYM, true)).toBe(false)
  })
  it('el material y los saltos son los del lugar', () => {
    const p = defaultProfile(0)
    expect(profileAt(p, gymB)).toMatchObject({ equipment: gymB.equipment, increments: { cableKg: 5 } })
    expect(profileAt(p, { ...gymB, id: BASE_GYM })).toBe(p)
  })
})

describe('M02 · dos máquinas del mismo tipo', () => {
  it('pasar a una polea sin historial no copia los kilos, y sus récords van aparte', () => {
    const e = exo('jalon_pecho', [st({ weightKg: 60, reps: 10 })], { equipmentContext: 'Polea 1' })
    const [x] = changeMaterial(e, { context: 'Polea 2', machineId: 'm2' })
    expect([x.sets[0].weightKg, x.sets[0].reps, x.equipmentContext]).toEqual([null, 10, 'Polea 2'])
    const past = [ses([exo('jalon_pecho', [ok(60)], { equipmentContext: 'Polea 1' })], { status: 'completed', startedAt: T0 - 1e9 })]
    const now = { id: 'now', startedAt: T0 }
    expect(priorSets(past, 'jalon_pecho', now, 'Polea 2')).toHaveLength(0)
    expect(setRecord(ok(65), 'cable', priorSets(past, 'jalon_pecho', now, 'Polea 1'), String)).not.toBeNull()
    // Lo anotado sin máquina sigue sin clasificar.
    expect(priorSets(past, 'jalon_pecho', now, null)).toHaveLength(0)
  })
  it('ponerle nombre a la que ya usas no parte el ejercicio; cambiar de una a otra, sí', () => {
    const e = exo('jalon_pecho', [ok(60), st()])
    expect(changeMaterial(e, { context: 'Polea 1', machineId: 'm1' })).toHaveLength(1)
    expect(changeMaterial({ ...e, equipmentContext: 'Polea 1' }, { context: 'Polea 2', machineId: 'm2' }).map((x) => x.sets.length)).toEqual([1, 1])
  })
  it('el nombre con el que se compara no cambia al renombrarla y no choca con otra', async () => {
    const m = await saveMachine({ gymId: BASE_GYM, name: 'Polea', exerciseIds: ['jalon_pecho'] })
    const r = await saveMachine({ ...m, name: 'Polea grande' })
    expect([r.name, r.context]).toEqual(['Polea grande', 'Polea'])
    expect(uniqueContext('Polea', 'Casa', ['Polea'])).toBe('Polea · Casa')
    expect(contextAt('jalon_pecho', gymB, r)).toBe('Polea')
  })
  it('la máquina de la última vez vuelve sola en la sesión siguiente', async () => {
    const b = await routine()
    const day = b.version.days[0]
    const ex = day.exercises[0].exerciseId
    const m = await saveMachine({ gymId: BASE_GYM, name: 'La del fondo', exerciseIds: [ex] })
    await saveMachine({ gymId: BASE_GYM, name: 'La de la puerta', exerciseIds: [ex] })
    const s = await startSessionFromDay(b.routine.id, day.id)
    expect(s.exercises[0].machineId).toBeUndefined() // dos y ninguna usada: no se elige en silencio
    s.exercises[0] = { ...s.exercises[0], machineId: m.id, equipmentContext: m.context }
    await finishSession(s, 'completed')
    expect((await startSessionFromDay(b.routine.id, day.id)).exercises[0].equipmentContext).toBe('La del fondo')
  })
})

describe('M03 · ajustes de la máquina', () => {
  it('cada lugar recuerda los suyos y viajan con la foto en la copia', async () => {
    await saveMachine({ id: 'a', gymId: BASE_GYM, name: '', exerciseIds: ['prensa'], seat: '4', back: '2' })
    await saveMachine({ id: 'b', gymId: 'g2', name: '', exerciseIds: ['prensa'], seat: '6' })
    await db().machinePhotos.put({ id: 'a', dataUrl: 'data:image/jpeg;base64,AAAA', thumb: 'data:image/jpeg;base64,BBBB', bytes: 3, width: 1, height: 1, createdAt: 1 })
    expect(fitText(await db().machines.get('a'))).toBe('Asiento 4 · Respaldo 2')
    const file = parseBackupText(JSON.stringify(await exportBackup()))
    useDatabase(`brasa-otra-${n++}`)
    await restoreBackup(file, 'replace')
    expect([(await db().machines.get('a'))?.seat, (await db().machines.get('b'))?.seat, (await db().machinePhotos.get('a'))?.dataUrl]).toEqual(['4', '6', 'data:image/jpeg;base64,AAAA'])
  })
})

describe('M04 · repetir una sesión', () => {
  const source = () => ses([exo('press_banca_barra', [ok(60, 8, { rir: 0 }), ok(60), ok(60)], { notes: 'privada', painFlag: true }), exo('prensa', [ok(100), st(), st()])], { status: 'partial', notes: 'cansado', endedAt: T0 + 3e6, tolerance: { difficulty: 'hard' } })
  it('borrador nuevo: identificadores nuevos, nada hecho, sin RIR, notas, molestia ni tiempos; el original no cambia', () => {
    const s = source()
    const copy = structuredClone(s)
    const d = repeatDraft(s, 'planned', { now: T0 + 9e8, date: '2026-12-26', engineVersion: 'x', keepDay: false })
    const sets = d.exercises.flatMap((e) => e.sets)
    expect(sets).toHaveLength(6)
    expect(sets.some((x) => x.completed || x.completedAt || x.rir !== null || x.weightKg !== null)).toBe(false)
    expect(sets.some((x) => s.exercises.flatMap((e) => e.sets).some((y) => y.id === x.id))).toBe(false)
    expect(d.exercises.some((e) => e.notes || e.painFlag)).toBe(false)
    expect([d.notes, d.tolerance, d.corrections, d.endedAt]).toEqual(['', undefined, undefined, null])
    expect(s).toEqual(copy)
  })
  it('una parcial deja elegir entre lo hecho y lo previsto', () => {
    const s = source()
    expect(hasPlannedExtra(s)).toBe(true)
    expect(repeatPreview(s, 'done').map((l) => l.sets)).toEqual([3, 1])
    expect(repeatPreview(s, 'planned').map((l) => l.sets)).toEqual([3, 3])
    expect(repeatPreview(s, 'done', { ...defaultProfile(0), excludedExercises: ['prensa'] })[1].issue).toBe('excluded')
  })
  it('con otra abierta se vuelve a ella y no se crea nada', async () => {
    const b = await routine()
    const active = await startSessionFromDay(b.routine.id, b.version.days[0].id)
    await db().sessions.put({ ...source(), id: 'vieja' })
    expect((await repeatSession('vieja', 'done')).id).toBe(active.id)
    expect(await db().sessions.count()).toBe(2)
  })
})

describe('M05 · tiempo restante', () => {
  const past = (min: number, ago: number, p: Partial<Session> = {}): Session => {
    const at = T0 - ago * 86400000
    return ses(['prensa', 'jalon_pecho', 'press_banca_barra'].map((id, i) => exo(id, [0, 1, 2].map((k) => ok(50, 10, { completedAt: at + ((i * 3 + k + 1) / 10) * min * 60000 })))), { status: 'completed', startedAt: at, endedAt: at + min * 60000, ...p })
  }
  it('54, 58 y 94 minutos dan 58; una parcial, una apuntada después y dos sesiones no bastan', () => {
    const h = [past(54, 7), past(58, 14), past(94, 21), past(20, 3, { status: 'partial' }), past(30, 2, { backdated: true })]
    expect(ownPace(h, { id: 'x', routineId: 'r', dayId: 'd' }, 9)).toMatchObject({ minutes: 58, n: 3 })
    expect(ownPace(h.slice(0, 2), { id: 'x', routineId: 'r', dayId: 'd' }, 9)).toBeNull()
  })
  it('ampliar 30 s el descanso suma 30 s una sola vez; en pausa se congela y no hay hora de salida', () => {
    const s = ses([exo('prensa', [ok(100), st(), st()])], { rest: { startedAt: T0, durationSec: 120, setId: null } })
    const at = T0 + 30_000
    const a = timeLeft(s, at, null)!
    const b = timeLeft({ ...s, rest: { ...s.rest!, durationSec: 150 } }, at, null)!
    expect(b.minutes - a.minutes).toBeCloseTo(0.5, 5)
    const paused = { ...s, pausedAt: at }
    expect(timeLeft(paused, at + 600_000, null)).toMatchObject({ minutes: a.minutes, end: null })
    expect(a.basis).toBe('model')
    expect(a.low).toBeLessThan(a.high)
  })
  it('solo cuenta lo que falta, y al terminar no queda nada', () => {
    const e = exo('prensa', [ok(1), st(), st()])
    expect(pendingMinutes({ exercises: [e, exo('jalon_pecho', [st(), st(), st()])] })).toBeGreaterThan(pendingMinutes({ exercises: [e] }))
    expect(timeLeft(ses([exo('prensa', [ok(1)])]), T0, null)).toBeNull()
    expect(endClock(Date.parse('2026-12-14T19:41:00'))).toBe('19:40')
  })
})

describe('M06 · tengo prisa', () => {
  const day = () => ses([
    exo('press_banca_barra', [ok(60), st({ weightKg: 60 }), st()], { prescription: { ...RX, reference: true } }), exo('remo_polea_baja', [st(), st(), st()]), exo('press_hombro_maquina', [st(), st(), st()]),
    exo('elevaciones_laterales', [st(), st(), st()]), exo('curl_mancuernas', [st(), st(), st()]), exo('extension_triceps_polea', [st(), st(), st()]),
  ].filter((e) => getExercise(e.exerciseId)))
  it('protege lo elegido y lo hecho, no toca el original y lo quitado no cuenta como hecho', () => {
    const s = day()
    const copy = structuredClone(s)
    const bench = s.exercises[0]
    const p = rushPlan(s, 25, [bench.uid])
    expect(s).toEqual(copy) // cancelar
    expect(p.after).toBeLessThanOrEqual(25.01)
    expect(p.fits).toBe(true)
    expect(p.session.exercises[0]).toEqual(bench)
    const off = p.lines.reduce((a, l) => a + l.off, 0)
    expect(sessionWorkSummary(p.session).planned + off).toBe(sessionWorkSummary(s).planned)
    const all = { ...p.session, exercises: p.session.exercises.map((e) => ({ ...e, sets: e.sets.map((x) => ({ ...x, completed: true })) })) }
    expect(completionRatio(all)).toBeLessThan(1)
    // Los accesorios caen antes que los básicos.
    expect(p.lines.some((l) => l.uid === s.exercises[1].uid && l.whole)).toBe(false)
  })
  it('recuperar lo quitado no pierde lo anotado después', () => {
    const s = day()
    const p = rushPlan(s, 25)
    const later = { ...p.session, exercises: p.session.exercises.map((e, i) => (i ? e : { ...e, notes: 'después', sets: e.sets.map((x) => ({ ...x, completed: true })) })) }
    const back = restoreTrimmed(later)
    expect(back.exercises.map((e) => e.uid)).toEqual(s.exercises.map((e) => e.uid))
    expect(back.exercises.flatMap((e) => e.sets).length).toBe(s.exercises.flatMap((e) => e.sets).length)
    expect(back.exercises[0].notes).toBe('después')
    expect(back.trimmed).toBeNull()
  })
  it('un límite imposible se avisa, sin quitar lo protegido', () => {
    const s = day()
    const p = rushPlan(s, 1, [s.exercises[0].uid])
    expect(p.fits).toBe(false)
    expect(p.session.exercises[0]).toEqual(s.exercises[0])
    expect(p.lost.length).toBeGreaterThan(0)
  })
  it('una superserie se recorta por parejas', () => {
    const s = ses([exo('press_banca_barra', [st(), st(), st()]), exo('curl_mancuernas', [st(), st(), st()], { superset: 'a' }), exo('extension_triceps_polea', [st(), st(), st()], { superset: 'a' })])
    const p = rushPlan(s, 14)
    const [, a, b] = p.session.exercises
    expect(a?.sets.length).toBe(b?.sets.length)
  })
})

describe('M07 · cronómetro del ejercicio', () => {
  it('15 s, pausa de 10 y otros 20: quedan 35 como borrador, sin marcar ni descansar', () => {
    const e = exo('plancha_frontal', [st()])
    let t = startEffort(e.uid, e.sets[0].id, 40, 0, T0)
    t = pauseEffort(t, T0 + 15_000)
    expect(effortSec(t, T0 + 25_000)).toBe(15)
    t = resumeEffort(t, T0 + 25_000)
    const again = JSON.parse(JSON.stringify(t)) // recargar
    expect([effortSec(again, T0 + 45_000), effortDone(again, T0 + 45_000)]).toEqual([35, false])
    const s = takeEffort(ses([e], { effort: again }), T0 + 45_000)
    expect([s.exercises[0].sets[0].durationSec, s.exercises[0].sets[0].completed, s.rest, s.effort]).toEqual([35, false, null, null])
  })
  it('la preparación no suma, y pausar el entrenamiento lo para y lo sigue', () => {
    const t = startEffort('u', 's', null, 5, T0)
    expect([prepLeft(t, T0 + 2000), effortSec(t, T0 + 2000), effortSec(t, T0 + 9000)]).toEqual([3, 0, 4])
    const s = toggleSessionPause(ses([], { effort: t }), T0 + 9000)
    expect(effortSec(s.effort!, T0 + 60_000)).toBe(4)
    const r = toggleSessionPause(s, T0 + 60_000)
    expect([effortSec(r.effort!, T0 + 61_000), r.pausedTotalMs]).toEqual([5, 51_000])
    const own = toggleSessionPause(toggleSessionPause(ses([], { effort: pauseEffort(t, T0 + 6000) }), T0 + 7000), T0 + 8000)
    expect(own.effort!.runningSince).toBeNull() // la que paró la persona sigue parada
  })
})

it('Recuperar un ejercicio aplazado lo pone delante de lo pendiente, con sus series', () => {
  const l = [exo('prensa', [ok(1)]), exo('jalon_pecho', [st()]), exo('curl_mancuernas', [st()]), exo('press_banca_barra', [ok(60), st()], { movedLater: true })]
  const r = doNow(l, l[3].uid)
  expect(r.map((e) => e.exerciseId)).toEqual(['prensa', 'press_banca_barra', 'jalon_pecho', 'curl_mancuernas'])
  expect([r[1].sets, r[1].movedLater]).toEqual([l[3].sets, undefined])
  expect(makeSessionExercise('prensa', RX).sets).toHaveLength(3)
})
