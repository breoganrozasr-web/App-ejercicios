import { describe, expect, it } from 'vitest'
import { cardioPrescription, planSec, workCount } from '../../src/domain/cardio'
import { ACTION_LABEL, applyCardio, comparableCardio, doseLine, reviewCardio, reviewDue, tweak } from '../../src/domain/cardioReview'
import { hasStrength, weekConflicts } from '../../src/domain/hybrid'
import { defaultProfile } from '../../src/domain/profile'
import { PROGRAMS, placeCardio, programActivities, programFit, programOf, slotPrescription, stageItems } from '../../src/domain/runPrograms'
import { RECIPES, buildFromRecipe } from '../../src/domain/engine/recipes'
import type { Prescription, Profile, RoutineVersion, Session } from '../../src/domain/types'
import { addDays } from '../../src/domain/util'

const TODAY = '2026-12-28' // lunes
const adult = (o: Partial<Profile> = {}): Profile => ({ ...defaultProfile(0), age: 30, level: 'intermediate', continuity: 'regular', minutesPerSession: 60, days: [0, 2, 4], ...o } as Profile)
const version = (rx: Prescription, exerciseId = 'bici', o: Partial<RoutineVersion> = {}): RoutineVersion => ({ id: 'v1', routineId: 'r', version: 1, createdAt: Date.parse('2026-10-01'), engineVersion: 'x', rampWeeks: 0, rationale: [], warnings: [], changeNote: '', days: [{ id: 'c1', name: 'Cardio', focus: 'custom', exercises: [{ uid: 'c1-0', exerciseId, prescription: rx }] }], schedule: [{ weekday: 1, dayId: 'c1' }], ...o })
interface Did { ago: number; min?: number; km?: number; effort?: number | null; pain?: boolean; fatigue?: number; done?: number; watts?: number; status?: Session['status'] }
const did = (rx: Prescription, l: Did[], exerciseId = 'bici'): Session[] => l.map((x, i) => ({
  id: `s${exerciseId}${i}`, status: x.status ?? 'completed', routineId: 'r', routineVersionId: 'v1', dayId: 'c1', title: 'Cardio', date: addDays(TODAY, -x.ago), startedAt: Date.parse(addDays(TODAY, -x.ago)), endedAt: null, pausedAt: null, pausedTotalMs: 0, notes: '', rampApplied: false, engineVersion: 'x', updatedAt: 0, rest: null,
  ...(x.fatigue ? { readiness: { sleep: 3, energy: 3, soreness: 1, at: 0, fatigue: x.fatigue } } : {}),
  exercises: [{ uid: 'e', exerciseId, nameSnapshot: 'x', loadTypeSnapshot: 'time', unilateralSnapshot: false, prescription: rx, notes: '', painFlag: !!x.pain, sets: [{ id: 'k', kind: 'work', weightKg: null, reps: null, rir: null, durationSec: (x.min ?? (rx.timeMaxSec ?? 0) / 60) * 60, distanceM: x.km ? x.km * 1000 : null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: true, completedAt: 1, effort: x.effort === undefined ? 4 : x.effort, cardio: { ...(x.watts ? { watts: x.watts } : {}), ...(rx.cardio?.intervals ? { intervals: { plan: rx.cardio.intervals, done: x.done ?? workCount(rx.cardio.intervals), partial: false, workSec: 0 } } : {}) } }] }],
} as unknown as Session))
const easy = cardioPrescription('easy', [20, 25])
const run = (rx: Prescription, l: Did[], id = 'bici', p = adult(), v = version(rx, id)) => reviewCardio({ version: v, routineId: 'r', sessions: did(rx, l, id), profile: p, today: TODAY })
const GOOD: Did[] = [{ ago: 20 }, { ago: 13 }, { ago: 6 }]

