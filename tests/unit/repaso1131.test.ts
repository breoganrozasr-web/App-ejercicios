import { describe, expect, it } from 'vitest'
import { generateRoutine } from '../../src/domain/engine/generator'
import { REVIEW_MAX_SETS } from '../../src/domain/engine/params'
import { blockAdvice, easeText, suggestNext, type HistoryItem, type Suggestion } from '../../src/domain/engine/progression'
import { RECIPES, buildFromRecipe } from '../../src/domain/engine/recipes'
import { describeChanges } from '../../src/domain/corrections'
import { firstTarget, muscleFacts, reviewMuscle } from '../../src/domain/muscleReview'
import { plannedMinutes, usualPace, workSets } from '../../src/domain/pace'
import { DEFAULT_INCREMENTS, defaultProfile } from '../../src/domain/profile'
import { reviewProposal } from '../../src/domain/program'
import { repPreview } from '../../src/domain/repPreference'
import { afterPain, dropOnePending, painSince, pendingAgain, togglePain, unmarkSet } from '../../src/domain/sessionEdits'
import { adoptLoad, leaveLoad, missingField, workPlaceholder } from '../../src/domain/setEntry'
import { loadOption, suggestionLine } from '../../src/domain/suggestionLine'
import { makeBlockSet, nextSide, sideName } from '../../src/domain/techniques'
import type { LoadType, Prescription, Profile, Region, RoutineDay, RoutineExercise, RoutineVersion, Session, SessionExercise, SetEntry } from '../../src/domain/types'
import { addDays, formatNumber } from '../../src/domain/util'

/**
 * 1.13.1 · Repaso del encargo del 16/12/2026 punto por punto, con la 1.13.0 delante. Lo que faltaba: la molestia marcada HOY,
 * los días por debajo del rango cuando no se anotan kilos, el lado de cada serie guardada y las razones que no eran la de verdad.
 */

const TODAY = '2026-12-17'
const RX: Prescription = { sets: 3, repMin: 8, repMax: 12, rirMin: 2, rirMax: 3, restSec: 120, warmupSets: 0 }
const SOLO = 'convencional|individual'
let n = 0
const st = (p: Partial<SetEntry> = {}): SetEntry => ({ id: `w${n++}`, kind: 'work', weightKg: null, reps: null, rir: null, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: true, completedAt: 1, ...p })
const todo = (p: Partial<SetEntry> = {}) => st({ completed: false, completedAt: null, ...p })
interface Opt { lt?: LoadType; id?: string; rx?: Prescription; ex?: Partial<SessionExercise>; s?: Partial<Session> }
const exo = (list: SetEntry[], o: Opt = {}): SessionExercise => ({ uid: `u${n++}`, exerciseId: o.id ?? 'press_banca_barra', nameSnapshot: o.id ?? 'Press de banca', loadTypeSnapshot: o.lt ?? 'barbell_total', unilateralSnapshot: false, prescription: o.rx ?? RX, sets: list, notes: '', painFlag: false, ...o.ex })
const ses = (ago: number, exercises: SessionExercise[], s: Partial<Session> = {}): Session => {
  const date = addDays(TODAY, -ago)
  return { id: `s${n++}`, status: 'completed', routineId: null, routineVersionId: null, dayId: null, title: 't', date, startedAt: Date.parse(`${date}T18:00:00`), endedAt: 1, pausedAt: null, pausedTotalMs: 0, exercises, notes: '', rampApplied: false, engineVersion: '2.6.0', updatedAt: 1, rest: null, ...s }
}
const day = (ago: number, list: SetEntry[], o: Opt = {}): HistoryItem => {
  const session = ses(ago, [exo(list, o)], o.s)
  return { date: session.date, session, ex: session.exercises[0] }
}
const ask = (id: string, h: HistoryItem[], o: Partial<Parameters<typeof suggestNext>[0]> = {}): Suggestion => suggestNext({ exerciseId: id, prescription: RX, history: [...h].sort((a, b) => (a.date < b.date ? 1 : -1)), increments: DEFAULT_INCREMENTS, today: TODAY, progressionAllowed: true, context: SOLO, ...o })
const LOADS = ['weightKg', 'assistKg', 'addedKg'] as const
const kilos = (x: Partial<SetEntry> | Suggestion) => LOADS.map((k) => (x as Partial<SetEntry>)[k] ?? null)

