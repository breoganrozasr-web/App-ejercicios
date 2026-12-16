import { beforeEach, describe, expect, it } from 'vitest'
import { db, useDatabase } from '../../src/data/db'
import { backToVersion, createRoutine, duplicateRoutine, getRoutineBundle, saveRoutineVersion } from '../../src/data/repo'
import { dayDuration } from '../../src/domain/engine/analysis'
import { generateRoutine } from '../../src/domain/engine/generator'
import { historyFor, suggestNext } from '../../src/domain/engine/progression'
import { RECIPES, buildFromRecipe } from '../../src/domain/engine/recipes'
import { swappedExercise } from '../../src/domain/engine/swap'
import { noteDoseEdits, whySets } from '../../src/domain/explain'
import { DEFAULT_INCREMENTS, defaultProfile } from '../../src/domain/profile'
import { REP_CHOICES, keepReason, rangeIsMine, repGate, repPreview } from '../../src/domain/repPreference'
import type { Profile, ProgramState, RoutineExercise, Session, SetEntry } from '../../src/domain/types'
import { addDays } from '../../src/domain/util'

/** 1.12 · «Repeticiones en ejercicios principales» (apartado 3.2 y caso 17 del encargo científico). */

const prof = (p: Partial<Profile> = {}): Profile => ({ ...defaultProfile(), level: 'intermediate', goal: 'mixed', minutesPerSession: 75, ...p })
const A15 = () => buildFromRecipe(RECIPES.find((r) => r.code === 'A15')!, prof(), { learningDone: true }).draft
const ids = (v: ReturnType<typeof A15>) => [...new Set(v.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))]
const known = (list: string[]): ProgramState => ({ knownExercises: Object.fromEntries(list.map((id) => [id, { at: 1, basis: 'prior' as const }])) })
let n = 0
const st = (p: Partial<SetEntry>): SetEntry => ({ id: `r${n++}`, kind: 'work', weightKg: 40, reps: 12, rir: 2, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: true, completedAt: 1, ...p })
const done = (id: string, range: [number, number], kg: number, date: string): Session => ({ id: `s${n++}`, status: 'completed', routineId: null, routineVersionId: null, dayId: null, title: 'x', date, startedAt: Date.parse(`${date}T18:00:00`), endedAt: 1, pausedAt: null, pausedTotalMs: 0, exercises: [{ uid: `u${n++}`, exerciseId: id, nameSnapshot: id, loadTypeSnapshot: 'barbell_total', unilateralSnapshot: false, prescription: { sets: 3, repMin: range[0], repMax: range[1], rirMin: 1, rirMax: 3, restSec: 150, warmupSets: 0 }, sets: [1, 2, 3].map(() => st({ weightKg: kg, reps: range[1] })), notes: '', painFlag: false }], notes: '', rampApplied: false, engineVersion: '2.5.0', updatedAt: 1, rest: null })
const at = (v: { days: { exercises: RoutineExercise[] }[] }, uid: string) => v.days.flatMap((d) => d.exercises).find((e) => e.uid === uid)!
const ranges = (v: { days: { exercises: RoutineExercise[] }[] }) => v.days.flatMap((d) => d.exercises.map((e) => `${e.exerciseId} ${e.prescription.repMin}-${e.prescription.repMax}`))

beforeEach(() => { useDatabase(`rep112-${Math.random()}`) })

