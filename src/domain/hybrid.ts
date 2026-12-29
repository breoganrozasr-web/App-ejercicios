import { allExercises, getExercise, hasEquipment } from './catalog'
import { ACTIVITIES, activity, cardioPrescription, intervalsFor, isHard, isRun, runWalkFor } from './cardio'
import { dayDuration, dayRegionSets } from './engine/analysis'
import { CURRENT_MUSCLE_MAP } from './engine/contribution'
import { generateRoutine, type RoutineDraft } from './engine/generator'
import { ENGINE_VERSION } from './engine/params'
import { buildPrescription } from './engine/prescription'
import { checkScope } from './engine/scope'
import { continuityOf, experienceOf } from './profile'
import type { CardioKind, Goal, HybridFocus, Level, Modality, Pattern, Prescription, Profile, RoutineDay, RoutineExercise, RoutineVersion, SecondaryAim } from './types'
import { WEEKDAY_NAME, listText } from './util'

/**
 * Planes combinados (1.17). Aparte del generador de siempre, que no cambia: aquí se le pide la parte de pesas y se le suman el
 * cardio, la calistenia, la potencia y la movilidad. Reglas en docs/EVIDENCIA-HIBRIDO.md. Mismo perfil y misma versión = mismo
 * plan. No guarda nada.
 */
export const HYBRID_VERSION = 'h1.0'

export const MODALITY: Record<Modality, { name: string; desc: string }> = {
  hybrid: { name: 'Atleta híbrido', desc: 'Gana fuerza y músculo mientras mejoras tu resistencia y capacidad atlética' },
  calisthenics: { name: 'Calistenia', desc: 'Dominadas, fondos y control de tu propio peso' },
  endurance: { name: 'Resistencia', desc: 'Correr, pedalear o remar más y mejor' },
  custom: { name: 'Personalizado', desc: 'Tu objetivo de siempre y lo que quieras sumarle' },
}
export const MODALITIES: Modality[] = ['hybrid', 'calisthenics', 'endurance', 'custom']
export const FOCUS: Record<HybridFocus, { name: string; desc: string }> = {
  balanced: { name: 'Equilibrado', desc: 'Pesas y cardio a partes parecidas' },
  strength: { name: 'Fuerza', desc: 'Básicos pesados y cardio suave' },
  hypertrophy: { name: 'Músculo', desc: 'Más volumen y cardio que no compita' },
  endurance: { name: 'Resistencia', desc: 'Más cardio y dos días de pesas' },
  calisthenics: { name: 'Calistenia', desc: 'Torso con tu peso y pierna con pesas' },
}
export const FOCUSES: HybridFocus[] = ['balanced', 'strength', 'hypertrophy', 'endurance', 'calisthenics']
export const AIM: Record<SecondaryAim, string> = { endurance: 'Resistencia', calisthenics: 'Calistenia', strength: 'Mantener la fuerza', mobility: 'Movilidad', aesthetic: 'Prioridad estética' }
export const AIMS: SecondaryAim[] = ['endurance', 'calisthenics', 'strength', 'mobility', 'aesthetic']

type Week = Pick<RoutineVersion, 'days' | 'schedule'>

// ───────────────────────── Conflictos de la semana ─────────────────────────

export interface WeekConflict { kind: 'hard_before_legs' | 'hard_with_legs' | 'hard_twice' | 'hard_after_legs' | 'long_before_legs' | 'no_rest' | 'legs_twice' | 'power_tired' | 'power_late'; weight: number; text: string; weekdays: number[] }

const cardioOf = (d: RoutineDay) => d.exercises.filter((e) => getExercise(e.exerciseId)?.pattern === 'cardio')
export const hasCardio = (d: Pick<RoutineDay, 'exercises'>): boolean => d.exercises.some((e) => getExercise(e.exerciseId)?.pattern === 'cardio')
export const hasStrength = (d: Pick<RoutineDay, 'exercises'>): boolean => d.exercises.some((e) => { const p = getExercise(e.exerciseId)?.pattern; return p !== undefined && p !== 'cardio' && p !== 'mobility' && p !== 'power' })
/** Qué clase de día es, para decirlo en Hoy y en la rutina. */
export const dayKind = (d: Pick<RoutineDay, 'exercises'>): 'strength' | 'cardio' | 'mixed' | 'mobility' | 'power' | 'empty' => {
  const s = hasStrength(d), c = hasCardio(d)
  if (s && c) return 'mixed'
  if (s) return 'strength'
  if (c) return 'cardio'
  if (!d.exercises.length) return 'empty'
  return d.exercises.some((e) => getExercise(e.exerciseId)?.pattern === 'power') ? 'power' : 'mobility'
}
export const DAY_KIND_LABEL: Record<ReturnType<typeof dayKind>, string> = { strength: 'Pesas', cardio: 'Cardio', mixed: 'Pesas y cardio', mobility: 'Movilidad', power: 'Potencia', empty: 'Sin ejercicios' }

/** Cuánta pierna pesada lleva un día: 0 nada, 1 algo, 2 mucha (cinco series o más, o sentadilla o peso muerto a pocas repeticiones). */
export function legLoad(d: RoutineDay): 0 | 1 | 2 {
  const m = dayRegionSets(d, CURRENT_MUSCLE_MAP)
  const n = (m.get('quads')?.direct ?? 0) + (m.get('hamstrings')?.direct ?? 0)
  const heavy = d.exercises.some((e) => ['squat', 'hinge'].includes(getExercise(e.exerciseId)?.pattern ?? '') && getExercise(e.exerciseId)?.loadType === 'barbell_total' && e.prescription.unit !== 'time' && e.prescription.repMax <= 6)
  return n >= 5 || heavy ? 2 : n > 0 ? 1 : 0
}

