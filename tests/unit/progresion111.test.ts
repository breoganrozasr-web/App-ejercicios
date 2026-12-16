import { describe, expect, it } from 'vitest'
import {
  comparableExposures, historyFor, historyForGroup, isStalled, knownRir, marginOf, nextLoad, prevLoad, progressNote, referenceOf, suggestNext, type HistoryItem, type Suggestion,
} from '../../src/domain/engine/progression'
import { DEFAULT_INCREMENTS } from '../../src/domain/profile'
import { describeChanges, diffCorrection, undoLastCorrection, withCorrection } from '../../src/domain/corrections'
import { computeRecords, doneByRegion, sessionTotals, weeklyRegionSets } from '../../src/domain/records'
import { validDates } from '../../src/domain/sessions'
import { adoptLoad, completeSet, editSet, leaveLoad, withoutBlanks, workPlaceholder } from '../../src/domain/setEntry'
import { groupPrescription } from '../../src/domain/setGroups'
import { loadOption, suggestionLine } from '../../src/domain/suggestionLine'
import { contextKey } from '../../src/domain/techniques'
import type { LoadType, Prescription, Session, SessionExercise, SetEntry, SetGroup } from '../../src/domain/types'
import { addDays, daysBetween, formatNumber, toLocalDate } from '../../src/domain/util'

/**
 * 1.11 · Progresión: casos de aceptación del encargo científico del 16/12/2026 (apartado 06).
 * Base, salvo que se diga otra cosa: press de banca con barra, 3×8–12, RIR 2–3, 40 kg, saltos de 2,5 kg, sin dolor.
 */

const RX: Prescription = { sets: 3, repMin: 8, repMax: 12, rirMin: 2, rirMax: 3, restSec: 120, warmupSets: 1 }
const TODAY = '2026-12-14'
let n = 0
const st = (p: Partial<SetEntry>): SetEntry => ({ id: `x${n++}`, kind: 'work', weightKg: null, reps: null, rir: null, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: true, completedAt: 1, ...p })
const sets = (kg: number | number[], reps: (number | null)[], rir: (number | null)[] = []) => reps.map((r, i) => st({ weightKg: Array.isArray(kg) ? kg[i] : kg, reps: r, rir: rir[i] ?? null }))
interface Opt { date?: string; lt?: LoadType; id?: string; rx?: Prescription; ex?: Partial<SessionExercise>; status?: Session['status'] }
function day(list: SetEntry[], o: Opt = {}): HistoryItem {
  const date = o.date ?? '2026-12-10'
  const ex: SessionExercise = { uid: `u${n++}`, exerciseId: o.id ?? 'press_banca_barra', nameSnapshot: 'x', loadTypeSnapshot: o.lt ?? 'barbell_total', unilateralSnapshot: false, prescription: o.rx ?? RX, sets: list, notes: '', painFlag: false, ...o.ex }
  const session: Session = { id: `s${n++}`, status: o.status ?? 'completed', routineId: null, routineVersionId: null, dayId: null, title: 't', date, startedAt: Date.parse(`${date}T18:00:00`), endedAt: 1, pausedAt: null, pausedTotalMs: 0, exercises: [ex], notes: '', rampApplied: false, engineVersion: 't', updatedAt: 1, rest: null }
  return { date, session, ex }
}
const ask = (history: HistoryItem[], o: Partial<Parameters<typeof suggestNext>[0]> = {}): Suggestion => suggestNext({ exerciseId: 'press_banca_barra', prescription: RX, history, increments: DEFAULT_INCREMENTS, today: TODAY, progressionAllowed: true, ...o })
/** Lo que guardaría el ✓ de la primera serie con solo tocarlo. */
const firstTick = (s: Suggestion, h: HistoryItem, lt: LoadType = 'barbell_total', assistMode = false) => workPlaceholder({ lt, sug: s, last: h.ex.sets.filter((x) => x.kind === 'work')[0], assistMode, repMin: 8 })