describe('Decisión 1 · la molestia marcada hoy', () => {
  const bench = day(3, [10, 10, 10].map((reps) => st({ weightKg: 40, reps, rir: 2 })))
  it('lo que queda no lleva peso puesto, ni opción, ni subida, diga lo que diga el historial', () => {
    const top = day(3, [12, 12, 12].map((reps) => st({ weightKg: 40, reps, rir: 2 })))
    for (const h of [[], [bench], [top], [day(30, [st({ weightKg: 40, reps: 12, rir: 2 })])]]) for (const o of [{}, { progressionAllowed: false }, { familiarization: { index: 1, total: 4 } }]) {
      const s = ask('press_banca_barra', h, { ...o, painToday: true })
      expect([s.kind, s.painNow, s.fresh, s.targetWeightKg, loadOption(s)]).toEqual(['paused_pain', true, true, undefined, null])
      const fill = workPlaceholder({ lt: 'barbell_total', sug: s, last: h[0]?.ex.sets[0], repMin: 8 })
      expect([fill.weightKg, missingField({ ...todo(), ...fill }, 'barbell_total')]).toEqual([undefined, 'weightKg'])
      expect(suggestionLine(s, 'barbell_total')).toBe('Te molesta: elige tú el peso')
      expect(s.detail).toMatch(/Baja el peso o cambia de ejercicio\. Las series que quedan no llevan peso puesto/)
    }
  })
  it('marcarla vacía los kilos de lo que falta; lo hecho, los calentamientos y los bloques sin nada escrito no se tocan', () => {
    const block = makeBlockSet('drop', 'routine')
    const e = exo([todo({ kind: 'warmup', weightKg: 20 }), st({ weightKg: 42.5, reps: 8, completedAt: 100 }), todo({ weightKg: 42.5, reps: 9 }), todo({ blank: ['weightKg', 'reps'] }), block])
    const on = togglePain(e, 200)
    expect([on.painFlag, on.painAt]).toEqual([true, 200])
    expect(on.sets.map((x) => [x.weightKg, x.reps, x.blank ?? null])).toEqual([[20, null, null], [42.5, 8, null], [null, 9, null], [null, null, ['reps']], [null, null, null]])
    expect(on.sets[4]).toBe(block)
    // En un bloque a medias: fuera los kilos que se estaban escribiendo; los tramos hechos y las repeticiones, igual.
    const half: SetEntry = { ...block, block: { ...block.block!, segments: [{ id: 'a', weightKg: 40, reps: 10, rir: 1, pauseSec: null, completedAt: 150 }], draft: { weightKg: 30, reps: 6, rir: 2 } } }
    expect(togglePain(exo([half]), 200).sets[0].block).toEqual({ ...half.block, draft: { weightKg: null, reps: 6, rir: 2 } })
    const off = togglePain(on, 300)
    expect([off.painFlag, 'painAt' in off]).toEqual([false, false])
    expect(off.sets).toBe(on.sets)
  })
  it('el peso que eliges después vuelve a servir para las siguientes; el de antes, no', () => {
    const since = painSince([exo([], { ex: { painFlag: true, painAt: 200 } })], 'press_banca_barra')
    expect([afterPain(since, 100), afterPain(since, 200), afterPain(since, 250), afterPain(since, null), afterPain(null, null)]).toEqual([false, false, true, false, true])
    const s = ask('press_banca_barra', [bench], { painToday: true })
    const done = [st({ weightKg: 40, reps: 10, completedAt: 100 }), st({ weightKg: 30, reps: 10, completedAt: 250 })]
    const next = (list: SetEntry[]) => workPlaceholder({ lt: 'barbell_total', sug: s, prevWork: list.filter((x) => afterPain(since, x.completedAt)).pop(), repMin: 8 })
    expect([next(done.slice(0, 1)).weightKg, next(done).weightKg]).toEqual([undefined, 30])
  })
  it('una serie hecha antes, si vuelve a quedar pendiente (desmarcarla, duplicarla), tampoco lleva sus kilos; lo que elegiste después, sí', () => {
    const warm = st({ kind: 'warmup', weightKg: 20, completedAt: 50 })
    const [first, second, last] = [st({ weightKg: 40, reps: 10, rir: 2, completedAt: 100 }), st({ weightKg: 30, reps: 9, completedAt: 250 }), todo({ weightKg: 25 })]
    const e = exo([warm, first, second, last], { ex: { painFlag: true, painAt: 200 } })
    const open = ses(0, [e], { status: 'active' })
    const after = (id: string, s = open) => { const x = unmarkSet(s, e.uid, id).exercises[0].sets.find((y) => y.id === id) as SetEntry; return [x.weightKg, x.reps, x.rir, x.completed, x.completedAt] }
    expect([after(first.id), after(second.id), after(warm.id)]).toEqual([[null, 10, 2, false, null], [30, 9, null, false, null], [20, null, null, false, null]])
    // Sin molestia, desmarcar conserva lo escrito, como siempre.
    expect(after(first.id, { ...open, exercises: [{ ...e, painFlag: false, painAt: undefined }] })).toEqual([40, 10, 2, false, null])
    expect([pendingAgain(first, 200).weightKg, pendingAgain(second, 200).weightKg, pendingAgain(last, 200).weightKg, pendingAgain(first, null).weightKg]).toEqual([null, 30, 25, 40])
    const block = { ...makeBlockSet('drop', 'routine'), completed: true, completedAt: 100 }
    expect(pendingAgain(block, 200).block).toBe(block.block)
  })
  it('vale aunque el ejercicio esté dos veces en la lista o se marcara con una versión que no guardaba la hora', () => {
    const a = exo([], { ex: { painFlag: true, painAt: 50 } })
    expect(painSince([a, exo([])], 'press_banca_barra')).toBe(50)
    expect(painSince([a], 'prensa')).toBeNull()
    expect(painSince([exo([])], 'press_banca_barra')).toBeNull()
    expect(afterPain(painSince([exo([], { ex: { painFlag: true } })], 'press_banca_barra'), 9e15)).toBe(false)
  })
  it('cada forma de anotar, con sus palabras; y el cardio tampoco propone sumar minutos', () => {
    const line = (id: string, lt: LoadType) => [suggestionLine(ask(id, [], { painToday: true }), lt), ask(id, [], { painToday: true }).detail]
    expect(line('fondos_asistidos', 'assisted')[0]).toBe('Te molesta: elige tú la ayuda')
    expect(line('fondos_asistidos', 'assisted')[1]).toMatch(/Pon más ayuda.*no llevan ayuda puesta: la que elijas/)
    expect(line('flexiones', 'bodyweight')).toEqual(['Te molesta: haz menos o cambia', 'Has marcado una molestia. Haz menos repeticiones o cambia de ejercicio. Si el dolor sigue, consulta a un profesional sanitario.'])
    expect(line('plancha_frontal', 'time')[1]).toMatch(/Aguanta menos o cambia de ejercicio/)
    expect(line('curl_banda', 'band')[1]).toMatch(/Usa una banda más suave/)
    const CARDIO: Prescription = { sets: 1, repMin: 0, repMax: 0, rirMin: 0, rirMax: 0, restSec: 0, warmupSets: 0, unit: 'time', timeMinSec: 600, timeMaxSec: 1200 }
    const run = (pain: boolean) => ask('cinta', [day(2, [st({ durationSec: 1500 })], { id: 'cinta', lt: 'time', rx: CARDIO, ex: { painFlag: pain } })], { prescription: CARDIO })
    expect([run(false).kind, run(false).targetTimeSec]).toEqual(['cardio', 1500])
    expect([run(true).kind, run(true).targetTimeSec, run(true).fresh]).toEqual(['paused_pain', undefined, true])
    expect(run(true).detail).toMatch(/Ve más suave/)
    expect(easeText('bodyweight', { loaded: true })).toBe('Baja el peso o cambia de ejercicio.')
  })
  it('un bloque tampoco recupera el peso que molestó', () => {
    const drop = (): SetEntry => { const b = makeBlockSet('drop', 'routine'); return { ...b, completed: true, completedAt: 1, block: { ...b.block!, ended: 'complete', segments: [{ id: 'a', weightKg: 40, reps: 10, rir: 1, pauseSec: null, completedAt: 1 }, { id: 'b', weightKg: 30, reps: 8, rir: 1, pauseSec: 10, completedAt: 2 }] } } }
    const h = [day(3, [drop()], { id: 'extension_cuadriceps', lt: 'machine' })]
    const first = (hold: boolean) => blockAdvice(makeBlockSet('drop', 'routine'), 'machine', h, formatNumber, { today: TODAY, hold }).firstLoad
    expect([first(false), first(true)]).toEqual([40, null])
  })
})