const day = (n: number) => WEEKDAY_NAME[n]
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Lo que se pisa en una semana. Es un círculo: el domingo va antes del lunes. Sirve para el plan y para reorganizarlo a mano. */
export function weekConflicts(v: Week): WeekConflict[] {
  const out: WeekConflict[] = []
  const at = new Map<number, RoutineDay[]>()
  for (const s of v.schedule) { const d = v.days.find((x) => x.id === s.dayId); if (d) at.set(s.weekday, [...(at.get(s.weekday) ?? []), d]) }
  const legs = (w: number) => Math.max(0, ...(at.get(w) ?? []).map(legLoad))
  const hard = (w: number) => (at.get(w) ?? []).some((d) => cardioOf(d).some((e) => isHard(e.prescription.cardio)))
  const long = (w: number) => (at.get(w) ?? []).some((d) => cardioOf(d).some((e) => e.prescription.cardio?.kind === 'long'))
  const power = (w: number) => (at.get(w) ?? []).some((d) => d.exercises.some((e) => getExercise(e.exerciseId)?.pattern === 'power'))
  const anyCardio = v.days.some((d) => cardioOf(d).length)
  for (let w = 0; w < 7; w++) {
    const n = (w + 1) % 7
    if (hard(w) && legs(n) === 2) out.push({ kind: 'hard_before_legs', weight: 12, weekdays: [w, n], text: `El ${day(w)} hay cardio exigente y el ${day(n)}, pierna pesada: llegarás cansado de piernas.` })
    else if (hard(w) && legs(n) === 1) out.push({ kind: 'hard_before_legs', weight: 4, weekdays: [w, n], text: `El ${day(w)} hay cardio exigente y el ${day(n)}, algo de pierna.` })
    if (hard(w) && legs(w) === 2) out.push({ kind: 'hard_with_legs', weight: 10, weekdays: [w], text: `El ${day(w)} junta pierna pesada y cardio exigente.` })
    if (hard(w) && hard(n)) out.push({ kind: 'hard_twice', weight: 14, weekdays: [w, n], text: `${cap(day(w))} y ${day(n)} llevan cardio exigente seguido.` })
    if (hard(n) && legs(w) === 2) out.push({ kind: 'hard_after_legs', weight: 3, weekdays: [w, n], text: `El ${day(n)} toca cardio exigente después de la pierna del ${day(w)}.` })
    if (long(w) && legs(n) === 2) out.push({ kind: 'long_before_legs', weight: 5, weekdays: [w, n], text: `La sesión larga del ${day(w)} cae antes de la pierna pesada del ${day(n)}.` })
    if (power(n) && (hard(w) || legs(w) === 2)) out.push({ kind: 'power_tired', weight: 5, weekdays: [w, n], text: `El ${day(n)} hay saltos o lanzamientos y el ${day(w)}, ${hard(w) ? 'cardio exigente' : 'pierna pesada'}: la potencia pide llegar fresco.` })
    for (const d of at.get(w) ?? []) { const kinds = d.exercises.map((e) => getExercise(e.exerciseId)?.pattern); const p0 = kinds.lastIndexOf('power'); if (p0 > 0 && kinds.slice(0, p0).some((k, i) => (k === 'cardio' && isHard(d.exercises[i].prescription.cardio)) || ['squat', 'hinge', 'lunge'].includes(k ?? ''))) out.push({ kind: 'power_late', weight: 5, weekdays: [w], text: `En «${d.name}», los saltos van detrás de trabajo que cansa las piernas. Mejor al principio.` }) }
    if (anyCardio && legs(w) === 2 && legs(n) === 2) out.push({ kind: 'legs_twice', weight: 6, weekdays: [w, n], text: `${cap(day(w))} y ${day(n)} llevan pierna pesada seguida.` })
  }
  if (at.size === 7) out.push({ kind: 'no_rest', weight: 20, weekdays: [], text: 'No queda ningún día entero de descanso.' })
  return out.sort((a, b) => b.weight - a.weight)
}
/** Los que merece la pena enseñar: los pequeños solo sirven para elegir entre dos semanas parecidas. */
export const shownConflicts = (v: Week): WeekConflict[] => weekConflicts(v).filter((c) => c.weight >= 5)
const cost = (v: Week) => weekConflicts(v).reduce((a, c) => a + c.weight, 0)

/** Cambia de día una sesión; si el destino está ocupado, se intercambian. */
export function moveDay<T extends Week>(v: T, from: number, to: number): T {
  return { ...v, schedule: v.schedule.map((s) => (s.weekday === from ? { ...s, weekday: to } : s.weekday === to ? { ...s, weekday: from } : s)).sort((a, b) => a.weekday - b.weekday) }
}

export interface WeekFix<T extends Week = Week> { kind: 'move' | 'soften' | 'order'; text: string; version: T; left: WeekConflict[] }

/**
 * Salidas para lo que se pisa (1.19): mover un día, suavizar esa sesión de cardio o cambiar el orden dentro del día. No quita ni una
 * serie de pesas. Dejarlo como está siempre vale: son avisos, no bloqueos.
 */
