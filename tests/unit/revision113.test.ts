import { beforeEach, describe, expect, it } from 'vitest'
import { db, useDatabase } from '../../src/data/db'
import { backToVersion, createRoutine, getRoutineBundle, saveRoutineVersion } from '../../src/data/repo'
import { dayDuration, weeklyRegionVolume } from '../../src/domain/engine/analysis'
import { generateRoutine } from '../../src/domain/engine/generator'
import { belowRun, blockAdvice, compareTimes, historyFor, historyForGroup, isStalled, referenceOf, suggestNext, whatChanged, type HistoryItem, type Suggestion } from '../../src/domain/engine/progression'
import { RECIPES, buildFromRecipe } from '../../src/domain/engine/recipes'
import { noteDoseEdits } from '../../src/domain/explain'
import { firstTarget, muscleFacts, reviewMuscle, setTargets } from '../../src/domain/muscleReview'
import { DEFAULT_INCREMENTS, defaultProfile } from '../../src/domain/profile'
import { exerciseFamiliarity, reviewProposal, techniqueCandidates } from '../../src/domain/program'
import { doneByRegion, sameStructure, sessionTotals, setsText, weeklyRegionSets } from '../../src/domain/records'
import { keepReason, repPreview } from '../../src/domain/repPreference'
import { adoptLoad, completeSet, editSet, leaveLoad, missingField, workPlaceholder } from '../../src/domain/setEntry'
import { groupPrescription } from '../../src/domain/setGroups'
import { loadOption, suggestionLine } from '../../src/domain/suggestionLine'
import { contextKey, countSides, makeBlockSet, sideText } from '../../src/domain/techniques'
import type { LoadType, Prescription, Profile, RoutineDay, RoutineExercise, RoutineVersion, Session, SessionExercise, SetEntry, SetGroup } from '../../src/domain/types'
import { addDays, formatNumber } from '../../src/domain/util'
import { changeSets, weekChange, weekChangeLines, weekChangeNotes } from '../../src/domain/volume'

/**
 * 1.13 · Revisión científica y funcional del 16/12/2026: las ocho decisiones, los pesos abandonados, los días flojos, los
 * lados sueltos, la familiaridad, las superseries y el volumen por músculo. Base, salvo que se diga otra cosa: press de banca
 * con barra, 3×8–12, RIR 2–3, saltos de 2,5 kg y hoy, 16/12/2026.
 */

const TODAY = '2026-12-16'
const RX: Prescription = { sets: 3, repMin: 8, repMax: 12, rirMin: 2, rirMax: 3, restSec: 120, warmupSets: 0 }
const HEAVY: Prescription = { ...RX, repMin: 4, repMax: 6 }
const SOLO = 'convencional|individual'
let n = 0
const st = (p: Partial<SetEntry> = {}): SetEntry => ({ id: `v${n++}`, kind: 'work', weightKg: null, reps: null, rir: null, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: true, completedAt: 1, ...p })
const sets = (kg: number | null, reps: (number | null)[], rir: number | null = 2) => reps.map((r) => st({ weightKg: kg, reps: r, rir }))
interface Opt { lt?: LoadType; id?: string; rx?: Prescription; ex?: Partial<SessionExercise>; s?: Partial<Session> }
const exo = (list: SetEntry[], o: Opt = {}): SessionExercise => ({ uid: `u${n++}`, exerciseId: o.id ?? 'press_banca_barra', nameSnapshot: o.id ?? 'Press de banca', loadTypeSnapshot: o.lt ?? 'barbell_total', unilateralSnapshot: false, prescription: o.rx ?? RX, sets: list, notes: '', painFlag: false, ...o.ex })
const ses = (ago: number, exercises: SessionExercise[], s: Partial<Session> = {}): Session => {
  const date = addDays(TODAY, -ago)
  return { id: `s${n++}`, status: 'completed', routineId: null, routineVersionId: null, dayId: null, title: 't', date, startedAt: Date.parse(`${date}T18:00:00`), endedAt: 1, pausedAt: null, pausedTotalMs: 0, exercises, notes: '', rampApplied: false, engineVersion: '2.5.1', updatedAt: 1, rest: null, ...s }
}
/** Una vez, hace `ago` días. */
const day = (ago: number, list: SetEntry[], o: Opt = {}): HistoryItem => {
  const session = ses(ago, [exo(list, o)], o.s)
  return { date: session.date, session, ex: session.exercises[0] }
}
const ask = (h: HistoryItem[], o: Partial<Parameters<typeof suggestNext>[0]> = {}): Suggestion => suggestNext({ exerciseId: 'press_banca_barra', prescription: RX, history: [...h].sort((a, b) => (a.date < b.date ? 1 : -1)), increments: DEFAULT_INCREMENTS, today: TODAY, progressionAllowed: true, context: SOLO, ...o })
/** Lo que guardaría el ✓ de la primera serie con solo tocarlo, y si lo aceptaría. */
const tick = (s: Suggestion, ref: HistoryItem, lt: LoadType = 'barbell_total') => {
  const fill = workPlaceholder({ lt, sug: s, last: ref.ex.sets.filter((x) => x.kind === 'work' && x.completed)[0], repMin: 8 })
  return { fill, missing: missingField({ ...st({ completed: false }), ...fill }, lt) }
}
const recentHeavy = (ago = 3) => day(ago, sets(60, [5, 5, 5]), { rx: HEAVY })

