import { beforeEach, describe, expect, it } from 'vitest'
import { useDatabase } from '../../src/data/db'
import { createRoutine } from '../../src/data/repo'
import { dayDuration, weeklyRegionVolume } from '../../src/domain/engine/analysis'
import { PROPOSAL_VERSION } from '../../src/domain/engine/params'
import { generateRoutine } from '../../src/domain/engine/generator'
import { RECIPES, buildFromRecipe } from '../../src/domain/engine/recipes'
import { holdReason, noteDoseEdits, toughStreak, whySets, withTodaySwaps } from '../../src/domain/explain'
import { defaultProfile } from '../../src/domain/profile'
import type { Profile, Session, SessionExercise } from '../../src/domain/types'
import { adoptionCandidate, olderVersion } from '../../src/ui/screens/Adoption'

/** 1.11 · De dónde salen las series y qué pasaría con una más (apartado 3.3 y caso 13 del encargo científico). */

const prof = (p: Partial<Profile> = {}): Profile => ({ ...defaultProfile(), level: 'intermediate', goal: 'mixed', minutesPerSession: 75, ...p })
const A15 = () => buildFromRecipe(RECIPES.find((r) => r.code === 'A15')!, prof())
const inclined = (b: ReturnType<typeof A15>) => b.draft.days[0].exercises.find((e) => e.exerciseId === 'press_inclinado_mancuernas')!
const done = (id: string, p: Partial<Session> = {}, e: Partial<SessionExercise> = {}): Session => ({ id: `s${Math.random()}`, status: 'completed', routineId: null, routineVersionId: null, dayId: null, title: 'x', date: '2026-12-10', startedAt: Date.parse('2026-12-10T18:00:00'), endedAt: 1, pausedAt: null, pausedTotalMs: 0, exercises: [{ uid: 'u', exerciseId: id, nameSnapshot: id, loadTypeSnapshot: 'barbell_total', unilateralSnapshot: false, prescription: null, sets: [], notes: '', painFlag: false, ...e }], notes: '', rampApplied: false, engineVersion: '2.5.0', updatedAt: 1, rest: null, ...p })

beforeEach(() => { useDatabase(`series111-${Math.random()}`) })

describe('Caso 13 · A15, lunes: de dónde salen las dos de inclinado y qué cambia una más', () => {
  it('10 directas de pecho en dos días; con una más, 11; mirarlo no cambia la rutina', () => {
    const b = A15()
    const before = structuredClone(b.draft)
    expect(weeklyRegionVolume(b.draft).find((v) => v.region === 'chest')).toMatchObject({ direct: 10, directDays: 2 })
    const w = whySets(inclined(b), 'd1', b.draft, { profile: prof() })
    expect([w.sets, w.weeklyDirect, w.days, w.source]).toEqual([2, 10, 2, 'template'])
    expect(w.text).toMatch(/^Pecho: 10 series a la semana en 2 días, contando las 2 de aquí/)
    expect(w.text).toMatch(/Son las series que trae la plantilla «Fuerza \+ hipertrofia · 4 días»/)
    expect(w.plusOne?.regions[0]).toMatchObject({ region: 'chest', now: 10, after: 11 })
    expect(w.plusOne?.text).toMatch(/la semana quedaría en 11 de pecho \(ahora 10\)/)
    expect(w.plusOne?.note).toMatch(/seguir igual es lo más sencillo/)
    expect(b.draft).toEqual(before)
  })
  it('el tiempo sale de recalcular el día entero, no de sumar tres minutos', () => {
    const b = A15()
    const re = inclined(b)
    const w = whySets(re, 'd1', b.draft, { profile: prof() })
    const more = { ...b.draft.days[0], exercises: b.draft.days[0].exercises.map((e) => (e.uid === re.uid ? { ...e, prescription: { ...e.prescription, sets: 3 } } : e)) }
    expect([w.plusOne?.dayMinutesBefore, w.plusOne?.dayMinutesAfter]).toEqual([dayDuration(b.draft.days[0]).minutes, dayDuration(more).minutes])
  })
  it('enseña todos los músculos principales que sumarían, no solo el primero', () => {
    const b = A15()
    const rdl = b.draft.days.flatMap((d) => d.exercises.map((e) => ({ d: d.id, e }))).find((x) => x.e.exerciseId.startsWith('peso_muerto_rumano'))!
    const w = whySets(rdl.e, rdl.d, b.draft, { profile: prof() })
    expect(w.plusOne!.regions.length).toBeGreaterThan(1)
    for (const r of w.plusOne!.regions) expect(w.plusOne!.text).toContain(`${r.after} de ${r.label} (ahora ${r.now})`)
  })
  it('por encima de lo que la app propone sola, o del tiempo, lo dice y no lo bloquea', () => {
    const b = A15()
    const w = whySets(inclined(b), 'd1', b.draft, { profile: prof({ level: 'beginner', minutesPerSession: dayDuration(b.draft.days[0]).minutes }) })
    expect(w.plusOne?.note).toMatch(/Son más de las 8 que la app propone sola/)
    expect(w.plusOne?.note).toMatch(/Te pasarías de tus \d+ minutos/)
    expect(w.plusOne?.note).not.toMatch(/insuficiente|demasiad|basura/i)
  })
})