describe('Vista previa: solo lo que se puede cambiar', () => {
  it('A15 a 6–8: la banca del lunes (4–6, fuerza) no se toca y la del jueves sí; los aislamientos, tampoco', () => {
    const v = A15()
    const before = structuredClone(v)
    const p = repPreview(v, [6, 8], { sessions: [], state: known(ids(v)) })
    const bench = v.days.map((d) => d.exercises.find((e) => e.exerciseId === 'press_banca_barra')).filter((e): e is RoutineExercise => !!e)
    expect(bench.map((e) => [e.prescription.repMin, e.prescription.repMax])).toEqual([[4, 6], [8, 10]])
    expect(p.changes.map((c) => c.uid)).toContain(bench[1].uid)
    expect(p.kept).toContainEqual({ name: 'Press de banca con barra', dayName: v.days[0].name, why: 'strength' })
    expect([at(p, bench[0].uid).prescription.repMax, at(p, bench[1].uid).prescription.repMax]).toEqual([6, 8])
    for (const c of p.changes) expect(at(v, c.uid).prescription.reference ?? false).toBe(false)
    expect(p.changes.some((c) => /curl|elevacion|extension|triceps/.test(c.exerciseId))).toBe(false)
    // Solo cambia el rango: series, margen, descanso y calentamiento siguen igual.
    const a = at(v, bench[1].uid).prescription
    expect(at(p, bench[1].uid).prescription).toEqual({ ...a, repMin: 6, repMax: 8 })
    // Mirarlo no cambia nada.
    expect(v).toEqual(before)
  })
  it('se puede dejar fuera un ejercicio de un día sin tocar el resto de la semana', () => {
    const v = A15()
    const state = known(ids(v))
    const all = repPreview(v, [6, 8], { sessions: [], state })
    const [first, ...others] = all.changes
    const p = repPreview(v, [6, 8], { sessions: [], state, pick: Object.fromEntries(others.map((c) => [c.uid, false])) })
    expect(p.changes.map((c) => c.on)).toEqual(all.changes.map((c) => c.uid === first.uid)) // siguen en la lista, sin marcar
    const diff = ranges(p).filter((x, i) => x !== ranges(v)[i])
    expect(diff).toEqual([`${first.exerciseId} 6-8`])
  })
  it('la duración se vuelve a calcular con el día entero', () => {
    const v = A15()
    const p = repPreview(v, [6, 8], { sessions: [], state: known(ids(v)) })
    expect(p.minutes.length).toBeGreaterThan(0)
    for (const m of p.minutes) expect([m.before, m.after]).toEqual([dayDuration(v.days.find((d) => d.id === m.dayId)!).minutes, dayDuration(p.days.find((d) => d.id === m.dayId)!).minutes])
  })
  it('no presupone que domines un ejercicio: sin cuatro días sale sin marcar y, si no lo marcas tú, se queda como está', () => {
    const v = A15()
    const p = repPreview(v, [6, 8], { sessions: [], state: {} })
    expect(p.changes.length).toBeGreaterThan(3)
    expect(p.changes.some((c) => c.familiar || c.on)).toBe(false)
    expect([ranges(p), p.minutes]).toEqual([ranges(v), []])
    const on = (sessions: Session[], pick?: Record<string, boolean>) => repPreview(v, [6, 8], { sessions, state: {}, pick }).changes.filter((c) => c.on).map((c) => c.exerciseId)
    const days = (n: number) => Array.from({ length: n }, (_, i) => done('press_banca_barra', [8, 10], 50, addDays('2026-12-01', i)))
    expect([on(days(3)), on(days(4))]).toEqual([[], ['press_banca_barra']])
    // Marcarlo es decirlo, y solo vale para ese.
    const row = p.changes.find((c) => c.exerciseId === 'prensa')!
    expect(on([], { [row.uid]: true })).toEqual(['prensa'])
  })
  it('bandas, ayuda, peso corporal, tiempo, objetivos por serie, bloques y lo que pusiste tú: no se cambian', () => {
    const base: RoutineExercise = { uid: 'x', exerciseId: 'press_banca_barra', prescription: { sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 150, warmupSets: 1 } }
    const why = (e: Partial<RoutineExercise>) => { const re = { ...base, ...e }; return keepReason(re, [6, 8]) }
    expect(why({})).toBe('change')
    expect(why({ exerciseId: 'remo_banda_anclaje' })).toBe('load')
    expect(why({ exerciseId: 'fondos_asistidos' })).toBe('load')
    expect(why({ exerciseId: 'dominadas' })).toBe('load')
    expect(why({ exerciseId: 'elevaciones_laterales' })).toBeNull()
    expect(why({ exerciseId: 'plancha_frontal' })).toBeNull()
    expect(why({ prescription: { ...base.prescription, unit: 'time' } as never })).toBe('time')
    expect(why({ prescription: { ...base.prescription, reference: true } })).toBe('strength')
    expect(why({ prescription: { ...base.prescription, setGroups: [{ id: 'a', label: 'principal', count: 1, repMin: 4, repMax: 6, rirMin: 2, rirMax: 3, restSec: 180 }] } })).toBe('groups')
    expect(why({ technique: { method: 'drop', mode: 'extend', extra: 1 } })).toBe('block')
    expect(why({ superset: 'g1' })).toBe('change') // 1.13, decisión 8: en superserie sí se puede; más en revision113
    expect(why({ prescription: { ...base.prescription, repMin: 6, repMax: 8 } })).toBe('same')
    expect(why({ origin: { adaptations: [{ kind: 'range', text: 'Cambiaste las repeticiones de 8–12 a 6–10.', at: 1 }] } })).toBe('mine')
    expect(why({ origin: { base: { templateId: 'sh4', templateVersion: 1, sets: 3, repMin: 10, repMax: 12 } } })).toBe('mine')
  })
  it('lo que cambió esta preferencia se puede volver a cambiar; lo editado después a mano, no', () => {
    const v = A15()
    const state = known(ids(v))
    const p = repPreview(v, [6, 8], { sessions: [], state })
    const uid = p.changes[0].uid
    expect(rangeIsMine(at(p, uid))).toBe(false)
    const again = repPreview(p, [8, 10], { sessions: [], state })
    expect(again.changes.map((c) => c.uid)).toContain(uid)
    expect(at(again, uid).origin?.adaptations?.filter((a) => a.by === 'preference')).toHaveLength(1)
    const hand = p.days.map((d) => ({ ...d, exercises: d.exercises.map((e) => (e.uid === uid ? { ...e, prescription: { ...e.prescription, repMax: 9 } } : e)) }))
    expect(rangeIsMine(at({ days: noteDoseEdits(p.days, hand, 5) }, uid))).toBe(true)
  })
  it('menores y avisos de salud no la ven; aprendiendo, volviendo o entrenando, espera', () => {
    const ok = { youth: false, healthBlock: false, phase: 'consolidation' as const, readaptation: { offer: false, gapDays: 1, active: null, ended: null, trainedOutside: false } }
    expect(repGate(ok, false)).toEqual({ hide: false, why: null })
    expect(repGate({ ...ok, youth: true }, false).hide).toBe(true)
    expect(repGate({ ...ok, healthBlock: true }, false).hide).toBe(true)
    expect(repGate({ ...ok, phase: 'learning' }, false).why).toMatch(/aprendizaje/)
    expect(repGate({ ...ok, readaptation: { ...ok.readaptation, active: { index: 1, total: 4 } } }, false).why).toMatch(/vuelta/)
    expect(repGate(ok, true).why).toMatch(/entrenamiento abierto/)
  })
})