describe('P1 y casos 01–07 · el margen conocido manda sobre el que falta', () => {
  it('01 · 12/12/12 con 2/2/2 → 42,5 kg desde 8, sin tocar lo anterior', () => {
    const h = day(sets(40, [12, 12, 12], [2, 2, 2]))
    const before = structuredClone(h)
    const s = ask([h])
    expect([s.kind, s.targetWeightKg, s.targetReps?.[0], s.altWeightKg]).toEqual(['increase', 42.5, 8, undefined])
    expect(firstTick(s, h)).toEqual({ weightKg: 42.5, reps: 8 })
    expect(h).toEqual(before)
  })
  it('02 · 12/10/8 con 2/2/2 → sigue con 40 y cada fila propone lo que hizo', () => {
    const h = day(sets(40, [12, 10, 8], [2, 2, 2]))
    const s = ask([h])
    expect([s.kind, s.targetWeightKg, s.altWeightKg]).toEqual(['repeat', 40, undefined])
    expect(h.ex.sets.map((last) => workPlaceholder({ lt: 'barbell_total', sug: s, last, repMin: 8 }).reps)).toEqual([12, 10, 8])
  })
  it('03 y 04 · un RIR vacío no borra el margen insuficiente de otra serie', () => {
    for (const rirs of [[0, null, 2], [1, null, 3], [null, 3, 0], [null, null, 1]]) {
      const s = ask([day(sets(40, [12, 12, 12], rirs))])
      expect(s.kind, String(rirs)).toBe('repeat')
      expect(s.targetWeightKg).toBe(40)
      expect(s.altWeightKg).toBeUndefined()
      expect(loadOption(s)).toBeNull()
    }
  })
  it('05 · 2/vacío/3 → opción aparte de 42,5; el ✓ sin elegirla guarda 40', () => {
    const h = day(sets(40, [12, 12, 12], [2, null, 3]))
    const s = ask([h])
    expect([s.kind, s.targetWeightKg, s.altWeightKg, s.altReason]).toEqual(['increase_optional', 40, 42.5, 'margin'])
    expect(firstTick(s, h)).toEqual({ weightKg: 40, reps: 12 })
    expect(loadOption(s)).toMatchObject({ field: 'weightKg', from: 40, to: 42.5, label: 'Probar 42,5 kg', back: 'Volver a 40 kg' })
  })
  it('06 · sin ningún RIR → igual que 05, sin inventarlo', () => {
    const h = day(sets(40, [12, 12, 12]))
    const s = ask([h])
    expect([s.kind, s.targetWeightKg, s.altWeightKg]).toEqual(['increase_optional', 40, 42.5])
    expect(firstTick(s, h)).not.toHaveProperty('rir')
    expect(`${s.title} ${s.detail}`).not.toMatch(/RIR \d/)
  })
  it('07 · 1/1/1: se repite con objetivo 2–3 y se sube con 1–3; un cero nunca sube solo, tampoco con mínimo 0', () => {
    const h = day(sets(40, [12, 12, 12], [1, 1, 1]))
    expect(ask([h]).kind).toBe('repeat')
    const rx = { ...RX, rirMin: 1 }
    expect(ask([day(sets(40, [12, 12, 12], [1, 1, 1]), { rx })], { prescription: rx }).targetWeightKg).toBe(42.5)
    const zero = { ...RX, rirMin: 0 }
    const s = ask([day(sets(40, [12, 12, 12], [1, 0, 1]), { rx: zero })], { prescription: zero })
    expect([s.kind, s.targetWeightKg, s.altWeightKg]).toEqual(['repeat', 40, undefined])
  })
  it('«la última fue al límite» solo si el 0 está en la última serie', () => {
    expect(ask([day(sets(40, [12, 12, 12], [2, 2, 0]))]).detail).toMatch(/la última fue al límite/)
    expect(ask([day(sets(40, [12, 12, 12], [0, 2, 2]))]).detail).not.toMatch(/la última fue al límite/)
    expect(suggestionLine(ask([day(sets(40, [12, 12, 12], [0, 2, 2]))]), 'barbell_total')).toBe('Repite 40 kg: fuiste al límite')
  })
  it('un RIR imposible es «no se sabe»; un 0 es un 0', () => {
    expect([0, 2, 10, null, -1, 11, Number.NaN].map((rir) => knownRir({ rir }))).toEqual([0, 2, 10, null, null, null, null])
    const m = marginOf(sets(40, [12, 12, 12], [0, null, 3]), RX)
    expect([m.known, m.all, m.min, m.atLimit, m.short]).toEqual([[0, 3], false, 0, true, true])
    expect(ask([day(sets(40, [12, 12, 12], [2, 47, 2]))]).kind).toBe('increase_optional')
  })
  it('sin llegar arriba y con una serie al límite, no se piden más repeticiones', () => {
    const s = ask([day(sets(40, [11, 10, 9], [1, 0, 0]))])
    expect([s.kind, s.targetWeightKg, s.cue]).toEqual(['repeat', 40, 'limit'])
    expect(s.detail).toMatch(/no busques más repeticiones/)
  })
})

describe('P6 y caso 08 · pesos distintos en las series', () => {
  it('45/42,5/40 sin grupos: ninguna subida común y cada fila conserva su peso', () => {
    const h = day(sets([45, 42.5, 40], [12, 12, 12], [3, 3, 3]))
    const s = ask([h])
    expect([s.kind, s.targetWeightKg, s.altWeightKg]).toEqual(['mixed_loads', undefined, undefined])
    expect(h.ex.sets.map((last) => workPlaceholder({ lt: 'barbell_total', sug: s, last, repMin: 8 }).weightKg)).toEqual([45, 42.5, 40])
    expect(s.detail).toMatch(/45 kg × 12, 42,5 kg × 12, 40 kg × 12/)
    expect(`${s.title} ${s.detail}`).not.toMatch(/subiste|bajaste/i)
  })
  it('hoy se sigue el mismo patrón al marcar; con otro peso en la primera, las demás siguen el de hoy', () => {
    const h = day(sets([45, 42.5, 40], [12, 12, 12], [3, 3, 3]))
    const s = ask([h])
    const row = (kg: number) => workPlaceholder({ lt: 'barbell_total', sug: s, last: h.ex.sets[1], lastBefore: h.ex.sets[0], prevWork: st({ weightKg: kg, reps: 12 }), repMin: 8 })
    expect(row(45)).toEqual({ weightKg: 42.5, reps: 12 })
    expect(row(47.5)).toEqual({ weightKg: 47.5, reps: 8 })
  })
  it('con dos grupos del plan, cada uno decide con sus series y su RIR', () => {
    const g: SetGroup[] = [{ id: 'top', label: 'principal', count: 1, repMin: 4, repMax: 6, rirMin: 2, rirMax: 3, restSec: 180 }, { id: 'back', label: 'complementaria', count: 2, repMin: 8, repMax: 10, rirMin: 2, rirMax: 3, restSec: 120 }]
    const rx: Prescription = { ...RX, sets: 3, setGroups: g }
    const h = day([st({ weightKg: 60, reps: 6, rir: 0, groupId: 'top' }), st({ weightKg: 45, reps: 10, rir: 2, groupId: 'back' }), st({ weightKg: 45, reps: 10, rir: 3, groupId: 'back' })], { rx })
    const [top, back] = g.map((x) => ask(historyForGroup([h], x), { prescription: groupPrescription(rx, x) }))
    expect([top.kind, top.targetWeightKg, top.altWeightKg]).toEqual(['repeat', 60, undefined]) // el 0 es suyo
    expect([back.kind, back.targetWeightKg]).toEqual(['increase', 47.5]) // y no frena al otro
  })
  it('los decimales no cuentan como pesos distintos', () => {
    expect(ask([day(sets([22.1, 22.1 + 1e-9, 22.1], [12, 12, 12], [2, 2, 2]))], { incrementOverride: 1.1 }).kind).toBe('increase')
  })
})

