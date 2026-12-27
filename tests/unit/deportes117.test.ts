import { beforeEach, describe, expect, it } from 'vitest'
import { BACKUP_FORMAT_VERSION, exportBackup, parseBackupText, restoreBackup, sessionsToCsv } from '../../src/data/backup'
import { db, useDatabase } from '../../src/data/db'
import { createRoutine, finishSession, getProfile, makeSessionExercise, saveProfile, startFreeSession, startSessionFromDay } from '../../src/data/repo'
import { addTime, cardioDone, cardioPrescription, cardioText, cleanPlan, intensityOf, kmh, longJump, paceText, pauseRun, planSec, resumeRun, runResult, secPerKm, skipStep, startRun, stepsOf, takeRun, viewRun, workCount, hrText, zonesOk } from '../../src/domain/cardio'
import { EXERCISES } from '../../src/domain/catalog/exercises'
import { getExercise } from '../../src/domain/catalog'
import { LADDERS } from '../../src/domain/content/ladders'
import { dayDuration } from '../../src/domain/engine/analysis'
import { toggleSessionPause } from '../../src/domain/effort'
import { goalView, refreshGoals } from '../../src/domain/goals'
import { addToWeek, generateHybrid } from '../../src/domain/hybrid'
import { MOBILITY_MINUTES, ZONES, mobilityPlan } from '../../src/domain/mobility'
import { CAPACITIES, bodyweightAt, performance, relativeOf } from '../../src/domain/performance'
import { defaultProfile } from '../../src/domain/profile'
import { readinessLevel } from '../../src/domain/readiness'
import { buildImport, parseRoutineFile, reviewRoutine, exportRoutine } from '../../src/domain/routineShare'
import { isValidSession } from '../../src/domain/sessions'
import { lastActivity } from '../../src/domain/stale'
import type { IntervalPlan, PersonalGoal, Profile, Session, SetEntry } from '../../src/domain/types'

let n = 0
beforeEach(() => { useDatabase(`d117-${Date.now()}-${n++}`) })
const PLAN: IntervalPlan = { warmupSec: 600, workSec: 60, recoverSec: 120, reps: 6, blocks: 1, blockRestSec: 0, cooldownSec: 300 }
const set = (p: Partial<SetEntry>): SetEntry => ({ id: `x${n++}`, kind: 'work', weightKg: null, reps: null, rir: null, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: true, completedAt: 1, ...p })
const ses = (date: string, id: string, sets: Partial<SetEntry>[], p: Partial<Session> = {}): Session => ({
  id: `s${n++}`, status: 'completed', routineId: null, routineVersionId: null, dayId: null, title: 'X', date, startedAt: Date.parse(`${date}T18:00:00`), endedAt: Date.parse(`${date}T19:00:00`), pausedAt: null, pausedTotalMs: 0,
  exercises: [{ uid: `u${n++}`, exerciseId: id, nameSnapshot: id, loadTypeSnapshot: getExercise(id)!.loadType, unilateralSnapshot: false, prescription: null, sets: sets.map(set), notes: '', painFlag: false }], notes: '', rampApplied: false, engineVersion: '2.6.1', updatedAt: 1, rest: null, ...p,
})
const goal = (p: Partial<PersonalGoal>): PersonalGoal => ({ id: `g${n++}`, kind: 'distance', from: '2026-01-01', status: 'active', createdAt: 0, updatedAt: 0, ...p })

