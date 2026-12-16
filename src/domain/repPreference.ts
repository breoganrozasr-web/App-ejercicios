import { getExercise } from './catalog'
import { dayDuration } from './engine/analysis'
import { historyFor, sameScheme } from './engine/progression'
import { exerciseFamiliarity, type ProgramView } from './program'
import type { ProgramState, RoutineDay, RoutineExercise, RoutineVersion, Session } from './types'

/**
 * «Repeticiones en ejercicios principales» (1.12, apartado 3.2 del encargo científico). Una preferencia opcional sobre una
 * rutina ya guardada: no es más eficaz, es más cómoda para quien la prefiere. Solo toca multiarticulares para ganar músculo,
 * con un peso que se pueda ir subiendo. Los que la persona aún está conociendo salen sin marcar: si ya los hacía bien de
 * antes, lo dice ella. Nada se guarda hasta aceptarlo y entonces es una versión nueva: ni el historial ni un entrenamiento
 * abierto cambian, y los kilos de otro rango no se trasladan.
 */
export const REP_CHOICES: readonly (readonly [number, number])[] = [[6, 8], [8, 10], [8, 12]]
export const rangeText = (r: readonly [number, number]) => `${r[0]}–${r[1]}`

/** Por qué un ejercicio principal se queda como está. */
export type KeepReason = 'strength' | 'load' | 'time' | 'groups' | 'block' | 'mine' | 'same'
export const KEEP_TEXT: Record<KeepReason, string> = {
  strength: 'es tu práctica de fuerza',
  load: 'no lleva un peso que se pueda ir subiendo',
  time: 'va por tiempo',
  groups: 'tiene objetivos distintos por serie',
  block: 'va en superserie o con una técnica',
  mine: 'sus repeticiones las pusiste tú',
  same: 'ya está así',
}

const LOADED = ['barbell_total', 'dumbbell_each', 'machine', 'cable']

/** ¿El rango de ahora lo puso la persona a mano? Lo que cambió esta misma preferencia no cuenta: se puede volver a cambiar. */
export function rangeIsMine(re: RoutineExercise): boolean {
  const last = (re.origin?.adaptations ?? []).filter((a) => a.kind === 'range').pop()
  if (last) return last.by !== 'preference'
  const b = re.origin?.base
  return !!b && b.repMin > 0 && (b.repMin !== re.prescription.repMin || b.repMax !== re.prescription.repMax)
}

/** Null: no es un ejercicio principal (aislamientos, abdomen, cardio): ni cambia ni se menciona. */
export function keepReason(re: RoutineExercise, to: readonly [number, number]): KeepReason | 'change' | null {
  const ex = getExercise(re.exerciseId)
  const p = re.prescription
  if (!ex || ex.category !== 'compound') return null
  if (ex.loadType === 'time' || (p.unit && p.unit !== 'reps')) return 'time'
  if (p.reference || re.origin?.role === 'strength' || p.repMax <= 6) return 'strength'
  if (!LOADED.includes(ex.loadType)) return 'load'
  if (p.setGroups?.length) return 'groups'
  if (re.technique || re.superset) return 'block'
  if (p.repMin === to[0] && p.repMax === to[1]) return 'same'
  return rangeIsMine(re) ? 'mine' : 'change'
}

export interface RepChange {
  dayId: string
  dayName: string
  uid: string
  exerciseId: string
  name: string
  from: readonly [number, number]
  /** Ya lo conoce: lo ha hecho cuatro días o lo ha dicho. Si no, sale sin marcar y marcarlo es decir que ya lo hacía bien. */
  known: boolean
  /** Marcado en la vista previa. */
  on: boolean
  /** La última vez que lo hizo con el rango elegido: de ahí sigue. Sin ella, la primera vez elige el peso. */
  since: string | null
}
export interface RepPreview {
  to: readonly [number, number]
  changes: RepChange[]
  kept: { name: string; dayName: string; why: KeepReason }[]
  minutes: { dayId: string; dayName: string; before: number; after: number }[]
  days: RoutineDay[]
}

/** Antes y después, sin guardar nada. `pick`: lo que la persona ha marcado o quitado en la vista previa, por hueco. */
export function repPreview(version: Pick<RoutineVersion, 'days'>, to: readonly [number, number], d: { sessions: Session[]; state: ProgramState; pick?: Record<string, boolean>; at?: number }): RepPreview {
  const changes: RepChange[] = []
  const kept: RepPreview['kept'] = []
  const minutes: RepPreview['minutes'] = []
  const days = version.days.map((day) => {
    let touched = false
    const exercises = day.exercises.map((re) => {
      const r = keepReason(re, to)
      const name = getExercise(re.exerciseId)?.name ?? re.exerciseId
      if (r === null) return re
      if (r !== 'change') { kept.push({ name, dayName: day.name, why: r }); return re }
      const next = { ...re.prescription, repMin: to[0], repMax: to[1] }
      const since = historyFor(re.exerciseId, d.sessions).find((h) => !!h.ex.prescription && sameScheme(h.ex.prescription, next, false))?.date ?? null
      const known = exerciseFamiliarity(re.exerciseId, d.sessions, d.state).level === 'known'
      const on = d.pick?.[re.uid] ?? known
      changes.push({ dayId: day.id, dayName: day.name, uid: re.uid, exerciseId: re.exerciseId, name, from: [re.prescription.repMin, re.prescription.repMax], known, on, since })
      if (!on) return re
      touched = true
      const rest = (re.origin?.adaptations ?? []).filter((a) => !(a.kind === 'range' && a.by === 'preference'))
      return { ...re, prescription: next, origin: { ...re.origin, adaptations: [...rest, { kind: 'range' as const, text: `Elegiste ${rangeText(to)} repeticiones.`, at: d.at ?? 0, by: 'preference' as const }] } }
    })
    const out = { ...day, exercises }
    if (touched) minutes.push({ dayId: day.id, dayName: day.name, before: dayDuration(day).minutes, after: dayDuration(out).minutes })
    return touched ? out : day
  })
  return { to, changes, kept, minutes, days }
}

/** Cuándo no se ofrece. `hide`: ni se enseña (menores y avisos de salud). */
export function repGate(v: Pick<ProgramView, 'youth' | 'healthBlock' | 'phase' | 'readaptation'>, busy: boolean): { hide: boolean; why: string | null } {
  if (v.youth || v.healthBlock) return { hide: true, why: null }
  if (v.phase === 'learning') return { hide: false, why: 'Podrás elegirlas cuando acabes los días de aprendizaje.' }
  if (v.readaptation.active) return { hide: false, why: 'Podrás elegirlas cuando acabes la vuelta poco a poco.' }
  return { hide: false, why: busy ? 'Podrás cambiarlas cuando termines el entrenamiento abierto.' : null }
}
