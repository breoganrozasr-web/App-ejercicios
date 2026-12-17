import { getExercise } from './catalog'
import { dayDuration } from './engine/analysis'
import { RETURN_AFTER_DAYS } from './engine/params'
import { historyFor, sameScheme } from './engine/progression'
import { exerciseFamiliarity, type ProgramView } from './program'
import { supersetPartner } from './sessions'
import type { ProgramState, RoutineDay, RoutineExercise, RoutineVersion, Session } from './types'
import { daysBetween } from './util'

/**
 * «Repeticiones en ejercicios principales» (1.12, apartado 3.2 del encargo científico). Una preferencia opcional sobre una
 * rutina ya guardada: no es más eficaz, es más cómoda para quien la prefiere. Solo toca multiarticulares para ganar músculo,
 * con un peso que se pueda ir subiendo. Salen sin marcar los que se han hecho aquí menos de cuatro días y los que van en
 * superserie; marcarlos solo cambia sus repeticiones: no dice que se dominen (1.13) ni toca a la pareja. Nada se guarda hasta
 * aceptarlo y entonces es una versión nueva: ni el historial ni un entrenamiento abierto cambian, y los kilos de otro rango
 * no se trasladan.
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
  block: 'lleva una serie descendente o rest-pause',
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
  // En superserie sí se puede: mantiene su pareja, su descanso y su sitio, y se sigue comparando solo con otras superseries.
  if (re.technique) return 'block'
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
  /** Lo ha hecho aquí cuatro días o ya había dicho que lo conoce. Solo decide si sale marcado. */
  familiar: boolean
  /** Con quién va en superserie y qué repeticiones le quedan: marcar uno no cambia al otro. */
  pair: { name: string; dose: string; on: boolean } | null
  /** Marcado en la vista previa. */
  on: boolean
  /** La última vez que lo hizo con el rango elegido: de ahí sigue. Sin ella, la primera vez elige el peso. */
  since: string | null
  /** Por qué, aunque haya una vez anterior, el peso lo elegirá la persona: hace 21 días o más, o molestó. */
  stale: 'old' | 'pain' | null
}
export interface RepPreview {
  to: readonly [number, number]
  changes: RepChange[]
  kept: { name: string; dayName: string; why: KeepReason }[]
  minutes: { dayId: string; dayName: string; before: number; after: number }[]
  days: RoutineDay[]
}

/** Antes y después, sin guardar nada. `pick`: lo que la persona ha marcado o quitado en la vista previa, por hueco. */
export function repPreview(version: Pick<RoutineVersion, 'days'>, to: readonly [number, number], d: { sessions: Session[]; state: ProgramState; today?: string; pick?: Record<string, boolean>; at?: number }): RepPreview {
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
      const history = historyFor(re.exerciseId, d.sessions)
      const then = history.find((h) => !!h.ex.prescription && sameScheme(h.ex.prescription, next, false))
      // Lo mismo que hará al entrenar: un rango de hace 21 días o una molestia no dejan ningún peso puesto.
      const stale = !then ? null : then.ex.painFlag || history[0].ex.painFlag ? 'pain' : d.today && daysBetween(then.date, d.today) >= RETURN_AFTER_DAYS ? 'old' : null
      const f = exerciseFamiliarity(re.exerciseId, d.sessions, d.state)
      const familiar = f.level === 'familiar' || f.declared !== null
      const on = d.pick?.[re.uid] ?? (familiar && supersetPartner(day.exercises, re.uid) < 0)
      changes.push({ dayId: day.id, dayName: day.name, uid: re.uid, exerciseId: re.exerciseId, name, from: [re.prescription.repMin, re.prescription.repMax], familiar, pair: null, on, since: then?.date ?? null, stale })
      if (!on) return re
      touched = true
      const rest = (re.origin?.adaptations ?? []).filter((a) => !(a.kind === 'range' && a.by === 'preference'))
      return { ...re, prescription: next, origin: { ...re.origin, adaptations: [...rest, { kind: 'range' as const, text: `Elegiste ${rangeText(to)} repeticiones.`, at: d.at ?? 0, by: 'preference' as const }] } }
    })
    const out = { ...day, exercises }
    if (touched) minutes.push({ dayId: day.id, dayName: day.name, before: dayDuration(day).minutes, after: dayDuration(out).minutes })
    return touched ? out : day
  })
  for (const c of changes) {
    const list = days.find((x) => x.id === c.dayId)?.exercises ?? []
    const other = list[supersetPartner(list, c.uid)]
    if (other) c.pair = { name: getExercise(other.exerciseId)?.name ?? other.exerciseId, dose: doseText(other), on: changes.some((x) => x.uid === other.uid && x.on) }
  }
  return { to, changes, kept, minutes, days }
}
const doseText = ({ prescription: p }: RoutineExercise) => (p.unit === 'time' ? `${p.timeMinSec ?? 0}–${p.timeMaxSec ?? 0} s` : rangeText([p.repMin, p.repMax]))

/** Cuándo no se ofrece. `hide`: ni se enseña (menores y avisos de salud). */
export function repGate(v: Pick<ProgramView, 'youth' | 'healthBlock' | 'phase' | 'readaptation'>, busy: boolean): { hide: boolean; why: string | null } {
  if (v.youth || v.healthBlock) return { hide: true, why: null }
  if (v.phase === 'learning') return { hide: false, why: 'Podrás elegirlas cuando acabes los días de aprendizaje.' }
  if (v.readaptation.active) return { hide: false, why: 'Podrás elegirlas cuando acabes la vuelta poco a poco.' }
  return { hide: false, why: busy ? 'Podrás cambiarlas cuando termines el entrenamiento abierto.' : null }
}