describe('Ritmo y distancia', () => {
  it('5 km en 25 minutos son 5:00 min/km y 12 km/h; sin un dato no hay ritmo', () => {
    expect(secPerKm(1500, 5000)).toBe(300)
    expect(paceText(1500, 5000)).toBe('5:00 min/km')
    expect(kmh(1500, 5000)).toBe(12)
    expect(paceText(null, 5000)).toBeNull()
    expect(paceText(1500, null)).toBeNull()
    expect(paceText(0, 0)).toBeNull()
    // Nunca «4:60».
    expect(paceText(1799, 6000)).toBe('5:00 min/km')
    expect(paceText(480, 2000, '/500 m')).toBe('2:00 /500 m')
    expect(paceText(1200, 1000, '/100 m')).toBe('2:00 /100 m')
    expect(paceText(3600, 25500, 'km/h')).toBe('25,5 km/h')
  })
  it('el resumen solo dice lo escrito: ni calorías ni pulso inventados', () => {
    const s = set({ durationSec: 1500, distanceM: 5000, effort: 4 })
    expect(cardioText(s, 'carrera_exterior')).toBe('5 km · 25 min · 5:00 min/km · esfuerzo 4')
    expect(cardioText(set({ durationSec: 1200 }), 'eliptica')).toBe('20 min')
    expect(cardioText(set({ durationSec: 1200 }), 'eliptica')).not.toMatch(/kcal|ppm|km/)
  })
  it('esfuerzo de 1 a 10 en cinco categorías', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(intensityOf)).toEqual(['recovery', 'recovery', 'easy', 'easy', 'moderate', 'moderate', 'hard', 'hard', 'very_hard', 'very_hard'])
    expect(intensityOf(null)).toBeNull()
    expect(intensityOf(0)).toBeNull()
  })
  it('avisa de una carrera mucho más larga que la mayor del último mes, y solo entonces', () => {
    const done = cardioDone([ses('2026-12-01', 'carrera_exterior', [{ durationSec: 1500, distanceM: 5000 }]), ses('2026-10-01', 'carrera_exterior', [{ durationSec: 6000, distanceM: 20000 }]), ses('2026-12-10', 'bici_exterior', [{ durationSec: 6000, distanceM: 40000 }])])
    expect(longJump(done, '2026-12-20', 8000, null)).toEqual({ pct: 60, best: '5 km' })
    expect(longJump(done, '2026-12-20', 5400, null)).toBeNull()
    expect(longJump([], '2026-12-20', 8000, null)).toBeNull()
  })
})

describe('Intervalos', () => {
  it('los tramos: no se recupera tras el último de cada bloque y hay pausa entre bloques', () => {
    expect(stepsOf(PLAN).map((s) => s.kind)).toEqual(['warmup', ...Array.from({ length: 6 }, (_, i) => (i < 5 ? ['work', 'recover'] : ['work'])).flat(), 'cooldown'])
    expect(planSec(PLAN)).toBe(600 + 6 * 60 + 5 * 120 + 300)
    const two = { ...PLAN, reps: 2, blocks: 2, blockRestSec: 180 }
    expect(stepsOf(two).map((s) => s.kind)).toEqual(['warmup', 'work', 'recover', 'work', 'block_rest', 'work', 'recover', 'work', 'cooldown'])
    expect(workCount(two)).toBe(4)
    expect(cleanPlan({ warmupSec: -4, workSec: 0, recoverSec: 99999, reps: 900, blocks: 0, blockRestSec: NaN, cooldownSec: 10 })).toEqual({ warmupSec: 0, workSec: 5, recoverSec: 3600, reps: 40, blocks: 1, blockRestSec: 0, cooldownSec: 10 })
  })
  it('sigue por la hora aunque el móvil haya estado bloqueado o se recargue; las pausas no cuentan', () => {
    const r = JSON.parse(JSON.stringify(startRun('e', 's', PLAN, 0)))
    expect(viewRun(r, 0)).toMatchObject({ index: 0, left: 600, workDone: 0 })
    expect(viewRun(r, 610_000)).toMatchObject({ step: { kind: 'work', n: 1 }, left: 50 })
    const paused = pauseRun(r, 610_000)
    expect(viewRun(paused, 9_999_000).left).toBe(50)
    const back = resumeRun(paused, 910_000)
    expect(viewRun(back, 910_000).left).toBe(50)
    // Vuelve a los 40 minutos: ha terminado, y lo de después no se apunta.
    const late = viewRun(r, 7_200_000)
    expect(late).toMatchObject({ done: true, workDone: 6, activeSec: planSec(PLAN) })
  })
  it('saltar no cuenta como hecho, añadir alarga solo ese tramo y terminar antes guarda lo que hay', () => {
    let r = startRun('e', 's', PLAN, 0)
    r = skipStep(r, 100_000) // fuera el resto del calentamiento
    expect(viewRun(r, 100_000).step?.kind).toBe('work')
    r = addTime(r, 30, 100_000)
    expect(viewRun(r, 100_000).left).toBe(90)
    expect(viewRun(r, 191_000).step?.kind).toBe('recover')
    r = skipStep(r, 191_000)
    r = skipStep(r, 195_000) // el segundo, saltado
    const out = runResult(r, 200_000)
    expect(out.intervals).toMatchObject({ done: 1, partial: true, workSec: 90 })
    expect(out.durationSec).toBe(200)
  })
  it('pasa a la serie sin borrar lo escrito, y pausar el entrenamiento también lo para', () => {
    const s: Session = { ...ses('2026-12-20', 'carrera_exterior', [{ completed: false, completedAt: null, distanceM: 4000, cardio: { notes: 'parque' } }]), status: 'active' }
    const e = s.exercises[0]
    const on = { ...s, intervalRun: startRun(e.uid, e.sets[0].id, PLAN, 0) }
    const held = toggleSessionPause(on, 60_000)
    expect(held.intervalRun?.pausedAt).toBe(60_000)
    const again = toggleSessionPause(held, 120_000)
    expect(again.intervalRun).toMatchObject({ pausedAt: null, pausedMs: 60_000 })
    const x = takeRun(again, 120_000 + planSec(PLAN) * 1000, true).exercises[0].sets[0]
    expect(x).toMatchObject({ completed: true, distanceM: 4000, durationSec: planSec(PLAN), cardio: { notes: 'parque', intervals: { done: 6, partial: false } } })
    // Con intervalos en marcha no se pregunta «¿Sigues entrenando?».
    const far = { ...on, startedAt: 0, intervalRun: { ...on.intervalRun, startedAt: Date.now() - 600_000 } }
    expect(lastActivity(far)).toBeGreaterThan(Date.now() - 5000)
  })
  it('terminar el entrenamiento con los intervalos en marcha guarda lo hecho', async () => {
    const s = await startFreeSession()
    const e = makeSessionExercise('carrera_exterior', cardioPrescription('intervals', [0, 0], PLAN))
    const now = Date.now()
    const done = await finishSession({ ...s, exercises: [e], intervalRun: startRun(e.uid, e.sets[0].id, PLAN, now - 700_000) }, 'partial')
    expect(done.intervalRun).toBeUndefined()
    expect(done.exercises[0].sets[0]).toMatchObject({ completed: true, cardio: { intervals: { done: 1, partial: true } } })
  })
})