export function weekFixes<T extends Week>(v: T, max = 3): WeekFix<T>[] {
  const now = shownConflicts(v)
  if (!now.length) return []
  const before = cost(v)
  const named = (w: number) => v.days.find((d) => d.id === v.schedule.find((s) => s.weekday === w)?.dayId)?.name ?? ''
  const moves: { fix: WeekFix<T>; c: number; far: number }[] = []
  for (const { weekday: from } of v.schedule) for (let to = 0; to < 7; to++) {
    if (from === to || (v.schedule.some((s) => s.weekday === to) && to < from)) continue
    const next = moveDay(v, from, to), c = cost(next)
    if (before - c >= 5) moves.push({ c, far: Math.abs(from - to), fix: { kind: 'move', version: next, left: shownConflicts(next), text: v.schedule.some((s) => s.weekday === to) ? `Cambiar «${named(from)}» (${day(from)}) por «${named(to)}» (${day(to)})` : `Pasar «${named(from)}» al ${day(to)}` } })
  }
  const out = moves.sort((a, b) => a.c - b.c || a.far - b.far).slice(0, 2).map((m) => m.fix)
  const kinds = new Set(now.map((c) => c.kind))
  if ([...kinds].some((k) => k.startsWith('hard_'))) {
    const bad = new Set(now.filter((c) => c.kind.startsWith('hard_')).flatMap((c) => c.weekdays))
    const ids = v.schedule.filter((s) => bad.has(s.weekday)).map((s) => s.dayId)
    const target = v.days.find((d) => ids.includes(d.id) && cardioOf(d).some((e) => isHard(e.prescription.cardio)))
    if (target) {
      const days = v.days.map((d) => (d.id !== target.id ? d : { ...d, exercises: d.exercises.map((e) => { if (!isHard(e.prescription.cardio)) return e; const hi = Math.round((e.prescription.timeMaxSec ?? 1800) / 60); return { ...e, prescription: cardioPrescription('easy', [Math.max(10, hi - 10), Math.max(15, hi - 5)]) } }) }))
      const next = { ...v, days }
      if (cost(next) < before) out.push({ kind: 'soften', version: next, left: shownConflicts(next), text: `Hacer suave el cardio de «${target.name}»` })
    }
  }
  if (kinds.has('power_late')) {
    const next = { ...v, days: v.days.map((d) => { const p = d.exercises.filter((e) => getExercise(e.exerciseId)?.pattern === 'power'); return p.length ? { ...d, exercises: [...p, ...d.exercises.filter((e) => !p.includes(e))] } : d }) }
    out.push({ kind: 'order', version: next, left: shownConflicts(next), text: 'Poner los saltos al principio del día' })
  }
  return out.slice(0, max)
}

/**
 * Orden dentro de un día con pesas y cardio: primero lo que más importa. En la misma sesión, empezar por las pesas dio más fuerza de
 * pierna (H26); si lo que manda es la resistencia, va delante el cardio. Devuelve el día reordenado, o null si ya está bien.
 */
export function mainFirst(d: RoutineDay, focus?: HybridFocus | null): { day: RoutineDay; text: string } | null {
  const c = cardioOf(d), w = d.exercises.filter((e) => !c.includes(e))
  if (!c.length || !hasStrength(d)) return null
  const lead = d.exercises.findIndex((e) => c.includes(e)), weights = d.exercises.findIndex((e) => !c.includes(e) && hasStrength({ exercises: [e] }))
  const wantCardio = focus === 'endurance'
  if ((lead < weights) === wantCardio) return null
  return { day: { ...d, exercises: wantCardio ? [...c, ...w] : [...w, ...c] }, text: wantCardio ? 'Tu prioridad es la resistencia: el cardio, primero.' : 'Tu prioridad son las pesas: el cardio, después.' }
}

/** Suma cardio o movilidad a una rutina cualquiera: al final de un día que ya existe o en un día libre. No toca nada más. */
export function addToWeek<T extends Week>(v: T, pick: { title: string; items: { exerciseId: string; prescription: Prescription }[] }, where: { dayId: string } | { weekday: number }): T {
  const taken = new Set(v.days.flatMap((d) => d.exercises.map((e) => e.uid)))
  const make = (dayId: string): RoutineExercise[] => pick.items.map((x) => { let n = 0; while (taken.has(uidOf(dayId, x.exerciseId, n))) n++; const uid = uidOf(dayId, x.exerciseId, n); taken.add(uid); return { uid, exerciseId: x.exerciseId, prescription: x.prescription } })
  if ('dayId' in where) return { ...v, days: v.days.map((d) => (d.id === where.dayId ? { ...d, exercises: [...d.exercises, ...make(d.id)] } : d)) }
  let k = 1
  while (v.days.some((d) => d.id === `x${k}`)) k++
  const id = `x${k}`
  // El orden de los días es el de la semana: es el que sigue «el siguiente entrenamiento».
  const schedule = [...v.schedule, { weekday: where.weekday, dayId: id }].sort((a, b) => a.weekday - b.weekday)
  const days = [...v.days, { id, name: pick.title, focus: 'custom' as const, exercises: make(id) }]
  const order = new Map(schedule.map((s, i) => [s.dayId, i]))
  return { ...v, schedule, days: v.schedule.length === v.days.length ? days.sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99)) : days }
}

// ───────────────────────── Qué lleva la semana ─────────────────────────

export interface WeekTarget { strength: number; cardio: number }
/** [días de pesas, sesiones de cardio] según los días que hay (1 a 6). Las que no caben en un día propio van detrás de las pesas. */
const TARGETS: Record<HybridFocus, [number, number][]> = {
  balanced: [[1, 1], [2, 1], [2, 2], [2, 2], [3, 2], [3, 3]],
  strength: [[1, 1], [2, 1], [3, 1], [3, 2], [4, 2], [4, 2]],
  hypertrophy: [[1, 1], [2, 1], [3, 1], [3, 2], [4, 2], [4, 2]],
  endurance: [[1, 1], [1, 2], [2, 2], [2, 3], [2, 3], [2, 4]],
  calisthenics: [[1, 0], [2, 1], [3, 1], [3, 1], [4, 1], [4, 2]],
}

