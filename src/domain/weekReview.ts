import { cardioDone, distanceText } from './cardio'
import { ACTION_LABEL, reviewCardio, reviewDue, type CardioReview } from './cardioReview'
import { getExercise, isCardio } from './catalog'
import { comparableExposures, compareTimes, historyFor, isStalled, marginOf } from './engine/progression'
import { isTimePrescription } from './engine/prescription'
import { toughStreak } from './streak'
import { hasStrength } from './hybridWeek'
import { periodOf, periodSummary } from './periods'
import type { Profile, ProgramState, RoutineVersion, Session } from './types'
import { contextKey, conventionalWork } from './techniques'
import { addDays, countText, listText, weekStart } from './util'

/**
 * Revisión semanal (1.19): lo que pasó la última semana entera y, como mucho, tres sugerencias. Todo sale de lo apuntado. Sin datos
 * suficientes no hay sugerencia, y se dice. No hay que contestarla para seguir entrenando.
 */
export interface WeekFact { text: string; to?: string }
export interface WeekHint { kind: 'safety' | 'cardio' | 'load' | 'check' | 'finish' | 'keep'; text: string; why: string; to?: string }
export interface WeekReview { monday: string; facts: WeekFact[]; hints: WeekHint[]; note: string | null }

export function weekReview(i: { sessions: Session[]; monday: string; today: string; profile: Profile; version?: RoutineVersion | null; routineId?: string | null; state?: ProgramState; cardio?: CardioReview | null }): WeekReview | null {
  const { sessions, monday, today } = i
  const p = periodSummary(sessions, periodOf('week', monday))
  if (!p.sessions) return null
  const strength = p.list.filter((s) => hasStrength({ exercises: s.exercises.filter((e) => e.sets.some((x) => x.completed && x.kind === 'work')) as never })).length
  const cardio = cardioDone(p.list)
  const meters = cardio.reduce((a, c) => a + (c.meters ?? 0), 0), minutes = Math.round(cardio.reduce((a, c) => a + c.sec, 0) / 60)
  const facts: WeekFact[] = []
  if (strength) facts.push({ text: countText(strength, 'entrenamiento de fuerza', 'entrenamientos de fuerza') })
  if (cardio.length) facts.push({ text: `${countText(cardio.length, 'sesión de cardio', 'sesiones de cardio')}${minutes ? `, ${minutes} min` : ''}` })
  if (meters) facts.push({ text: `${distanceText(meters)} registrados` })
  if (p.marks.length) facts.push({ text: countText(p.marks.length, 'marca mejorada', 'marcas mejoradas') })
  if (p.partial) facts.push({ text: countText(p.partial, 'sesión sin terminar', 'sesiones sin terminar') })
  if (!facts.length) facts.push({ text: countText(p.sessions, 'sesión', 'sesiones') })

  const hints: WeekHint[] = []
  const all = sessions.filter((s) => !s.isDemo && (s.status === 'completed' || s.status === 'partial'))
  const tough = toughStreak(all)
  const pained = [...new Set(p.list.flatMap((s) => s.exercises.filter((e) => e.painFlag).map((e) => e.exerciseId)))]
  if (pained.length) hints.push({ kind: 'safety', text: `No subir en ${listText(pained.slice(0, 2).map((id) => getExercise(id)?.name ?? id))}`, why: 'Marcaste una molestia esta semana. Si sigue, consúltalo con un profesional.', to: `ejercicios/${pained[0]}?vista=historial` })
  else if (tough) hints.push({ kind: 'safety', text: 'Una semana más tranquila', why: 'Tus últimos entrenamientos fueron muy duros o con molestias.' })

  const cr = i.cardio === undefined ? (i.version && i.routineId ? reviewCardio({ version: i.version, routineId: i.routineId, sessions, profile: i.profile, today }) : null) : i.cardio
  if (cr && i.version && reviewDue(cr, i.state ?? {}, i.version.id, today)) {
    const it = cr.items.find((x) => x.way === 'down') ?? cr.items.find((x) => x.after || x.action === 'reorganize')
    if (it) hints.push({ kind: 'cardio', text: `Cardio: ${ACTION_LABEL[it.action].toLowerCase()}`, why: it.why, to: 'rutinas/revision' })
  }
  // Ejercicios con peso de esta semana: los que ya piden subir y los que llevan tres veces igual.
  const up: string[] = [], same: string[] = [], good: string[] = []
  const ids = [...new Set(p.list.flatMap((s) => s.exercises.filter((e) => e.prescription && !e.painFlag && !isCardio(e.exerciseId) && e.sets.some((x) => x.completed && x.kind === 'work')).map((e) => e.exerciseId)))]
  for (const id of ids) {
    const h = historyFor(id, all), last = h[0]
    const rx = last?.ex.prescription
    if (!last || !rx || last.date < p.period.from || ['power', 'mobility'].includes(getExercise(id)?.pattern ?? '')) continue
    const time = isTimePrescription(rx, getExercise(id)), ctx = contextKey(last.ex, last.session.exercises)
    if (isStalled(h, rx, last.ex.loadTypeSnapshot, time, ctx)) { same.push(id); continue }
    const done = conventionalWork(last.ex.sets).filter((x) => x.completed)
    if (!time && done.length >= rx.sets && done.every((x) => (x.reps ?? 0) >= rx.repMax) && (marginOf(done, rx).min ?? -1) >= rx.rirMin) { up.push(id); continue }
    const [now, before] = comparableExposures(h, rx, time, ctx, 2)
    if (now && before && now === last && compareTimes(now, before, rx, time).way === 'up') good.push(id)
  }
  const n = (id: string) => getExercise(id)?.name ?? id
  if (!tough && up.length) hints.push({ kind: 'load', text: `Probar algo más de peso en ${listText(up.slice(0, 2).map((id) => n(id).charAt(0).toLowerCase() + n(id).slice(1)))}`, why: 'Hiciste todas las series arriba del rango y con margen. El peso exacto te lo propone al entrenar.', to: `ejercicios/${up[0]}?vista=historial` })
  if (same.length) hints.push({ kind: 'check', text: `Revisar ${listText(same.slice(0, 2).map((id) => n(id).charAt(0).toLowerCase() + n(id).slice(1)))}`, why: 'Llevas tres veces igual. Puede ser normal: mira descanso, máquina y recorrido antes de cambiar nada.', to: `ejercicios/${same[0]}?vista=historial` })
  if (p.partial >= 2) hints.push({ kind: 'finish', text: 'Mirar si las sesiones son demasiado largas', why: `${p.partial} se quedaron a medias esta semana.`, to: i.routineId ? `rutinas/${i.routineId}` : undefined })
  if (good.length && hints.length < 3) hints.push({ kind: 'keep', text: `Seguir igual en ${listText(good.slice(0, 2).map((id) => n(id).charAt(0).toLowerCase() + n(id).slice(1)))}`, why: 'Va a más con lo que haces ahora.' })
  return { monday, facts, hints: hints.slice(0, 3), note: hints.length ? null : 'Con lo apuntado esta semana no hay nada claro que cambiar. Sigue igual.' }
}

/** La última semana entera, si tuvo entrenamientos y no se ha quitado ya. Solo se enseña de lunes a miércoles. */
export function weekToReview(sessions: Session[], today: string, seen: string | null | undefined, weekday: number): string | null {
  const monday = addDays(weekStart(today), -7)
  return weekday > 2 || seen === monday || !sessions.some((s) => !s.isDemo && (s.status === 'completed' || s.status === 'partial') && s.date >= monday && s.date < addDays(monday, 7)) ? null : monday
}