describe('Objetivos nuevos', () => {
  const run = (date: string, km: number, min: number) => ses(date, 'carrera_exterior', [{ distanceM: km * 1000, durationSec: min * 60 }])
  it('5 km sin parar y 5 km en menos de 25 minutos', () => {
    const list = [run('2026-12-01', 4, 22), run('2026-12-05', 5.1, 26), run('2026-12-12', 5, 24.9)]
    expect(goalView(goal({ exerciseId: 'carrera_exterior', meters: 5000 }), list, '2026-12-20').met?.date).toBe('2026-12-05')
    const race = goal({ kind: 'race', exerciseId: 'carrera_exterior', meters: 5000, sec: 1500 })
    expect(goalView(race, list, '2026-12-20').met?.date).toBe('2026-12-12')
    // El ritmo de una salida más larga no demuestra la marca: 6 km a 4:55 son más de 25 minutos.
    expect(goalView(race, [run('2026-12-12', 6, 29.5)], '2026-12-20').met).toBeNull()
    expect(refreshGoals([race], list, '2026-12-20')[0]).toMatchObject({ status: 'done', doneAt: '2026-12-12' })
  })
  it('fuerza relativa: necesita el peso de esos días, y si falta no se inventa', () => {
    const list = [ses('2026-12-10', 'dominadas', [{ reps: 3, addedKg: 19 }]), ses('2026-12-11', 'sentadilla_barra', [{ reps: 1, weightKg: 114 }])]
    const w = [{ id: 'a', date: '2026-12-01', kg: 76 }]
    expect(relativeOf('dominadas', { weightKg: null, addedKg: 19, assistKg: null, reps: 3 }, 76)).toBe(1.25)
    expect(relativeOf('dominadas', { weightKg: null, addedKg: null, assistKg: 38, reps: 3 }, 76)).toBe(0.5)
    expect(relativeOf('press_pecho_maquina', { weightKg: 60, addedKg: null, assistKg: null, reps: 3 }, 76)).toBeNull()
    const g = goal({ kind: 'relative', exerciseId: 'sentadilla_barra', ratio: 1.5, reps: 1 })
    expect(goalView(g, list, '2026-12-20', w).met?.date).toBe('2026-12-11')
    expect(goalView(g, list, '2026-12-20').now).toBeNull()
    expect(bodyweightAt(w, '2026-06-01')).toBeNull()
  })
  it('salto horizontal en centímetros', () => {
    expect(goalView(goal({ kind: 'jump', exerciseId: 'salto_horizontal', cm: 200 }), [ses('2026-12-10', 'salto_horizontal', [{ reps: 1, power: { distanceM: 2.05 } }])], '2026-12-20')).toMatchObject({ now: '205 cm', met: { date: '2026-12-10' } })
  })
})