export interface Resolved { modality: Modality; focus: HybridFocus; secondary: SecondaryAim[]; goal: Goal; wantsCardio: boolean; weights: Level; cardio: Level; cali: Level; adapting: boolean; careful: boolean; cardioAdapting: boolean; advanced: boolean }

/** Lo que dice el perfil, con lo que falta puesto en su valor más prudente. */
export function resolve(p: Profile): Resolved {
  const s = p.sport ?? {}
  const modality = p.modality ?? 'hybrid'
  const secondary = AIMS.filter((a) => s.secondary?.includes(a))
  const adapting = continuityOf(p) === 'returning' || continuityOf(p) === 'not_started' || p.level === 'returning'
  const since = s.cardioSince
  // Con un aviso de salud, aunque un profesional haya dado el visto bueno, ni cardio exigente ni saltos por iniciativa de la app.
  const l = p.limitations
  const careful = l.painNow || l.recentInjury || l.cardioMetabolic || l.pregnancy || l.otherCondition
  const cardio: Level = s.cardioLevel ?? 'beginner'
  const custom: HybridFocus = secondary.includes('calisthenics') ? 'calisthenics' : p.goal === 'hypertrophy' || secondary.includes('aesthetic') ? 'hypertrophy' : p.goal === 'general' ? 'balanced' : 'strength'
  const focus: HybridFocus = modality === 'calisthenics' ? 'calisthenics' : modality === 'endurance' ? 'endurance' : modality === 'custom' ? custom : s.focus ?? 'balanced'
  const beginner = p.level === 'beginner'
  const goal: Goal = secondary.includes('aesthetic') || focus === 'hypertrophy' || focus === 'calisthenics' ? 'hypertrophy'
    : modality === 'custom' ? p.goal
      : beginner ? 'general' : focus === 'strength' && p.level === 'intermediate' ? 'strength' : 'mixed'
  return {
    modality, focus, secondary, goal, cardio, adapting,
    wantsCardio: modality === 'hybrid' || modality === 'endurance' || secondary.includes('endurance'),
    weights: p.level, cali: s.calisthenicsLevel ?? 'beginner',
    careful, cardioAdapting: careful || cardio !== 'intermediate' || adapting || since === 'months' || since === 'year' || since === 'never',
    advanced: experienceOf(p) === 'advanced',
  }
}

export function weekTarget(r: Resolved, days: number): WeekTarget {
  let [strength, cardio] = TARGETS[r.focus][Math.min(6, Math.max(1, days)) - 1]
  // Solo resistencia: la fuerza baja a un día, y vuelve a dos si se pide mantenerla.
  if (r.modality === 'endurance' && !r.secondary.includes('strength')) { strength = days >= 5 ? 2 : days >= 3 ? 1 : 0; cardio = Math.min(4, days - strength) }
  if (!r.wantsCardio) { cardio = 0; strength = Math.min(days, r.weights === 'beginner' ? 3 : 4) }
  if (r.weights === 'beginner') strength = Math.min(3, strength)
  return { strength, cardio }
}

// ───────────────────────── Generador ─────────────────────────

export interface HybridPlan { draft: RoutineDraft; conflicts: WeekConflict[]; notes: string[]; minutes: Record<string, { strength: number; cardio: number; total: number }>; resolved: Resolved }
export type HybridResult = { status: 'ok'; plan: HybridPlan } | { status: 'out_of_scope'; message: string } | { status: 'conflict'; message: string }

const uniq = (l: number[]) => [...new Set(l)].sort((a, b) => a - b)
const maxDays = (r: Resolved) => (r.weights === 'beginner' ? 4 : r.adapting ? 5 : 6)
const NO_IMPACT = ['bici', 'eliptica', 'remo_ergometro', 'caminata_inclinada', 'escaleras', 'bici_exterior', 'caminata']

/** Actividades que se pueden hacer de verdad: las elegidas o, si no se ha elegido ninguna, las que permite el material. */
export function usableActivities(p: Profile): string[] {
  const ok = (id: string) => { const e = getExercise(id); return !!e && !p.excludedExercises.includes(id) && hasEquipment(p.equipment, e) }
  const mine = (p.sport?.activities ?? []).filter((id) => activity(id) && ok(id))
  if (mine.length) return mine
  return ['carrera_exterior', 'bici', 'caminata'].filter(ok).concat(['cinta', 'caminata_inclinada'].filter(ok)).slice(0, 3)
}

function combos(list: number[], k: number): number[][] {
  if (k === 0) return [[]]
  return list.flatMap((x, i) => combos(list.slice(i + 1), k - 1).map((c) => [x, ...c]))
}
function perms<T>(list: T[]): T[][] {
  return list.length < 2 ? [list] : list.flatMap((x, i) => perms([...list.slice(0, i), ...list.slice(i + 1)]).map((r) => [x, ...r]))
}
/** Separación entre días, en círculo: suma de los cuadrados de los huecos (menos es más repartido). */
const spread = (w: number[]) => (w.length < 2 ? 0 : w.reduce((a, x, i) => a + (((w[(i + 1) % w.length] - x + 7) % 7) || 7) ** 2, 0))

interface Bout { kind: CardioKind; exerciseId: string; prescription: Prescription }
const uidOf = (dayId: string, id: string, n: number) => `${dayId}-${id}-${n}`

