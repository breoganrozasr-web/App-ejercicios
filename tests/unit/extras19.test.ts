import { describe, expect, it } from 'vitest'
import { allExercises, getExercise } from '../../src/domain/catalog'
import { suggestNext, type HistoryItem, type Suggestion } from '../../src/domain/engine/progression'
import { lastSessions } from '../../src/domain/lastSessions'
import { nextUp } from '../../src/domain/nextSet'
import { plannedMinutes, realMinutes, usualPace } from '../../src/domain/pace'
import { DEFAULT_INCREMENTS } from '../../src/domain/profile'
import type { LoadType, Prescription, Session, SessionExercise, SetEntry } from '../../src/domain/types'
import { bumpWeight, stepNote, weightStep } from '../../src/domain/weightStep'

const rx = (patch: Partial<Prescription> = {}): Prescription => ({ sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 120, warmupSets: 0, ...patch })
let n = 0
const set = (patch: Partial<SetEntry> = {}): SetEntry => ({ id: `s${n++}`, kind: 'work', weightKg: 60, reps: 10, rir: null, durationSec: null, distanceM: null, completed: false, completedAt: null, side: 'both', ...patch } as SetEntry)
const exo = (exerciseId: string, sets: SetEntry[], patch: Partial<SessionExercise> = {}): SessionExercise => ({ uid: `u${n++}`, exerciseId, nameSnapshot: exerciseId, loadTypeSnapshot: getExercise(exerciseId)!.loadType, unilateralSnapshot: false, prescription: rx({ sets: sets.length }), sets, notes: '', painFlag: false, ...patch })
const done = (at: number, patch: Partial<SetEntry> = {}) => set({ completed: true, completedAt: at, ...patch })
const ses = (startedAt: number, min: number, exercises: SessionExercise[], patch: Partial<Session> = {}): Session => ({ id: `x${n++}`, status: 'completed', routineId: 'r', routineVersionId: 'v', dayId: 'd', title: 'Día', date: new Date(startedAt).toISOString().slice(0, 10), startedAt, endedAt: startedAt + min * 60000, pausedAt: null, pausedTotalMs: 0, exercises, notes: '', rampApplied: false, engineVersion: '2.4.0', updatedAt: 0, rest: null, ...patch })

describe('Botones − y + del peso', () => {
  const inc = { ...DEFAULT_INCREMENTS, barbellKg: 2.5, dumbbellKg: 2, machineKg: 5, cableKg: 2.5, barKg: 20 }
  it('el salto es el del material, o el que hayas puesto en ese ejercicio', () => {
    expect(weightStep('barbell_total', inc)).toBe(2.5)
    expect(weightStep('dumbbell_each', inc)).toBe(2)
    expect(weightStep('machine', inc, 7)).toBe(7)
    expect(weightStep('assisted', inc)).toBe(5)
  })
  it('sin un salto conocido no hay botones: se escribe a mano', () => {
    expect(weightStep('band', inc)).toBeNull()
    expect(weightStep('time', inc)).toBeNull()
    expect(weightStep('machine', { ...inc, machineKg: 0 })).toBeNull()
    expect(weightStep('cable', { ...inc, cableKg: Number.NaN })).toBeNull()
  })
  it('barra: 62,5 + 2,5 son 65, y vuelve a 62,5', () => {
    expect(bumpWeight(62.5, 1, 2.5, 'barbell_total', 20)).toBe(65)
    expect(bumpWeight(65, -1, 2.5, 'barbell_total', 20)).toBe(62.5)
    expect(stepNote('barbell_total', 2.5, false)).toBe('1,25 kg por lado')
  })
  it('barra: no baja de la barra vacía, salvo que ya uses una más ligera', () => {
    expect(bumpWeight(21, -1, 2.5, 'barbell_total', 20)).toBe(20)
    expect(bumpWeight(20, -1, 2.5, 'barbell_total', 20)).toBe(20)
    expect(bumpWeight(15, -1, 2.5, 'barbell_total', 20)).toBe(12.5)
  })
  it('máquinas, poleas y mancuernas: el escalón de al lado, aunque lo escrito caiga entre dos', () => {
    expect(bumpWeight(42, 1, 5, 'machine')).toBe(45)
    expect(bumpWeight(42, -1, 5, 'machine')).toBe(40)
    expect(bumpWeight(40, -1, 5, 'machine')).toBe(35)
    expect(bumpWeight(3, -1, 5, 'machine')).toBe(0)
    expect(bumpWeight(0, -1, 5, 'machine')).toBe(0)
    expect(bumpWeight(14, 1, 2, 'dumbbell_each')).toBe(16)
  })
  it('subir y bajar nunca deja decimales raros ni pesos negativos', () => {
    for (const lt of ['barbell_total', 'dumbbell_each', 'machine', 'cable', 'assisted'] as LoadType[]) {
      for (const step of [0.5, 1, 1.25, 2, 2.5, 5, 7]) {
        let kg = 20
        for (let i = 0; i < 12; i++) { const up = bumpWeight(kg, 1, step, lt, 20); expect(up, `${lt} +${step} desde ${kg}`).toBeGreaterThan(kg); expect(Math.round(up * 100) / 100).toBe(up); kg = up }
        for (let i = 0; i < 60; i++) { kg = bumpWeight(kg, -1, step, lt, 20); expect(kg).toBeGreaterThanOrEqual(0) }
      }
    }
  })
  it('dice por mancuerna y explica la ayuda', () => {
    expect(stepNote('dumbbell_each', 2, false)).toBe('en cada mancuerna')
    expect(stepNote('assisted', 5, true)).toMatch(/menos ayuda es más difícil/)
    expect(stepNote('machine', 5, false)).toBe('')
  })
})