describe('Rendimiento', () => {
  it('sin datos, las seis dicen que no hay; con datos, solo las suyas, y no existe una nota global', () => {
    const none = performance([], [], [], '2026-12-20')
    expect(none.map((c) => c.id)).toEqual(CAPACITIES)
    expect(none.every((c) => !c.lines.length && c.empty)).toBe(true)
    const some = performance([ses('2026-12-10', 'carrera_exterior', [{ durationSec: 1500, distanceM: 5000 }])], [], [], '2026-12-20')
    expect(some.filter((c) => c.lines.length).map((c) => c.id)).toEqual(['endurance'])
    expect(JSON.stringify(some)).not.toMatch(/%|puntuación|nivel/i)
    // Los datos de ejemplo no cuentan.
    expect(performance([ses('2026-12-10', 'sentadilla_barra', [{ weightKg: 100, reps: 5 }], { isDemo: true })], [], [], '2026-12-20').every((c) => !c.lines.length)).toBe(true)
  })
  it('compara ocho semanas con las ocho anteriores', () => {
    const c = performance([ses('2026-09-20', 'press_banca_barra', [{ weightKg: 60, reps: 6 }]), ses('2026-12-10', 'press_banca_barra', [{ weightKg: 70, reps: 5 }])], [], [], '2026-12-20')[0]
    expect(c.lines[0]).toMatchObject({ value: '70 kg × 5', before: '60 kg × 6', trend: 'up' })
  })
})