describe('Caso 09 · solo suben las series de trabajo que había que hacer', () => {
  it('con una pendiente no se sube, y lo dice', () => {
    const s = ask([day([...sets(40, [12, 12], [2, 2]), st({ weightKg: 40, completed: false })])])
    expect([s.kind, s.targetWeightKg, s.cue, s.altWeightKg]).toEqual(['repeat', 40, 'sets', undefined])
    expect(s.detail).toMatch(/2 de 3 series/)
  })
  it('una serie borrada de la ficha también cuenta como no hecha', () => {
    expect(ask([day(sets(40, [12, 12], [2, 2]))]).cue).toBe('sets')
  })
  it('si no consta cuántas tocaban, una serie suelta no basta para subir un plan de tres', () => {
    const loose = (reps: number[]) => ask([day(sets(40, reps, reps.map(() => 3)), { ex: { prescription: null } })])
    const s = loose([12])
    expect([s.kind, s.targetWeightKg, s.altWeightKg]).toEqual(['repeat', 40, undefined])
    expect(s.detail).toBe('La última vez hiciste 1 serie y hoy tocan 3. Repite el peso y hazlas todas antes de subir.')
    expect(loose([12, 12, 12])).toMatchObject({ kind: 'increase', targetWeightKg: 42.5 })
  })
  it('un calentamiento de 80 kg nunca fija el peso de trabajo', () => {
    const h = day([st({ kind: 'warmup', weightKg: 80, reps: 3 }), ...sets(40, [12, 12, 12], [2, 2, 2])])
    const s = ask([h])
    expect(s.targetWeightKg).toBe(42.5)
    expect(workPlaceholder({ lt: 'barbell_total', sug: null, prevWork: st({ kind: 'warmup', weightKg: 80, reps: 3 }), repMin: 8 })).toEqual({ reps: 8 })
  })
  it('solo calentamientos, o solo bloques especiales: no se sube ni se propone peso', () => {
    expect(historyFor('press_banca_barra', [day([st({ kind: 'warmup', weightKg: 80, reps: 3 })]).session])).toEqual([])
    const block = st({ weightKg: null, method: 'drop', block: { replaces: 3, plannedSegments: 2, ended: 'complete', nextStartedAt: null, target: { firstRepMin: 8, firstRepMax: 12, nextRepMin: 6, nextRepMax: 12, rirMin: 1, rirMax: 2 }, segments: [{ id: 'a', weightKg: 80, reps: 10, rir: 1, pauseSec: null, completedAt: 1 }] } } as unknown as Partial<SetEntry>)
    const h = day([block])
    const s = ask([h], { context: contextKey(h.ex, [h.ex]) })
    expect([s.targetWeightKg, s.altWeightKg]).toEqual([undefined, undefined])
    expect(['repeat', 'context_changed']).toContain(s.kind)
  })
  it('una serie hecha sin kilos o sin repeticiones: pide el dato en vez de heredar otro', () => {
    expect(ask([day(sets(40, [12, null, 12], [2, 2, 2]))]).kind).toBe('check_data')
    const h = day([st({ weightKg: 40, reps: 12 }), st({ weightKg: null, reps: 12 }), st({ weightKg: 40, reps: 12 })])
    const s = ask([h])
    expect([s.kind, s.targetWeightKg]).toEqual(['check_data', undefined])
  })
})

