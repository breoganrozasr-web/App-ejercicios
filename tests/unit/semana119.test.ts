import { describe, expect, it } from 'vitest'
import { cardioPrescription } from '../../src/domain/cardio'
import { dayDuration } from '../../src/domain/engine/analysis'
import { shorten } from '../../src/domain/engine/fitTime'
import { RECIPES, buildFromRecipe } from '../../src/domain/engine/recipes'
import { mainFirst, shownConflicts, weekFixes } from '../../src/domain/hybrid'
import { defaultProfile } from '../../src/domain/profile'
import type { Profile, RoutineDay, RoutineExercise, Session } from '../../src/domain/types'
import { weekReview, weekToReview } from '../../src/domain/weekReview'

const adult = (o: Partial<Profile> = {}): Profile => ({ ...defaultProfile(0), age: 30, level: 'intermediate', minutesPerSession: 60, ...o } as Profile)
const w = (exerciseId: string, sets = 3, reps: [number, number] = [6, 10]): RoutineExercise => ({ uid: exerciseId, exerciseId, prescription: { sets, repMin: reps[0], repMax: reps[1], rirMin: 1, rirMax: 2, restSec: 120, warmupSets: 1 } })
const c = (kind: 'easy' | 'intervals' | 'long', id = 'carrera_exterior'): RoutineExercise => ({ uid: `${id}-${kind}`, exerciseId: id, prescription: kind === 'intervals' ? cardioPrescription('intervals', [0, 0], { warmupSec: 600, workSec: 60, recoverSec: 120, reps: 7, blocks: 1, blockRestSec: 0, cooldownSec: 300 }) : cardioPrescription(kind, [30, 40]) })
const d = (id: string, ...exercises: RoutineExercise[]): RoutineDay => ({ id, name: id, focus: 'custom', exercises })
const strength = (days: RoutineDay[]) => JSON.stringify(days.flatMap((x) => x.exercises).filter((e) => !e.prescription.cardio).map((e) => [e.exerciseId, e.prescription]).sort())
const legs = d('Pierna', w('sentadilla_barra', 4), w('peso_muerto_rumano')), upper = d('Torso', w('press_banca_barra', 4), w('remo_polea_baja', 4))

describe('Pesas y cardio que se pisan', () => {
  it('domingo exigente y lunes de pierna: ofrece salidas que lo resuelven sin tocar las pesas', () => {
    const v = { days: [legs, upper, d('Ritmo', c('intervals'))], schedule: [{ weekday: 0, dayId: 'Pierna' }, { weekday: 3, dayId: 'Torso' }, { weekday: 6, dayId: 'Ritmo' }] }
    expect(shownConflicts(v).map((x) => x.kind)).toContain('hard_before_legs')
    const fixes = weekFixes(v)
    expect(fixes.length).toBeGreaterThanOrEqual(2)
    expect(fixes.length).toBeLessThanOrEqual(3)
    expect(fixes[0].left).toEqual([])
    expect(fixes.some((f) => f.kind === 'soften')).toBe(true)
    for (const f of fixes) { expect(strength(f.version.days)).toBe(strength(v.days)); expect(f.version.schedule).toHaveLength(3) }
  })
  it('sin nada que se pise no propone cambios', () => {
    expect(weekFixes({ days: [legs, upper], schedule: [{ weekday: 0, dayId: 'Pierna' }, { weekday: 3, dayId: 'Torso' }] })).toEqual([])
  })
  it('los saltos van frescos: avisa si van detrás de la pierna o al día siguiente', () => {
    const j = w('salto_vertical', 3, [3, 5])
    const late = { days: [d('Pierna', w('sentadilla_barra', 4), j)], schedule: [{ weekday: 0, dayId: 'Pierna' }] }
    expect(shownConflicts(late).map((x) => x.kind)).toEqual(['power_late'])
    expect(weekFixes(late).find((f) => f.kind === 'order')!.version.days[0].exercises[0].exerciseId).toBe('salto_vertical')
    const next = { days: [legs, d('Saltos', j)], schedule: [{ weekday: 0, dayId: 'Pierna' }, { weekday: 1, dayId: 'Saltos' }] }
    expect(shownConflicts(next).map((x) => x.kind)).toEqual(['power_tired'])
  })
  it('mismo día: primero lo que más importa', () => {
    const mixed = d('Mixto', c('easy', 'bici'), w('press_banca_barra'))
    expect(mainFirst(mixed, 'strength')!.day.exercises.map((e) => e.exerciseId)).toEqual(['press_banca_barra', 'bici'])
    expect(mainFirst(mixed, 'endurance')).toBeNull()
    expect(mainFirst(d('Mixto', w('press_banca_barra'), c('easy', 'bici')), 'endurance')!.day.exercises[0].exerciseId).toBe('bici')
  })
})