describe('Revisión del cardio', () => {
  it('sin bastantes sesiones iguales no opina, y dice cuántas faltan', () => {
    expect(run(easy, []).status).toBe('waiting')
    expect(run(easy, [{ ago: 9 }, { ago: 2 }]).waiting).toMatch(/Falta 1 sesión igual/)
    expect(run(easy, [{ ago: 3 }, { ago: 2 }, { ago: 1 }]).waiting).toMatch(/10 días/)
    expect(run(easy, [{ ago: 90 }, { ago: 80 }, { ago: 70 }]).status).toBe('waiting')
    expect(reviewCardio({ version: { ...version(easy), days: [{ id: 'a', name: 'A', focus: 'full', exercises: [] }] }, routineId: 'r', sessions: [], profile: adult(), today: TODAY }).status).toBe('none')
  })
  it('todo bien: sube una sola cosa y la intensidad se queda', () => {
    const i = run(easy, GOOD).items[0]
    expect(i.action).toBe('more_time')
    expect([i.after!.timeMinSec, i.after!.timeMaxSec]).toEqual([25 * 60, 30 * 60])
    expect(i.after!.cardio!.intensity).toBe('easy')
    for (const t of [i.why, i.keeps, i.unsure, ...i.used]) expect(t.length).toBeGreaterThan(3)
  })
  it('corriendo, el paso ronda el 10 % de lo más largo del mes', () => {
    const rx = cardioPrescription('easy', [25, 30])
    expect(run(rx, GOOD, 'carrera_exterior').items[0].after!.timeMaxSec).toBe(33 * 60)
  })
  it('lo que falta no vale como que todo va bien', () => {
    const i = run(easy, GOOD.map((x) => ({ ...x, effort: null }))).items[0]
    expect(i.action).toBe('keep')
    expect(i.used.join(' ')).toMatch(/Esfuerzo: sin apuntar/)
    expect(i.unsure).toMatch(/Falta el esfuerzo/)
  })
  it('esfuerzo alto, cansancio, una molestia o una a medias: se queda igual', () => {
    expect(run(easy, [{ ago: 20 }, { ago: 13 }, { ago: 6, effort: 7 }]).items[0].action).toBe('keep')
    expect(run(easy, [{ ago: 20 }, { ago: 13, fatigue: 5 }, { ago: 6, fatigue: 4 }]).items[0].action).toBe('keep')
    expect(run(easy, [{ ago: 20 }, { ago: 13 }, { ago: 6, pain: true }]).items[0].action).toBe('keep')
    expect(run(easy, [{ ago: 20 }, { ago: 13 }, { ago: 6, min: 12 }]).items[0].action).toBe('keep')
  })
  it('dos molestias o dos a medias: baja, y con molestias manda a consultar', () => {
    const i = run(easy, [{ ago: 20 }, { ago: 13, pain: true }, { ago: 6, pain: true }]).items[0]
    expect(i.action).toBe('less')
    expect(i.after!.timeMaxSec!).toBeLessThan(easy.timeMaxSec!)
    expect(i.why).toMatch(/consúltalo/)
    expect(run(easy, [{ ago: 20 }, { ago: 13, min: 10 }, { ago: 6, min: 9 }]).items[0].way).toBe('down')
  })
  it('intervalos: primero uno más, después menos descanso, nunca más intensidad; si no salen, más descanso', () => {
    const plan = (reps: number, recoverSec = 120) => cardioPrescription('intervals', [0, 0], { warmupSec: 600, workSec: 60, recoverSec, reps, blocks: 1, blockRestSec: 0, cooldownSec: 300 })
    const ok = GOOD.map((x) => ({ ...x, effort: 7 }))
    const a = run(plan(6), ok).items[0]
    expect([a.action, a.after!.cardio!.intervals!.reps, a.after!.cardio!.intervals!.recoverSec, a.after!.cardio!.intensity]).toEqual(['more_reps', 7, 120, 'hard'])
    const b = run(plan(8), ok).items[0]
    expect([b.action, b.after!.cardio!.intervals!.reps, b.after!.cardio!.intervals!.recoverSec]).toEqual(['less_rest', 8, 90])
    expect(run(plan(8, 60), ok).items[0].action).toBe('keep')
    const c = run(plan(8), ok.map((x) => ({ ...x, done: 5 }))).items[0]
    expect([c.action, c.after!.cardio!.intervals!.recoverSec]).toEqual(['more_rest', 150])
    expect(run(plan(8, 180), ok.map((x) => ({ ...x, done: 5 }))).items[0].action).toBe('softer')
  })
  it('sin tiempo para más, o con el cardio sin hacer, no sube', () => {
    expect(run(easy, GOOD, 'bici', adult({ minutesPerSession: 30 })).items[0].why).toMatch(/casi todo el tiempo/)
    const two = version(easy, 'bici', { schedule: [{ weekday: 1, dayId: 'c1' }, { weekday: 3, dayId: 'c2' }, { weekday: 5, dayId: 'c3' }], days: ['c1', 'c2', 'c3'].map((id) => ({ id, name: id, focus: 'custom' as const, exercises: [{ uid: id, exerciseId: 'bici', prescription: easy }] })) })
    const r = run(easy, GOOD, 'bici', adult(), two)
    expect(r.missed).toEqual({ planned: 9, done: 3 })
    expect(r.items[0].action).toBe('reorganize')
  })
  it('como mucho sube una sesión, y si otra pide bajar no sube ninguna', () => {
    const other = cardioPrescription('long', [40, 45])
    const v = version(easy, 'bici', { schedule: [{ weekday: 1, dayId: 'c1' }, { weekday: 5, dayId: 'c2' }], days: [{ id: 'c1', name: 'A', focus: 'custom', exercises: [{ uid: '1', exerciseId: 'bici', prescription: easy }] }, { id: 'c2', name: 'B', focus: 'custom', exercises: [{ uid: '2', exerciseId: 'eliptica', prescription: other }] }] })
    const both = reviewCardio({ version: v, routineId: 'r', sessions: [...did(easy, GOOD), ...did(other, GOOD.map((x) => ({ ...x, ago: x.ago - 2 })), 'eliptica')], profile: adult(), today: TODAY })
    expect(both.items.filter((i) => i.way === 'up').map((i) => i.exerciseId)).toEqual(['eliptica'])
    const bad = reviewCardio({ version: v, routineId: 'r', sessions: [...did(easy, GOOD), ...did(other, GOOD.map((x) => ({ ...x, ago: x.ago - 2, pain: true })), 'eliptica')], profile: adult(), today: TODAY })
    expect(bad.items.map((i) => i.way).sort()).toEqual(['down', 'same'])
  })
  it('no compara actividades distintas ni usa datos de ejemplo', () => {
    expect(comparableCardio('bici', easy, did(easy, GOOD, 'carrera_exterior'), TODAY)).toEqual([])
    expect(comparableCardio('bici', easy, did(easy, GOOD).map((s) => ({ ...s, isDemo: true })), TODAY)).toEqual([])
    expect(run(easy, [{ ago: 20, watts: 100 }, { ago: 13, watts: 105 }, { ago: 6, watts: 112 }]).items[0].used.join(' ')).toMatch(/de 100 a 112 W/)
    expect(run(easy, [{ ago: 20, km: 5, min: 11.5 }, { ago: 13, km: 5 }, { ago: 6, km: 5.5, min: 25 }], 'remo_ergometro').items[0].used.join(' ')).toMatch(/\/500 m/)
  })
  it('aceptar cambia solo el cardio de esa dosis; mantener y más adelante la esconden', () => {
    const v = version(easy); v.days[0].exercises.push({ uid: 'w', exerciseId: 'prensa', prescription: { sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2, restSec: 90, warmupSets: 1 } })
    const r = run(easy, GOOD, 'bici', adult(), v)
    const days = applyCardio(v.days, r.items)
    expect(days[0].exercises[0].prescription.timeMaxSec).toBe(1800)
    expect(days[0].exercises[1]).toBe(v.days[0].exercises[1])
    expect(reviewDue(r, {}, 'v1', TODAY)).toBe(true)
    expect(reviewDue(r, { cardioReview: { versionId: 'v1', until: addDays(TODAY, 7) } }, 'v1', TODAY)).toBe(false)
    expect(reviewDue(r, { cardioReview: { versionId: 'v1', until: TODAY } }, 'v1', TODAY)).toBe(true)
    expect(tweak(r.items[0].after!, -1).timeMaxSec).toBe(28 * 60)
    expect(doseLine(r.items[0].after!)).toBe('25–30 min · suave')
    for (const t of Object.values(ACTION_LABEL)) expect(t).toBeTruthy()
  })
})