describe('P3 y casos 11 y 12 · estancamiento', () => {
  const rx2 = { ...RX, sets: 2 }
  it('11 · 10/10/10 → 11/11 → 12/11 con 3, 2 y 2 series: no es un estancamiento', () => {
    const h = [day(sets(40, [12, 11], [2, 2]), { rx: rx2, date: '2026-12-10' }), day(sets(40, [11, 11], [2, 2]), { rx: rx2, date: '2026-12-07' }), day(sets(40, [10, 10, 10], [2, 2, 2]), { date: '2026-12-03' })]
    expect(isStalled(h, rx2, 'barbell_total', false)).toBe(false)
    const s = ask(h, { prescription: rx2 })
    expect([s.kind, s.targetWeightKg]).toEqual(['repeat', 40])
    expect(s.detail).toMatch(/Una repetición más que la vez anterior/)
  })
  it('si el número de series de hoy cambia, se dice que aún no se puede comparar', () => {
    expect(ask([day(sets(40, [10, 10, 10], [2, 2, 2]))], { prescription: rx2 }).detail).toMatch(/Has cambiado el número de series: aún faltan días para comparar/)
  })
  const three = (last: number[]) => [day(sets(40, last, [2, 2, 2]), { date: '2026-12-10' }), day(sets(40, [10, 10, 10], [2, 2, 2]), { date: '2026-12-07' }), day(sets(40, [10, 10, 10], [2, 2, 2]), { date: '2026-12-03' })]
  it('12 · tres veces iguales: ayuda opcional con un solo cambio cada vez y sin diagnóstico; el ✓ repite 40', () => {
    const h = three([10, 10, 10])
    const s = ask(h)
    expect([s.kind, s.targetWeightKg, s.options?.length]).toEqual(['stalled', 40, 4])
    expect(s.detail).toMatch(/Si te va bien, sigue igual/)
    expect(s.options?.[0]).toMatch(/recorrido y descansar/) // primero comparar igual y descansar; el volumen y la variante, al final
    expect(s.options?.[2]).toMatch(/serie/)
    expect(`${s.detail} ${s.options?.join(' ')}`).not.toMatch(/descarga|estancad|fatiga|músculo/i)
    expect(firstTick(s, h[0])).toEqual({ weightKg: 40, reps: 10 })
  })
  it('12 · 10/10/11 al final reconoce la mejora', () => {
    const s = ask(three([10, 10, 11]))
    expect(s.kind).toBe('repeat')
    expect(s.detail).toMatch(/Una repetición más que la vez anterior con el mismo peso/)
  })
  it('la misma suma con más margen anotado también es mejorar; con mucho menos margen, se cuenta tal cual', () => {
    const h = three([10, 10, 10])
    h[0] = day(sets(40, [10, 10, 10], [3, 3, 3]), { date: '2026-12-10' })
    expect(isStalled(h, RX, 'barbell_total', false)).toBe(false)
    expect(progressNote(h, RX, false)).toMatch(/con más margen/)
    const tired = [day(sets(40, [11, 11, 11], [1, 0, 0]), { date: '2026-12-10' }), day(sets(40, [10, 10, 10], [3, 3, 3]), { date: '2026-12-07' })]
    expect(progressNote(tired, RX, false)).toMatch(/3 repeticiones más .* pero con menos margen \(RIR 3 → 0\)/)
  })
  it('no diagnostica con otro peso, otra máquina, otra superserie, otro rango, un lado suelto ni un ejercicio a medias', () => {
    const base = three([10, 10, 10])
    const swap = (x: HistoryItem) => [base[0], x, base[2]]
    expect(isStalled(swap(day(sets(42.5, [10, 10, 10], [2, 2, 2]), { date: '2026-12-07' })), RX, 'barbell_total', false)).toBe(false)
    expect(isStalled(swap(day(sets(40, [10, 10, 10], [2, 2, 2]), { date: '2026-12-07', ex: { equipmentContext: 'Máquina B' } })), RX, 'barbell_total', false, 'convencional|solo')).toBe(false)
    expect(isStalled(swap(day(sets(40, [10, 10, 10], [2, 2, 2]), { date: '2026-12-07', rx: { ...RX, repMin: 6, repMax: 10 } })), RX, 'barbell_total', false)).toBe(false)
    expect(isStalled(swap(day(sets(40, [10], [2]), { date: '2026-12-07' })), RX, 'barbell_total', false)).toBe(false)
    expect(isStalled(swap(day(sets(40, [10, 10, 10], [2, 2, 2]).map((x) => ({ ...x, side: 'left' as const })), { date: '2026-12-07' })), RX, 'barbell_total', false)).toBe(false)
  })
  it('dos filas del mismo ejercicio el mismo día no son dos días; un día malo con recuperación no es estancarse', () => {
    const d = '2026-12-10'
    const h = [day(sets(40, [10, 10, 10], [2, 2, 2]), { date: d }), day(sets(40, [10, 10, 10], [2, 2, 2]), { date: d }), day(sets(40, [10, 10, 10], [2, 2, 2]), { date: '2026-12-07' })]
    expect(comparableExposures(h, RX, false).map((x) => x.date)).toEqual([d, '2026-12-07'])
    const bad = [day(sets(40, [10, 10, 10], [2, 2, 2]), { date: d }), day(sets(40, [8, 8, 8], [2, 2, 2]), { date: '2026-12-07' }), day(sets(40, [10, 10, 10], [2, 2, 2]), { date: '2026-12-03' })]
    expect(isStalled(bad, RX, 'barbell_total', false)).toBe(false)
  })
  it('una sesión guardada a medias vale si ESE ejercicio se acabó', () => {
    const h = three([10, 10, 10]).map((x) => ({ ...x, session: { ...x.session, status: 'partial' as const } }))
    expect(isStalled(h, RX, 'barbell_total', false)).toBe(true)
  })
})