describe('Lo que duran las plantillas', () => {
  const days = (code: string, m = 120) => buildFromRecipe(RECIPES.find((r) => r.code === code)!, adult({ minutesPerSession: m })).draft.days
  it('la de sesiones cortas cumple: todas entre 30 y 45 minutos, también con el margen', () => {
    for (const x of days('H12')) { const t = dayDuration(x); expect(t.minutes, x.name).toBeGreaterThanOrEqual(30); expect(t.high, x.name).toBeLessThanOrEqual(45) }
  })
  it('se cuentan preparación, aproximaciones, descansos, cambios de sitio, los dos lados, cardio, intervalos y movilidad', () => {
    const one = dayDuration(d('x', w('press_banca_barra'))).minutes
    expect(dayDuration(d('x', { ...w('press_banca_barra'), prescription: { ...w('press_banca_barra').prescription, warmupSets: 0 } })).minutes).toBeLessThan(one)
    expect(dayDuration(d('x', w('press_banca_barra'), w('remo_polea_baja'))).breakdown.transitionsMin).toBeGreaterThan(0)
    expect(dayDuration(d('x', w('zancadas_mancuernas'))).minutes).toBeGreaterThan(dayDuration(d('x', w('sentadilla_mancuernas'))).minutes)
    expect(dayDuration(d('x', c('easy'))).minutes).toBe(39)
    expect(dayDuration(d('x', c('intervals'))).minutes).toBe(38)
    expect(dayDuration(d('x', { uid: 'm', exerciseId: 'mov_gemelo', prescription: { sets: 1, repMin: 0, repMax: 0, rirMin: 0, rirMax: 0, restSec: 15, warmupSets: 0, timeMinSec: 30, timeMaxSec: 60, unit: 'time' } })).minutes).toBeGreaterThan(4)
  })
  it.each(['H04', 'H05', 'H06', 'H07', 'A08', 'A14'])('%s · versión corta: dice todo lo que quita y no toca los dos primeros de cada día', (code) => {
    for (const m of [45, 60]) {
      const src = days(code), s = shorten(src, m)
      for (const [i, x] of s.days.entries()) {
        const was = src[i], changed = JSON.stringify(x) !== JSON.stringify(was)
        expect(s.list.some((l) => l.dayId === x.id), `${code} ${x.name}`).toBe(changed)
        const main = was.exercises.filter((e) => !e.prescription.cardio).slice(0, 2)
        for (const e of main) expect(x.exercises.find((y) => y.uid === e.uid)?.prescription.sets).toBe(e.prescription.sets)
        for (const e of x.exercises) if (!e.prescription.cardio) expect(e.prescription.sets).toBeGreaterThanOrEqual(Math.min(2, was.exercises.find((y) => y.uid === e.uid)!.prescription.sets))
        const l = s.list.find((y) => y.dayId === x.id)
        if (l) { const gone = was.exercises.length - x.exercises.length, less = x.exercises.filter((e) => JSON.stringify(e.prescription) !== JSON.stringify(was.exercises.find((y) => y.uid === e.uid)!.prescription)).length; expect(l.changes).toHaveLength(gone + less); expect(l.after).toBeLessThan(l.before) }
      }
      if (m === 60) expect(s.fits, code).toBe(true)
    }
  })
})