describe('Decisión 4 · por debajo del rango, se anote como se anote', () => {
  const low = (f: Partial<SetEntry>, o: Opt) => (ago: number) => day(ago, [5, 5, 4].map((reps) => st({ ...f, reps, rir: 1 })), o)
  it('con lastre: se dice cuántas van y bajar un paso es una opción que nada aplica solo', () => {
    const w = low({ addedKg: 10 }, { id: 'dominadas', lt: 'bodyweight' })
    const one = ask('dominadas', [w(3)])
    expect([one.kind, one.below, one.targetAddedKg, one.altAddedKg, one.altReason]).toEqual(['repeat', 1, 10, 8, 'easier'])
    expect(suggestionLine(one, 'bodyweight')).toBe('Repite +10 kg o baja un poco')
    expect(one.detail).toMatch(/Hiciste 5\/5\/4 con \+10 kg y el rango empieza en 8\. Un día suelto no dice mucho: repite\. Si lo ves lejos, baja a \+8 kg/)
    const three = ask('dominadas', [w(3), w(6), w(9)])
    expect([three.kind, three.below, loadOption(three)?.label]).toEqual(['repeat', 3, 'Bajar a +8 kg'])
    expect(suggestionLine(three, 'bodyweight')).toBe('Van 3 veces sin llegar a 8')
    // Con el lastre más pequeño, el paso siguiente es ninguno, y se puede volver.
    const last = ask('dominadas', [low({ addedKg: 2 }, { id: 'dominadas', lt: 'bodyweight' })(3)])
    const o = loadOption(last)!
    expect([last.altAddedKg, o.label, o.line, o.back]).toEqual([0, 'Hacerlo sin lastre', 'Hoy, sin lastre', 'Volver a +2 kg'])
    const rows = { sets: [todo(), todo()] }
    const ids = rows.sets.map((x) => x.id)
    const chosen = adoptLoad(rows, o.field, o.from, o.to, ids)
    expect(chosen.sets.map((x) => [x.addedKg, x.completed])).toEqual([[0, false], [0, false]])
    expect(leaveLoad(chosen, o.field, o.from, o.to, ids).sets.map((x) => x.addedKg)).toEqual([null, null])
  })
  it('con ayuda, lo fácil es más ayuda: en la máquina y en el peso corporal', () => {
    for (const [id, lt] of [['fondos_asistidos', 'assisted'], ['dominadas', 'bodyweight']] as const) {
      const w = low({ assistKg: 20 }, { id, lt })
      const one = ask(id, [w(3)])
      const step = lt === 'assisted' ? DEFAULT_INCREMENTS.machineKg : DEFAULT_INCREMENTS.dumbbellKg
      expect([one.below, one.targetAssistKg, one.altAssistKg, one.altReason]).toEqual([1, 20, 20 + step, 'easier'])
      expect([suggestionLine(one, lt), loadOption(one)?.label, loadOption(one)?.line]).toEqual(['Ayuda: 20 kg, o un poco más', `Subir la ayuda a ${formatNumber(20 + step)} kg`, `Hoy, ${formatNumber(20 + step)} kg de ayuda`])
      expect(ask(id, [w(3), w(6)]).detail).toContain(`Puedes subir la ayuda a ${formatNumber(20 + step)} kg y buscar 8 con margen, o repetir descansando más. Tú decides.`)
    }
  })
  it('sin nada que bajar (peso corporal, barra vacía, bandas) se ofrece otra variante, con su botón si la hay', () => {
    const body = ask('flexiones', [low({}, { id: 'flexiones', lt: 'bodyweight' })(3)])
    expect([body.below, body.easierExerciseId, loadOption(body), suggestionLine(body, 'bodyweight')]).toEqual([1, 'flexiones_rodillas', null, 'Repite igual: no llegas a 8'])
    expect(body.detail).toContain('Si lo ves lejos, pasa a «Flexiones con rodillas apoyadas»; otra serie no lo arregla.')
    const bar = ask('press_banca_barra', [3, 6].map(low({ weightKg: 20 }, {})))
    expect([bar.below, bar.targetWeightKg, bar.altWeightKg, bar.easierExerciseId]).toEqual([2, 20, undefined, 'press_pecho_maquina'])
    const band = ask('curl_banda', [low({ bandLabel: 'roja' }, { id: 'curl_banda', lt: 'band' })(3)])
    expect([band.below, band.easierExerciseId]).toEqual([1, undefined])
    expect(band.detail).toContain('usa una banda más suave')
    // Una variante que no está en tu material no se ofrece.
    const none = ask('flexiones', [low({}, { id: 'flexiones', lt: 'bodyweight' })(3)], { available: () => false })
    expect([none.easierExerciseId, none.detail.includes('elige un ejercicio más fácil')]).toEqual([undefined, true])
  })
  it('con pesos distintos en las series también se dice, y cada fila conserva el suyo', () => {
    const w = (ago: number) => day(ago, [[45, 5], [42.5, 5], [40, 6]].map(([weightKg, reps]) => st({ weightKg, reps, rir: 2 })))
    const one = ask('press_banca_barra', [w(3)])
    expect([one.kind, one.below, loadOption(one), suggestionLine(one, 'barbell_total')]).toEqual(['mixed_loads', 1, null, 'Cada serie, con su peso'])
    expect(one.detail).toContain('Ninguna llegó a 8: repite o baja un paso donde más te costó.')
    const two = ask('press_banca_barra', [w(3), w(6)])
    expect([two.below, suggestionLine(two, 'barbell_total')]).toEqual([2, 'Van 2 veces sin llegar a 8'])
    expect(ask('press_banca_barra', [day(3, [[45, 9], [42.5, 9], [40, 10]].map(([weightKg, reps]) => st({ weightKg, reps, rir: 2 })))]).below).toBeUndefined()
  })
  it('con kilos todo sigue como en la 1.13.0, y llegar al rango en una serie ya no es estar por debajo', () => {
    const s = ask('press_banca_barra', [low({ weightKg: 42.5 }, {})(3)])
    expect([s.altWeightKg, s.altReason, suggestionLine(s, 'barbell_total')]).toEqual([40, 'easier', 'Repite 42,5 kg o baja un poco'])
    expect(ask('dominadas', [day(3, [8, 6, 5].map((reps) => st({ addedKg: 10, reps, rir: 2 })), { id: 'dominadas', lt: 'bodyweight' })]).below).toBeUndefined()
  })
  it('lo que se propone si te estancas no habla de bajar kilos que no hay', () => {
    const flat = (id: string, lt: LoadType, f: Partial<SetEntry>) => ask(id, [3, 6, 9].map((a) => day(a, [9, 9, 9].map((reps) => st({ ...f, reps, rir: 0 })), { id, lt }))).options?.[1]
    expect(flat('press_banca_barra', 'barbell_total', { weightKg: 40 })).toBe('Bajar un poco el peso y volver a subir')
    expect(flat('dominadas', 'bodyweight', { addedKg: 5 })).toBe('Bajar un poco el peso y volver a subir')
    expect(flat('fondos_asistidos', 'assisted', { assistKg: 20 })).toBe('Poner algo más de ayuda y volver a quitarla')
    expect(flat('flexiones', 'bodyweight', {})).toBe('Hacer alguna repetición menos y volver a subir')
    expect(flat('curl_banda', 'band', { bandLabel: 'roja' })).toBe('Usar una banda más suave y volver a la de ahora')
  })
})