describe('Rutinas, movilidad y catálogo', () => {
  it('sumar cardio o movilidad a una rutina no toca lo demás', () => {
    const v = { days: [{ id: 'd1', name: 'A', focus: 'full' as const, exercises: [{ uid: 'q', exerciseId: 'prensa', prescription: { sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 120, warmupSets: 1 } }] }], schedule: [{ weekday: 0, dayId: 'd1' }] }
    const pick = { title: 'Carrera suave', items: [{ exerciseId: 'carrera_exterior', prescription: cardioPrescription('easy', [25, 30]) }] }
    const a = addToWeek(v, pick, { weekday: 2 })
    expect(a.days.map((d) => d.name)).toEqual(['A', 'Carrera suave'])
    expect(a.days[0]).toBe(v.days[0])
    const b = addToWeek(addToWeek(v, pick, { dayId: 'd1' }), pick, { dayId: 'd1' })
    expect(b.days[0].exercises).toHaveLength(3)
    expect(new Set(b.days[0].exercises.map((e) => e.uid)).size).toBe(3)
    expect(v.days[0].exercises).toHaveLength(1)
  })
  it('movilidad de 5, 10 y 15 minutos que cabe en su tiempo, para las seis zonas', () => {
    for (const z of ZONES) for (const m of MOBILITY_MINUTES) {
      const l = mobilityPlan(z.id, m)
      expect(l.length, `${z.id} ${m}`).toBeGreaterThan(0)
      const sec = l.reduce((a, x) => a + x.prescription.sets * (40 * (getExercise(x.id)!.unilateral ? 2 : 1) + 10), 0)
      expect(sec, `${z.id} ${m}`).toBeLessThanOrEqual(m * 60)
      expect(sec, `${z.id} ${m}`).toBeGreaterThan(m * 60 * 0.55)
    }
    expect(mobilityPlan('wrist', 5, () => false)).toEqual([])
  })
  it('los caminos de calistenia usan fichas que existen, y los textos no prometen plazos ni evitar lesiones', () => {
    for (const l of LADDERS) for (const s of l.steps) expect(getExercise(s.id), s.id).toBeTruthy()
    for (const e of EXERCISES.filter((x) => ['cardio', 'power', 'mobility'].includes(x.pattern))) expect(JSON.stringify(e), e.id).not.toMatch(/previene|evita lesiones|garantiza|quema grasa/i)
  })
  it('una sesión de cardio dura lo previsto', () => {
    const d = dayDuration({ id: 'c', name: 'C', focus: 'custom', exercises: [{ uid: 'a', exerciseId: 'carrera_exterior', prescription: cardioPrescription('easy', [30, 40]) }] })
    expect(d.minutes).toBeGreaterThanOrEqual(35)
    expect(d.minutes).toBeLessThanOrEqual(40)
  })
  it('cansancio y molestias son opcionales y solo bajan el tono del día', () => {
    const r = { sleep: 4, energy: 4, soreness: 2, at: 0 }
    expect(readinessLevel(r)).toBe('ok')
    expect(readinessLevel({ ...r, sleepHours: 5 })).toBe('ok')
    expect(readinessLevel({ ...r, fatigue: 4 })).toBe('low')
    expect(readinessLevel({ ...r, discomfort: true })).toBe('low')
  })
  it('un día de cardio planificado no acorta el aprendizaje; uno con pesas, sí cuenta', () => {
    const c = ses('2026-12-10', 'carrera_exterior', [{ durationSec: 1500 }])
    c.exercises[0].prescription = cardioPrescription('easy', [25, 30])
    expect(isValidSession(c)).toBe(false)
    expect(isValidSession(ses('2026-12-10', 'prensa', [{ weightKg: 50, reps: 10 }]))).toBe(true)
    // Una sesión antigua solo de cinta sigue valiendo lo que valía.
    expect(isValidSession(ses('2025-12-10', 'cinta', [{ durationSec: 1500 }]))).toBe(true)
  })
})

describe('Datos: copias, compartir y perfiles', () => {
  const hybrid = async (): Promise<Profile> => {
    const p: Profile = { ...defaultProfile(0), level: 'intermediate', experience: 'intermediate', continuity: 'regular', days: [0, 1, 3, 5], modality: 'hybrid', sport: { focus: 'balanced', cardioLevel: 'intermediate', cardioSince: 'now', activities: ['carrera_exterior'] } }
    await saveProfile(p)
    return p
  }
  it('ida y vuelta de un plan combinado con sus series; formato 6; una dosis dañada se rechaza entera', async () => {
    const g = generateHybrid(await hybrid())
    if (g.status !== 'ok') throw new Error(g.message)
    const r = await createRoutine(g.plan.draft)
    const cardioDay = g.plan.draft.days.find((d) => d.exercises[0].prescription.cardio)!
    const s = await startSessionFromDay(r.id, cardioDay.id)
    const e = s.exercises[0]
    await finishSession({ ...s, exercises: [{ ...e, sets: e.sets.map((x) => ({ ...x, completed: true, completedAt: Date.now(), durationSec: 1500, distanceM: 5000, effort: 7, cardio: { hrAvg: 150, intervals: { plan: PLAN, done: 5, partial: true, workSec: 300 } } })) }] }, 'completed')
    const file = await exportBackup()
    expect(BACKUP_FORMAT_VERSION).toBe(6)
    const text = JSON.stringify(file)
    useDatabase(`d117r-${Date.now()}-${n++}`)
    await restoreBackup(parseBackupText(text), 'replace')
    expect((await getProfile())?.sport).toEqual({ focus: 'balanced', cardioLevel: 'intermediate', cardioSince: 'now', activities: ['carrera_exterior'] })
    expect((await db().sessions.toArray())[0].exercises[0].sets[0].cardio?.intervals?.done).toBe(5)
    expect((await db().routineVersions.toArray())[0].plan?.hybrid?.version).toBe('h1.0')
    expect(() => parseBackupText(text.replace('"kind":"intervals","intensity"', '"kind":"cohete","intensity"'))).toThrow()
    expect(() => parseBackupText(text.replace('"reps":6,"blocks":1', '"reps":"seis","blocks":1'))).toThrow()
    const csv = sessionsToCsv(await db().sessions.toArray()).split('\r\n')
    expect(csv[0]).toMatch(/;esfuerzo;tipo_cardio;/)
    expect(csv[0].split(';')).toHaveLength(csv[1].split(';').length)
    expect(csv[1]).toMatch(/;1500;5000;/)
  })
  it('una copia de antes se restaura igual y no enciende ninguna modalidad', async () => {
    const old = defaultProfile(0)
    const file = { format: 'forja-backup', formatVersion: 5, schemaVersion: 4, appVersion: '1.16.0', exportedAt: '2026-12-27T00:00:00Z', tables: { profile: [old] } }
    await restoreBackup(parseBackupText(JSON.stringify(file)), 'replace')
    const p = await getProfile()
    expect(p).toEqual(old)
    expect(p?.modality).toBeUndefined()
  })
  it('compartir la rutina lleva el cardio y sus intervalos, y nada personal', () => {
    const day = { id: 'd1', name: 'Carrera', focus: 'custom' as const, exercises: [{ uid: 'a', exerciseId: 'carrera_exterior', prescription: cardioPrescription('intervals', [0, 0], PLAN) }] }
    const file = JSON.stringify(exportRoutine('Mía', { days: [day], schedule: [{ weekday: 2, dayId: 'd1' }] } as never))
    const r = parseRoutineFile(file)
    const got = buildImport(r, reviewRoutine(r, null), {}, null).days[0].exercises[0]
    expect(got.prescription).toEqual(day.exercises[0].prescription)
    expect(() => parseRoutineFile(file.replace('"workSec":60', '"workSec":"x"'))).toThrow()
  })
})