export function cardioExercise(dayId: string, b: Bout, n = 0): RoutineExercise {
  return { uid: uidOf(dayId, b.exerciseId, n), exerciseId: b.exerciseId, prescription: b.prescription }
}

/** Una sesión de cardio suelta, ajustada al nivel y a los minutos que hay (incluidos unos cinco de colocarse). */
export function boutFor(kind: CardioKind, exerciseId: string, level: Level, minutes: number, fresh = false): Bout {
  const top = Math.max(10, minutes - 5)
  const range = (lo: number, hi: number): [number, number] => { const h = Math.max(10, Math.min(hi, top)); return [Math.max(10, Math.min(lo, h - 5)), h] }
  if (kind === 'intervals') return { kind, exerciseId, prescription: cardioPrescription(kind, [0, 0], intervalsFor(level, Math.min(40, top))) }
  // Empezar a correr es alternar: solo si se corre y cabe un mínimo.
  if ((kind === 'easy' || kind === 'long' || kind === 'run_walk') && isRun(exerciseId) && fresh && top >= 20) return { kind: 'run_walk', exerciseId, prescription: cardioPrescription('run_walk', [0, 0], runWalkFor(Math.min(32, top))) }
  const easy: [number, number] = level === 'intermediate' ? [30, 40] : [20, 30]
  const long: [number, number] = level === 'intermediate' ? [45, 60] : [30, 40]
  if (kind === 'long' && range(...long)[1] > easy[1]) return { kind, exerciseId, prescription: cardioPrescription(kind, range(...long)) }
  if (kind === 'recovery') return { kind, exerciseId, prescription: cardioPrescription(kind, range(15, 25)) }
  if (kind === 'steady') return { kind, exerciseId, prescription: cardioPrescription(kind, range(15, 25)) }
  return { kind: 'easy', exerciseId, prescription: cardioPrescription('easy', range(...easy)) }
}

/** Ejercicios de tu propio peso para cada patrón, según el nivel en calistenia. Los que faltan de material o están excluidos se saltan. */
const CALI: Record<Level, Partial<Record<Pattern, string[]>>> = {
  beginner: { pull_v: ['dominadas_negativas'], pull_h: ['remo_invertido'], push_h: ['flexiones_inclinadas', 'flexiones_rodillas', 'flexiones'] },
  returning: { pull_v: ['dominadas_negativas', 'dominadas_supinas'], pull_h: ['remo_invertido'], push_h: ['flexiones', 'flexiones_pies_elevados'], push_v: ['flexiones_pica'], core_flex: ['elevacion_rodillas_colgado'] },
  intermediate: { pull_v: ['dominadas', 'dominadas_supinas'], pull_h: ['remo_invertido'], push_h: ['fondos_paralelas', 'flexiones_pies_elevados', 'flexiones'], push_v: ['flexiones_pica'], core_flex: ['elevacion_rodillas_colgado', 'elevacion_piernas_colgado'] },
}
function toCalisthenics(days: RoutineDay[], p: Profile, r: Resolved): RoutineDay[] {
  const turn = new Map<Pattern, number>()
  return days.map((d) => {
    const used = new Set(d.exercises.map((e) => e.exerciseId))
    const upperIso = new Set<Pattern>(['chest_iso', 'lats_iso', 'shoulder_rear'])
    return {
      ...d, exercises: d.exercises.map((e, i) => {
        const pattern = getExercise(e.exerciseId)?.pattern
        if (!pattern) return e
        const k = turn.get(pattern) ?? 0
        const source: Pattern = upperIso.has(pattern) ? (pattern === 'lats_iso' ? 'pull_v' : pattern === 'chest_iso' ? 'push_h' : 'pull_h') : pattern
        const list = (CALI[r.cali][source] ?? []).filter((id) => { const x = getExercise(id); return x && hasEquipment(p.equipment, x) && !p.excludedExercises.includes(id) && !used.has(id) })
        const id = list[k % Math.max(1, list.length)]
        if (!id) return e
        turn.set(pattern, k + 1)
        used.add(id)
        const x = getExercise(id)!
        const base = buildPrescription(x, 'secondary', { level: r.cali === 'beginner' ? 'beginner' : p.level, goal: 'hypertrophy' }, { sets: e.prescription.sets })
        // Negativas y dominadas: pocas y buenas. El rango largo de los ejercicios con máquina no vale aquí.
        const rx: Prescription = id === 'dominadas_negativas' ? { ...base, repMin: 3, repMax: 5, rirMin: 1, rirMax: 3 } : source === 'pull_v' || id === 'fondos_paralelas' ? { ...base, repMin: 4, repMax: 8 } : base
        return { ...e, uid: uidOf(d.id, id, i), exerciseId: id, prescription: rx, origin: undefined }
      }),
    }
  })
}

/** Cinco minutos de movilidad que se pueden hacer en cualquier sitio. */
export const SHORT_MOBILITY = ['mov_zancada_giro', 'mov_cadera_90', 'mov_gemelo']
const mobilityEx = (dayId: string, id: string, n: number): RoutineExercise => ({ uid: uidOf(dayId, id, n), exerciseId: id, prescription: buildPrescription(getExercise(id)!, 'accessory', { level: 'beginner', goal: 'general' }), optional: true })