describe('Decisión 2 · el ejercicio es reciente, pero el rango de hoy no', () => {
  const RESULTS: [string, SetEntry[]][] = [
    ['arriba y con margen', sets(40, [12, 12, 12])], ['arriba sin saber el margen', sets(40, [12, 12, 12], null)], ['a medias', sets(40, [12, 10, 9])],
    ['por debajo', sets(40, [6, 6, 5])], ['con una serie sin hacer', [...sets(40, [12, 12]), st({ weightKg: 40, completed: false })]], ['sin las repeticiones de una', sets(40, [12, null, 12])],
  ]
  it('a los 20 días todo sigue igual: la propuesta válida se registra con un solo toque', () => {
    const ref = day(20, sets(40, [12, 12, 12]))
    const s = ask([recentHeavy(), ref])
    expect([s.kind, s.targetWeightKg, s.fresh]).toEqual(['increase', 42.5, undefined])
    expect(tick(s, ref)).toEqual({ fill: { weightKg: 42.5, reps: 8 }, missing: null })
    const mid = day(20, sets(40, [12, 10, 9]))
    expect(tick(ask([recentHeavy(), mid]), mid)).toEqual({ fill: { weightKg: 40, reps: 12 }, missing: null })
  })
  it('a los 21 y a los 22 enseña la última carga con su fecha, pero ni la propone, ni la guarda el ✓, ni ofrece subir', () => {
    for (const ago of [21, 22, 60]) for (const [what, list] of RESULTS) {
      const ref = day(ago, list)
      const s = ask([recentHeavy(), ref])
      expect([s.kind, s.fresh, s.gapDays], `${what}, ${ago}`).toEqual(['range_idle', true, ago])
      expect([s.targetWeightKg, s.incrementPct, s.harderExerciseId], what).toEqual([undefined, undefined, undefined])
      const t = tick(s, ref)
      expect([t.fill.weightKg, t.missing], what).toEqual([undefined, 'weightKg'])
      // La única opción es el peso de entonces, nunca uno mayor.
      expect(loadOption(s), what).toMatchObject({ field: 'weightKg', from: null, to: 40, label: 'Usar último peso (40 kg)' })
      expect(s.detail).toContain(`con 40 kg, el ${addDays(TODAY, -ago).split('-').reverse().join('/')}`)
      expect(s.detail.length).toBeLessThanOrEqual(220)
      expect(suggestionLine(s, 'barbell_total')).toBe(`Hace ${ago} días que no haces 8–12`)
      expect(`${s.title} ${s.detail}`).not.toMatch(/perd|pierd|fuerza|músculo|masa|baja|menos peso/i)
    }
  })
  it('una pausa del ejercicio entero sigue siendo una pausa, y otro rango que no se ha hecho nunca, un rango nuevo', () => {
    expect(ask([day(21, sets(40, [12, 12, 12]))]).kind).toBe('return_after_break')
    const s = ask([recentHeavy()])
    expect([s.kind, s.fresh, loadOption(s)]).toEqual(['scheme_changed', true, null])
  })
  it('volviendo poco a poco, aprendiendo o con un aviso de salud, tampoco se rellena solo', () => {
    const ref = day(30, sets(40, [12, 12, 12]))
    for (const o of [{ familiarization: { index: 2, total: 4, reason: 'readaptation' as const } }, { familiarization: { index: 2, total: 4 } }, { progressionAllowed: false }]) {
      const s = ask([recentHeavy(), ref], o)
      expect([s.fresh, tick(s, ref).fill.weightKg, s.targetWeightKg]).toEqual([true, undefined, undefined])
    }
    // Con una referencia reciente, quien tiene un aviso de salud sigue viendo lo de la última vez.
    const near = day(4, sets(40, [10, 10, 10]))
    const s = ask([near], { progressionAllowed: false })
    expect([s.kind, s.fresh, tick(s, near).fill.weightKg]).toEqual(['paused_scope', undefined, 40])
  })
  it('ayuda, lastre, pesos distintos y segundos', () => {
    const dips: Prescription = { ...RX }
    const assisted = [day(3, [1, 2, 3].map(() => st({ assistKg: 30, reps: 5, rir: 2 })), { id: 'fondos_asistidos', lt: 'assisted', rx: HEAVY }), day(25, [1, 2, 3].map(() => st({ assistKg: 20, reps: 10, rir: 2 })), { id: 'fondos_asistidos', lt: 'assisted' })]
    const a = ask(assisted, { exerciseId: 'fondos_asistidos', prescription: dips })
    expect([a.kind, a.targetAssistKg, loadOption(a)?.label]).toEqual(['range_idle', undefined, 'Usar última ayuda (20 kg)'])
    const weighted = [day(3, [1, 2, 3].map(() => st({ addedKg: 20, reps: 5, rir: 2 })), { id: 'dominadas', lt: 'bodyweight', rx: HEAVY }), day(25, [1, 2, 3].map(() => st({ addedKg: 10, reps: 10, rir: 2 })), { id: 'dominadas', lt: 'bodyweight' })]
    const b = ask(weighted, { exerciseId: 'dominadas' })
    expect([b.kind, b.targetAddedKg, loadOption(b)?.label]).toEqual(['range_idle', undefined, 'Usar último lastre (+10 kg)'])
    const mixed = ask([recentHeavy(), day(25, [st({ weightKg: 45, reps: 12, rir: 2 }), st({ weightKg: 42.5, reps: 12, rir: 2 }), st({ weightKg: 40, reps: 12, rir: 2 })])])
    expect([mixed.kind, mixed.fresh, loadOption(mixed)]).toEqual(['range_idle', true, null])
    expect(mixed.detail).toContain('45/42,5/40 kg')
    const PL: Prescription = { ...RX, unit: 'time', timeMinSec: 20, timeMaxSec: 40 }
    const plank = (ago: number, sec: number, rx: Prescription) => day(ago, [1, 2, 3].map(() => st({ durationSec: sec })), { id: 'plancha_frontal', lt: 'time', rx })
    const t = ask([plank(3, 60, { ...PL, timeMinSec: 45, timeMaxSec: 60 }), plank(25, 40, PL)], { exerciseId: 'plancha_frontal', prescription: PL })
    expect([t.kind, t.targetTimeSec, workPlaceholder({ lt: 'time', sug: t, last: st({ durationSec: 40 }), timeMin: 20 }).durationSec, loadOption(t)]).toEqual(['range_idle', undefined, 20, null])
    expect(suggestionLine(t, 'time')).toBe('Hace 25 días que no lo haces así')
  })
  it('después de hacerlo una vez ya hay referencia reciente y todo vuelve a lo normal', () => {
    const s = ask([day(2, sets(37.5, [12, 12, 12])), recentHeavy(), day(40, sets(40, [12, 12, 12]))])
    expect([s.kind, s.targetWeightKg]).toEqual(['increase', 40])
  })
  it('hace 30 días en superserie y hace 5 por separado: parte de lo reciente y empieza referencia', () => {
    const old = day(30, sets(40, [12, 12, 12]))
    old.session.exercises.push(exo([], { id: 'remo_polea_baja', ex: { superset: 'a' } }))
    old.ex.superset = 'a'
    const near = day(5, sets(45, [10, 10, 9]))
    const ctx = contextKey(old.ex, old.session.exercises)
    expect(ctx).toBe('convencional|superserie')
    expect(referenceOf([near, old], RX, false, ctx, TODAY)).toBe(near)
    const s = ask([near, old], { context: ctx })
    expect([s.kind, s.targetWeightKg]).toEqual(['context_changed', 45])
    // Con la misma superserie hace poco, manda ella aunque lo otro sea más reciente.
    const same = { ...old, date: addDays(TODAY, -8), session: { ...old.session, date: addDays(TODAY, -8) } }
    expect(referenceOf([near, same], RX, false, ctx, TODAY)).toBe(same)
  })
  it('otra máquina no presta sus kilos, aunque la de hoy haga tiempo que no se use', () => {
    const b = { ex: { equipmentContext: 'Banco B' } }
    const s = ask([day(4, sets(60, [10, 10, 10]), { ex: { equipmentContext: 'Banco A' } }), day(30, sets(40, [10, 10, 10]), b)], { context: `${SOLO}|mat:Banco B` })
    expect([s.kind, loadOption(s)?.to]).toEqual(['range_idle', 40])
  })
})