describe('P2 y caso 14 · asistencia, lastre y peso corporal', () => {
  const dip = { exerciseId: 'fondos_asistidos', incrementOverride: 5 }
  const help = (kg: number, rir: (number | null)[]) => day([0, 1, 2].map((i) => st({ assistKg: kg, reps: 12, rir: rir[i] })), { lt: 'assisted', id: dip.exerciseId })
  it('sin RIR, el ✓ conserva los 30 kg de ayuda y quitar 5 es una opción aparte', () => {
    const h = help(30, [null, null, null])
    const s = ask([h], dip)
    expect([s.kind, s.targetAssistKg, s.altAssistKg]).toEqual(['reduce_assistance', 30, 25])
    expect(firstTick(s, h, 'assisted')).toEqual({ assistKg: 30, reps: 12 })
    expect(loadOption(s)).toMatchObject({ field: 'assistKg', from: 30, to: 25, label: 'Probar con 25 kg de ayuda' })
  })
  it('con margen en todas, quita ayuda; con una al límite, no', () => {
    expect(ask([help(30, [2, 2, 2])], dip)).toMatchObject({ kind: 'reduce_assistance', targetAssistKg: 25 })
    expect(ask([help(30, [2, null, 0])], dip)).toMatchObject({ kind: 'repeat', targetAssistKg: 30 })
  })
  const bw = (p: Partial<SetEntry>, rir: (number | null)[]) => day([0, 1, 2].map((i) => st({ reps: 12, rir: rir[i], ...p })), { lt: 'bodyweight', id: 'dominadas' })
  it('lastre: se repite el que llevaba y subir es una opción; nunca se mezcla con la ayuda', () => {
    const o = { exerciseId: 'dominadas', incrementOverride: 2.5 }
    const h = bw({ addedKg: 10 }, [null, null, null])
    const s = ask([h], o)
    expect([s.kind, s.targetAddedKg, s.altAddedKg, s.targetWeightKg, s.targetAssistKg]).toEqual(['increase_optional', 10, 12.5, undefined, undefined])
    expect(firstTick(s, h, 'bodyweight')).toEqual({ addedKg: 10, reps: 12 })
    expect(ask([bw({ addedKg: 10 }, [2, 2, 2])], o)).toMatchObject({ kind: 'increase', targetAddedKg: 12.5 })
    const assisted = bw({ assistKg: 20 }, [null, null, null])
    const a = ask([assisted], o)
    expect([a.kind, a.targetAssistKg, a.altAssistKg, a.targetAddedKg]).toEqual(['reduce_assistance', 20, 17.5, undefined])
    expect(firstTick(a, assisted, 'bodyweight', true)).toEqual({ assistKg: 20, reps: 12 })
  })
  it('peso corporal solo: otra variante o lastre, nunca kilos inventados', () => {
    const s = ask([bw({}, [2, 2, 2])], { exerciseId: 'dominadas' })
    expect(s.kind).toBe('harder_variant')
    expect([s.targetWeightKg, s.targetAddedKg, s.altAddedKg, loadOption(s)]).toEqual([undefined, undefined, undefined, null])
  })
})

describe('Caso 15 · saltos grandes del material', () => {
  it('de 10 a 12,5 kg es un 25 %: lo decide la persona, sin tono de diagnóstico', () => {
    const h = day(sets(10, [12, 12, 12], [2, 2, 2]), { lt: 'dumbbell_each', id: 'elevaciones_laterales' })
    const s = ask([h], { exerciseId: 'elevaciones_laterales', incrementOverride: 2.5 })
    expect([s.kind, s.targetWeightKg, s.altWeightKg, s.incrementPct, s.altReason]).toEqual(['increment_review', 10, 12.5, 25, 'jump'])
    expect(loadOption(s)?.label).toBe('Probar 12,5 kg (+25 %)')
    expect(`${s.title} ${s.detail}`).not.toMatch(/peligro|riesgo|lesi|segur/i)
    expect(firstTick(s, h, 'dumbbell_each')).toEqual({ weightKg: 10, reps: 12 })
  })
  it('justo un 10 % no es grande; los pasos salen de tu material', () => {
    expect(ask([day(sets(25, [12, 12, 12], [2, 2, 2]))]).kind).toBe('increase')
    expect([nextLoad(40, 1.25, 'barbell_total'), nextLoad(37.5, 5, 'machine'), prevLoad(40, 2.5, 'barbell_total', 20), prevLoad(20, 2.5, 'barbell_total', 20)]).toEqual([41.25, 40, 37.5, 20])
  })
  it('por debajo del rango: repetir o bajar un paso, a elegir', () => {
    const s = ask([day(sets(40, [7, 6, 6], [1, 0, 0]))])
    expect([s.kind, s.targetWeightKg, s.altWeightKg, s.altReason]).toEqual(['repeat', 40, 37.5, 'easier'])
    expect(loadOption(s)?.label).toBe('Bajar a 37,5 kg')
    expect(s.detail).toMatch(/otra serie no lo arregla/)
  })
})

