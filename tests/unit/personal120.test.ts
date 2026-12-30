import { describe, expect, it } from 'vitest'
import { alternativesFor } from '../../src/domain/engine/substitution'
import { bodyGoalView, tooLow, type BodyGoal } from '../../src/domain/bodyGoals'
import { bodyWeek, mapOfWeek } from '../../src/domain/bodyWeek'
import { evolutionOf } from '../../src/domain/evolution'
import { forYou } from '../../src/domain/forYou'
import { cleanIndicators, indicatorIdeas, indicatorView } from '../../src/domain/indicators'
import { milestones } from '../../src/domain/milestones'
import { avoiding, cleanPersonal, heldBack, learnFrom, personalTime, planProfile, timeLine, withoutOutliers } from '../../src/domain/personal'
import { generateRoutine } from '../../src/domain/engine/generator'
import { defaultProfile } from '../../src/domain/profile'
import { quickReadiness, readinessLevel, readinessText } from '../../src/domain/readiness'
import { recoveryView } from '../../src/domain/recovery'
import type { PersonalGoal, Prescription, Profile, Readiness, RoutineDay, RoutineVersion, Session, SetEntry } from '../../src/domain/types'
import { addDays } from '../../src/domain/util'
import { cannotOn, extraDone, foreverWeek, moveItem, moved, originalWeek, pendingByPlan, planNotes, swapDates, weekItems, weekOverrides, type WeekExtra } from '../../src/domain/weekPlan'