describe('Decisión 2 · usar el último peso es un toque aparte', () => {
  const s = ask([recentHeavy(), day(25, sets(40, [12, 12, 12]))])
  const o = loadOption(s)!
  const rows = () => [st({ kind: 'warmup', completed: false }), st({ completed: false }), st({ completed: false, weightKg: 35 }), st({ completed: false })]
  it('rellena las filas vacías sin marcar ninguna; respeta la que ya llevaba otro peso y el calentamiento', () => {
    const ex = { sets: rows() }
    const ids = [ex.sets[1].id, ex.sets[3].id]
    const next = adoptLoad(ex, o.field, o.from, o.to, ids)
    expect(next.sets.map((x) => [x.weightKg, x.reps, x.completed])).toEqual([[null, null, false], [40, null, false], [35, null, false], [40, null, false]])
    // Ahora sí: el ✓ guarda el peso que la persona eligió, con las repeticiones de abajo del rango.
    const fill = workPlaceholder({ lt: 'barbell_total', sug: s, own: next.sets[1], repMin: 8 })
    expect(completeSet(next.sets[1], { reps: fill.reps }, 9)).toMatchObject({ weightKg: 40, reps: 8, rir: null, completed: true })
  })
  it('se puede quitar, y pedirlo también rellena una casilla que se había borrado', () => {
    const ex = { sets: rows() }
    const ids = [ex.sets[1].id, ex.sets[3].id]
    const back = leaveLoad(adoptLoad(ex, o.field, o.from, o.to, ids), o.field, o.from, o.to, ids)
    expect(back.sets.map((x) => x.weightKg)).toEqual([null, null, 35, null])
    const blank = editSet(editSet(ex.sets[1], { weightKg: 30 }), { weightKg: null })
    expect(blank.blank).toEqual(['weightKg'])
    const filled = adoptLoad({ sets: [blank] }, o.field, o.from, o.to, [blank.id]).sets[0]
    expect([filled.weightKg, filled.blank]).toEqual([40, undefined])
  })
})

describe('Decisión 1 · tras una molestia no se propone peso, se mire por donde se mire', () => {
  it('molestó en este rango y después se hizo otro sin molestia: no sube ni rellena', () => {
    const hurt = day(5, sets(40, [12, 12, 12]), { ex: { painFlag: true } })
    const s = ask([recentHeavy(2), hurt])
    expect([s.kind, s.fresh, s.targetWeightKg, loadOption(s), tick(s, hurt).fill.weightKg]).toEqual(['paused_pain', true, undefined, null, undefined])
    expect(s.detail).toContain('La última vez con 8–12 repeticiones, el 11/12/2026, marcaste molestia con 40 kg')
    // Si después lo repite en ese rango sin molestia, vuelve a lo normal.
    expect(ask([day(1, sets(35, [12, 12, 12])), hurt]).kind).toBe('increase')
  })
  it('con objetivos por serie, la molestia de ayer cuenta aunque fuera con otro reparto', () => {
    const g = (id: string, count: number, repMin: number, repMax: number): SetGroup => ({ id, label: null, count, repMin, repMax, rirMin: 2, rirMax: 3, restSec: 120 })
    const now: Prescription = { ...RX, setGroups: [g('a', 1, 4, 6), g('b', 2, 8, 12)] }
    const ok = day(9, [st({ weightKg: 60, reps: 6, rir: 2, groupId: 'a' }), ...sets(40, [12, 12]).map((x) => ({ ...x, groupId: 'b' }))], { rx: now })
    const other = day(1, sets(50, [8, 8]).map((x) => ({ ...x, groupId: 'z' })), { rx: { ...RX, sets: 2, setGroups: [g('z', 2, 6, 8)] }, ex: { painFlag: true } })
    const h = [other, ok]
    const b = now.setGroups![1]
    expect(historyForGroup(h, b)).toHaveLength(1)
    const args = { prescription: groupPrescription(now, b), history: historyForGroup(h, b), context: undefined }
    expect(ask([], args).kind).toBe('increase') // sin saber lo de ayer, subiría
    expect(ask([], { ...args, latest: other }).kind).toBe('paused_pain')
    // Y al revés: hecho ayer con otro reparto, no son 25 días de pausa del ejercicio.
    const old = { ...ok, date: addDays(TODAY, -25) }
    const fine = { ...other, ex: { ...other.ex, painFlag: false } }
    expect(ask([], { ...args, history: historyForGroup([fine, old], b) }).kind).toBe('return_after_break')
    expect(ask([], { ...args, history: historyForGroup([fine, old], b), latest: fine }).kind).toBe('range_idle')
  })
  it('un bloque descendente tampoco rellena el peso de hace 21 días ni el que molestó', () => {
    const drop = (): SetEntry => { const b = makeBlockSet('drop', 'routine'); return { ...b, completed: true, completedAt: 1, block: { ...b.block!, ended: 'complete', segments: [{ id: 'a', weightKg: 40, reps: 10, rir: 1, pauseSec: null, completedAt: 1 }, { id: 'b', weightKg: 30, reps: 8, rir: 1, pauseSec: 10, completedAt: 2 }] } } }
    const first = (ago: number, hold = false) => blockAdvice(makeBlockSet('drop', 'routine'), 'machine', [day(ago, [drop()], { id: 'extension_cuadriceps', lt: 'machine' })], formatNumber, { today: TODAY, hold })
    expect([first(20).firstLoad, first(21).firstLoad, first(5, true).firstLoad]).toEqual([40, null, null])
    expect(first(45).last?.text).toContain('40 kg × 10') // se sigue viendo
  })
})

