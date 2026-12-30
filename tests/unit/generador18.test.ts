import { describe, expect, it } from 'vitest'
import { breathe } from './breathe'
import { edge, matrix, type ProfileCase } from '../../scripts/perfiles'
import { getExercise } from '../../src/domain/catalog'
import { dayDuration, weeklyRegionVolume } from '../../src/domain/engine/analysis'
import { directRegions } from '../../src/domain/engine/contribution'
import { generateRoutine, maxSessionsFor, type GenerateOptions, type RoutineDraft } from '../../src/domain/engine/generator'
import { plainNote, plainReasons } from '../../src/domain/engine/plainText'
import { NO_LIMITATIONS, defaultProfile } from '../../src/domain/profile'
import type { Profile, Region } from '../../src/domain/types'
import { WEEKDAY_NAME } from '../../src/domain/util'

/** Parte 4 · la propuesta automática: tres ejercicios por día, ningún grupo grande a cero, dentro del tiempo y sin media sesión vacía. */

const BIG: Region[] = ['chest', 'back', 'quads', 'hamstrings']
const MID: Partial<Profile> = { level: 'intermediate', experience: 'intermediate', continuity: 'regular' }
const prof = (p: Record<string, unknown> = {}): Profile => ({ ...defaultProfile(0), ...p }) as Profile
const ok = (p: Profile, o: GenerateOptions = {}) => {
  const r = generateRoutine(p, o)
  if (r.status !== 'ok') throw new Error(`${r.status}: ${r.message}`)
  return r
}
const minutes = (d: RoutineDraft) => d.days.map((x) => dayDuration(x).minutes)
const direct = (d: RoutineDraft, r: Region) => weeklyRegionVolume({ days: d.days, schedule: d.schedule }).find((v) => v.region === r)?.direct ?? 0

function check({ key, patch }: ProfileCase): { under60: boolean } {
  const p = prof(patch)
  const r = ok(p)
  const d = r.draft
  const texts = [...r.notices, ...d.warnings].join(' ')
  for (const day of d.days) {
    expect(day.exercises.length, `${key}: ejercicios`).toBeGreaterThanOrEqual(3)
    expect(new Set(day.exercises.map((e) => e.exerciseId)).size, `${key}: repetidos`).toBe(day.exercises.length)
    for (const e of day.exercises) {
      const ex = getExercise(e.exerciseId)!
      expect(ex.pattern, `${key}: cardio de relleno`).not.toBe('cardio')
      expect(e.prescription.sets, `${key}: ${e.exerciseId}`).toBeGreaterThanOrEqual(1)
      expect(e.prescription.sets, `${key}: ${e.exerciseId}`).toBeLessThanOrEqual(4)
      // Los descansos no se tocan para que quepa.
      expect(e.prescription.restSec, `${key}: ${e.exerciseId}`).toBeGreaterThanOrEqual(ex.category === 'compound' && ex.loadType !== 'bodyweight' ? 120 : 60)
    }
  }
  const missing = BIG.filter((g) => direct(d, g) === 0)
  if (missing.length) expect(texts, `${key}: falta ${missing}`).toMatch(/espalda|isquiosurales/)
  else for (const g of BIG) expect(direct(d, g), `${key}: ${g}`).toBeLessThanOrEqual(p.level === 'intermediate' ? 12 : 8)
  const min = minutes(d)
  expect(Math.max(...min), `${key}: tiempo`).toBeLessThanOrEqual(p.minutesPerSession * 1.05)
  // Si un día se pasa, aunque sea un minuto, se dice cuál; si sobra rato, también.
  d.days.forEach((day, i) => {
    const name = WEEKDAY_NAME[d.schedule.find((s) => s.dayId === day.id)!.weekday]
    if (min[i] > p.minutesPerSession) expect(texts, key).toMatch(new RegExp(`${name} sale en unos ${min[i]} min`, 'i'))
  })
  if (p.minutesPerSession - Math.min(...min) >= Math.max(10, p.minutesPerSession * 0.2 + 1)) expect(texts, key).toMatch(/Te sobran/)
  return { under60: Math.min(...min) < p.minutesPerSession * 0.6 }
}

