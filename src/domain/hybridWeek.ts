import { getExercise } from './catalog'
import { cardioPrescription, isHard } from './cardio'
import { dayRegionSets } from './engine/analysis'
import { CURRENT_MUSCLE_MAP } from './engine/contribution'
import type { HybridFocus, Modality, Prescription, RoutineDay, RoutineExercise, RoutineVersion, SecondaryAim } from './types'
import { WEEKDAY_NAME } from './util'

/**
 * La semana de pesas y cardio, sin el generador (1.21): qué clase de día es cada uno, qué se pisa y cómo moverlo. Lo usa Hoy; el
 * generador de planes combinados (hybrid.ts) solo se carga cuando se abre.
 */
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

export const uidOf = (dayId: string, id: string, n: number) => `${dayId}-${id}-${n}`
export type Week = Pick<RoutineVersion, 'days' | 'schedule'>

// ───────────────────────── Conflictos de la semana ─────────────────────────

export interface WeekConflict { kind: 'hard_before_legs' | 'hard_with_legs' | 'hard_twice' | 'hard_after_legs' | 'long_before_legs' | 'no_rest' | 'legs_twice' | 'power_tired' | 'power_late'; weight: number; text: string; weekdays: number[] }

export const cardioOf = (d: RoutineDay) => d.exercises.filter((e) => getExercise(e.exerciseId)?.pattern === 'cardio')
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

export const day = (n: number) => WEEKDAY_NAME[n]
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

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
export const cost = (v: Week) => weekConflicts(v).reduce((a, c) => a + c.weight, 0)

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