describe('Decisión 5 · cada lado, a la vista y sin contar doble', () => {
  const L = (p: Partial<SetEntry> = {}) => todo({ side: 'left', ...p })
  const R = (p: Partial<SetEntry> = {}) => todo({ side: 'right', ...p })
  it('el tiempo cuenta tres por lado como tres: lo mismo que los dos lados a la vez', () => {
    const list = (bySide: boolean) => (bySide ? [0, 1, 2].flatMap(() => [st({ side: 'left', weightKg: 12, reps: 10 }), st({ side: 'right', weightKg: 12, reps: 10 })]) : [0, 1, 2].map(() => st({ weightKg: 12, reps: 10 })))
    const lunge = (ago: number, bySide: boolean) => {
      const s = ses(ago, [exo(list(bySide), { id: 'zancadas_mancuernas', lt: 'dumbbell_each', ex: { unilateralSnapshot: true } })], { routineId: 'r', dayId: 'd' })
      s.exercises[0].sets.forEach((x, i, all) => { x.completedAt = s.startedAt + ((i + 1) * 20 * 60000) / all.length })
      return { ...s, endedAt: s.startedAt + 22 * 60000 }
    }
    expect(plannedMinutes(lunge(1, true))).toBe(plannedMinutes(lunge(1, false)))
    expect([workSets(lunge(1, true)), workSets(lunge(1, false))]).toEqual([3, 3])
    expect(workSets({ exercises: [exo([st({ side: 'left' }), st({ side: 'left' }), st({ side: 'right' })])] })).toBe(2)
    expect(usualPace([2, 5, 8].map((a) => lunge(a, true)), 'r', 'd', 3)).toMatchObject({ minutes: 20, n: 3 })
  })
  it('al añadir una serie por lados toca el lado que va por detrás', () => {
    expect(nextSide([todo(), todo()])).toBe('both')
    expect(nextSide([])).toBe('both')
    expect([nextSide([L()]), nextSide([L(), R()]), nextSide([R(), L()]), nextSide([L(), R(), L()]), nextSide([todo({ kind: 'warmup' }), R()])]).toEqual(['right', 'left', 'right', 'right', 'left'])
  })
  it('«quitar una serie pendiente» quita la pareja entera y siempre deja una', () => {
    const six = [L(), R(), L(), R(), L(), R()]
    expect(dropOnePending(six)).toEqual(six.slice(0, 4))
    const half = [st({ side: 'left' }), R(), L(), R()]
    expect(dropOnePending(half)).toEqual([half[0], half[1]])
    expect(dropOnePending([L(), R()])).toBeNull()
    const both = [st(), todo(), todo(), todo({ kind: 'warmup' })]
    expect(dropOnePending(both)).toEqual([both[0], both[1], both[3]])
    expect(dropOnePending([st(), todo()])).toBeNull()
    // Un bloque empezado no se quita.
    const block = makeBlockSet('drop', 'routine')
    const started = { ...block, block: { ...block.block!, segments: [{ id: 'a', weightKg: 40, reps: 10, rir: null, pauseSec: null, completedAt: 1 }] } }
    expect(dropOnePending([todo(), started])).toBeNull()
  })
  it('al corregir se sabe de qué lado es cada serie', () => {
    const s = ses(1, [exo([st({ id: 'a', side: 'left', reps: 10 }), st({ id: 'b', side: 'right', reps: 9 })], { id: 'zancada_atras_peso_corporal', lt: 'bodyweight' })])
    expect(describeChanges(s, [{ exerciseUid: s.exercises[0].uid, setId: 'b', field: 'reps', from: 9, to: 10 }], formatNumber)).toEqual(['zancada_atras_peso_corporal, serie 2 (dcho.): 9 → 10 rep'])
    expect([sideName(st({ side: 'left' })), sideName(st())]).toEqual([' (izq.)', ''])
  })
})