describe('P4 y caso 16 · días 20, 21 y 22', () => {
  const full = (ago: number) => day(sets(40, [12, 12, 12], [2, 2, 2]), { date: addDays(TODAY, -ago) })
  it('a los 20 días aún propone subir; a los 21 y a los 22 no propone ningún peso, pero enseña el último', () => {
    expect(ask([full(20)]).targetWeightKg).toBe(42.5)
    for (const ago of [21, 22, 60]) {
      const s = ask([full(ago)])
      expect([s.kind, s.targetWeightKg, s.altWeightKg, s.gapDays, s.fresh], String(ago)).toEqual(['return_after_break', undefined, undefined, ago, true])
      expect(s.detail).toMatch(/La última vez: 40 kg el \d\d\/\d\d\/2026/)
      expect(firstTick(s, full(ago))).toEqual({ reps: 8 }) // el peso lo elige la persona
      expect(s.detail).not.toMatch(/%|perdid|músculo/i)
    }
  })
  it('con la vuelta aceptada, al repetirlo a los pocos días sale el peso de ese día y sin subida', () => {
    const fam = { familiarization: { index: 2, total: 4, reason: 'readaptation' as const } }
    const s = ask([full(3)], fam)
    expect([s.kind, s.targetWeightKg, s.altWeightKg]).toEqual(['return_after_break', 40, undefined])
    expect(suggestionLine(s, 'barbell_total')).toBe('Vuelta con calma: 40 kg')
    expect(ask([full(21)], fam).targetWeightKg).toBeUndefined()
  })
  // Regla cambiada en la 1.13 (decisión 2 de la revisión): antes seguía saliendo 40 kg y el ✓ lo guardaba. Más en revision113.
  it('el reloj es del ejercicio: hacerlo con otro rango hace poco no lo convierte en pausa, pero el peso de hace 25 días lo pone la persona', () => {
    const other = day(sets(60, [5, 5, 5], [2, 2, 2]), { date: addDays(TODAY, -3), rx: { ...RX, repMin: 4, repMax: 6 } })
    const s = ask([other, full(25)])
    expect([s.kind, s.fresh, s.targetWeightKg, s.altWeightKg, s.altReason]).toEqual(['range_idle', true, undefined, 40, 'last'])
  })
  it('cuenta días del calendario: ni la medianoche ni el cambio de hora suman o quitan uno', () => {
    expect(daysBetween('2026-10-10', '2026-10-31')).toBe(21) // acaba el horario de verano (25/10)
    expect(daysBetween('2026-03-20', '2026-04-10')).toBe(21) // empieza (29/3)
    expect([toLocalDate(new Date(2026, 11, 14, 23, 59)), toLocalDate(new Date(2026, 11, 15, 0, 1))]).toEqual(['2026-12-14', '2026-12-15'])
    expect(ask([day(sets(40, [12, 12, 12], [2, 2, 2]), { date: '2026-10-10' })], { today: '2026-10-30' }).kind).toBe('increase')
    expect(ask([day(sets(40, [12, 12, 12], [2, 2, 2]), { date: '2026-10-10' })], { today: '2026-10-31' }).kind).toBe('return_after_break')
  })
})

describe('Día flojo, dolor y perfil', () => {
  it('si hoy llega con menos margen, se queda el peso conocido y subir es opcional', () => {
    const h = day(sets(40, [12, 12, 12], [2, 2, 2]))
    const s = ask([h], { easyDay: true })
    expect([s.kind, s.targetWeightKg, s.altWeightKg, s.altReason]).toEqual(['increase_optional', 40, 42.5, 'easy_day'])
    expect(firstTick(s, h)).toEqual({ weightKg: 40, reps: 12 })
  })
  it('tras una molestia no se vuelve a proponer el peso con el que molestó', () => {
    const h = day(sets(40, [12, 12, 12], [2, 2, 2]), { ex: { painFlag: true } })
    const s = ask([h])
    expect([s.kind, s.targetWeightKg, s.altWeightKg]).toEqual(['paused_pain', undefined, undefined])
    expect(s.detail).toMatch(/con 40 kg/)
    expect(firstTick(s, h)).not.toHaveProperty('weightKg')
  })
  it('con un aviso de salud no hay propuestas, pero se puede apuntar', () => {
    const s = ask([day(sets(40, [12, 12, 12], [2, 2, 2]))], { progressionAllowed: false })
    expect([s.kind, s.targetWeightKg, s.altWeightKg]).toEqual(['paused_scope', undefined, undefined])
  })
})

describe('Caso 13 · dos rangos del mismo ejercicio en la semana', () => {
  const lun: Prescription = { ...RX, repMin: 4, repMax: 6 }
  const jue: Prescription = { ...RX, repMin: 8, repMax: 10 }
  const strength = (reps: number[], rir: number[]) => day(sets(60, reps, rir), { rx: lun, date: '2026-12-07' })
  const volume = day(sets(50, [10, 9, 8], [2, 2, 2]), { rx: jue, date: '2026-12-10' })
  it('el lunes mira los 60 kg de su rango y el jueves sus 50, aunque lo otro sea más reciente', () => {
    const h = [volume, strength([6, 6, 5], [2, 2, 2])]
    expect(ask(h, { prescription: lun })).toMatchObject({ kind: 'repeat', targetWeightKg: 60 })
    expect(ask(h, { prescription: jue })).toMatchObject({ kind: 'repeat', targetWeightKg: 50 })
    expect(referenceOf(h, lun, false)?.date).toBe('2026-12-07')
  })
  it('60×6/6/6 con margen → 62,5; con la última a 0 → 60. El jueves no cambia', () => {
    expect(ask([volume, strength([6, 6, 6], [2, 2, 2])], { prescription: lun })).toMatchObject({ kind: 'increase', targetWeightKg: 62.5 })
    const limit = ask([volume, strength([6, 6, 6], [2, 2, 0])], { prescription: lun })
    expect([limit.kind, limit.targetWeightKg, limit.cue]).toEqual(['repeat', 60, 'limit_last'])
    expect(ask([volume, strength([6, 6, 6], [2, 2, 2])], { prescription: jue }).targetWeightKg).toBe(50)
  })
})

