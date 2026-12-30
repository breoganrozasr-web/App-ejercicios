import { describe, expect, it } from 'vitest'
import { cardioPrescription, type CardioDone } from '../../src/domain/cardio'
import { applyCardio, reviewCardio, tweak } from '../../src/domain/cardioReview'
import { getExercise } from '../../src/domain/catalog'
import { defaultProfile } from '../../src/domain/profile'
import { PROGRAMS, planPace, programOf, slotMinutes, slotPrescription, stageItems, type CardioProgram } from '../../src/domain/runPrograms'
import type { Prescription, Profile, RoutineDay, RoutineVersion, Session } from '../../src/domain/types'
import { addDays } from '../../src/domain/util'

/** 1.22 · lo que se acepta en la revisión del cardio es, tal cual, lo que se guarda. */
const TODAY = '2026-12-28'
const adult = (o: Partial<Profile> = {}): Profile => ({ ...defaultProfile(0), level: 'intermediate', continuity: 'regular', minutesPerSession: 60, days: [0, 2, 4], ...o })
const weights: RoutineDay = { id: 'w', name: 'Torso', focus: 'upper', exercises: [{ uid: 'w-0', exerciseId: 'press_banca_barra', prescription: { sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 120, warmupSets: 3, unit: 'reps' } }] }
function week(p: CardioProgram, stage: number, n: number, pace: number, act: string): RoutineVersion {
  const days = stageItems(p, stage, n, act, pace).map((x, i): RoutineDay => ({ id: `c${i}`, name: `Cardio ${i + 1}`, focus: 'custom', exercises: [{ uid: `c${i}-0`, ...x }] }))
  return { id: 'v1', routineId: 'r', version: 1, createdAt: Date.parse('2026-12-20'), engineVersion: 'x', rampWeeks: 0, rationale: [], warnings: [], changeNote: '', days: [...days, weights], schedule: [...days.map((d, i) => ({ weekday: i * 2, dayId: d.id })), { weekday: 6, dayId: 'w' }] }
}
interface Did { ago: number; pace?: number; effort?: number | null; pain?: boolean; sec?: number; m?: number | null }
function sessions(rx: Prescription, l: Did[], exerciseId: string): Session[] {
  return l.map((x, i) => {
    const m = x.m === undefined ? rx.cardio?.distanceM ?? null : x.m, sec = x.sec ?? (m && x.pace ? Math.round((m / 1000) * x.pace) : rx.timeMaxSec ?? 0)
    const plan = rx.cardio?.intervals
    return {
      id: `s${i}${exerciseId}`, status: 'completed', routineId: 'r', routineVersionId: 'v1', dayId: 'c0', title: 'Cardio', date: addDays(TODAY, -x.ago), startedAt: Date.parse(addDays(TODAY, -x.ago)), endedAt: null, pausedAt: null, pausedTotalMs: 0, notes: '', rampApplied: false, engineVersion: 'x', updatedAt: 0, rest: null,
      exercises: [{ uid: 'e', exerciseId, nameSnapshot: 'x', loadTypeSnapshot: 'time', unilateralSnapshot: false, prescription: rx, notes: '', painFlag: !!x.pain, sets: [{ id: 'k', kind: 'work', weightKg: null, reps: null, rir: null, durationSec: sec, distanceM: m, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: true, completedAt: 1, effort: x.effort === undefined ? 4 : x.effort, cardio: plan ? { intervals: { plan, done: plan.reps * plan.blocks } } : {} }] }],
    } as unknown as Session
  })
}
const AGO = [20, 13, 6]
const review = (v: RoutineVersion, s: Session[], p = adult()) => reviewCardio({ version: v, routineId: 'r', sessions: s, profile: p, today: TODAY })
const activityOf = (p: CardioProgram) => (p.mode === 'walk' ? 'caminata' : p.mode === 'run' ? 'carrera_exterior' : 'bici')
const top = (d: RoutineDay[]) => Math.max(...d.flatMap((x) => x.exercises.filter((e) => e.prescription.cardio).map((e) => (e.prescription.timeMaxSec ?? 0) / 60)))