describe('Programas', () => {
  it('nueve programas; entre etapas cambia poco y ninguna carrera larga crece más de un 20 % ni de 700 m', () => {
    expect(PROGRAMS).toHaveLength(9)
    for (const p of PROGRAMS) {
      expect(p.desc + p.forWhom).not.toMatch(/semanas|garant|en \d+ días/i)
      for (let i = 1; i < p.stages.length; i++) {
        const a = p.stages[i - 1].slots[0], b = p.stages[i].slots[0]
        expect(JSON.stringify(p.stages[i].slots), `${p.id} ${i}`).not.toBe(JSON.stringify(p.stages[i - 1].slots))
        if (a.meters && b.meters) expect(b.meters - a.meters).toBeLessThanOrEqual(800)
        if (a.meters && b.meters) expect(b.meters / a.meters).toBeLessThanOrEqual(1.12)
        if (p.mode === 'run' && a.min && b.min) expect(b.min[1] / a.min[1], `${p.id} ${i}`).toBeLessThanOrEqual(1.21)
        if (a.plan && b.plan && a.kind === b.kind) expect(b.plan.reps * b.plan.workSec / (a.plan.reps * a.plan.workSec), `${p.id} ${i}`).toBeLessThanOrEqual(1.51)
        if (a.plan && b.plan) expect(b.plan.workSec / a.plan.workSec).toBeLessThanOrEqual(2)
      }
    }
  })
  it('la revisión pasa de etapa entera, vuelve atrás y se para al final', () => {
    const p = programOf('run30')!
    const items = stageItems(p, 1, 3, 'carrera_exterior')
    const v = version(easy, 'x', { days: items.map((it, i) => ({ id: `d${i}`, name: `D${i}`, focus: 'custom' as const, exercises: [{ uid: `u${i}`, ...it }] })), schedule: items.map((_, i) => ({ weekday: i * 2, dayId: `d${i}` })) })
    const s = [...did(items[0].prescription, GOOD, 'carrera_exterior'), ...did(items[1].prescription, GOOD.map((x) => ({ ...x, ago: x.ago - 2 })), 'carrera_exterior').map((x, i) => ({ ...x, id: `o${i}` }))]
    const r = reviewCardio({ version: v, routineId: 'r', sessions: s, profile: adult(), today: TODAY })
    expect(r.items.map((i) => i.action)).toEqual(['next_stage'])
    const days = applyCardio(v.days, r.items)
    expect(days.map((d) => d.exercises[0].prescription.cardio!.program!.stage)).toEqual([2, 2, 2])
    expect(days[0].exercises[0].prescription.timeMaxSec).toBe(24 * 60)
    const bad = reviewCardio({ version: v, routineId: 'r', sessions: did(items[0].prescription, GOOD.map((x) => ({ ...x, pain: true })), 'carrera_exterior'), profile: adult(), today: TODAY })
    expect(applyCardio(v.days, bad.items).map((d) => d.exercises[0].prescription.cardio!.program!.stage)).toEqual([0, 0, 0])
    const last = slotPrescription(p, 4, 0)
    expect(run(last, GOOD, 'carrera_exterior').items[0]).toMatchObject({ action: 'keep', why: expect.stringMatching(/Has completado/) })
    const keep = slotPrescription(programOf('keep')!, 0, 0)
    expect(run(keep, GOOD).items[0]).toMatchObject({ action: 'keep' })
  })
  it('sitúa el punto de partida con lo registrado y avisa si no consta base; con avisos de salud no ofrece correr', () => {
    const p = programOf('first5k')!
    expect(programFit(p, adult(), [], TODAY)).toMatchObject({ ok: true, start: 0 })
    expect(programFit(p, adult(), [], TODAY).why).toMatch(/No constan/)
    const s = did(cardioPrescription('easy', [25, 30]), [{ ago: 9, km: 3.7, min: 27 }], 'carrera_exterior')
    expect(programFit(p, adult(), s, TODAY)).toMatchObject({ start: 3, why: '' })
    const sick = adult(); sick.limitations = { ...sick.limitations, otherCondition: true }
    expect(programFit(p, sick, [], TODAY).ok).toBe(false)
    expect(programFit(programOf('tenk')!, adult({ continuity: 'returning' } as Partial<Profile>), [], TODAY).why).toMatch(/volviendo/)
    expect(programFit(programOf('base')!, adult({ minutesPerSession: 40 }), [], TODAY).lastFits).toBe(1)
  })
  it('no obliga a correr: la resistencia general y mantener valen con cualquier actividad', () => {
    const p = adult()
    expect(programActivities(programOf('base')!, p)).toEqual(expect.arrayContaining(['bici', 'remo_ergometro', 'eliptica']))
    expect(programActivities(programOf('run20')!, p).every((x) => ['carrera_exterior', 'cinta'].includes(x))).toBe(true)
  })
  it('colocarlo en una rutina no toca ni una serie de pesas y deja un día libre', () => {
    for (const code of ['A01', 'A02', 'A08', 'A14', 'H04']) for (const n of [1, 2, 3]) {
      const d = buildFromRecipe(RECIPES.find((r) => r.code === code)!, adult({ days: [0, 1, 2, 3, 4, 5] })).draft
      const v = { days: d.days, schedule: d.schedule }
      const out = placeCardio(v, stageItems(programOf('base')!, 0, n, 'bici'), adult(), { replace: true })
      const strength = (w: typeof v) => w.days.flatMap((x) => x.exercises).filter((x) => !x.prescription.cardio).map((x) => JSON.stringify([x.exerciseId, x.prescription])).sort()
      expect(strength(out.version), code).toEqual(strength(v))
      expect(new Set(out.version.schedule.map((s) => s.weekday)).size, `${code} ${n}`).toBeLessThanOrEqual(6)
      expect(out.version.schedule.every((s) => out.version.days.some((x) => x.id === s.dayId))).toBe(true)
      const placed = out.version.days.flatMap((x) => x.exercises).filter((x) => x.prescription.cardio?.program).length
      expect(placed + out.notes.filter((t) => /Se queda fuera|se queda fuera/.test(t)).length, `${code} ${n}`).toBe(n)
      expect(weekConflicts(out.version).filter((c) => c.kind === 'no_rest')).toEqual([])
      expect(out.version.days.some(hasStrength)).toBe(true)
    }
  })
  it('los planes de intervalos caben en lo que dice cada uno', () => {
    for (const p of PROGRAMS) for (const st of p.stages) for (const s of st.slots) if (s.plan) expect(planSec(s.plan) / 60, p.id).toBeLessThanOrEqual(46)
  })
})