describe('Caso 18 · sin equivalencias de kilos inventadas', () => {
  it('otra máquina o un rango nuevo: empieza de cero, sin los kilos de antes', () => {
    const h = day(sets(40, [12, 12, 12], [2, 2, 2]), { ex: { equipmentContext: 'Banco A' } })
    const other = ask([h], { context: 'convencional|solo|mat:Banco B' })
    expect([other.kind, other.fresh, other.targetWeightKg]).toEqual(['context_changed', true, undefined])
    expect(firstTick(other, h)).toEqual({ reps: 8 })
    const range = ask([h], { prescription: { ...RX, repMin: 6, repMax: 8 } })
    expect([range.kind, range.fresh, range.targetWeightKg, range.targetReps]).toEqual(['scheme_changed', true, undefined, [6, 8]])
    expect(workPlaceholder({ lt: 'barbell_total', sug: range, last: h.ex.sets[0], repMin: 6 })).toEqual({ reps: 6 })
    expect(range.detail).toMatch(/este rango lleva su propia cuenta/)
  })
  it('la misma máquina en superserie: los kilos sirven de partida, pero no se compara', () => {
    const s = ask([day(sets(40, [12, 12, 12], [2, 2, 2]))], { context: 'convencional|superserie' })
    expect([s.kind, s.targetWeightKg, s.altWeightKg]).toEqual(['context_changed', 40, undefined])
  })
  it('aprender un rango nuevo o en otra máquina tampoco hereda kilos', () => {
    const fam = { index: 2, total: 4 }
    expect(ask([day(sets(40, [12, 12, 12], [3, 3, 3]))], { familiarization: fam }).targetWeightKg).toBe(40)
    const s = ask([day(sets(40, [12, 12, 12], [3, 3, 3]), { rx: { ...RX, repMin: 4, repMax: 6 } })], { familiarization: fam })
    expect([s.kind, s.fresh, s.targetWeightKg]).toEqual(['familiarization', true, undefined])
  })
  it('plancha y cardio van por tiempo; la banda, por color', () => {
    const rxT: Prescription = { ...RX, unit: 'time', timeMinSec: 20, timeMaxSec: 40 } as Prescription
    const t = ask([day([30, 30, 25].map((s) => st({ durationSec: s })), { lt: 'time', id: 'plancha_frontal', rx: rxT })], { exerciseId: 'plancha_frontal', prescription: rxT })
    expect([t.kind, t.targetWeightKg]).toEqual(['more_time', undefined])
    const b = ask([day([12, 12, 12].map((r) => st({ reps: r, rir: null, bandLabel: 'roja' })), { lt: 'band', id: 'remo_banda_anclaje' })], { exerciseId: 'remo_banda_anclaje' })
    expect([b.kind, b.targetWeightKg, loadOption(b)]).toEqual(['harder_variant', undefined, null])
    expect(b.detail).toMatch(/las bandas no tienen kilos equivalentes/)
  })
  it('unilateral: un lado sin apuntar no completa la serie; tres por lado son tres', () => {
    const side = (s: 'left' | 'right') => st({ weightKg: 20, reps: 12, rir: 2, side: s })
    const uni = { lt: 'dumbbell_each' as LoadType, id: 'remo_mancuerna', ex: { unilateralSnapshot: true } }
    const o = { exerciseId: 'remo_mancuerna', incrementOverride: 2 }
    const miss = ask([day([side('left'), side('right'), side('left'), side('right'), side('left')], uni)], o)
    expect([miss.kind, miss.targetWeightKg, miss.cue]).toEqual(['repeat', 20, 'side'])
    expect(ask([day([1, 2, 3].flatMap(() => [side('left'), side('right')]), uni)], o)).toMatchObject({ kind: 'increase', targetWeightKg: 22 })
  })
})