describe('Decisión 4 · un día flojo no es lo mismo que varios', () => {
  const weak = (ago: number, o: Opt = {}) => day(ago, sets(42.5, [6, 6, 5], 1), o)
  const good = (ago: number, o: Opt = {}) => day(ago, sets(42.5, [9, 9, 8]), o)
  it('una vez suelta después de dos buenas: se repite, se puede bajar y nadie dice que estés estancado', () => {
    const s = ask([weak(3), good(7), good(10)])
    expect([s.kind, s.targetWeightKg, s.altWeightKg, s.altReason, s.below]).toEqual(['repeat', 42.5, 40, 'easier', 1])
    expect(s.detail).toMatch(/Un día suelto no dice mucho: repite/)
    expect(suggestionLine(s, 'barbell_total')).toBe('Repite 42,5 kg o baja un poco')
  })
  it('varias comparables seguidas: lo dice, y bajar sigue siendo una opción que nadie aplica sola', () => {
    for (const [h, times] of [[[weak(3), weak(7), good(10)], 2], [[weak(3), weak(7), weak(10)], 3]] as const) {
      const s = ask([...h])
      expect([s.title, s.targetWeightKg, s.altWeightKg, s.below]).toEqual(['Varias veces por debajo del rango', 42.5, 40, times])
      expect(s.detail).toContain(`Van ${times} veces seguidas sin llegar a 8`)
      expect(suggestionLine(s, 'barbell_total')).toBe(`Van ${times} veces sin llegar a 8`)
      expect(loadOption(s)?.label).toBe('Bajar a 40 kg')
      expect(tick(s, h[0]).fill.weightKg).toBe(42.5)
    }
  })
  it('la racha se corta con un día en el que sí se llegó o con una pausa de 21 días', () => {
    expect(belowRun([weak(3), good(6), weak(9)], RX, SOLO)).toBe(1)
    expect(belowRun([weak(3), weak(23), weak(26)], RX, SOLO)).toBe(3) // 20 días entre dos: sigue siendo la misma racha
    expect(belowRun([weak(3), weak(24), weak(27)], RX, SOLO)).toBe(1) // 21: empieza otra
    // Un día con cuatro series en el que sí llegó también corta, aunque no sea comparable.
    expect(belowRun([weak(3), day(5, sets(42.5, [9, 8, 8, 8]), { rx: { ...RX, sets: 4 } }), weak(8)], RX, SOLO)).toBe(1)
    expect(belowRun([good(3), weak(5)], RX, SOLO)).toBe(0)
  })
  it('mira qué cambió: descanso, máquina, series, molestias y dificultad declarada', () => {
    const paced = (ago: number, gap: number, reps: number[]) => day(ago, reps.map((r, i) => st({ weightKg: 42.5, reps: r, rir: 1, completedAt: 1_000_000 + i * gap * 1000 })))
    const cases: [string, HistoryItem, HistoryItem][] = [
      ['dijiste que fue muy duro', weak(3, { s: { tolerance: { difficulty: 'very_hard' } } }), good(7)],
      ['apuntaste una molestia', weak(3, { s: { tolerance: { limitingDiscomfort: true } } }), good(7)],
      ['llegabas con menos margen', weak(3, { s: { readiness: { sleep: 1, energy: 3, soreness: 2, at: 1 } } }), good(7)],
      ['llevabas menos descanso puesto', weak(3, { rx: { ...RX, restSec: 60 } }), good(7)],
      ['pasó menos tiempo entre series', paced(3, 80, [6, 6, 5]), paced(7, 160, [9, 9, 8])],
      ['usaste otra máquina', weak(3, { ex: { equipmentContext: 'B' } }), good(7, { ex: { equipmentContext: 'A' } })],
      ['hiciste una serie más que la vez anterior', weak(3), day(7, sets(42.5, [9, 9]), { rx: { ...RX, sets: 2 } })],
      ['venías de una molestia', weak(3), good(7, { ex: { painFlag: true } })],
      ['hacía tiempo que no hacías este rango', weak(3), good(30)],
    ]
    for (const [text, now, before] of cases) expect(whatChanged(now, before), text).toEqual([text])
    expect(whatChanged(weak(3), good(7))).toEqual([])
    // Las marcas de un entrenamiento apuntado después no dicen cuánto se descansó.
    const late = paced(3, 80, [6, 6, 5])
    late.session.backdated = true
    expect(whatChanged(late, paced(7, 160, [9, 9, 8]))).toEqual([])
  })
  it('si algo cambió lo dice y pide repetir como siempre; con una molestia, solo si hoy no duele', () => {
    const hard = ask([weak(3, { s: { tolerance: { difficulty: 'very_hard' } } }), good(7)])
    expect(hard.detail).toMatch(/Ese día dijiste que fue muy duro\. Repite como siempre antes de cambiar nada\./)
    expect(ask([weak(3, { s: { tolerance: { limitingDiscomfort: true } } }), good(7)]).detail).toMatch(/Repite solo si hoy no te molesta/)
    const all = ask([weak(3, { rx: { ...RX, restSec: 60 }, s: { tolerance: { difficulty: 'very_hard', limitingDiscomfort: true } } }), good(7)])
    const long = ask([weak(3, { rx: { ...RX, sets: 3, restSec: 60 }, ex: { equipmentContext: 'B' }, s: { tolerance: { difficulty: 'very_hard' } } }), day(30, sets(42.5, [9, 9]), { rx: { ...RX, sets: 2 }, ex: { equipmentContext: 'A' } })], { context: `${SOLO}|mat:B` })
    // Pase lo que pase, queda sitio para lo que se puede hacer hoy.
    for (const s of [hard, all, long]) expect([s.detail.length <= 220, s.detail.endsWith('Si lo ves lejos, baja a 40 kg; otra serie no lo arregla.')], s.detail).toEqual([true, true])
    expect(hard.targetWeightKg).toBe(42.5)
  })
  it('tres veces iguales con una pausa por medio no es estar estancado', () => {
    const flat = (ago: number) => day(ago, sets(40, [10, 10, 10]))
    expect(isStalled([flat(3), flat(7), flat(10)], RX, 'barbell_total', false, SOLO)).toBe(true)
    expect(isStalled([flat(3), flat(7), flat(30)], RX, 'barbell_total', false, SOLO)).toBe(false)
  })
})

describe('Decisión 5 · tres de un lado y dos del otro', () => {
  const rows = (l: number, r: number, b = 0) => [...Array.from({ length: l }, () => st({ side: 'left', weightKg: 12, reps: 10 })), ...Array.from({ length: r }, () => st({ side: 'right', weightKg: 12, reps: 10 })), ...Array.from({ length: b }, () => st({ weightKg: 12, reps: 10 }))]
  const lunge = (list: SetEntry[], ago = 1) => ses(ago, [exo(list, { id: 'zancadas_mancuernas', lt: 'dumbbell_each', ex: { unilateralSnapshot: true } })])
  it('son dos completas y una de un solo lado: ni tres, ni dos a secas', () => {
    expect(countSides(rows(3, 2))).toEqual({ full: 2, extra: 1, side: 'left' })
    expect(countSides(rows(3, 3))).toEqual({ full: 3, extra: 0, side: null })
    expect(countSides(rows(0, 2, 1))).toEqual({ full: 1, extra: 2, side: 'right' })
    expect(sideText(countSides(rows(3, 2)))).toBe('1 solo del lado izquierdo')
  })
  it('se ve en el resumen, en la semana y en cada ejercicio, y la sesión original no cambia', () => {
    const s = lunge(rows(3, 2))
    const before = structuredClone(s)
    expect(sessionTotals(s)).toMatchObject({ sets: 2, oneSide: 1, reps: 50 })
    const quads = doneByRegion([s], '2026-12-14').find((r) => r.region === 'quads')!
    expect(quads).toMatchObject({ direct: 2, oneSide: 1, days: 1 })
    expect(quads.sources[0]).toMatchObject({ sets: 2, extra: 1, side: 'left' })
    const week = weeklyRegionSets([s], 1, TODAY)[0]
    expect([week.direct.quads, week.oneSide.quads]).toEqual([2, 1])
    expect(setsText(s)).toBe('2 series y 1 de un solo lado')
    expect(setsText({ ...s, status: 'partial' })).toBe('2 de 3 series, y 1 de un solo lado')
    expect(s).toEqual(before)
  })
  it('tres por lado siguen siendo tres para el músculo; si solo se hizo un lado, el día cuenta y se dice', () => {
    expect(doneByRegion([lunge(rows(3, 3))], '2026-12-14').find((r) => r.region === 'quads')).toMatchObject({ direct: 3, oneSide: 0 })
    expect(doneByRegion([lunge(rows(3, 0))], '2026-12-14').find((r) => r.region === 'quads')).toMatchObject({ direct: 0, oneSide: 3, days: 1 })
  })
  it('un lado sin apuntar no completa la serie: no se sube, y no se compara con un día anotado de otra manera', () => {
    const h = historyFor('zancadas_mancuernas', [lunge(rows(3, 2), 3)])
    const s = suggestNext({ exerciseId: 'zancadas_mancuernas', prescription: RX, history: h, increments: DEFAULT_INCREMENTS, today: TODAY, progressionAllowed: true })
    expect([s.kind, s.cue, s.targetWeightKg]).toEqual(['repeat', 'side', 12])
    expect(sameStructure(lunge(rows(3, 3)), lunge(rows(0, 0, 3)))).toBe(false)
    expect(sameStructure(lunge(rows(3, 3)), lunge(rows(3, 2)))).toBe(true)
  })
})