describe('Procedencia: plantilla, cambio tuyo, reparto de la semana, adaptación o no consta', () => {
  it('cambiada por ti en una plantilla: enseña las dos cifras', () => {
    const b = A15()
    const re = inclined(b)
    const w = whySets({ ...re, prescription: { ...re.prescription, sets: 3 } }, 'd1', b.draft)
    expect([w.source, w.reason]).toEqual(['mine', 'La plantilla «Fuerza + hipertrofia · 4 días» trae 2; tú guardaste 3.'])
  })
  it('generada: es el reparto; tras editarla a mano, es cosa tuya; si no consta, no se inventa', () => {
    const g = generateRoutine(prof({ goal: 'hypertrophy' }))
    if (g.status !== 'ok') throw new Error()
    const day = g.draft.days[0]
    expect(whySets(day.exercises[0], day.id, g.draft).source).toBe('split')
    const edited = g.draft.days.map((d, i) => (i ? d : { ...d, exercises: d.exercises.map((e, j) => (j ? e : { ...e, prescription: { ...e.prescription, sets: e.prescription.sets + 1 } })) }))
    const saved = noteDoseEdits(g.draft.days, edited, 5)
    const n = day.exercises[0].prescription.sets
    expect(whySets(saved[0].exercises[0], day.id, { ...g.draft, days: saved, version: 2 })).toMatchObject({ source: 'mine', reason: `Las cambiaste tú de ${n} a ${n + 1}.` })
    const other = whySets(saved[0].exercises[1], day.id, { ...g.draft, days: saved, version: 2 })
    expect([other.source, other.reason]).toEqual(['unknown', `Tu plan tiene ${day.exercises[1].prescription.sets} ${day.exercises[1].prescription.sets === 1 ? 'serie' : 'series'}.`])
    // Guardar sin tocar las series no apunta nada.
    expect(noteDoseEdits(g.draft.days, structuredClone(g.draft.days), 5)).toEqual(g.draft.days)
  })
  it('entrenando con adaptación: hoy y plan, por separado', () => {
    const b = A15()
    const re = b.draft.days[0].exercises[0]
    expect(whySets(re, 'd1', b.draft, { adaptationToday: 2, training: true }).text).toMatch(/^Ahora haces 2 series por adaptación\. Tu plan tiene 3\. Pecho: 10/)
  })
  it('las que solo ayudan se cuentan tal cual, sin convertirlas', () => {
    const b = A15()
    const tri = b.draft.days.flatMap((d) => d.exercises.map((e) => ({ d: d.id, e }))).find((x) => /triceps/.test(x.e.exerciseId))!
    const w = whySets(tri.e, tri.d, b.draft)
    expect(Number.isInteger(w.weeklyHelp)).toBe(true)
    expect(w.text).toMatch(new RegExp(`y otras ${w.weeklyHelp} en las que ayuda`))
    expect(w.text).not.toMatch(/\d,\d/)
  })
  it('un ejercicio cambiado solo hoy entra en la cuenta de la semana sin tocar la rutina', () => {
    const b = A15()
    const bench = b.draft.days[0].exercises[0]
    const e = { exerciseId: 'sentadilla_barra', replacedFrom: bench.exerciseId, plannedIndex: 0, plannedId: bench.exerciseId } as unknown as SessionExercise
    const v = withTodaySwaps(b.draft, 'd1', [e])
    expect(weeklyRegionVolume(v).find((x) => x.region === 'chest')?.direct).toBe(7)
    expect(weeklyRegionVolume(b.draft).find((x) => x.region === 'chest')?.direct).toBe(10)
  })
})