describe('La serie que toca', () => {
  it('antes de empezar, la primera fila; al saltarse un calentamiento no se vuelve a pedir', () => {
    const a = exo('press_banca_barra', [set({ kind: 'warmup' }), set({ kind: 'warmup' }), set(), set()])
    expect(nextUp([a])).toEqual({ uid: a.uid, setId: a.sets[0].id })
    a.sets[2] = done(1)
    expect(nextUp([a])).toEqual({ uid: a.uid, setId: a.sets[3].id })
  })
  it('sigue con el ejercicio que estás haciendo, no con el primero de la lista', () => {
    const a = exo('press_banca_barra', [set(), set()])
    const b = exo('curl_polea', [done(5), set()])
    const c = exo('prensa', [set()])
    expect(nextUp([a, b, c])).toEqual({ uid: b.uid, setId: b.sets[1].id })
    b.sets[1] = done(6)
    expect(nextUp([a, b, c])!.uid).toBe(c.uid) // el siguiente de la lista
    c.sets[0] = done(7)
    expect(nextUp([a, b, c])!.uid).toBe(a.uid) // y lo que quedó atrás
  })
  it('superserie: A1, A2 y otra vez A1', () => {
    const a = exo('curl_polea', [done(1), set()], { superset: 'ss' })
    const b = exo('extension_triceps_polea', [set(), set()], { superset: 'ss' })
    expect(nextUp([a, b])).toEqual({ uid: b.uid, setId: b.sets[0].id })
    b.sets[0] = done(2)
    expect(nextUp([a, b])).toEqual({ uid: a.uid, setId: a.sets[1].id })
    a.sets[1] = done(3)
    b.sets[1] = done(4)
    expect(nextUp([a, b])).toBeNull()
  })
  it('si corriges una serie anterior, vuelve a ser la que toca', () => {
    const a = exo('press_banca_barra', [done(1), done(2), set()])
    a.sets[0] = { ...a.sets[0], completed: false, completedAt: null }
    expect(nextUp([a])).toEqual({ uid: a.uid, setId: a.sets[0].id })
  })
})

describe('«Última vez» desplegada', () => {
  const item = (date: string, patch: Partial<SessionExercise> = {}): HistoryItem => {
    const ex = exo('prensa', [done(1, { weightKg: 100, rir: 2 })], patch)
    return { date, ex, session: ses(Date.parse(`${date}T18:00:00`), 40, [ex]) }
  }
  it('enseña las tres últimas comparables y aparta las demás con su motivo', () => {
    const h = [
      item('2026-12-10'), item('2026-12-08', { equipmentContext: 'Prensa B' }), item('2026-12-05'),
      item('2026-12-03', { loadTypeSnapshot: 'dumbbell_each' }), item('2026-12-01'), item('2026-11-28'), item('2026-11-20', { prescription: rx({ repMin: 4, repMax: 6 }) }),
    ]
    const r = lastSessions(h, { p: rx(), time: false, lt: 'machine' })
    expect(r.same.map((x) => x.date)).toEqual(['2026-12-10', '2026-12-05', '2026-12-01'])
    expect(r.other.map((x) => [x.item.date, x.why])).toEqual([['2026-12-08', 'con «Prensa B»'], ['2026-12-03', 'anotado en kg por mancuerna']])
  })
  it('con máquina elegida, lo apuntado sin máquina va aparte; el rango distinto, también', () => {
    const r = lastSessions([item('2026-12-10'), item('2026-12-08', { equipmentContext: 'A' }), item('2026-12-01', { equipmentContext: 'A', prescription: rx({ repMin: 4, repMax: 6 }) })], { p: rx(), time: false, lt: 'machine', context: 'A' })
    expect(r.same.map((x) => x.date)).toEqual(['2026-12-08'])
    expect(r.other.map((x) => x.why)).toEqual(['sin material apuntado', 'a 4–6 repeticiones'])
  })
})