const LETTERS = 'ABCDEF'
const SHORT: Record<CardioKind, string> = { recovery: 'muy suave', easy: 'suave', long: 'larga y suave', steady: 'a ritmo moderado', intervals: 'con cambios de ritmo', run_walk: 'corriendo y andando' }
export function cardioName(b: Pick<Bout, 'kind' | 'exerciseId'>): string {
  if (b.kind === 'run_walk') return 'Correr y andar'
  const short = ACTIVITIES.find((a) => a.id === b.exerciseId)?.short ?? 'Cardio'
  const noun: Record<string, string> = { Correr: 'Carrera', Caminar: 'Caminata', 'Caminar en cuesta': 'Caminata en cuesta', Nadar: 'Natación', Otra: 'Cardio' }
  const n = noun[short] ?? short
  return `${n} ${b.kind === 'long' && ['Remo', 'Cardio'].includes(n) ? 'largo y suave' : SHORT[b.kind]}`
}

export function generateHybrid(p: Profile, opts: { learningDone?: boolean } = {}): HybridResult {
  const scope = checkScope(p)
  if (scope.kind === 'out') return { status: 'out_of_scope', message: scope.message }
  if (scope.kind === 'youth') return { status: 'out_of_scope', message: 'Los planes combinados son para adultos. Entre 14 y 17 años, usa el programa supervisado.' }
  const r = resolve(p)
  const all = uniq(p.days)
  if (!all.length) return { status: 'conflict', message: 'Marca al menos un día para entrenar.' }
  const gym = uniq((p.sport?.gymDays ?? all).filter((d) => all.includes(d)))
  const run = uniq((p.sport?.cardioDays ?? all).filter((d) => all.includes(d)))
  const notes: string[] = []
  const M = p.minutesPerSession
  const total = Math.min(all.length, maxDays(r))
  if (all.length > total) notes.push(`Usa ${total} de tus ${all.length} días: ${total === 6 ? 'hace falta uno entero de descanso' : r.weights === 'beginner' ? 'al empezar, más días no es mejor' : 'mientras vuelves, el resto es descanso'}.`)

  const want = weekTarget(r, total)
  let S = Math.min(want.strength, gym.length)
  if (S < want.strength) notes.push(`Solo has marcado ${gym.length === 1 ? 'un día' : `${gym.length} días`} de gimnasio: van ${S} de pesas en lugar de ${want.strength}.`)
  const activities = usableActivities(p)
  let C = activities.length ? want.cardio : 0
  if (want.cardio && !activities.length) notes.push('Sin cardio: ninguna de las actividades que has elegido se puede hacer con tu material.')
  if (S === 0 && C === 0) {
    if (!gym.length) return { status: 'conflict', message: 'Marca algún día de gimnasio o de cardio.' }
    S = 1
  }
  // Días propios de cardio: los que quedan libres de pesas y se han marcado para cardio.
  const canOwn = (weights: number[]) => run.filter((d) => !weights.includes(d))
  const mixes = p.sport?.twoADay ? M >= 20 : M >= 45
  const mobility = r.secondary.includes('mobility')
  const adult = !r.adapting && !r.careful && r.weights === 'intermediate'
  const jumps = !!p.sport?.power && adult && S > 0
  if (p.sport?.power && !jumps) notes.push('Sin saltos por ahora: se añaden cuando tienes experiencia con las pesas y no estás volviendo de una pausa.')
  const extra = (jumps ? 8 : 0) + (mobility ? 5 : 0)

  let best: { v: Week & { draft: RoutineDraft }; score: number; bouts: number; shared: number; intense: number; lost: number } | null = null
  const strengthFor = new Map<string, RoutineDraft | null>()
  const buildStrength = (weekdays: number[], minutes: number): RoutineDraft | null => {
    const key = `${weekdays.join()}|${minutes}`
    if (!strengthFor.has(key)) {
      const g = generateRoutine({ ...p, days: weekdays, goal: r.goal, frequency: 'auto', minutesPerSession: Math.max(20, minutes), priorityRegions: p.priorityRegions }, { learningDone: opts.learningDone, sessionsOverride: weekdays.length })
      strengthFor.set(key, g.status === 'ok' ? g.draft : null)
    }
    return strengthFor.get(key) ?? null
  }
  const sets = combos(gym, S).sort((a, b) => spread(a) - spread(b) || a.join().localeCompare(b.join()))
  // Con todos los días posibles la lista es corta; con muchos, basta mirar los repartos más separados y los que dejan sitio al cardio.
  const pool = S === 0 ? [[]] : [...sets].sort((a, b) => Math.min(C, canOwn(b).length) - Math.min(C, canOwn(a).length) || spread(a) - spread(b) || a.join().localeCompare(b.join())).slice(0, 12)
  for (const weights of pool) {
    const own = Math.min(C, canOwn(weights).length, total - weights.length)
    const shared = mixes ? Math.min(C - own, weights.filter((d) => run.includes(d)).length) : 0
    const lost = C - own - shared
    const tail = p.sport?.twoADay || !shared ? 0 : M >= 60 ? 20 : 15
    const base = weights.length ? buildStrength(weights, M - tail - extra) : null
    if (weights.length && !base) continue
    // Qué tipo de sesiones: las exigentes, solo con base y sin estar volviendo. El resto, suaves.
    const intense = r.cardioAdapting ? 0 : r.focus === 'endurance' ? (r.advanced && own >= 4 ? 2 : own >= 2 ? 1 : 0) : r.focus === 'balanced' && own >= 2 ? 1 : 0
    const longOne = own >= 3 || (r.focus === 'endurance' && own >= 2) ? 1 : 0
    const kinds: CardioKind[] = Array.from({ length: own }, (_, i) => (i < intense ? 'intervals' : i < intense + longOne ? 'long' : 'easy'))
    const seen = new Set<string>()
    for (const where of combos(canOwn(weights), own)) for (const order of perms(kinds)) {
      const key = where.join() + order.join()
      if (seen.has(key)) continue
      seen.add(key)
      const v = assemble(p, r, base, where, order, shared, tail, activities, M)
      const used = [...weights, ...where]
      const score = cost(v) * 100 + lost * 900 + spread(uniq(used)) + spread(weights) * 0.5
      if (!best || score < best.score - 1e-9) best = { v, score, bouts: own, shared, intense, lost }
    }
  }
  if (!best || !best.v.schedule.length) return { status: 'conflict', message: 'Con esos días y ese material no sale un plan. Prueba a marcar más días o más material.' }

  let { days } = best.v
  if (r.focus === 'calisthenics' || r.secondary.includes('calisthenics')) {
    days = toCalisthenics(days, p, r)
    if (!days.some((d) => d.exercises.some((e) => ['bodyweight'].includes(getExercise(e.exerciseId)?.loadType ?? '')))) notes.push('Falta material de calistenia: con una barra de dominadas o paralelas saldrían más ejercicios con tu peso.')
  }
  if (jumps) days = addJumps(days, p, best.v.schedule)
  if (mobility) days = addMobility(days, best.v.schedule)
  if (best.lost) notes.push(mixes ? `Entran ${best.bouts + best.shared} de ${C} sesiones de cardio: no quedan más días.` : `Entran ${best.bouts} de ${C} sesiones de cardio: en ${M} minutos no caben pesas y cardio juntos. Con 45 o más, sí.`)
  if (best.shared && p.sport?.twoADay) notes.push('Los días con pesas y cardio puedes partirlos: unas horas entre los dos ayudan si vas a tope. No hace falta contar tres exactas.')
  else if (best.shared) notes.push(r.focus === 'endurance' ? 'El día que va todo junto, primero el cardio, que es tu prioridad.' : 'El día que va todo junto, primero las pesas y después cardio suave.')
  if (C > 0 && r.cardioAdapting && (r.focus === 'balanced' || r.focus === 'endurance')) notes.push('Todo el cardio es suave por ahora. Cuando lleves varias sesiones iguales, la app te ofrecerá revisarlo.')

  const draft: RoutineDraft = finish(p, r, best.v.draft, { days, schedule: best.v.schedule }, notes, S, best.bouts + best.shared, opts)
  const minutes: HybridPlan['minutes'] = {}
  for (const d of draft.days) minutes[d.id] = splitMinutes(d)
  // Nada se pasa del tiempo sin decirlo. Con dos ratos al día, cada uno por su lado.
  for (const d of draft.days) {
    const m = minutes[d.id]
    const over = p.sport?.twoADay ? Math.max(m.strength, m.cardio) : m.total
    if (over > M * 1.05 + 1) draft.warnings.push(`«${d.name}» dura unos ${over} minutos y tienes ${M}. Quita algún ejercicio o cambia el tiempo.`)
  }
  return { status: 'ok', plan: { draft, conflicts: shownConflicts(draft), notes, minutes, resolved: r } }
}

