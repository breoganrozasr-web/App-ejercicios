import { breathe } from './breathe'
import { describe, expect, it } from 'vitest'
import { GYM_EQUIPMENT, HOME_BASIC_EQUIPMENT, HOME_NONE_EQUIPMENT, OUTDOOR_EQUIPMENT, getExercise, hasEquipment } from '../../src/domain/catalog'
import { isHard, planSec } from '../../src/domain/cardio'
import { RECIPES, buildFromRecipe, rankRecipes } from '../../src/domain/engine/recipes'
import { AIMS, FOCUSES, dayKind, generateHybrid, hasStrength, legLoad, moveDay, shownConflicts, weekConflicts, type HybridPlan } from '../../src/domain/hybrid'
import { NO_LIMITATIONS, defaultProfile } from '../../src/domain/profile'
import type { EquipmentId, Modality, Profile, SecondaryAim, SinceTraining } from '../../src/domain/types'

const MID: Partial<Profile> = { level: 'intermediate', experience: 'intermediate', continuity: 'regular', modality: 'hybrid' }
const prof = (p: Partial<Profile> = {}): Profile => ({ ...defaultProfile(0), ...MID, ...p })
const ready = { cardioLevel: 'intermediate' as const, cardioSince: 'now' as const, activities: ['carrera_exterior', 'bici'] }
const plan = (p: Profile): HybridPlan => { const g = generateHybrid(p); if (g.status !== 'ok') throw new Error(g.message); return g.plan }
const cardio = (x: HybridPlan) => x.draft.days.flatMap((d) => d.exercises).filter((e) => getExercise(e.exerciseId)!.pattern === 'cardio')

/** Números que parecen al azar y son siempre los mismos. */
function dice(seed: number) {
  let a = seed
  const next = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  return { pick: <T>(l: readonly T[]): T => l[Math.floor(next() * l.length)], some: <T>(l: readonly T[], q: number): T[] => l.filter(() => next() < q) }
}
const WEEK = [0, 1, 2, 3, 4, 5, 6]