const compound = (uid: string, exerciseId: string, o: Partial<RoutineExercise> = {}): RoutineExercise => ({ uid, exerciseId, prescription: { ...RX, rirMin: 1, restSec: 150 }, ...o })
const routine = (days: [string, number[], RoutineExercise[]][]): RoutineVersion => ({ id: 'v', routineId: 'r', version: 1, createdAt: 1, engineVersion: '2.6.0', days: days.map(([name, , exercises]): RoutineDay => ({ id: name, name, focus: 'custom', exercises })), schedule: days.flatMap(([name, when]) => when.map((weekday) => ({ weekday, dayId: name }))), rampWeeks: 0, rationale: [], warnings: [], changeNote: '' })

describe('Decisiones 2 y 8 · la vista previa de repeticiones dice lo mismo que la pantalla de entrenar', () => {
  const six: Prescription = { ...RX, repMin: 6, repMax: 8 }
  const v = { days: [{ id: 'd', name: 'A', focus: 'custom' as const, exercises: [compound('a', 'press_banca_barra')] }] }
  const at = (ago: number, pain = false) => {
    const old = day(ago, [8, 8, 8].map((reps) => st({ weightKg: 50, reps, rir: 2 })), { rx: six, ex: { painFlag: pain } })
    const near = day(1, [10, 10, 10].map((reps) => st({ weightKg: 40, reps, rir: 2 })))
    const c = repPreview(v, [6, 8], { sessions: [old.session, near.session], state: {}, today: TODAY }).changes[0]
    return { stale: c.stale, since: c.since, train: ask('press_banca_barra', [old, near], { prescription: six }).kind }
  }
  it('a los 20 días sigue desde entonces; a los 21 o tras una molestia, el peso lo eliges tú', () => {
    expect(at(20)).toEqual({ stale: null, since: addDays(TODAY, -20), train: 'increase' })
    expect(at(21)).toEqual({ stale: 'old', since: addDays(TODAY, -21), train: 'range_idle' })
    expect(at(5, true)).toEqual({ stale: 'pain', since: addDays(TODAY, -5), train: 'paused_pain' })
    expect(repPreview(v, [6, 8], { sessions: [], state: {}, today: TODAY }).changes[0]).toMatchObject({ since: null, stale: null })
  })
})