describe('Cuándo no se recomienda sumar', () => {
  const calm = { phase: 'consolidation' as const, readaptation: { offer: false, gapDays: 2, active: null, ended: null, trainedOutside: false } }
  it('aprendiendo, volviendo, tras una pausa, con molestia o con varias sesiones muy duras', () => {
    expect(holdReason('press_banca_barra', calm, [])).toBeNull()
    expect(holdReason('press_banca_barra', { ...calm, phase: 'learning' }, [])).toMatch(/aprendiendo/)
    expect(holdReason('press_banca_barra', { ...calm, readaptation: { ...calm.readaptation, active: { index: 1, total: 4 } } }, [])).toMatch(/volviendo/)
    expect(holdReason('press_banca_barra', { ...calm, readaptation: { ...calm.readaptation, offer: true, gapDays: 25 } }, [])).toMatch(/25 días/)
    expect(holdReason('press_banca_barra', calm, [done('press_banca_barra', {}, { painFlag: true })])).toMatch(/te molestó/)
    const hard = [1, 2].map(() => done('remo_barra', { tolerance: { difficulty: 'very_hard' } }))
    expect(toughStreak(hard)).toBe(true)
    expect(holdReason('press_banca_barra', calm, hard)).toMatch(/muy duras/)
  })
  it('lo dice en la vista previa, que sigue enseñando las cifras', () => {
    const b = A15()
    const w = whySets(inclined(b), 'd1', b.draft, { hold: 'la última vez te molestó' })
    expect(w.plusOne).toMatchObject({ hold: true, note: 'Ahora mejor no: la última vez te molestó.' })
    expect(w.plusOne?.regions[0].after).toBe(11)
  })
})

describe('La tarjeta «Hay una propuesta más nueva» solo sale si cambia lo que se propone', () => {
  it('una rutina generada con la 2.4 no se marca por las reglas de peso de la 2.5', async () => {
    const g = generateRoutine(prof({ goal: 'hypertrophy' }))
    if (g.status !== 'ok') throw new Error()
    const r = await createRoutine({ ...g.draft, kind: 'generated' })
    const v = (engineVersion: string) => ({ engineVersion, plan: { ...g.draft.plan, template: undefined } }) as never
    expect(adoptionCandidate(r, v('2.4.0'))).toBe(false)
    expect(adoptionCandidate(r, v('2.5.0'))).toBe(false)
    expect(adoptionCandidate(r, v('2.3.1'))).toBe(true)
    // La 2.7 sí cambia lo que se propone, pero solo en fuerza, en fuerza con músculo o con una prioridad marcada.
    expect(olderVersion('2.4.0', PROPOSAL_VERSION)).toBe(true)
    const of = (goal: string) => ({ engineVersion: '2.6.1', plan: { ...g.draft.plan, goal, template: undefined } }) as never
    expect(['strength', 'mixed', 'hypertrophy', 'general'].filter((x) => adoptionCandidate(r, of(x)))).toEqual(['strength', 'mixed'])
    expect(adoptionCandidate(r, of('hypertrophy'), ['back'])).toBe(true)
  })
})