describe('Generador de planes combinados', () => {
  it('1500 perfiles inventados: nada imposible sin decirlo', async () => {
    const d = dice(1170)
    let ok = 0, refused = 0, conflicted = 0
    const bad: string[] = []
    for (let i = 0; i < 1500; i++) {
      await breathe(i)
      const exp = d.pick(['beginner', 'intermediate', 'advanced'] as const)
      const equipment = d.pick<EquipmentId[]>([GYM_EQUIPMENT, GYM_EQUIPMENT, HOME_BASIC_EQUIPMENT, OUTDOOR_EQUIPMENT, HOME_NONE_EQUIPMENT, ['dumbbell', 'bench', 'chair'], [...GYM_EQUIPMENT, 'plyo_box', 'med_ball', 'jump_rope', 'sled']])
      const days = d.some(WEEK, d.pick([0.3, 0.6, 1]))
      const p = prof({
        modality: d.pick<Modality>(['hybrid', 'hybrid', 'calisthenics', 'endurance', 'custom']), experience: exp, level: exp === 'beginner' ? 'beginner' : d.pick(['intermediate', 'intermediate', 'returning'] as const),
        continuity: d.pick(['regular', 'regular', 'returning', 'not_started'] as const), goal: d.pick(['hypertrophy', 'strength', 'mixed', 'general'] as const), days, minutesPerSession: d.pick([30, 45, 60, 75, 90]), equipment,
        excludedExercises: d.some(['carrera_exterior', 'dominadas', 'prensa', 'sentadilla_barra', 'bici', 'salto_vertical', 'flexiones', 'remo_invertido'], 0.12),
        limitations: { ...NO_LIMITATIONS, recentInjury: d.pick([false, false, false, false, true]), clearedByProfessional: d.pick([true, true, false]) },
        sport: {
          focus: d.pick(FOCUSES), secondary: d.some<SecondaryAim>(AIMS, 0.3), cardioLevel: d.pick(['beginner', 'returning', 'intermediate', undefined] as const), calisthenicsLevel: d.pick(['beginner', 'returning', 'intermediate', undefined] as const),
          cardioSince: d.pick<SinceTraining | undefined>(['now', 'weeks', 'months', 'year', 'never', undefined]), gymDays: d.pick([undefined, d.some(WEEK, 0.5)]), cardioDays: d.pick([undefined, d.some(WEEK, 0.6)]), twoADay: d.pick([true, false, false]),
          activities: d.some(['carrera_exterior', 'cinta', 'bici', 'natacion', 'comba', 'remo_ergometro', 'eliptica'], 0.3), power: d.pick([true, false]),
        },
      })
      const g = generateHybrid(p)
      if (g.status !== 'ok') { refused++; if (!g.message) bad.push(`${i} sin mensaje`); continue }
      ok++
      const x = g.plan
      const say = (t: string) => bad.push(`${i} ${t}`)
      const { schedule } = x.draft
      const gym = p.sport!.gymDays ?? days, run = p.sport!.cardioDays ?? days
      if (!schedule.length || schedule.length > 6) say(`${schedule.length} días`)
      if (new Set(schedule.map((s) => s.weekday)).size !== schedule.length) say('dos sesiones en el mismo día')
      const careful = p.limitations.recentInjury
      for (const s of schedule) {
        const day = x.draft.days.find((y) => y.id === s.dayId)!
        if (!days.includes(s.weekday)) say('un día que no tiene')
        if (hasStrength(day) && !gym.includes(s.weekday)) say('pesas un día sin gimnasio')
        if (dayKind(day) === 'cardio' && !run.includes(s.weekday)) say('cardio un día no marcado')
        if (!day.exercises.length) say('un día vacío')
        const m = x.minutes[day.id], over = p.sport!.twoADay ? Math.max(m.strength, m.cardio) : m.total
        if (over > p.minutesPerSession * 1.05 + 1 && !x.draft.warnings.some((w) => w.includes(day.name))) say(`${over} min de ${p.minutesPerSession} sin avisar`)
        if (new Set(day.exercises.map((e) => e.uid)).size !== day.exercises.length) say('uid repetido')
        for (const e of day.exercises) {
          const ex = getExercise(e.exerciseId)!
          if (!hasEquipment(equipment, ex)) say(`${ex.id} sin material`)
          if (p.excludedExercises.includes(ex.id)) say(`${ex.id} excluido`)
          if (ex.demoStatus !== 'verificada' && !p.sport!.activities!.includes(ex.id)) say(`${ex.id} sin dibujo y no lo eligió`)
          if (e.prescription.sets < 1) say('sin series')
          if (ex.pattern === 'cardio' && (!e.prescription.cardio || (e.prescription.timeMinSec ?? 0) < 300)) say('cardio sin dosis')
          if (ex.pattern === 'power' && (p.level !== 'intermediate' || p.continuity !== 'regular' || !p.sport!.power || careful)) say('saltos a quien no toca')
          if (isHard(e.prescription.cardio) && (p.sport!.cardioLevel !== 'intermediate' || p.continuity !== 'regular' || careful || ['months', 'year', 'never'].includes(p.sport!.cardioSince ?? ''))) say('cardio exigente a quien no toca')
        }
      }
      const c = weekConflicts(x.draft)
      if (c.some((k) => k.weight >= 5)) conflicted++
      if (c.filter((k) => k.weight >= 5).length !== x.conflicts.length) say('un conflicto sin enseñar')
      if (c.some((k) => k.kind === 'hard_twice')) say('dos exigentes seguidos')
      if (JSON.stringify(generateHybrid(p)) !== JSON.stringify(g)) say('no es determinista')
    }
    expect(bad.slice(0, 20)).toEqual([])
    expect(ok).toBeGreaterThan(900)
    console.log(`planes: ${ok} · con aviso de semana: ${conflicted} · sin plan, explicado: ${refused}`)
  }, 120_000)

  it('la carrera exigente no cae antes de la pierna si hay otro sitio, y domingo y lunes cuentan como seguidos', () => {
    for (const focus of ['balanced', 'endurance'] as const) for (const days of [[0, 1, 3, 5], [0, 1, 2, 4, 5], [0, 1, 2, 3, 4, 6], WEEK]) {
      const x = plan(prof({ days, minutesPerSession: 60, sport: { ...ready, focus } }))
      expect(weekConflicts(x.draft).filter((c) => c.kind === 'hard_before_legs' && c.weight > 5), `${focus} ${days}`).toEqual([])
      expect(cardio(x).filter((e) => isHard(e.prescription.cardio)), `${focus} ${days}`).toHaveLength(1)
    }
    const x = plan(prof({ days: [0, 1, 3, 5], minutesPerSession: 60, sport: { ...ready, focus: 'balanced' } }))
    const hard = x.draft.schedule.find((s) => x.draft.days.find((d) => d.id === s.dayId)!.exercises.some((e) => isHard(e.prescription.cardio)))!.weekday
    expect(moveDay(x.draft, hard, 6).schedule.some((s) => s.weekday === 6)).toBe(true)
    expect(shownConflicts(moveDay(x.draft, hard, 6)).some((c) => c.kind === 'hard_before_legs' && c.weekdays.join() === '6,0')).toBe(true)
  })

  it('cada prioridad reparte distinto, y ninguna quita la fuerza', () => {
    const p = (focus: 'balanced' | 'strength' | 'hypertrophy' | 'endurance' | 'calisthenics') => plan(prof({ days: WEEK, minutesPerSession: 60, sport: { ...ready, focus, calisthenicsLevel: 'intermediate' } })).draft.plan.hybrid!
    expect([p('balanced').strengthDays, p('balanced').cardioDays]).toEqual([3, 3])
    expect([p('strength').strengthDays, p('strength').cardioDays]).toEqual([4, 2])
    expect([p('endurance').strengthDays, p('endurance').cardioDays]).toEqual([2, 4])
    const cali = plan(prof({ days: [0, 2, 4, 5], minutesPerSession: 60, sport: { ...ready, focus: 'calisthenics', calisthenicsLevel: 'intermediate' } }))
    const ids = cali.draft.days.flatMap((d) => d.exercises.map((e) => e.exerciseId))
    expect(ids).toEqual(expect.arrayContaining(['dominadas', 'fondos_paralelas']))
    expect(cali.draft.days.some((d) => legLoad(d) === 2)).toBe(true)
  })

  it('niveles por disciplina: con años de pesas y sin correr, las pesas son de intermedio y correr empieza andando', () => {
    const x = plan(prof({ days: [0, 1, 3, 5], minutesPerSession: 60, sport: { cardioLevel: 'beginner', cardioSince: 'never', activities: ['carrera_exterior'] } }))
    expect(x.draft.plan.level).toBe('intermediate')
    expect(x.draft.familiarization).toBeNull()
    expect(cardio(x).filter((e) => e.exerciseId === 'carrera_exterior').every((e) => e.prescription.cardio!.kind === 'run_walk')).toBe(true)
    // Nunca ha hecho una dominada: la app no se la pone.
    const c = plan(prof({ days: [0, 2, 4], modality: 'calisthenics', sport: { calisthenicsLevel: 'beginner' } })).draft.days.flatMap((d) => d.exercises.map((e) => e.exerciseId))
    expect(c).not.toContain('dominadas')
    expect(c).toContain('dominadas_negativas')
  })

  it('objetivos combinados: hipertrofia y resistencia, fuerza y calistenia, resistencia con fuerza, hipertrofia y movilidad', () => {
    const mix = (goal: Profile['goal'], secondary: SecondaryAim[], modality: Modality = 'custom') => plan(prof({ goal, modality, days: [0, 1, 3, 5], minutesPerSession: 60, sport: { ...ready, calisthenicsLevel: 'intermediate', secondary } }))
    expect(cardio(mix('hypertrophy', ['endurance'])).length).toBeGreaterThan(0)
    expect(cardio(mix('hypertrophy', ['mobility']))).toEqual([])
    expect(mix('hypertrophy', ['mobility']).draft.days.flatMap((d) => d.exercises).some((e) => getExercise(e.exerciseId)!.pattern === 'mobility')).toBe(true)
    const sc = mix('strength', ['calisthenics'])
    expect(sc.draft.days.flatMap((d) => d.exercises.map((e) => e.exerciseId))).toContain('dominadas')
    expect(mix('general', [], 'endurance').draft.plan.hybrid!.strengthDays).toBe(1)
    expect(mix('general', ['strength'], 'endurance').draft.plan.hybrid!.strengthDays).toBe(2)
  })

  it('sin tiempo para juntar pesas y cardio lo dice, y con dos ratos al día sí caben', () => {
    const base = { days: [0, 3], minutesPerSession: 30, sport: { ...ready } }
    const x = plan(prof(base))
    expect(x.draft.plan.hybrid!.cardioDays).toBe(0)
    expect(x.notes.join(' ')).toMatch(/en 30 minutos no caben/)
    expect(plan(prof({ ...base, sport: { ...ready, twoADay: true } })).draft.plan.hybrid!.cardioDays).toBeGreaterThan(0)
  })

  it('menores y avisos de salud: no hay plan combinado', () => {
    expect(generateHybrid(prof({ ageBand: '14to17' })).status).toBe('out_of_scope')
    expect(generateHybrid(prof({ ageBand: 'under14' })).status).toBe('out_of_scope')
    expect(generateHybrid(prof({ limitations: { ...NO_LIMITATIONS, cardioMetabolic: true } })).status).toBe('out_of_scope')
  })
})