describe('Apartado 3 · por dónde empezar y por qué no', () => {
  const v = routine([['Torso', [0], [compound('a', 'press_banca_barra', { prescription: { ...RX, sets: 4 } }), compound('b', 'cruce_poleas')]]])
  const sore = [2, 5].map((ago) => ses(ago, [exo([1, 2, 3, 4].map(() => st({ weightKg: 40, reps: 10, rir: 2 })), { rx: { ...RX, sets: 4 } }), exo([1, 2, 3].map(() => st({ weightKg: 10, reps: 12, rir: 2 })), { id: 'cruce_poleas', lt: 'cable', ex: { painFlag: true, nameSnapshot: 'Cruce de poleas' } })]))
  it('si un ejercicio molestó, «una menos» empieza por él y «una más» por otro', () => {
    const r = reviewMuscle({ region: 'chest', sessions: sore, today: TODAY, version: v })
    expect([r.advice, r.why]).toEqual(['less', 'Cruce de poleas te molestó 2 días. Lo primero es cambiar ese ejercicio; también puedes quitarle una serie.'])
    expect([firstTarget(v, 'chest', -1, r.facts.pain)?.uid, firstTarget(v, 'chest', 1, r.facts.pain)?.uid]).toEqual(['b', 'a'])
    // Sin molestias, como siempre: quitar del que más lleva.
    expect(firstTarget(v, 'chest', -1)?.uid).toBe('a')
    // Si el que molesta es el único, también se puede elegir.
    const only = routine([['Torso', [0], [compound('b', 'cruce_poleas')]]])
    expect(firstTarget(only, 'chest', 1, r.facts.pain)?.uid).toBe('b')
  })
  it('dos ejercicios con el mismo nombre no se confunden, y el que más días molestó va primero', () => {
    const list = [ses(6, [exo([st({ weightKg: 40, reps: 10 })], { ex: { painFlag: true } })]), ...sore]
    expect(muscleFacts({ region: 'chest', sessions: list, today: TODAY, version: v }).pain.map((p) => [p.exerciseId, p.dates.length])).toEqual([['cruce_poleas', 2], ['press_banca_barra', 1]])
  })
  const yes = { control: true, tolerance: true, time: true }
  const prof = (o: Partial<Profile> = {}): Profile => ({ ...defaultProfile(), level: 'intermediate', goal: 'hypertrophy', minutesPerSession: 90, priorityRegions: ['chest' as Region], ...o })
  const review = (ver: Pick<RoutineVersion, 'days' | 'schedule'>, o: Partial<Profile> = {}) => reviewProposal(ver, prof(o), yes, () => ({ ok: true, why: '' }))
  it('«no cabe en tu tiempo» solo se dice cuando es por el tiempo', () => {
    let offered = 0
    for (const r of RECIPES) {
      const d = buildFromRecipe(r, prof(), { learningDone: true }).draft
      const p = review(d)
      const text = p.notes.join(' ')
      if (p.extra) { offered++; expect(p.extra.minutesAfter, r.code).toBeLessThanOrEqual(90 * 1.05); expect(p.extra.setsBefore, r.code).toBeLessThan(REVIEW_MAX_SETS) }
      else expect(text, r.code).not.toMatch(/No cabe/)
    }
    expect(offered).toBeGreaterThan(30)
    for (const days of [[0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4]]) {
      const g = generateRoutine(prof({ days, minutesPerSession: 60 }))
      if (g.status !== 'ok') throw new Error('sin propuesta')
      expect(review(g.draft, { days, minutesPerSession: 60 }).extra ?? review(g.draft, { days, minutesPerSession: 60 }).notes.join(' ')).toBeTruthy()
    }
  })
  it('y si es por otra cosa, se dice cuál y dónde hacerlo a mano', () => {
    const sets = (k: number) => ({ prescription: { ...RX, sets: k } })
    expect(review(routine([['A', [0], [compound('a', 'press_banca_barra', sets(3))]]])).extra).toMatchObject({ uid: 'a', setsBefore: 3, directBefore: 3, directAfter: 4 })
    // Con uno de dos series y otro de tres, antes el de dos.
    expect(review(routine([['A', [0], [compound('a', 'press_banca_barra', sets(3)), compound('b', 'cruce_poleas', sets(2))]]])).extra?.uid).toBe('b')
    expect(review(routine([['A', [0], [compound('a', 'press_banca_barra', sets(4))]]])).notes).toEqual(['Tus ejercicios de pecho ya llevan 4 series o más y aquí no te propongo otra. Si la quieres, añádela en «Pecho, semana a semana».'])
    expect(review(routine([['A', [0, 3], [compound('a', 'press_banca_barra', sets(3))]]])).notes).toEqual(['Los días en que entrenas pecho se repiten en la semana: sería más de una serie. Si la quieres, añádela en «Pecho, semana a semana».'])
    expect(review(routine([['A', [0], [compound('a', 'press_banca_barra', sets(3))]]]), { minutesPerSession: 10 }).notes).toEqual(['No cabe otra serie de pecho en tu tiempo.'])
    expect(review(routine([['A', [0], [compound('a', 'press_banca_barra', sets(8))]], ['B', [3], [compound('b', 'press_pecho_maquina', sets(8))]]])).notes).toEqual(['Pecho: aquí no te propongo más series (llevas 16 a la semana). Si la quieres, añádela en «Pecho, semana a semana».'])
    // Un día sin sitio en la semana no es «un día que se repite».
    expect(review(routine([['A', [0], [compound('x', 'prensa')]], ['Suelto', [], [compound('a', 'press_banca_barra', sets(3))]]])).notes).toEqual(['Tu semana no lleva series normales de pecho a las que sumar otra.'])
    expect(review(routine([['A', [0], [compound('a', 'prensa')]]])).notes).toEqual(['Tu semana no lleva series normales de pecho a las que sumar otra.'])
  })
})

describe('Lo guardado con la hora de la molestia', () => {
  it('es un dato más: sin él todo funciona igual y las sesiones de antes no cambian', () => {
    const old = ses(3, [exo([st({ weightKg: 40, reps: 10, rir: 2 })], { ex: { painFlag: true } })])
    const before = structuredClone(old)
    const s = ask('press_banca_barra', [{ date: old.date, session: old, ex: old.exercises[0] }])
    expect([s.kind, s.painNow, suggestionLine(s, 'barbell_total')]).toEqual(['paused_pain', undefined, 'No subas: te molestó'])
    expect(kilos(workPlaceholder({ lt: 'barbell_total', sug: s, last: old.exercises[0].sets[0], repMin: 8 }))).toEqual([null, null, null])
    expect(old).toEqual(before)
  })
})