describe('Filas: elegir una opción, volver atrás y borrar', () => {
  const rows = () => ({ sets: [st({ kind: 'warmup', weightKg: 20, reps: 8, completed: true }), st({ weightKg: 40, reps: 12 }), st({ completed: false }), st({ weightKg: 40, completed: false }), st({ weightKg: 35, completed: false })] })
  it('«Probar 42,5» solo cambia las que faltan y llevaban el peso propuesto: ni lo hecho, ni el calentamiento, ni otro peso a mano', () => {
    const before = rows()
    const all = before.sets.map((s) => s.id)
    const after = adoptLoad(before, 'weightKg', 40, 42.5, all)
    expect(after.sets.map((s) => s.weightKg)).toEqual([20, 40, 42.5, 42.5, 35])
    expect(after.sets.map((s) => s.completed)).toEqual(before.sets.map((s) => s.completed))
    expect(after.sets.every((s) => s.rir === null)).toBe(true)
    expect(after.sets[2].reps).toBeNull()
  })
  it('volver atrás: sin nada hecho, la fila vuelve a proponer; con una serie hecha con 42,5, se escribe el de antes', () => {
    const start = rows()
    const all = start.sets.map((s) => s.id)
    const tried = adoptLoad(start, 'weightKg', 40, 42.5, all)
    expect(leaveLoad(tried, 'weightKg', 40, 42.5, all).sets.map((s) => s.weightKg)).toEqual([20, 40, null, null, 35])
    tried.sets[2] = { ...tried.sets[2], completed: true, reps: 8 }
    expect(leaveLoad(tried, 'weightKg', 40, 42.5, all).sets.map((s) => s.weightKg)).toEqual([20, 40, 42.5, 40, 35])
  })
  it('con grupos, solo cambia las del suyo', () => {
    const ex = { sets: [st({ completed: false, groupId: 'a' }), st({ completed: false, groupId: 'b' })] }
    expect(adoptLoad(ex, 'weightKg', 40, 42.5, [ex.sets[1].id]).sets.map((s) => s.weightKg)).toEqual([null, 42.5])
  })
  it('un dato borrado a propósito no vuelve a salir solo, ni al recargar; al escribir otro, sí cuenta', () => {
    let s = editSet(st({ completed: false, weightKg: 45 }), { weightKg: null })
    s = JSON.parse(JSON.stringify(s)) as SetEntry // como al guardarse y volver a abrir
    expect(withoutBlanks({ weightKg: 40, reps: 12 }, s)).toEqual({ reps: 12 })
    expect(withoutBlanks({ weightKg: 40, reps: 12 }, editSet(s, { weightKg: 50 }))).toEqual({ weightKg: 40, reps: 12 })
    expect(editSet(s, { weightKg: 50 })).not.toHaveProperty('blank')
    // Una casilla que ya estaba vacía no se marca: ahí la propuesta sigue.
    expect(editSet(st({ completed: false }), { weightKg: null })).not.toHaveProperty('blank')
  })
  it('al marcar se guarda lo que se ve; si se quitó el lastre, queda a cero', () => {
    const s = editSet(st({ completed: false, addedKg: 10 }), { addedKg: null })
    expect(completeSet(s, { reps: 9 }, 5)).toMatchObject({ reps: 9, addedKg: 0, completed: true, completedAt: 5 })
    expect(completeSet(s, { reps: 9 }, 5)).not.toHaveProperty('blank')
    expect(completeSet(st({ completed: false, rir: 0 }), { weightKg: 52.5, reps: 9 }, 5)).toMatchObject({ weightKg: 52.5, rir: 0 })
  })
  it('con el mismo peso salen las repeticiones de ESA serie; con otro peso escrito, se empieza por abajo', () => {
    const h = day(sets(40, [12, 11, 10], [2, 2, 2]))
    const s = ask([h])
    const ph = (i: number, own?: Partial<SetEntry>) => workPlaceholder({ lt: 'barbell_total', sug: s, last: h.ex.sets[i], own, repMin: 8 }).reps
    expect([ph(0), ph(1), ph(2)]).toEqual([12, 11, 10])
    expect(ph(1, { weightKg: 42.5 })).toBe(8)
    expect(ph(1, { weightKg: 40 })).toBe(11)
  })
})

describe('Caso 10 · una serie olvidada que se corrige después', () => {
  const h = day([...sets(40, [12, 12], [2, 2]), st({ completed: false, completedAt: null })], { status: 'partial' })
  const before = h.session
  const edited = structuredClone(before)
  Object.assign(edited.exercises[0].sets[2], { weightKg: 40, reps: 12, rir: 2, completed: true })
  const fixed = withCorrection(before, edited, 'c1', 9)!.session
  const item = (s: Session): HistoryItem => ({ date: s.date, session: s, ex: s.exercises[0] })
  const chest = (s: Session) => [doneByRegion([s], '2026-12-07').find((r) => r.region === 'chest')?.direct, weeklyRegionSets([s], 1, '2026-12-10')[0].direct.chest, sessionTotals(s).sets]
  it('la ayuda, el volumen, el récord y el día se recalculan una vez', () => {
    expect([ask([item(before)]).cue, ask([item(fixed)]).targetWeightKg]).toEqual(['sets', 42.5])
    expect([before.status, fixed.status]).toEqual(['partial', 'completed'])
    expect([chest(before), chest(fixed)]).toEqual([[2, 2, 2], [3, 3, 3]])
    expect(validDates([fixed])).toEqual(['2026-12-10'])
    expect(computeRecords([fixed], 'press_banca_barra', true)?.bestLoadForReps.filter((r) => r.kg === 40 && r.reps === 12)).toHaveLength(1)
    expect(describeChanges(before, diffCorrection(before, edited), formatNumber)).toContain('press_banca_barra, serie 3: sin hacer → hecha'.replace('press_banca_barra', 'x'))
  })
  it('corregir otra vez o volver a abrir no suma nada; deshacer lo deja como estaba', () => {
    expect(withCorrection(fixed, structuredClone(fixed), 'c2', 10)).toBeNull()
    const undone = undoLastCorrection(fixed, 11)!
    expect(undone.exercises[0].sets).toEqual(before.exercises[0].sets)
    expect([undone.status, ...chest(undone)]).toEqual(['partial', 2, 2, 2])
    expect(ask([item(undone)]).cue).toBe('sets')
  })
  it('tres series por lado son tres, no seis', () => {
    const uni = day([1, 2, 3].flatMap(() => [st({ weightKg: 20, reps: 12, side: 'left' }), st({ weightKg: 20, reps: 12, side: 'right' })]), { id: 'remo_mancuerna', lt: 'dumbbell_each', ex: { unilateralSnapshot: true } }).session
    expect(sessionTotals(uni).sets).toBe(3)
    expect(Math.max(...doneByRegion([uni], '2026-12-07').map((r) => r.direct))).toBe(3)
  })
})