describe('El caso de la auditoría: 10 km, etapa 5, 7,2 km calculados a 7:30 y corridos a 6:00', () => {
  const p = programOf('tenk')!
  const v = week(p, 4, 3, 450, 'carrera_exterior')
  const rx = v.days[0].exercises[0].prescription
  const r = review(v, sessions(rx, AGO.map((ago) => ({ ago, pace: 360 })), 'carrera_exterior'))
  it('la propuesta y lo guardado llevan los mismos minutos', () => {
    expect(rx.cardio!.distanceM).toBe(7200)
    expect(top(v.days)).toBe(59)
    const i = r.items.find((x) => x.action === 'next_stage')!
    const saved = applyCardio(v.days, r.items)
    expect(i.after!.timeMaxSec! / 60).toBe(52)
    expect(saved[0].exercises[0].prescription).toEqual(i.after)
    expect(top(saved)).toBe(52)
  })
  it('enseña cada sesión de la etapa, y es la misma lista que guarda', () => {
    const i = r.items.find((x) => x.stage)!
    const saved = applyCardio(v.days, r.items)
    expect(i.stage!.map((c) => c.dayId)).toEqual(['c0', 'c1', 'c2'])
    for (const c of i.stage!) expect(saved.find((d) => d.id === c.dayId)!.exercises.find((e) => e.uid === c.uid)!.prescription).toBe(c.after)
    expect(i.heads!.join(' ')).toMatch(/6:00 por km, de 3 sesiones/)
  })
  it('no toca las pesas ni lo que no es del programa', () => {
    const saved = applyCardio(v.days, r.items)
    expect(saved.find((d) => d.id === 'w')).toBe(v.days.find((d) => d.id === 'w'))
  })
  it('ajustada a mano, esa sesión se guarda como se deja y las demás siguen con la etapa', () => {
    const items = r.items.map((i) => (i.stage ? { ...i, after: tweak(i.after!, -1) } : i))
    const saved = applyCardio(v.days, items), main = items.find((i) => i.stage)!
    expect(saved[0].exercises[0].prescription).toEqual(main.after)
    expect(saved[1].exercises[0].prescription).toEqual(main.stage![1].after)
  })
})

describe('Todos los programas, todas sus etapas', () => {
  it('lo propuesto y lo guardado coinciden al subir y al bajar, con ritmos rápidos, lentos y sin ritmo', () => {
    let ups = 0, downs = 0
    for (const p of PROGRAMS) for (let stage = 0; stage < p.stages.length; stage++) for (const n of [1, 2, 3]) for (const pace of [330, 450, 560]) for (const bad of [false, true]) {
      const act = activityOf(p), v = week(p, stage, n, 450, act), rx = v.days[0].exercises[0].prescription
      const r = review(v, sessions(rx, AGO.map((ago) => ({ ago, pace, pain: bad })), act), adult({ minutesPerSession: 120 }))
      const days = applyCardio(v.days, r.items), key = `${p.id} ${stage} ${n} ${pace} ${bad}`
      for (const i of r.items) {
        if (!i.after) { for (const d of days) expect(d.exercises[0].prescription, key).toEqual(v.days.find((x) => x.id === d.id)!.exercises[0].prescription); continue }
        expect(days.find((d) => d.id === i.dayId)!.exercises.find((e) => e.uid === i.uid)!.prescription, key).toEqual(i.after)
        for (const c of i.stage ?? []) expect(days.find((d) => d.id === c.dayId)!.exercises.find((e) => e.uid === c.uid)!.prescription, key).toEqual(c.after)
        if (i.stage) { expect(i.stage.length, key).toBe(n); if (i.way === 'up') ups++; else downs++ }
      }
      expect(days.find((d) => d.id === 'w'), key).toEqual(weights)
    }
    expect(ups).toBeGreaterThan(200)
    expect(downs).toBeGreaterThan(200)
  })
  it('una etapa que no cabe en los minutos no se propone, y se dice por qué', () => {
    const p = programOf('tenk')!, v = week(p, 4, 3, 450, 'carrera_exterior'), rx = v.days[0].exercises[0].prescription
    const r = review(v, sessions(rx, AGO.map((ago) => ({ ago, pace: 540 })), 'carrera_exterior'))
    expect(r.items.every((i) => !i.after)).toBe(true)
    expect(r.items.map((i) => i.why).join(' ')).toMatch(/la etapa siguiente no cabe: «Cardio 1» pasaría a unos \d+ minutos y tienes 60/)
  })
  it('los minutos que anuncia el programa son los que guarda', () => {
    for (const p of PROGRAMS) p.stages.forEach((s, i) => s.slots.forEach((_, k) => { for (const pace of [330, 450, 600]) expect(slotMinutes(p, i, k, pace), `${p.id} ${i} ${k}`).toBe(Math.round(slotPrescription(p, i, k, pace).timeMaxSec! / 60)) }))
  })
})