/** Minutos de pesas y de cardio de un día, por separado. */
export function splitMinutes(d: RoutineDay): { strength: number; cardio: number; total: number } {
  const c = cardioOf(d)
  const rest = d.exercises.filter((e) => !c.includes(e))
  const total = d.exercises.length ? dayDuration(d).minutes : 0
  const strength = rest.length ? dayDuration({ ...d, exercises: rest }).minutes : 0
  return { strength, cardio: c.length ? Math.max(0, rest.length ? total - strength : total) : 0, total }
}

function assemble(p: Profile, r: Resolved, base: RoutineDraft | null, where: number[], order: CardioKind[], shared: number, tail: number, activities: string[], M: number): Week & { draft: RoutineDraft } {
  const fresh = r.cardio === 'beginner' || p.sport?.cardioSince === 'never' || p.sport?.cardioSince === 'year'
  const sched = base ? base.schedule : []
  let days: RoutineDay[] = base ? base.days.map((d) => ({ ...d, exercises: [...d.exercises] })) : []
  const schedule = [...sched]
  let easyN = 0
  where.forEach((w, i) => {
    const id = `c${i + 1}`
    // Con varias actividades, lo exigente y lo largo van en la primera; lo suave alterna con las demás.
    const act = order[i] === 'easy' ? activities[(activities.length > 1 ? 1 + easyN++ : 0) % activities.length] : activities[0]
    const b = boutFor(order[i], act, r.cardio, M, fresh)
    days.push({ id, name: cardioName(b), focus: 'custom', exercises: [cardioExercise(id, b)] })
    schedule.push({ weekday: w, dayId: id })
  })
  if (shared && base) {
    // Primero en los días con menos pierna; sin impacto si se puede.
    const okDays = p.sport?.cardioDays
    const soft = [...activities.filter((id) => NO_IMPACT.includes(id)), ...NO_IMPACT.filter((id) => ['bici', 'eliptica', 'caminata_inclinada', 'remo_ergometro'].includes(id) && hasEquipment(p.equipment, getExercise(id)!) && !p.excludedExercises.includes(id)), activities[0]]
    const target = sched.filter((s) => !okDays || okDays.includes(s.weekday)).map((s) => ({ s, legs: legLoad(base.days.find((d) => d.id === s.dayId)!) })).sort((a, b) => a.legs - b.legs || a.s.weekday - b.s.weekday).slice(0, shared)
    for (const { s } of target) {
      days = days.map((d) => {
        if (d.id !== s.dayId) return d
        const room = p.sport?.twoADay ? Math.min(M, 30) : Math.max(15, Math.min(tail, 20))
        const b: Bout = { kind: 'easy', exerciseId: soft[0], prescription: cardioPrescription('easy', p.sport?.twoADay ? [Math.max(10, room - 10), Math.max(15, room - 5)] : room >= 20 ? [12, 17] : [10, 12]) }
        const c = cardioExercise(d.id, b, 90)
        return { ...d, name: `${d.name} + ${cardioName(b).toLowerCase()}`, exercises: r.focus === 'endurance' ? [c, ...d.exercises] : [...d.exercises, c] }
      })
    }
  }
  return { days, schedule: schedule.sort((a, b) => a.weekday - b.weekday), draft: base ?? emptyDraft(p) }
}