describe('Caso 17 · aceptar crea una versión nueva y no arrastra kilos', () => {
  it('el historial y la versión anterior siguen igual, y se puede volver', async () => {
    const v = A15()
    const r = await createRoutine(v)
    const past = [1, 2, 3, 4].map((i) => done('press_banca_barra', [8, 10], 50, addDays('2026-12-01', i)))
    await db().sessions.bulkAdd(past)
    const b0 = (await getRoutineBundle(r.id))!
    const p = repPreview(b0.version, [6, 8], { sessions: past, state: {}, at: 7 })
    await saveRoutineVersion(r.id, { days: p.days }, 'Principales a 6–8 repeticiones')
    const b1 = (await getRoutineBundle(r.id))!
    expect(b1.version.version).toBe(b0.version.version + 1)
    expect(p.changes.filter((c) => c.on).map((c) => at(b1.version, c.uid).prescription.repMax)).toEqual([8])
    expect(await db().sessions.toArray()).toEqual(expect.arrayContaining(past))
    expect((await db().routineVersions.get(b0.version.id))?.days).toEqual(b0.version.days)
    await backToVersion(r.id, b0.version.id)
    expect((await getRoutineBundle(r.id))!.version.days).toEqual(b0.version.days)
  })
  const ask = (sessions: Session[], range: readonly [number, number]) => suggestNext({ exerciseId: 'press_banca_barra', prescription: { sets: 3, repMin: range[0], repMax: range[1], rirMin: 1, rirMax: 3, restSec: 150, warmupSets: 0 }, history: historyFor('press_banca_barra', sessions), increments: DEFAULT_INCREMENTS, today: '2026-12-12', progressionAllowed: true })
  it('la primera vez con 6–8 no propone los kilos de 8–12; si ya hubo un día con 6–8, sigue desde ese', () => {
    const light = done('press_banca_barra', [8, 12], 40, '2026-12-10')
    const s = ask([light], [6, 8])
    expect([s.kind, s.targetWeightKg, s.altWeightKg, s.targetReps]).toEqual(['scheme_changed', undefined, undefined, [6, 8]])
    const heavy = done('press_banca_barra', [6, 8], 47.5, '2026-12-03')
    expect(ask([light, heavy], [6, 8])).toMatchObject({ kind: 'increase', targetWeightKg: 50 })
    // Y 8–12 sigue con lo suyo.
    expect(ask([light, heavy], [8, 12])).toMatchObject({ kind: 'increase', targetWeightKg: 42.5 })
    const v = A15()
    const since = repPreview(v, [6, 8], { sessions: [light, heavy], state: known(['press_banca_barra']) }).changes.find((c) => c.exerciseId === 'press_banca_barra')?.since
    expect(since).toBe('2026-12-03')
  })
  it('ofrece las tres opciones del encargo y ninguna más', () => {
    expect(REP_CHOICES).toEqual([[6, 8], [8, 10], [8, 12]])
  })
})