describe('Con qué ritmo se calcula', () => {
  const easy = cardioPrescription('easy', [25, 30]).cardio!, hard = cardioPrescription('intervals', [0, 0], { warmupSec: 600, workSec: 60, recoverSec: 120, reps: 6, blocks: 1, blockRestSec: 0, cooldownSec: 300 }).cardio!
  const d = (o: Partial<CardioDone> & { ago?: number; effort?: number | null; secKm?: number; km?: number }): CardioDone => { const m = (o.km ?? 5) * 1000; return { sessionId: 's', date: addDays(TODAY, -(o.ago ?? 5)), at: 0, exerciseId: 'carrera_exterior', sec: (o.secKm ?? 400) * (o.km ?? 5), meters: m, dose: easy, ...o, set: { effort: o.effort === undefined ? 4 : o.effort, cardio: undefined, ...(o.set ?? {}) } as CardioDone['set'] } }
  const pace = (l: CardioDone[], id = 'carrera_exterior') => planPace(l, id, TODAY)
  it('usa la mediana de las carreras suaves de seis semanas', () => {
    expect(pace([d({ secKm: 380 }), d({ secKm: 400 }), d({ secKm: 460 })])).toEqual({ secPerKm: 400, own: true, used: 3 })
    expect(pace([d({ secKm: 380 }), d({ secKm: 400 })]).secPerKm).toBe(390)
    expect(pace([d({}), d({ ago: 43 })]).own).toBe(false)
  })
  it('deja fuera intervalos, carreras a tope, correr y andar, caminatas en cinta, otras actividades y datos a medias', () => {
    const good = [d({ secKm: 400 }), d({ secKm: 402 })]
    const bad = [
      d({ secKm: 300, dose: hard }), d({ secKm: 240, effort: 9 }), d({ secKm: 300, dose: null, effort: null }), d({ secKm: 330, dose: cardioPrescription('run_walk', [0, 0], hard.intervals).cardio! }), d({ secKm: 300, dose: cardioPrescription('steady', [20, 25]).cardio! }),
      d({ secKm: 700 }), d({ exerciseId: 'bici', secKm: 150 }), d({ meters: null }), d({ sec: 0 }), d({ km: 0.6, secKm: 200 }),
    ]
    expect(pace([...good, ...bad])).toEqual({ secPerKm: 401, own: true, used: 2 })
    for (const b of bad) expect(pace([b, { ...b, date: addDays(TODAY, -9) }]).own, JSON.stringify(b)).toBe(false)
  })
  it('sin plan pero con esfuerzo suave apuntado, sí cuenta; con el plan suave y sin esfuerzo, también', () => {
    expect(pace([d({ dose: null, effort: 3 }), d({ effort: null })]).own).toBe(true)
  })
  it('cada actividad parte de lo suyo: una bici no va al ritmo de andar', () => {
    expect(pace([], 'bici').secPerKm).toBe(180)
    expect(pace([], 'carrera_exterior').secPerKm).toBe(450)
    expect(pace([], 'caminata').secPerKm).toBe(660)
    expect(getExercise('cinta')).toBeTruthy()
    expect(pace([d({ exerciseId: 'cinta', secKm: 720 }), d({ exerciseId: 'cinta', secKm: 730 })], 'cinta').own).toBe(false)
  })
})