const emptyDraft = (p: Profile): RoutineDraft => ({
  name: '', kind: 'generated', days: [], schedule: [], rampWeeks: 0, familiarization: null, rationale: [], warnings: [], engineVersion: ENGINE_VERSION, youth: false,
  plan: { engineVersion: ENGINE_VERSION, goal: p.goal, level: p.level, desiredFrequency: 'auto', targetRegions: [], references: [], minutes: p.minutesPerSession, muscleMap: CURRENT_MUSCLE_MAP },
})

/** Saltos o lanzamientos al principio de un día (dos como mucho por semana), lejos del fallo. */
function addJumps(days: RoutineDay[], p: Profile, schedule: Week['schedule']): RoutineDay[] {
  const usable = (id: string) => { const e = getExercise(id); return !!e && e.demoStatus === 'verificada' && hasEquipment(p.equipment, e) && !p.excludedExercises.includes(id) }
  const legs = ['salto_cajon', 'salto_vertical'].filter(usable)
  const upper = ['balon_suelo'].filter(usable)
  // Nunca dos días seguidos, ni el día después de algo exigente.
  const chosen: number[] = []
  const whereIs = (id: string) => schedule.find((s) => s.dayId === id)?.weekday ?? -1
  return days.map((d) => {
    const w = whereIs(d.id)
    if (!hasStrength(d) || chosen.length >= 2 || chosen.some((x) => Math.min((w - x + 7) % 7, (x - w + 7) % 7) < 2)) return d
    if (schedule.some((s) => s.weekday === (w + 6) % 7 && cardioOf(days.find((x) => x.id === s.dayId)!).some((e) => isHard(e.prescription.cardio)))) return d
    const id = legLoad(d) ? legs[0] : upper[0]
    if (!id) return d
    chosen.push(w)
    return { ...d, exercises: [{ uid: uidOf(d.id, id, 80), exerciseId: id, prescription: buildPrescription(getExercise(id)!, 'accessory', { level: p.level, goal: 'mixed' }) }, ...d.exercises] }
  })
}
/** Movilidad al final de hasta tres días, empezando por los de cardio solo. */
function addMobility(days: RoutineDay[], schedule: Week['schedule']): RoutineDay[] {
  const order = [...schedule].sort((a, b) => Number(hasStrength(days.find((d) => d.id === a.dayId)!)) - Number(hasStrength(days.find((d) => d.id === b.dayId)!)) || a.weekday - b.weekday).slice(0, 3).map((s) => s.dayId)
  return days.map((d) => (order.includes(d.id) ? { ...d, exercises: [...d.exercises, ...SHORT_MOBILITY.map((id, i) => mobilityEx(d.id, id, 95 + i))] } : d))
}

function finish(p: Profile, r: Resolved, base: RoutineDraft, week: Week, notes: string[], S: number, C: number, _o: { learningDone?: boolean }): RoutineDraft {
  void _o
  const n = week.schedule.length
  const title = r.modality === 'custom' ? 'Plan personalizado' : r.modality === 'calisthenics' ? 'Calistenia' : r.modality === 'endurance' ? 'Resistencia' : `Híbrido · ${FOCUS[r.focus].name.toLowerCase()}`
  // Los días de pesas conservan su nombre; dos iguales se distinguen con una letra.
  const names = new Map<string, number>()
  const days = week.schedule.map((s) => week.days.find((d) => d.id === s.dayId)!).map((d) => {
    const k = names.get(d.name) ?? 0
    names.set(d.name, k + 1)
    return k ? { ...d, name: `${d.name} ${LETTERS[k]}` } : d
  })
  const parts = [S ? `${S} ${S === 1 ? 'día' : 'días'} de pesas` : '', C ? `${C} ${C === 1 ? 'sesión' : 'sesiones'} de cardio` : ''].filter(Boolean)
  return {
    ...base, name: `${title} · ${n} ${n === 1 ? 'día' : 'días'}`, kind: 'generated', templateId: undefined, days, schedule: week.schedule,
    rationale: [`${listText(parts)}.`, ...notes, ...(C ? ['Casi todo el cardio es suave: es lo que se puede sumar sin quitarle a las pesas.'] : []), 'Es una propuesta de Forja con reglas prudentes: el conjunto no se ha probado en un estudio.'],
    warnings: base.warnings.filter((w) => !/días seguidos/i.test(w)),
    plan: { ...base.plan!, goal: r.goal, minutes: p.minutesPerSession, hybrid: { version: HYBRID_VERSION, modality: r.modality, focus: r.focus, secondary: r.secondary, strengthDays: S, cardioDays: C } },
  }
}

/** Ejercicios que nunca entran solos en un plan (sin dibujo que les corresponda). */
export const manualOnly = (): string[] => allExercises().filter((e) => e.demoStatus !== 'verificada' && !e.custom).map((e) => e.id)