const ses = (id: string, date: string, ex: { id: string; kg: number; reps: number[]; rir?: number; pain?: boolean }[], o: Partial<Session> = {}): Session => ({ id, status: 'completed', routineId: 'r', routineVersionId: 'v', dayId: 'a', title: id, date, startedAt: Date.parse(`${date}T18:00:00`), endedAt: Date.parse(`${date}T19:00:00`), pausedAt: null, pausedTotalMs: 0, notes: '', rampApplied: false, engineVersion: 'x', updatedAt: 0, rest: null, exercises: ex.map((x) => ({ uid: x.id, exerciseId: x.id, nameSnapshot: x.id, loadTypeSnapshot: 'machine', unilateralSnapshot: false, prescription: { ...w(x.id, x.reps.length, [8, 12]).prescription, unit: 'reps' }, notes: '', painFlag: !!x.pain, sets: x.reps.map((r, i) => ({ id: `${id}${x.id}${i}`, kind: 'work', weightKg: x.kg, reps: r, rir: x.rir ?? null, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: true, completedAt: 1 })) })), ...o } as unknown as Session)

describe('Revisión de la semana', () => {
  const base = { profile: adult(), today: '2026-12-28', monday: '2026-12-21' }
  it('sin entrenamientos no hay revisión; con pocos datos lo dice y no inventa', () => {
    expect(weekReview({ ...base, sessions: [] })).toBeNull()
    const r = weekReview({ ...base, sessions: [ses('a', '2026-12-22', [{ id: 'prensa', kg: 100, reps: [9, 9, 8] }])] })!
    expect(r.facts.map((f) => f.text)).toEqual(['1 entrenamiento de fuerza'])
    expect(r.hints).toEqual([])
    expect(r.note).toMatch(/no hay nada claro/)
  })
  it('subir solo con todas arriba del rango y margen apuntado; tres iguales invitan a mirar, no diagnostican', () => {
    const top = (rir?: number) => weekReview({ ...base, sessions: [ses('a', '2026-12-22', [{ id: 'prensa', kg: 100, reps: [12, 12, 12], rir }])] })!.hints.map((h) => h.kind)
    expect(top(2)).toEqual(['load'])
    expect(top()).toEqual([])
    const same = weekReview({ ...base, sessions: ['2026-12-08', '2026-12-15', '2026-12-22'].map((x, i) => ses(`s${i}`, x, [{ id: 'remo_maquina', kg: 60, reps: [10, 9, 9], rir: 1 }])) })!
    expect(same.hints[0]).toMatchObject({ kind: 'check' })
    expect(same.hints[0].why).toMatch(/Puede ser normal/)
  })
  it('una molestia manda, y nunca hay más de tres', () => {
    const r = weekReview({ ...base, sessions: [ses('a', '2026-12-22', [{ id: 'prensa', kg: 100, reps: [12, 12, 12], rir: 2 }, { id: 'remo_maquina', kg: 60, reps: [9, 9, 9], pain: true }]), ses('b', '2026-12-23', [{ id: 'curl_maquina', kg: 20, reps: [9] }], { status: 'partial' }), ses('c', '2026-12-24', [{ id: 'curl_maquina', kg: 20, reps: [9] }], { status: 'partial' })] })!
    expect(r.hints).toHaveLength(3)
    expect(r.hints[0].kind).toBe('safety')
    expect(r.facts.map((f) => f.text)).toContain('2 sesiones sin terminar')
  })
  it('se enseña de lunes a miércoles y una sola vez', () => {
    const s = [ses('a', '2026-12-22', [{ id: 'prensa', kg: 100, reps: [9] }])]
    expect(weekToReview(s, '2026-12-28', null, 0)).toBe('2026-12-21')
    expect(weekToReview(s, '2026-12-28', '2026-12-21', 0)).toBeNull()
    expect(weekToReview(s, '2026-12-31', null, 3)).toBeNull()
    expect(weekToReview(s.map((x) => ({ ...x, isDemo: true })), '2026-12-28', null, 0)).toBeNull()
  })
})