describe('504 perfiles de gimnasio', () => {
  it('todos los días tienen tres ejercicios, ningún grupo grande falta y todo cabe', async () => {
    const cases = matrix()
    expect(cases).toHaveLength(504)
    let under60 = 0
    for (const [i, c] of cases.entries()) { await breathe(i, 25); if (check(c).under60) under60++ }
    // Antes de este cambio eran 178. Los que quedan son, sobre todo, principiantes con 75–90 min: no se rellena por rellenar.
    expect(under60).toBeLessThanOrEqual(90)
  })
})

describe('Perfiles difíciles', () => {
  it('avanzado, vuelta, frecuencia pedida, fin de semana, 7 días, casa, parque, exclusiones y prioridades', async () => {
    for (const [i, c] of edge().entries()) { await breathe(i, 25); check(c) }
  })
  it('7 días marcados: queda al menos uno de descanso', () => {
    const r = ok(prof({ ...MID, days: [0, 1, 2, 3, 4, 5, 6] }))
    expect(r.draft.days.length).toBeLessThanOrEqual(6)
    expect(r.notices.join(' ')).toMatch(/de tus 7 días/)
  })
  it('pedir frecuencia 3 con dos días no se da por conseguido', () => {
    const r = generateRoutine(prof({ ...MID, days: [0, 3], frequency: 3 }))
    expect(r.status).toBe('conflict')
  })
  it('sin ejercicios para llegar a tres, lo dice y propone una salida', () => {
    const r = ok(prof({ ...MID, days: [0, 1, 3, 4], locations: ['home'], equipment: ['chair'], excludedExercises: ['plancha_frontal', 'plancha_lateral', 'gemelos_peso_corporal', 'encogimientos_abdominales', 'elevacion_cadera_rodillas', 'bicicleta_abdominal', 'elevaciones_piernas', 'puente_gluteo'] }))
    expect(r.notices.join(' ')).toMatch(/menos de tres ejercicios\. Prueba con menos días o marca más material/)
  })
  it('si el hueco lo dejan los ejercicios excluidos, no culpa al material', () => {
    const pulls = ['jalon_pecho', 'jalon_supino', 'jalon_estrecho', 'dominadas', 'dominadas_supinas', 'dominadas_asistidas', 'remo_polea_baja', 'remo_mancuerna', 'remo_barra_supino', 'remo_invertido', 'remo_barra_prono', 'remo_maquina', 'remo_pecho_apoyado', 'remo_t', 'remo_banda']
    const r = ok(prof({ ...MID, excludedExercises: pulls }))
    expect(direct(r.draft, 'back')).toBe(0)
    expect(r.draft.warnings.join(' ')).toMatch(/Has excluido todos los ejercicios que trabajan la espalda/)
  })
  it('una señal de salud no autorizada sigue sin programa; entre 14 y 17, solo el programa supervisado', () => {
    expect(generateRoutine(prof({ ...MID, limitations: { ...NO_LIMITATIONS, painNow: true } })).status).toBe('out_of_scope')
    expect(generateRoutine(prof({ ageBand: 'under14' })).status).toBe('out_of_scope')
    const teen = ok(prof({ ageBand: '14to17', minutesPerSession: 90 }))
    expect(teen.draft.youth).toBe(true)
    // El relleno de adultos no llega al programa de menores.
    for (const e of teen.draft.days.flatMap((d) => d.exercises)) expect(e.prescription.sets).toBeLessThanOrEqual(2)
  })
})