describe('Decisión 7 · haberlo hecho no es dominarlo', () => {
  const curls = (k: number) => Array.from({ length: k }, (_, i) => ses(2 * (i + 1), [exo(sets(15, [12, 12, 12]), { id: 'curl_polea', lt: 'cable' })]))
  it('los días hechos, lo que declara el perfil y lo que confirma la persona van por separado', () => {
    expect(exerciseFamiliarity('curl_polea', curls(3), {})).toEqual({ level: 'some', exposures: 3, declared: null, techniqueReady: false })
    expect(exerciseFamiliarity('curl_polea', curls(4), {})).toEqual({ level: 'familiar', exposures: 4, declared: null, techniqueReady: false })
    expect(exerciseFamiliarity('curl_polea', curls(4), { knownExercises: { curl_polea: { at: 1, basis: 'history' } } })).toMatchObject({ level: 'familiar', declared: 'history', techniqueReady: true })
    // Decir que ya lo conocía no inventa días.
    expect(exerciseFamiliarity('curl_polea', [], { knownExercises: { curl_polea: { at: 1, basis: 'prior' } } })).toMatchObject({ level: 'none', exposures: 0, declared: 'prior' })
  })
  it('con cuatro días y sin confirmarlo no se proponen técnicas: se pide decirlo en su ficha', () => {
    const version = { days: [{ id: 'd', name: 'A', focus: 'custom' as const, exercises: [{ uid: 'a', exerciseId: 'curl_polea', prescription: RX }] }], schedule: [] }
    const r = techniqueCandidates(version, curls(6), { techniquesConsent: true })
    expect(r.candidates).toEqual([])
    expect(r.notes.join(' ')).toMatch(/di en su ficha que lo haces con control/)
    expect(techniqueCandidates(version, curls(6), { techniquesConsent: true, knownExercises: { curl_polea: { at: 1, basis: 'history' } } }).candidates).toHaveLength(1)
  })
})

const compound = (uid: string, exerciseId: string, o: Partial<RoutineExercise> = {}): RoutineExercise => ({ uid, exerciseId, prescription: { ...RX, rirMin: 1, restSec: 150 }, ...o })

describe('Decisión 8 · preferencia de repeticiones en superseries', () => {
  const version = (a: RoutineExercise, b: RoutineExercise) => ({ days: [{ id: 'd', name: 'Torso', focus: 'custom' as const, exercises: [a, b, compound('c', 'prensa')] }] })
  const v = version(compound('a', 'press_banca_barra', { superset: 's1' }), compound('b', 'remo_polea_baja', { superset: 's1' }))
  const state = { knownExercises: Object.fromEntries(['press_banca_barra', 'remo_polea_baja', 'prensa'].map((id) => [id, { at: 1, basis: 'prior' as const }])) }
  it('se puede elegir, pero nunca sale marcada sola', () => {
    const p = repPreview(v, [6, 8], { sessions: [], state })
    expect(p.changes.map((c) => [c.uid, c.familiar, c.on, c.pair?.name ?? null])).toEqual([['a', true, false, 'Remo en polea baja sentado'], ['b', true, false, 'Press de banca con barra'], ['c', true, true, null]])
  })
  it('cambia solo el elegido: la pareja, el orden, el descanso, las series y la superserie siguen igual', () => {
    const before = structuredClone(v)
    const p = repPreview(v, [6, 8], { sessions: [], state, pick: { a: true, c: false }, at: 5 })
    const [a, b, c] = p.days[0].exercises
    expect(a).toMatchObject({ superset: 's1', prescription: { ...v.days[0].exercises[0].prescription, repMin: 6, repMax: 8 } })
    expect([b, c]).toEqual([v.days[0].exercises[1], v.days[0].exercises[2]])
    expect(p.days[0].exercises.map((e) => e.uid)).toEqual(['a', 'b', 'c'])
    expect(p.changes[0].pair).toEqual({ name: 'Remo en polea baja sentado', dose: '8–12', on: false })
    expect(p.minutes).toEqual([{ dayId: 'd', dayName: 'Torso', before: dayDuration(v.days[0]).minutes, after: dayDuration(p.days[0]).minutes }])
    expect(v).toEqual(before)
    const both = repPreview(v, [6, 8], { sessions: [], state, pick: { a: true, b: true } })
    expect(both.changes.slice(0, 2).map((x) => x.pair?.on)).toEqual([true, true])
  })
  it('sigue comparándose solo con superseries de ese rango y no hereda kilos de otro', () => {
    const at = (ago: number, kg: number, rx: Prescription, paired: boolean) => {
      const h = day(ago, sets(kg, [rx.repMax, rx.repMax, rx.repMax]), { rx, ex: paired ? { superset: 'x' } : {} })
      if (paired) h.session.exercises.push(exo([], { id: 'remo_polea_baja', ex: { superset: 'x' } }))
      return h
    }
    const six: Prescription = { ...RX, repMin: 6, repMax: 8 }
    const first = ask([at(2, 40, RX, true)], { prescription: six, context: 'convencional|superserie' })
    expect([first.kind, first.targetWeightKg]).toEqual(['scheme_changed', undefined])
    const next = ask([at(1, 55, six, false), at(4, 47.5, six, true), at(6, 40, RX, true)], { prescription: six, context: 'convencional|superserie' })
    expect([next.kind, next.targetWeightKg]).toEqual(['increase', 50])
  })
  it('siguen fuera los bloques, la fuerza, los objetivos por serie y lo que pusiste tú', () => {
    const why = (o: Partial<RoutineExercise>) => keepReason(compound('a', 'press_banca_barra', { superset: 's1', ...o }), [6, 8])
    expect(why({})).toBe('change')
    expect(why({ technique: { method: 'drop', mode: 'extend', extra: 1 } })).toBe('block')
    expect(why({ technique: { method: 'rest_pause', mode: 'extend', extra: 1 } })).toBe('block')
    expect(why({ prescription: { ...RX, reference: true } })).toBe('strength')
    expect(why({ prescription: HEAVY })).toBe('strength')
    expect(why({ prescription: { ...RX, setGroups: [{ id: 'g', label: null, count: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 90 }] } })).toBe('groups')
    expect(why({ origin: { adaptations: [{ kind: 'range', text: 'x', at: 1 }] } })).toBe('mine')
    expect(keepReason(compound('b', 'curl_polea', { superset: 's1' }), [6, 8])).toBeNull()
  })
})