describe('Las 12 plantillas combinadas', () => {
  const H = RECIPES.filter((r) => r.code[0] === 'H')
  it('son 12, con su día libre, y ninguna pone la carrera exigente antes de la pierna ni dos seguidas', () => {
    expect(H).toHaveLength(12)
    for (const r of H) {
      const b = buildFromRecipe(r, prof({ days: WEEK }))
      expect(r.sessions.length, r.code).toBeLessThanOrEqual(6)
      expect(b.missing, r.code).toEqual([])
      expect(shownConflicts(b.draft).filter((c) => c.kind !== 'legs_twice'), r.code).toEqual([])
      expect(b.draft.days.some((d) => ['cardio', 'mixed'].includes(dayKind(d))), r.code).toBe(true)
      for (const e of b.draft.days.flatMap((d) => d.exercises)) { const c = e.prescription.cardio; if (c?.intervals) expect(planSec(c.intervals), r.code).toBe(e.prescription.timeMinSec) }
    }
  })
  it('sin modalidad no se recomienda ninguna; con ella, van primero, y las de siempre siguen a mano', () => {
    const p = prof({ days: [0, 1, 3, 5], modality: undefined })
    expect(rankRecipes(p).filter((f) => f.fits && f.recipe.mix)).toEqual([])
    const h = rankRecipes({ ...p, modality: 'hybrid', sport: { focus: 'strength' }, goal: 'mixed' }).filter((f) => f.fits)
    expect(h[0].recipe.code).toBe('H06')
    expect(h.some((f) => f.recipe.code[0] === 'A')).toBe(true)
    expect(rankRecipes(p)).toHaveLength(50)
    // De vuelta tras una pausa, la de regreso; los demás no la ven recomendada.
    const back = rankRecipes({ ...p, days: [0, 2, 4], modality: 'hybrid', continuity: 'returning' }).filter((f) => f.fits)
    expect(back[0].recipe.code).toBe('H02')
    expect(h.some((f) => f.recipe.code === 'H02')).toBe(false)
  })
  it('mientras se aprende o se vuelve, lo exigente se hace suave ese día y la plantilla no cambia', async () => {
    const { applyFamiliarization } = await import('../../src/domain/engine/prescription')
    const e = buildFromRecipe(RECIPES.find((r) => r.code === 'H03')!, prof()).draft.days[3].exercises[0]
    expect(isHard(e.prescription.cardio)).toBe(true)
    expect(isHard(applyFamiliarization(e.prescription, getExercise(e.exerciseId)).cardio)).toBe(false)
    expect(isHard(e.prescription.cardio)).toBe(true)
  })
})