describe('Qué elige y qué no', () => {
  it('no propone solo movimientos que piden mucha fuerza, práctica o un anclaje', async () => {
    const byHand = ['curl_nordico', 'buenos_dias', 'peso_muerto_convencional', 'peso_muerto_sumo', 'fondos_paralelas', 'fondos_entre_bancos', 'rueda_abdominal', 'rueda_abdominal_barra']
    for (const [i, c] of edge().entries()) { await breathe(i, 25); for (const e of ok(prof(c.patch)).draft.days.flatMap((d) => d.exercises)) expect(byHand, c.key).not.toContain(e.exerciseId) }
  })
  it('con experiencia usa sentadillas completas antes que las de aprender a banco', () => {
    const r = ok(prof({ ...MID, days: [0, 1, 3, 4] }))
    const ids = r.draft.days.flatMap((d) => d.exercises.map((e) => e.exerciseId))
    expect(ids).toContain('sentadilla_barra')
    expect(ids).not.toContain('sentadilla_banco_mancuernas')
  })
  it('el trabajo pequeño va donde toca: gemelos y tronco con pierna, hombro y brazos con torso', () => {
    const r = ok(prof({ ...MID, days: [0, 1, 3, 4] }))
    for (const d of r.draft.days) {
      const regions = new Set(d.exercises.flatMap((e) => directRegions(e.exerciseId)))
      if (d.focus === 'legs') for (const x of ['biceps', 'triceps', 'delt_side'] as Region[]) expect(regions.has(x), `${d.name} ${x}`).toBe(false)
      if (d.focus === 'upper') expect(regions.has('calves'), d.name).toBe(false)
    }
  })
  it('quien pide 30 minutos recibe una sesión corta, sin series añadidas', () => {
    const r = ok(prof({ ...MID, days: [0], minutesPerSession: 30 }))
    expect(r.draft.days[0].exercises.length).toBeLessThanOrEqual(5)
    expect(minutes(r.draft)[0]).toBeLessThanOrEqual(30)
    expect(r.notices.join(' ')).toMatch(/Hay menos series para que quepa todo sin acortar los descansos/)
  })
  it('una prioridad o una petición de más trabajo sí pasa del tope', () => {
    const p = prof({ ...MID, days: [0, 1, 3, 4], minutesPerSession: 75, priorityRegions: ['chest'] })
    expect(direct(ok(p).draft, 'chest')).toBe(12)
    expect(direct(ok(p, { extraSets: { chest: 2 } }).draft, 'chest')).toBe(14)
  })
  it('pedir menos series no se rellena después', () => {
    const p = prof({ ...MID, days: [0, 2, 4] })
    const less = ok(p, { reduceSets: true }).draft, normal = ok(p).draft
    expect(less.days.flatMap((d) => d.exercises).reduce((a, e) => a + e.prescription.sets, 0)).toBeLessThan(normal.days.flatMap((d) => d.exercises).reduce((a, e) => a + e.prescription.sets, 0))
  })
  it('se puede pedir otro número de días, con un tope según la experiencia', () => {
    expect(maxSessionsFor({ days: [0, 1, 2, 3, 4, 5], level: 'beginner' }, false)).toBe(4)
    expect(maxSessionsFor({ days: [0, 1, 2, 3, 4, 5, 6], level: 'intermediate' }, false)).toBe(6)
    expect(maxSessionsFor({ days: [0, 2], level: 'intermediate' }, false)).toBe(2)
    expect(ok(prof({ ...MID, days: [0, 1, 2, 3, 4, 5] }), { sessionsOverride: 6 }).draft.days).toHaveLength(6)
    expect(ok(prof({ ...MID, days: [0, 1, 2, 3, 4, 5] }), { sessionsOverride: 3 }).draft.days).toHaveLength(3)
  })
})

describe('Las explicaciones guardadas por versiones anteriores se leen en lenguaje llano', () => {
  it('oculta cómo calcula la app y traduce lo que queda, sin tocar lo guardado', () => {
    const old = [
      'Tres sesiones de cuerpo completo.',
      'Dosis base de la plantilla A02 «Cuerpo completo · 3 días» (versión editorial 2, 2026-11-15): series y rangos propios.',
      'Frecuencia directa con este calendario: pecho 3. Los días con solo trabajo indirecto se muestran aparte.',
      'Aprendizaje: tus primeros 4 días válidos llevan max(1, mitad de series), rangos de aprendizaje y RIR 3–4. Después, la dosis base.',
      'Progresión: doble progresión. Cuando completes todas las series…',
    ]
    const copy = [...old]
    expect(plainReasons(old)).toEqual(['Tres sesiones de cuerpo completo.', 'Los primeros 4 días válidos llevan la mitad de las series, dejando 3–4 repeticiones en reserva.'])
    expect(old).toEqual(copy)
    expect(plainNote('Generada por el motor 2.3.0')).toBe('Propuesta de la app')
    expect(plainNote('Desde plantilla A02 «Cuerpo completo · 3 días» (versión editorial 2)')).toBe('Plantilla «Cuerpo completo · 3 días»')
    expect(plainNote('Cambio hecho entrenando')).toBe('Cambio hecho entrenando')
  })
})