const prof = (p: Partial<Profile> = {}): Profile => ({ ...defaultProfile(), level: 'intermediate', goal: 'hypertrophy', minutesPerSession: 60, ...p })
const R = (days: [string, number, RoutineExercise[]][]): RoutineVersion => ({ id: 'v1', routineId: 'r1', version: 1, createdAt: 1, engineVersion: '2.6.0', days: days.map(([name, , exercises], i): RoutineDay => ({ id: `d${i}`, name, focus: 'custom', exercises })), schedule: days.map(([, weekday], i) => ({ weekday, dayId: `d${i}` })), rampWeeks: 0, rationale: [], warnings: [], changeNote: '' })
const chest = (sets = 3) => R([['Torso A', 0, [compound('a', 'press_banca_barra', { prescription: { ...RX, sets } }), compound('b', 'press_inclinado_mancuernas')]], ['Torso B', 3, [compound('c', 'press_pecho_maquina')]]])

describe('Decisión 6 · más series que las que propone la app sola, con vista previa y sin bloqueo', () => {
  it('de 9 a 14 de pecho: series, días, reparto y minutos; avisa de las 12 sin llamarlas máximo', () => {
    const before = chest()
    const after = { ...before, days: changeSets(changeSets(before.days, 'a', 3), 'c', 2) }
    const c = weekChange(before, after, prof())
    expect(c.regions.map((r) => [r.region, r.now, r.after, r.daysNow, r.daysAfter])).toEqual([['chest', 9, 14, 2, 2]])
    expect(c.regions[0].split).toEqual([{ name: 'lunes', sets: 9 }, { name: 'jueves', sets: 5 }])
    expect(c.days.map((d) => [d.name, d.now, d.after])).toEqual(['Torso A', 'Torso B'].map((name, i) => [name, dayDuration(before.days[i]).minutes, dayDuration(after.days[i]).minutes]))
    expect(weekChangeLines(c)[0]).toBe('Pecho: de 9 a 14 series a la semana, en 2 días: lunes 9 y jueves 5.')
    const notes = weekChangeNotes(c).join(' ')
    expect(notes).toContain('pasas de las 12 series que la app propone sola para un músculo. No es un máximo ni una meta: puedes hacerlas igual.')
    expect(`${weekChangeLines(c).join(' ')} ${notes}`).not.toMatch(/óptim|demasiad|excesiv|peligro|límite/i)
    // Quien empieza lo ve al pasar de 8; por debajo no se dice nada.
    expect(weekChange(before, after, prof({ level: 'beginner' })).limit).toBe(8)
    expect(weekChangeNotes(weekChange(before, { ...before, days: changeSets(before.days, 'a', 1) }, prof()))).toEqual([])
    expect(weekChangeNotes(weekChange(before, after, null))).toEqual([])
  })
  it('dice si un día se pasa del tiempo puesto, si cambia la frecuencia y si un día se queda vacío', () => {
    const before = chest()
    const long = weekChange(before, { ...before, days: changeSets(before.days, 'a', 9) }, prof({ minutesPerSession: 30 }))
    expect(long.late.map((x) => x.name)).toEqual(['Torso A'])
    const moved = weekChange(before, { ...before, days: before.days.map((d) => (d.id === 'd1' ? { ...d, exercises: [] } : d)) }, prof())
    expect(weekChangeLines(moved)).toContain('Pecho: de 9 a 6 series a la semana, en 1 día (antes, 2): lunes 6.')
    const gone = weekChange(before, { ...before, days: before.days.slice(0, 1), schedule: before.schedule.slice(0, 1) }, prof())
    expect(weekChangeLines(gone)).toContain('Torso B: se queda sin ejercicios.')
  })
  it('guardar 20 series de un músculo funciona y la versión anterior se conserva', async () => {
    useDatabase(`vol113-${Math.random()}`)
    const r = await createRoutine({ ...chest(), name: 'x', kind: 'custom', familiarization: null })
    const v1 = (await getRoutineBundle(r.id))!.version
    const days = changeSets(v1.days, 'a', 11)
    await saveRoutineVersion(r.id, { days: noteDoseEdits(v1.days, days, 9) }, 'Edición manual')
    const now = (await getRoutineBundle(r.id))!.version
    expect(weeklyRegionVolume(now).find((x) => x.region === 'chest')?.direct).toBe(20)
    expect((await db().routineVersions.get(v1.id))?.days).toEqual(v1.days)
    await backToVersion(r.id, v1.id)
    expect((await getRoutineBundle(r.id))!.version.days).toEqual(v1.days)
  })
  it('con objetivos por serie cambia el último grupo y el total cuadra', () => {
    const g = (id: string, count: number): SetGroup => ({ id, label: null, count, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 90 })
    const days = (groups: SetGroup[]): RoutineDay[] => [{ id: 'd', name: 'A', focus: 'custom', exercises: [compound('a', 'press_banca_barra', { prescription: { ...RX, sets: groups.reduce((x, y) => x + y.count, 0), setGroups: groups } })] }]
    const p = (d: RoutineDay[]) => [d[0].exercises[0].prescription.sets, d[0].exercises[0].prescription.setGroups?.map((x) => x.count)]
    expect(p(changeSets(days([g('x', 1), g('y', 2)]), 'a', 1))).toEqual([4, [1, 3]])
    expect(p(changeSets(days([g('x', 2), g('y', 1)]), 'a', -1))).toEqual([2, [2]])
    expect(p(changeSets(days([g('x', 1)]), 'a', -1))).toEqual([1, [1]])
  })
  it('declararse avanzado no añade ni una serie', () => {
    const total = (p: Profile) => { const g = generateRoutine(p); if (g.status !== 'ok') throw new Error('sin propuesta'); return g.draft.days.map((d) => d.exercises.map((e) => [e.exerciseId, e.prescription.sets])) }
    for (const goal of ['hypertrophy', 'mixed'] as const) expect(total(prof({ goal, experience: 'advanced' } as Partial<Profile>))).toEqual(total(prof({ goal, experience: 'intermediate' } as Partial<Profile>)))
  })
})