describe('Tiempo previsto y real', () => {
  const T0 = Date.parse('2026-12-01T18:00:00')
  const day = (k: number, min: number, patch: Partial<Session> = {}) => {
    const start = T0 + k * 2 * 86400000
    const exs = ['press_banca_barra', 'prensa', 'curl_polea', 'jalon_pecho'].map((id, i) => exo(id, [0, 1, 2].map((j) => done(start + ((i * 3 + j + 1) / 13) * min * 60000))))
    return ses(start, min, exs, patch)
  }
  it('lo previsto sale de lo que llevaba esa sesión', () => {
    const p = plannedMinutes(day(0, 50))!
    expect(p).toBeGreaterThan(30)
    expect(p).toBeLessThan(60)
  })
  it('descuenta las pausas y no se fía de huecos sin explicar, registros a posteriori, ejemplos ni sesiones a medias', () => {
    expect(realMinutes(day(0, 60, { pausedTotalMs: 10 * 60000 }))).toBe(50)
    expect(realMinutes(day(0, 60, { backdated: true, manualDurationMin: 60 }))).toBeNull()
    expect(realMinutes(day(0, 60, { isDemo: true }))).toBeNull()
    expect(realMinutes(day(0, 60, { status: 'partial' }))).toBeNull()
    const open = day(0, 60)
    open.endedAt = (open.endedAt as number) + 90 * 60000 // se olvidó la app abierta
    expect(realMinutes(open)).toBeNull()
    expect(realMinutes(day(0, 3))).toBeNull() // todo marcado de golpe
  })
  it('hacen falta tres veces parecidas para decir lo que sueles tardar', () => {
    const two = [day(0, 75), day(1, 80)]
    expect(usualPace(two, 'r', 'd', 12)).toBeNull()
    const p = usualPace([...two, day(2, 78)], 'r', 'd', 12)!
    expect(p).toMatchObject({ minutes: 80, n: 3, differs: true })
    expect(usualPace([...two, day(2, 78)], 'r', 'otro', 12)).toBeNull()
    expect(usualPace([...two, day(2, 78)], 'r', 'd', 20)).toBeNull() // otro número de series
  })
  it('si tardas lo previsto, no propone nada', () => {
    const planned = plannedMinutes(day(0, 60))!
    expect(usualPace([0, 1, 2].map((k) => day(k, planned)), 'r', 'd', 12)!.differs).toBe(false)
  })
})

describe('Explicaciones de las sugerencias', () => {
  it('son cortas y sin palabras de informe', () => {
    const inc = DEFAULT_INCREMENTS
    const seen = new Map<string, Suggestion>()
    const loads: number[][] = [[60, 60, 60], [60, 55, 60], [10, 10, 10]]
    for (const ex of allExercises()) {
      const time = ex.loadType === 'time'
      const p = time ? rx({ unit: 'time', timeMinSec: 20, timeMaxSec: 40 } as Partial<Prescription>) : rx()
      for (const kg of loads) for (const reps of [[12, 12, 12], [12, 10, 9], [8, 8]]) for (const rir of [null, 0, 2]) for (const ago of [2, 40]) {
        // Tres días distintos: dos filas del mismo día no son dos veces (1.11)
        const dates = ago === 2 ? ['2026-12-10', '2026-12-07', '2026-12-03'] : ['2026-11-02', '2026-10-30', '2026-10-26']
        const w = (i: number): Partial<SetEntry> => ({ reps: reps[i] ?? null, rir, weightKg: kg[i], assistKg: ex.loadType === 'assisted' ? kg[i] : undefined, durationSec: time ? 20 + reps[i] : null })
        const e = exo(ex.id, reps.map((_, i) => done(i, w(i))), { prescription: p })
        const h = dates.map((date) => ({ date, ex: e, session: ses(Date.parse(`${date}T18:00:00`), 40, [e]) }))
        for (const fam of [null, { index: 1, total: 4 }]) {
          const s = suggestNext({ exerciseId: ex.id, prescription: p, history: h, increments: inc, today: '2026-12-12', progressionAllowed: true, familiarization: fam })
          seen.set(s.kind, s)
          expect(s.detail.length, `${ex.id}: ${s.detail}`).toBeLessThanOrEqual(220)
          expect(s.detail).not.toMatch(/undefined|NaN|null|heur[ií]stic|prescri|multiarticular|diagnóstico|referencia automática|con tu confirmación/i)
        }
      }
    }
    expect([...seen.keys()].sort()).toEqual(expect.arrayContaining(['familiarization', 'harder_variant', 'increase', 'increase_optional', 'increment_review', 'mixed_loads', 'repeat', 'return_after_break', 'stalled']))
  })
})