describe('«Por qué 3 series» sigue sabiendo de dónde salen', () => {
  const generated = () => { const g = generateRoutine(prof({ goal: 'hypertrophy' })); if (g.status !== 'ok') throw new Error('sin propuesta'); return g.draft }
  const why = (v: { days: { id: string; exercises: RoutineExercise[] }[] }, n: number) => { const d = v.days[0]; const w = whySets(d.exercises.at(n)!, d.id, v as never); return [w.source, w.reason] }
  it('rutina de la app: tras usar la preferencia consta el reparto; lo que añades tú, es cosa tuya', async () => {
    const draft = generated()
    const r = await createRoutine(draft)
    const v1 = (await getRoutineBundle(r.id))!.version
    const p = repPreview(v1, [6, 8], { sessions: [], state: known(ids(draft)), at: 3 })
    expect(p.changes.length).toBeGreaterThan(0)
    const v2 = await saveRoutineVersion(r.id, { days: p.days }, 'Principales a 6–8 repeticiones')
    expect(why(v2, 0)[0]).toBe('split')
    expect(whySets(at(v2, p.changes[0].uid), p.changes[0].dayId, v2).reason).toBe('Es su parte del trabajo de la semana, repartido entre tus días y tu tiempo. Elegiste 6–8 repeticiones.')
    const mine: RoutineExercise = { uid: 'mio', exerciseId: 'curl_barra', prescription: { sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 90, warmupSets: 0 } }
    const v3 = await saveRoutineVersion(r.id, { days: noteDoseEdits(v2.days, v2.days.map((d, i) => (i ? d : { ...d, exercises: [...d.exercises, mine] })), 9) }, 'Edición manual')
    expect(why(v3, -1)).toEqual(['mine', 'Lo pusiste tú con 3 series.'])
    expect(why(v3, 0)[0]).toBe('split')
  })
  it('si una versión anterior ya se editó sin apuntarlo, no se inventa; las copias y las plantillas, tampoco', async () => {
    const r = await createRoutine(generated())
    const v2 = await saveRoutineVersion(r.id, {}, 'Edición manual')
    await db().routineVersions.where('id').equals(v2.id).modify((v) => { delete v.setsFrom })
    const v3 = await saveRoutineVersion(r.id, {}, 'Principales a 8–10 repeticiones')
    expect([v3.setsFrom, why(v3, 0)[0]]).toEqual([undefined, 'unknown'])
    const copy = (await duplicateRoutine(r.id))!
    expect(why((await getRoutineBundle(copy.id))!.version, 0)[0]).toBe('unknown')
    const t = await createRoutine(A15())
    expect((await saveRoutineVersion(t.id, {}, 'x')).setsFrom).toBeUndefined()
  })
  it('al cambiar de ejercicio, la nota de las repeticiones se va con el anterior', () => {
    const v = A15()
    const p = repPreview(v, [6, 8], { sessions: [], state: known(ids(v)) })
    const re = at(p, p.changes.find((c) => c.exerciseId === 'press_inclinado_mancuernas')!.uid)
    const next = swappedExercise(re, 'press_inclinado_barra', prof(), 'd1')
    expect(next.origin?.adaptations?.map((a) => a.kind)).toEqual(['substitution'])
    expect(rangeIsMine(next)).toBe(false)
  })
})