describe('Apartado 3 · un músculo con lo que has apuntado', () => {
  const press = (ago: number, reps: number[], o: Opt = {}) => ses(ago, [exo(sets(40, reps, o.rx?.rirMin === 0 ? null : 2), o)], o.s)
  const look = (sessions: Session[], version: RoutineVersion | null = chest()) => reviewMuscle({ region: 'chest', sessions, today: TODAY, version, routineId: 'r1' })
  const flat = (o: Opt = {}) => [15, 12, 8, 5].map((a) => press(a, [10, 10, 10], o))
  it('reúne series directas, ayuda, días, cumplimiento, tiempo, dificultad y molestias sin inventar nada', () => {
    const pain = press(9, [10, 10, 10], { ex: { painFlag: true }, s: { tolerance: { difficulty: 'hard', enoughTime: false } } })
    const half = ses(2, [exo([...sets(40, [10, 10]), st({ weightKg: 40, completed: false })]), exo(sets(50, [10, 10, 10]), { id: 'press_hombro_mancuernas', lt: 'dumbbell_each' })], { status: 'partial' })
    const f = muscleFacts({ region: 'chest', sessions: [pain, half, { ...press(3, [10, 10, 10]), isDemo: true }], today: TODAY, version: chest(), routineId: 'r1' })
    expect(f.weeks.map((w) => [w.monday, w.direct, w.days, w.current])).toEqual([['2026-12-07', 3, 1, false], ['2026-12-14', 2, 1, true]])
    expect(f.planned).toEqual({ direct: 9, help: 0, days: 2 })
    expect([f.done, f.sessions]).toEqual([{ done: 5, planned: 6 }, 2])
    expect(f.feel).toEqual({ answered: 1, hard: 1, veryHard: 0, discomfort: 0, noTime: 1 })
    expect(f.pain).toEqual([{ exerciseId: 'press_banca_barra', name: 'Press de banca', dates: ['2026-12-07'] }])
    expect(f.time.map((t) => [t.name, t.minutes, t.usual])).toEqual([['Torso A', dayDuration(chest().days[0]).minutes, null], ['Torso B', dayDuration(chest().days[1]).minutes, null]])
    const triceps = muscleFacts({ region: 'triceps', sessions: [pain, half], today: TODAY, version: chest() })
    expect([triceps.weeks.at(-1)?.direct, triceps.weeks.at(-1)?.help, triceps.planned]).toEqual([0, 5, { direct: 0, help: 9, days: 0 }])
  })
  it('con menos de tres días iguales no opina', () => {
    const r = look([press(8, [10, 10, 10]), press(4, [10, 10, 10])])
    expect([r.advice, r.facts.trends[0].way]).toEqual(['few', 'few'])
    expect(r.why).toContain('hacen falta tres días iguales de un mismo ejercicio y el que más lleva es press de banca, con 2')
    expect(look([]).advice).toBe('few')
  })
  it('si vas a más, seguir igual; un último día peor no lo cambia, y subir de peso cuenta como ir a más', () => {
    expect(look([press(12, [9, 9, 9]), press(8, [10, 10, 9]), press(4, [11, 10, 10])])).toMatchObject({ advice: 'keep', why: 'Con las series de ahora vas a más en press de banca. No hace falta cambiar nada.' })
    const dip = look([press(12, [9, 9, 9]), press(8, [11, 10, 10]), press(4, [8, 8, 8])])
    expect([dip.advice, dip.facts.trends[0].way, dip.facts.trends[0].text]).toEqual(['keep', 'up', '4 repeticiones más con 40 kg, aunque el último día fue peor'])
    const heavier = look([press(12, [12, 12, 12]), ses(8, [exo(sets(42.5, [9, 8, 8]))]), ses(4, [exo(sets(42.5, [10, 9, 9]))])])
    expect([heavier.facts.trends[0].way, heavier.facts.trends[0].text]).toEqual(['up', 'de 40 kg a 42,5 kg'])
  })
  it('estancado haciéndolo todo y sin molestias: una más es algo que se puede probar, no una orden', () => {
    const r = look(flat())
    expect(r.advice).toBe('more')
    expect(r.why).toMatch(/4 días sin mejorar en press de banca, haciendo las series que tocan y sin molestias apuntadas\. Si ya descansas lo suficiente, una serie más es algo que puedes probar/)
  })
  it('nunca propone más por tener tiempo de sobra, por ser avanzado o porque pasen semanas', () => {
    // El perfil ni siquiera entra en la cuenta: con el tiempo o el nivel que sea, mejorando la respuesta es seguir igual.
    const up = Array.from({ length: 9 }, (_, i) => press(30 - i * 3, [8 + Math.floor(i / 3), 8, 8]))
    expect(look(up).advice).toBe('keep')
    expect(look(Array.from({ length: 2 }, (_, i) => press(28 - i * 20, [10, 10, 10]))).advice).toBe('few')
  })
  it('antes pesan las molestias, los días muy duros y lo que no se llega a hacer', () => {
    const hurt = [press(12, [10, 10, 10]), press(8, [10, 10, 10], { ex: { painFlag: true } }), press(4, [10, 10, 10], { ex: { painFlag: true } })]
    expect(look(hurt)).toMatchObject({ advice: 'less', why: expect.stringMatching(/te molestó 2 días\. Lo primero es cambiar ese ejercicio/) })
    const tough = flat().map((s, i) => (i > 1 ? { ...s, tolerance: { difficulty: 'very_hard' as const } } : s))
    expect(look(tough)).toMatchObject({ advice: 'less', why: expect.stringMatching(/Dos de los tres últimos días fueron muy duros/) })
    const short = [12, 8, 4].map((a) => ses(a, [exo([...sets(40, [10]), st({ completed: false }), st({ completed: false })])], { status: 'partial' }))
    expect(look(short)).toMatchObject({ advice: 'less', why: expect.stringMatching(/3 de las 9 series que tocaban/) })
    const once = flat().map((s, i) => (i === 1 ? { ...s, exercises: [{ ...s.exercises[0], painFlag: true }] } : s))
    expect(look(once).advice).toBe('keep')
    expect(look(flat().map((s, i) => (i === 0 ? { ...s, tolerance: { difficulty: 'very_hard' as const } } : s))).advice).toBe('keep')
  })
  it('si va a menos no culpa a nada ni manda añadir; con una pausa por medio, no compara', () => {
    const r = look([press(12, [11, 11, 11]), press(8, [10, 9, 9]), press(4, [9, 9, 8])])
    expect([r.advice, r.facts.trends[0].way]).toEqual(['keep', 'down'])
    expect(r.why).toMatch(/Los datos no dicen por qué/)
    expect(look([press(29, [10, 10, 10]), press(5, [10, 10, 10]), press(2, [10, 10, 10])]).facts.trends[0]).toMatchObject({ way: 'few', times: 2 })
  })
  it('ninguna respuesta habla de recuperación, fatiga o crecimiento ni usa porcentajes', () => {
    const all = [look([]), look(flat()), look([press(12, [9, 9, 9]), press(8, [10, 10, 9]), press(4, [11, 10, 10])])]
    for (const r of all) expect(r.why).not.toMatch(/recuper|fatiga|crec|%|óptim/i)
  })
  it('al añadir una serie empieza otra comparación: no vuelve a proponer otra enseguida', () => {
    const four: Prescription = { ...RX, sets: 4 }
    const r = look([...flat().slice(0, 3), press(2, [10, 10, 10, 10], { rx: four })])
    expect(r.advice).toBe('few')
  })
  it('qué se puede tocar: ejercicios directos con series normales; quitar nunca deja uno a cero', () => {
    const v = R([['A', 0, [compound('a', 'press_banca_barra', { prescription: { ...RX, sets: 1 } }), compound('b', 'press_inclinado_mancuernas', { technique: { method: 'drop', mode: 'extend', extra: 1 } }), compound('x', 'prensa')]], ['B', 3, [compound('c', 'press_pecho_maquina')]]])
    expect(setTargets(v, 'chest', 1).map((t) => t.uid)).toEqual(['a', 'c'])
    expect(setTargets(v, 'chest', -1).map((t) => t.uid)).toEqual(['c'])
    expect([firstTarget(v, 'chest', 1)?.uid, firstTarget(v, 'chest', -1)?.uid, firstTarget(v, 'biceps', 1)]).toEqual(['c', 'c', null])
  })
  it('comparar dos veces: peso, repeticiones, ayuda y cambios que no se pueden resumir', () => {
    const way = (a: SetEntry[], b: SetEntry[], lt: LoadType = 'barbell_total') => compareTimes(day(1, a, { lt }), day(5, b, { lt }), RX, false).way
    expect(way(sets(40, [10, 10, 10]), sets(40, [10, 9, 9]))).toBe('up')
    expect(way(sets(40, [10, 10, 10], 4), sets(40, [10, 10, 10], 2))).toBe('up')
    expect(way(sets(40, [9, 9, 9]), sets(40, [10, 9, 9]))).toBe('down')
    expect(way(sets(45, [6, 6, 6]), sets(40, [12, 12, 12]))).toBe('mixed')
    expect(way(sets(37.5, [12, 12, 12]), sets(40, [9, 9, 9]))).toBe('mixed')
    expect(way(sets(37.5, [9, 9, 9]), sets(40, [9, 9, 9]))).toBe('down')
    const help = (kg: number, r: number) => [1, 2, 3].map(() => st({ assistKg: kg, reps: r, rir: 2 }))
    expect([way(help(15, 9), help(20, 9), 'assisted'), way(help(25, 9), help(20, 9), 'assisted')]).toEqual(['up', 'down'])
  })
  it('la revisión de fase ya no ofrece otra serie solo porque hayan pasado semanas', () => {
    // Con 90 minutos, la 1.22 ya pone cuatro series en cada press y no queda ninguna que ofrecer: se mira con 45.
    const p = prof({ priorityRegions: ['chest'], minutesPerSession: 45 })
    const g = generateRoutine(p)
    if (g.status !== 'ok') throw new Error('sin propuesta')
    const yes = { control: true, tolerance: true, time: true }
    expect(reviewProposal(g.draft, p, yes, () => ({ ok: false, why: 'Vas a más.' }))).toEqual({ extra: null, notes: ['Pecho. Vas a más.'] })
    expect(reviewProposal(g.draft, p, yes, () => ({ ok: true, why: '' })).extra?.region).toBe('chest')
  })
})