const TODAY = '2026-12-30' // miércoles
const MONDAY = '2026-12-28'
const at = (d: string, h = 18) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`).getTime()
const rx = (o: Partial<Prescription> = {}): Prescription => ({ sets: 3, repMin: 6, repMax: 10, rirMin: 1, rirMax: 3, restSec: 120, warmupSets: 0, ...o })
const set = (kg: number | null, reps: number | null, o: Partial<SetEntry> = {}): SetEntry => ({ id: `s${Math.random()}`, kind: 'work', weightKg: kg, reps, rir: null, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: true, completedAt: null, ...o }) as SetEntry
interface Ex { id: string; sets: SetEntry[]; p?: Partial<Prescription>; lt?: string; form?: 'better'; pain?: boolean; ctx?: string }
let n = 0
/** Sesión inventada; `min` reparte las series a lo largo de esos minutos. */
const ses = (date: string, list: Ex[], o: Partial<Session> & { min?: number } = {}): Session => {
  const { min = 60, ...rest } = o, start = at(date), total = list.reduce((a, e) => a + e.sets.length, 0)
  let k = 0
  return { id: `x${n++}`, status: 'completed', routineId: 'r', routineVersionId: 'v1', dayId: 'A', title: 'Día A', date, startedAt: start, endedAt: start + min * 60000, pausedAt: null, pausedTotalMs: 0, updatedAt: start, notes: '', isDemo: false,
    exercises: list.map((e, i) => ({ uid: `u${i}`, exerciseId: e.id, nameSnapshot: e.id, loadTypeSnapshot: e.lt ?? 'barbell_total', unilateralSnapshot: false, prescription: rx({ sets: e.sets.length, ...e.p }), notes: '', painFlag: !!e.pain, form: e.form, equipmentContext: e.ctx, sets: e.sets.map((x) => ({ ...x, completedAt: x.completed ? start + (++k / total) * min * 60000 * 0.97 : null })) })), ...rest } as unknown as Session
}
const bench = (kg: number, reps: number[], o: Partial<SetEntry> = {}): Ex => ({ id: 'press_banca_barra', sets: reps.map((r) => set(kg, r, o)) })
const dayA: RoutineDay = { id: 'A', name: 'Día A', focus: 'custom', exercises: [['press_banca_barra', 4], ['remo_barra', 4], ['sentadilla_barra', 4], ['curl_barra', 3]].map(([id, s], i) => ({ uid: `u${i}`, exerciseId: id as string, prescription: rx({ sets: s as number }) })) } as RoutineDay
const fullA = (): Ex[] => dayA.exercises.map((e) => ({ id: e.exerciseId, sets: Array.from({ length: e.prescription.sets }, () => set(50, 8)) }))

describe('Duración personal', () => {
  const list = (mins: number[], o: Partial<Session> = {}) => mins.map((m, i) => ses(addDays(TODAY, -3 * (i + 1)), fullA(), { min: m, ...o }))
  it('con el mismo día repetido enseña un margen y lo distingue de la cuenta general', () => {
    const t = personalTime(list([66, 68, 70, 64, 67]), cleanPersonal(null), 'r', dayA)!
    expect(t.basis).toBe('same')
    expect(t.low).toBeGreaterThanOrEqual(65)
    expect(t.high).toBeLessThanOrEqual(70)
    expect(timeLine(t)).toMatch(/^Normalmente terminas en (65–70 min|unos \d+ min)$/)
    expect(t.general).not.toBe(t.mid)
  })
  it('un día raro no mueve la cuenta', () => {
    const a = personalTime(list([60, 61, 62, 60, 61]), cleanPersonal(null), 'r', dayA)!, b = personalTime(list([60, 61, 62, 60, 61, 118]), cleanPersonal(null), 'r', dayA)!
    expect(b.mid).toBe(a.mid)
    expect(withoutOutliers([60, 61, 62, 60, 61, 118])).not.toContain(118)
  })
  it('no cuenta parciales, ejemplos, escritas a mano ni anotadas después; sin datos suficientes, null', () => {
    const p = cleanPersonal(null)
    expect(personalTime(list([66, 68]), p, 'r', dayA)).toBeNull()
    for (const o of [{ status: 'partial' }, { isDemo: true }, { backdated: true }, { durationFix: { at: 1, how: 'typed', fromMs: 1, fromPaused: 0 } }] as Partial<Session>[]) expect(personalTime(list([66, 68, 70, 64, 67], o), p, 'r', dayA)).toBeNull()
  })
  it('las pausas se descuentan', () => {
    const paused = list([80, 82, 81]).map((s) => ({ ...s, pausedTotalMs: 15 * 60000 }))
    expect(personalTime(paused, cleanPersonal(null), 'r', dayA)!.mid).toBe(65)
  })
  it('con tres o más en el mismo gimnasio, solo esas', () => {
    const t = personalTime([...list([60, 60, 60], { gymId: 'g2' }), ...list([90, 91, 92, 90])], cleanPersonal(null), 'r', dayA, 'g2')!
    expect(t.gym).toBe(true)
    expect(t.mid).toBe(60)
  })
  it('un día nuevo usa el ritmo de otros, con cinco o más, y lo dice', () => {
    const other = list([66, 68, 70, 64, 67], { dayId: 'B' })
    const t = personalTime(other, cleanPersonal(null), 'r', dayA)!
    expect(t.basis).toBe('pace')
    expect(timeLine(t)).toMatch(/^Con tu ritmo/)
    expect(personalTime(other.slice(0, 4), cleanPersonal(null), 'r', dayA)).toBeNull()
  })
  it('apagada o empezando de cero no aprende de lo anterior, y el historial sigue entero', () => {
    const l = list([66, 68, 70, 64, 67])
    expect(personalTime(l, { on: false, from: null }, 'r', dayA)).toBeNull()
    expect(personalTime(l, { on: true, from: at(TODAY, 20) }, 'r', dayA)).toBeNull()
    expect(learnFrom(l, { on: true, from: null })).toHaveLength(5)
    expect(l).toHaveLength(5)
  })
})

describe('Lo que se dice de cada ejercicio', () => {
  const alts = alternativesFor('press_banca_barra', null, 'intermediate')
  const ids = (l: { exercise: { id: string } }[]) => l.map((a) => a.exercise.id)
  it('sin datos ni gustos, el orden es exactamente el de siempre', () => {
    expect(ids(forYou(alts, { today: TODAY }))).toEqual(ids(alts))
    expect(ids(forYou(alts, { today: TODAY, sessions: [], prefs: {}, favorites: [], machines: [] }))).toEqual(ids(alts))
  })
  it('un favorito va delante; cómodo y conocido suben; «prefiero otra» baja', () => {
    const last = alts[7].exercise.id
    expect(ids(forYou(alts, { today: TODAY, favorites: [last] }))[0]).toBe(last)
    const third = alts[2].exercise.id
    expect(ids(forYou(alts, { today: TODAY, prefs: { [third]: { comfortable: true } } })).indexOf(third)).toBeLessThanOrEqual(2)
    const first = alts[0].exercise.id
    const low = forYou(alts, { today: TODAY, prefs: { [first]: { other: true } } })
    expect(ids(low).indexOf(first)).toBeGreaterThan(0)
    expect(low.find((a) => a.exercise.id === first)!.reasons[0]).toContain('prefieres otra')
    const used = alts[4].exercise.id, sessions = [1, 2, 3, 4, 5, 6].map((d) => ses(addDays(TODAY, -d * 3), [{ id: used, sets: [set(40, 10)] }]))
    const y = forYou(alts, { today: TODAY, sessions })
    expect(ids(y).indexOf(used)).toBeLessThan(4)
    expect(y.find((a) => a.exercise.id === used)!.reasons).toContain('lo has hecho 6 veces')
  })
  it('sin material y apartado un tiempo no se proponen; una molestia caduca, no se vuelve gusto', () => {
    const [a, b] = ids(alts)
    const prefs = { [a]: { noGear: true }, [b]: { avoid: { why: 'pain' as const, since: TODAY, until: addDays(TODAY, 14) } } }
    expect(heldBack(prefs, TODAY).sort()).toEqual([a, b].sort())
    expect(heldBack(prefs, addDays(TODAY, 15))).toEqual([a])
    expect(avoiding(prefs[b], TODAY)!.why).toBe('pain')
    const out = ids(forYou(alts, { today: TODAY, prefs }))
    expect(out).not.toContain(a)
    expect(out).not.toContain(b)
  })
  it('una molestia marcada la última vez baja esa alternativa', () => {
    const id = alts[0].exercise.id
    expect(ids(forYou(alts, { today: TODAY, sessions: [ses(addDays(TODAY, -3), [{ id, sets: [set(40, 10)], pain: true }])] })).indexOf(id)).toBeGreaterThan(0)
  })
  it('las propuestas evitan lo apartado y el perfil guardado no cambia', () => {
    const p = { ...defaultProfile(0), age: 30, level: 'intermediate' } as Profile
    const plan = (x: Profile) => { const r = generateRoutine(x); if (r.status !== 'ok') throw new Error('sin propuesta'); return r.draft }
    const used = plan(p).days[0].exercises[0].exerciseId
    const q = planProfile(p, { [used]: { noGear: true } }, TODAY)
    expect(plan(q).days.flatMap((d) => d.exercises.map((e) => e.exerciseId))).not.toContain(used)
    expect(p.excludedExercises).toEqual([])
    expect(planProfile(p, {}, TODAY)).toBe(p)
  })
})

describe('Cómo va un ejercicio', () => {
  const run = (...l: Session[]) => evolutionOf('press_banca_barra', l, TODAY)!
  const D = (k: number) => addDays(TODAY, -4 * k)
  it('distingue peso, repeticiones y menos esfuerzo', () => {
    const up = run(ses(D(1), [bench(62.5, [8, 8, 8])]), ses(D(2), [bench(60, [8, 8, 8])]))
    expect(up.kind).toBe('load')
    expect(up.text).toMatch(/^De 60 kg a 62,5 kg\./)
    expect(run(ses(D(1), [bench(60, [9, 9, 8])]), ses(D(2), [bench(60, [8, 8, 8])])).kind).toBe('reps')
    const e = run(ses(D(1), [bench(60, [8, 8, 8], { rir: 3 })]), ses(D(2), [bench(60, [8, 8, 8], { rir: 1 })]))
    expect(e.kind).toBe('effort')
  })
  it('la técnica solo cuenta si la persona la apunta', () => {
    expect(run(ses(D(1), [{ ...bench(60, [8, 8, 8]), form: 'better' }]), ses(D(2), [bench(60, [8, 8, 8])])).kind).toBe('technique')
    expect(run(ses(D(1), [bench(60, [8, 8, 8])]), ses(D(2), [bench(60, [8, 8, 8])])).kind).toBe('steady')
  })
  it('tres días iguales: invita a mirar, dice que no bastan y no propone añadir series', () => {
    const e = run(...[1, 2, 3].map((k) => ses(D(k), [bench(60, [8, 8, 8], { rir: 2 })])))
    expect(e.title).toBe('Llevas tres veces igual')
    expect(e.text).toContain('no bastan')
    expect(e.options.length).toBeGreaterThan(1)
    expect(e.options.length).toBeLessThanOrEqual(4)
    expect(JSON.stringify(e.options)).not.toMatch(/añadir (una )?series?|más series/i)
    expect(e.options.some((o) => o.id === 'variant')).toBe(false)
  })
  it('una vez a menos no es una caída; con molestia o cansancio lo dice', () => {
    const one = run(ses(D(1), [bench(60, [7, 7, 6])]), ses(D(2), [bench(60, [8, 8, 8])]), ses(D(3), [bench(60, [8, 8, 8])]))
    expect(one.kind).toBe('down')
    expect(one.title).toContain('algo menos')
    const two = run(ses(D(1), [{ ...bench(60, [6, 6, 6]), pain: true }]), ses(D(2), [bench(60, [7, 7, 7])]), ses(D(3), [bench(60, [8, 8, 8])]))
    expect(two.title).toContain('Dos veces')
    expect(two.options.some((o) => o.id === 'ease')).toBe(true)
  })
  it('otra máquina, otro plan o un parón no se comparan; un solo día no dice nada', () => {
    expect(run(ses(D(1), [bench(60, [8, 8, 8])])).kind).toBe('nodata')
    expect(run(ses(D(1), [{ ...bench(60, [8, 8, 8]), ctx: 'Multipower B' }]), ses(D(2), [bench(60, [8, 8, 8])])).kind).toBe('context')
    expect(run(ses(D(1), [bench(60, [8, 8, 8])]), ses(addDays(TODAY, -40), [bench(65, [8, 8, 8])])).kind).toBe('context')
  })
  it('el descanso corto y el orden salen de las horas apuntadas', () => {
    const quick = [1, 2, 3].map((k) => ses(D(k), [bench(60, [8, 8, 8], { rir: 2 })], { min: 4 }))
    expect(run(...quick).options.map((o) => o.id)).toContain('rest')
  })
})

describe('Cómo vienes llegando', () => {
  const r = (o: Partial<Readiness>): Readiness => ({ sleep: 4, energy: 4, soreness: 2, at: 0, ...o })
  const list = (xs: Readiness[]) => xs.map((x, i) => ses(addDays(TODAY, -2 * (i + 1)), [bench(60, [8])], { readiness: x }))
  it('un toque basta y no se inventan notas', () => {
    expect(readinessLevel(quickReadiness('low', 1))).toBe('low')
    expect(readinessLevel(quickReadiness('good', 1))).toBe('ok')
    expect(readinessText(quickReadiness('low', 1))).toBe('llegabas flojo')
    const v = recoveryView(list(Array.from({ length: 12 }, () => quickReadiness('normal', 1))), TODAY)!
    expect(v.lines).toEqual([])
  })
  it('compara con lo propio y aconseja con prudencia; nunca un porcentaje ni un diagnóstico', () => {
    const v = recoveryView(list([...Array(4).fill(r({ sleep: 2, energy: 2 })), ...Array(8).fill(r({}))]), TODAY)!
    expect(v.lines.find((l) => l.label === 'Energía')!.way).toBe('worse')
    expect(v.advice!.why).toContain('no hace falta parar')
    expect(JSON.stringify(v)).not.toMatch(/%|sobreentren|sistema nervioso/i)
  })
  it('con pocas respuestas, nada; con molestias repetidas, profesional', () => {
    expect(recoveryView(list([r({}), r({})]), TODAY)).toBeNull()
    expect(recoveryView(list([r({ discomfort: true }), r({ discomfort: true }), r({})]), TODAY)!.advice!.why).toContain('profesional')
  })
})

const legs = (id: string): RoutineDay => ({ id, name: `Pierna ${id}`, focus: 'custom', exercises: [{ uid: `${id}1`, exerciseId: 'sentadilla_barra', prescription: rx({ sets: 5 }) }] } as RoutineDay)
const push = (id: string): RoutineDay => ({ id, name: `Pecho ${id}`, focus: 'custom', exercises: [{ uid: `${id}1`, exerciseId: 'press_banca_barra', prescription: rx({ sets: 5 }) }] } as RoutineDay)
const week = { days: [legs('A'), push('B'), legs('C')], schedule: [{ weekday: 0, dayId: 'A' }, { weekday: 2, dayId: 'B' }, { weekday: 4, dayId: 'C' }] }

describe('Reorganizar la semana', () => {
  const items = weekItems(week, MONDAY, [], [ses(MONDAY, [bench(60, [8])])], 'r')
  it('sabe lo hecho y no lo mueve', () => {
    expect(items.map((i) => i.done)).toEqual([true, false, false])
    expect(moveItem(items, items[0].key, '2027-01-02')).toEqual(items)
  })
  it('«no puedo el miércoles» da hasta tres salidas, la última dejarlo, y ninguna amontona lo perdido', () => {
    const o = cannotOn(week, items, TODAY, TODAY)
    expect(o.length).toBeGreaterThanOrEqual(2)
    expect(o.length).toBeLessThanOrEqual(3)
    expect(o.at(-1)!.id).toBe('drop')
    for (const x of o) {
      expect(x.items.some((i) => i.date === TODAY && !i.done)).toBe(false)
      const dates = x.items.filter((i) => i.date).map((i) => i.date)
      expect(new Set(dates).size).toBe(dates.length)
      expect(x.items).toHaveLength(3)
    }
  })
  it('solo esta semana: guarda cambios de fecha y volver al original los borra', () => {
    const next = swapDates(items, TODAY, '2027-01-01')
    const w = weekOverrides(next, 'r', [], () => `ov${n++}`)
    expect(w.put).toHaveLength(2)
    const again = weekItems(week, MONDAY, w.put, [], 'r')
    expect(moved(again)).toHaveLength(2)
    expect(weekOverrides(originalWeek(again), 'r', w.put, () => '')).toEqual({ put: [], remove: w.put.map((x) => x.id) })
    // La semana siguiente no cambia.
    expect(moved(weekItems(week, addDays(MONDAY, 7), w.put, [], 'r'))).toEqual([])
  })
  it('todas las semanas: mismos días, en el orden nuevo; no si algo queda sin sitio o se juntan dos', () => {
    const f = foreverWeek(week, swapDates(items, TODAY, '2027-01-01'))!
    expect(f.schedule).toEqual([{ weekday: 0, dayId: 'A' }, { weekday: 2, dayId: 'C' }, { weekday: 4, dayId: 'B' }])
    expect(f.days.map((d) => d.id)).toEqual(['A', 'C', 'B'])
    expect(foreverWeek(week, moveItem(items, items[1].key, null))).toBeNull()
    expect(foreverWeek(week, moveItem(items, items[1].key, '2027-01-01'))).toBeNull()
  })
  it('avisa de dos sesiones el mismo día y del mismo músculo seguido', () => {
    expect(planNotes(week, moveItem(items, items[1].key, '2027-01-01')).join()).toContain('se juntan dos sesiones de pesas')
    expect(planNotes(week, moveItem(items, items[2].key, '2026-12-29')).join()).toMatch(/Lunes y martes repiten cuádriceps/)
  })
  it('Hoy sigue lo que se ha cambiado; sin cambios no opina', () => {
    expect(pendingByPlan(items, TODAY)).toBeNull()
    expect(pendingByPlan(swapDates(items, TODAY, '2027-01-01'), TODAY)).toBe('C')
    expect(pendingByPlan(moveItem(items, items[1].key, null), TODAY)).toBe('C')
  })
  it('un extra está hecho si ese día se entrenó eso', () => {
    const x: WeekExtra = { id: 'e', routineId: 'r', date: TODAY, kind: 'cardio', title: 'Bici', items: [{ exerciseId: 'bici', prescription: rx() }] }
    expect(extraDone(x, [])).toBe(false)
    expect(extraDone(x, [ses(TODAY, [{ id: 'bici', sets: [set(null, null, { durationSec: 1200 })], lt: 'time' }], { routineId: null, dayId: null } as never)])).toBe(true)
  })
})

describe('La semana en el cuerpo', () => {
  const version = { id: 'v1', routineId: 'r', version: 1, createdAt: at('2026-12-01'), ...week, muscleMap: 2 } as unknown as RoutineVersion
  it('hecho, previsto, prioridad y nada, sin confundirlos', () => {
    const { rows, planKnown } = bodyWeek({ sessions: [ses(MONDAY, [bench(60, [8, 8, 8, 8, 8])])], versions: [version], version, monday: MONDAY, today: TODAY, routineId: 'r', priorities: ['biceps'] })
    expect(planKnown).toBe(true)
    const by = (r: string) => rows.find((x) => x.region === r)!
    expect(by('chest').state).toBe('done')
    expect(by('chest').direct).toBe(5)
    expect(by('chest').planned).toBe(5)
    expect(by('quads').state).toBe('plan')
    expect(by('biceps').state).toBe('prio')
    expect(by('calves').state).toBe('none')
    expect(by('triceps').help).toBeGreaterThan(0)
    expect(mapOfWeek(rows)).toMatchObject({ chest: 'done', quads: 'plan', biceps: 'prio' })
  })
  it('de una semana pasada sin versión conocida no se inventa lo previsto', () => {
    const old = addDays(MONDAY, -70)
    const r = bodyWeek({ sessions: [ses(old, [bench(60, [8])])], versions: [version], version, monday: old, today: TODAY, routineId: 'r', priorities: [] })
    expect(r.planKnown).toBe(false)
    expect(r.rows.find((x) => x.region === 'chest')!.planned).toBeNull()
  })
})

describe('Indicadores fijados', () => {
  const base = { weights: [], measures: [], goals: [] as PersonalGoal[], today: TODAY }
  const sessions = [ses('2026-11-01', [bench(60, [5])]), ses('2026-11-20', [bench(70, [5])]), ses('2026-12-10', [bench(65, [5])])]
  it('primero, anterior, mejor y el de ahora, cada uno con su fecha', () => {
    const v = indicatorView({ kind: 'exercise', id: 'press_banca_barra' }, { ...base, sessions })
    expect([v.first!.v, v.previous!.v, v.best!.v, v.last!.v]).toEqual([60, 70, 70, 65])
    expect(v.way).toBe('up')
    expect(v.diff).toBe('+5 kg')
    expect(v.goal).toBeNull()
  })
  it('el anillo solo sale con un objetivo propio y no se cierra antes de cumplirlo', () => {
    const g = { id: 'g', kind: 'load', exerciseId: 'press_banca_barra', kg: 80, reps: 5, from: '2026-11-02', status: 'active', createdAt: 1, updatedAt: 1 } as PersonalGoal
    expect(indicatorView({ kind: 'exercise', id: 'press_banca_barra' }, { ...base, sessions, goals: [g] }).goal!.ratio).toBeCloseTo(0.5)
    const near = [...sessions, ses('2026-12-20', [bench(80, [2])])]
    expect(indicatorView({ kind: 'exercise', id: 'press_banca_barra' }, { ...base, sessions: near, goals: [g] }).goal!.ratio).toBeLessThan(1)
  })
  it('una carrera más rápida es mejor; el peso corporal no tiene lado bueno', () => {
    const r = (d: string, sec: number, m = 5000) => ses(d, [{ id: 'carrera_exterior', lt: 'time', sets: [set(null, null, { durationSec: sec, distanceM: m })] }])
    const v = indicatorView({ kind: 'race', meters: 5000 }, { ...base, sessions: [r('2026-11-01', 1800), r('2026-12-01', 1700), r('2026-12-05', 3600, 10000)] })
    expect(v.points).toHaveLength(2)
    expect(v.best!.v).toBe(1700)
    expect(v.way).toBe('up')
    const w = indicatorView({ kind: 'weight' }, { ...base, sessions: [], weights: [{ id: '1', date: '2026-11-01', kg: 80 }, { id: '2', date: '2026-12-01', kg: 78 }] })
    expect(w.way).toBeNull()
    expect(w.best).toBeNull()
  })
  it('las ideas salen de lo apuntado y lo roto se limpia', () => {
    expect(indicatorIdeas({ ...base, sessions: [] }, [])).toEqual([])
    expect(indicatorIdeas({ ...base, sessions }, []).map((i) => i.kind)).toContain('exercise')
    expect(cleanIndicators([{ kind: 'exercise', id: 'no_existe' }, { kind: 'weight' }, null, { kind: 'raro' }])).toEqual([{ kind: 'weight' }])
  })
})

describe('Hitos y objetivos corporales', () => {
  it('salen del historial con su fecha; lo que falta no reprocha nada', () => {
    const list = [0, 1, 2, 3].flatMap((w) => [0, 2].map((d) => ses(addDays('2026-11-02', w * 7 + d), [bench(60 + w, [8])])))
    const m = milestones(list, TODAY), by = (id: string) => m.find((x) => x.id === id)!
    expect(by('first').date).toBe('2026-11-02')
    expect(by('month').date).toBe('2026-11-25')
    expect(by('record').date).toBe('2026-11-09')
    expect(by('fifty').progress).toBe('8 de 50')
    expect(by('pullup').date).toBeNull()
    expect(JSON.stringify(m)).not.toMatch(/racha|perdid|fall/i)
    expect(milestones([ses('2026-11-02', [bench(60, [8])], { isDemo: true })], TODAY).every((x) => !x.date)).toBe(true)
  })
  it('la dominada con ayuda no cuenta y 5 km sí', () => {
    const a = ses('2026-11-02', [{ id: 'dominadas', lt: 'bodyweight', sets: [set(null, 3, { assistKg: 20 })] }]), b = ses('2026-11-05', [{ id: 'dominadas', lt: 'bodyweight', sets: [set(null, 1)] }, { id: 'carrera_exterior', lt: 'time', sets: [set(null, null, { durationSec: 1900, distanceM: 5000 })] }])
    const m = milestones([a, b], TODAY)
    expect(m.find((x) => x.id === 'pullup')!.date).toBe('2026-11-05')
    expect(m.find((x) => x.id === 'five_k')!.date).toBe('2026-11-05')
  })
  it('un peso corporal se cumple desde el lado del que se partía; bajar más del 10 % no se puede poner', () => {
    const g: BodyGoal = { id: 'b', site: 'weight', target: 76, from: '2026-12-01', start: { value: 80, date: '2026-12-01' }, status: 'active', doneAt: null, createdAt: 1, updatedAt: 1 }
    const w = (date: string, kg: number) => ({ id: date, date, kg })
    expect(bodyGoalView(g, [w('2026-12-01', 80), w('2026-12-15', 77)], []).met).toBeNull()
    expect(bodyGoalView(g, [w('2026-12-01', 80), w('2026-12-20', 75.8)], []).met).toBe('2026-12-20')
    expect(tooLow('weight', 71, 80)).toBe(true)
    expect(tooLow('weight', 73, 80)).toBe(false)
    expect(tooLow('waist', 60, 80)).toBe(false)
  })
})