describe('Pulso, tramos y pruebas de movilidad', () => {
  it('el pulso solo se interpreta con datos propios: ni edad ni zonas a medias', () => {
    expect(hrText(undefined, 150)).toBeNull()
    expect(hrText({}, 150)).toBeNull()
    expect(hrText({ max: 190 }, null)).toBeNull()
    expect(hrText({ max: 190 }, 152)).toBe('80 % de tu máximo')
    const zones = { easy: 145, moderate: 160, hard: 175 }
    expect([140, 145, 150, 170, 180].map((x) => hrText({ max: 190, zones }, x))).toEqual(['Tu zona suave', 'Tu zona suave', 'Tu zona moderada', 'Tu zona exigente', 'Tu zona muy exigente'])
    expect(zonesOk({ easy: 150, moderate: 140, hard: 170 })).toBe(false)
    expect(zonesOk({ easy: 150, moderate: null, hard: 170 })).toBe(false)
  })
  it('mejor tiempo: solo carreras que miden esa distancia, no un trozo de otra más larga ni una bici', () => {
    const lines = performance([
      ses('2026-08-01', 'carrera_exterior', [{ durationSec: 1500, distanceM: 5000 }]),
      ses('2026-12-10', 'carrera_exterior', [{ durationSec: 1560, distanceM: 5050 }]),
      ses('2026-12-12', 'carrera_exterior', [{ durationSec: 1700, distanceM: 6000 }]),
      ses('2026-12-13', 'bici_exterior', [{ durationSec: 600, distanceM: 5000 }]),
    ], [], [], '2026-12-20').find((c) => c.id === 'endurance')!.lines.filter((l) => l.label.startsWith('Mejor'))
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatchObject({ label: 'Mejor 5 km', value: '25:00', date: '2026-08-01', before: 'en estas 8 semanas, 26:00' })
  })
  it('las pruebas de movilidad salen en Movilidad y no como medidas del cuerpo', () => {
    const c = performance([], [], [{ id: 'a', date: '2026-11-01', site: 'test_ankle', cm: 8 }, { id: 'b', date: '2026-12-15', site: 'test_ankle', cm: 10.5 }], '2026-12-20')
    expect(c.find((x) => x.id === 'mobility')!.lines).toEqual([expect.objectContaining({ value: '10,5 cm', before: '8 cm', trend: 'up' })])
    expect(c.find((x) => x.id === 'muscle')!.lines).toEqual([])
  })
})