describe('Compatibilidad · lo guardado con versiones anteriores', () => {
  beforeEach(() => { useDatabase(`rev113-${Math.random()}`) })
  it('una declaración hecha en la 1.12 se respeta tal cual: no se borra ni se reinterpreta', () => {
    const state = { knownExercises: { press_banca_barra: { at: 5, basis: 'prior' as const } }, log: [{ at: 5, text: 'Dijiste que ya conocías: Press de banca con barra' }] }
    expect(exerciseFamiliarity('press_banca_barra', [], state)).toMatchObject({ declared: 'prior', level: 'none' })
    const v = { days: [{ id: 'd', name: 'A', focus: 'custom' as const, exercises: [compound('a', 'press_banca_barra')] }] }
    const before = structuredClone(state)
    expect(repPreview(v, [6, 8], { sessions: [], state }).changes[0]).toMatchObject({ familiar: true, on: true })
    expect(state).toEqual(before)
  })
  it('sesiones antiguas sin ficha, sin dificultad y sin marcas: se leen y no cambian', () => {
    const old = [ses(40, [exo(sets(40, [10, 10, 10]), { ex: { prescription: null } })], { engineVersion: '1.0.0' }), ses(5, [exo(sets(40, [10, 10, 10], null))], { engineVersion: '2.1.0' })]
    const before = structuredClone(old)
    expect(() => { muscleFacts({ region: 'chest', sessions: old, today: TODAY, version: chest() }); ask(historyFor('press_banca_barra', old)) }).not.toThrow()
    expect(old).toEqual(before)
  })
  it('las superseries de las 38 plantillas: elegir todos sus básicos no rompe parejas, orden ni descansos', () => {
    let pairs = 0
    for (const r of RECIPES) {
      const d = buildFromRecipe(r, prof({ minutesPerSession: 90 }), { learningDone: true }).draft
      // Se empareja a mano lo que va seguido, como haría la persona en el editor.
      const days = d.days.map((x) => ({ ...x, exercises: x.exercises.map((e, i) => (i < 2 ? { ...e, superset: `p-${x.id}` } : e)) }))
      const all = repPreview({ days }, [8, 10], { sessions: [], state: {} })
      const p = repPreview({ days }, [8, 10], { sessions: [], state: {}, pick: Object.fromEntries(all.changes.map((c) => [c.uid, true])) })
      pairs += p.changes.filter((c) => c.pair).length
      p.days.forEach((x, i) => x.exercises.forEach((e, j) => {
        const was = days[i].exercises[j]
        expect([e.uid, e.superset, e.prescription.sets, e.prescription.restSec, e.prescription.rirMin]).toEqual([was.uid, was.superset, was.prescription.sets, was.prescription.restSec, was.prescription.rirMin])
      }))
    }
    expect(pairs).toBeGreaterThan(30)
  })
})
