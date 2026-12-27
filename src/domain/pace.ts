import { dayDuration } from './engine/analysis'
import { sessionMinutes } from './energy'
import { oddDuration } from './stale'
import { conventionalWork, countSides, isBlock } from './techniques'
import type { RoutineDay, Session, SessionExercise } from './types'

/** Un hueco mayor sin pausa declarada no se toma por descanso: puede ser la app olvidada abierta. */
const MAX_GAP_MIN = 20
const r5 = (n: number) => Math.max(5, Math.round(n / 5) * 5)
export const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }

/** Series de un ejercicio para el tiempo: tres por lado son tres (cada una ya cuenta los dos lados), no seis. */
export const timedSets = (e: Pick<SessionExercise, 'sets'>): number => { const c = countSides(conventionalWork(e.sets)); return c.full + c.extra }

/** Minutos que la app calculaba para lo que llevaba esa sesión. Sale de lo ya guardado en ella: no hay datos nuevos. */
export function plannedMinutes(s: Session): number | null {
  if (s.exercises.some((e) => e.sets.some(isBlock))) return null
  const exercises = s.exercises.filter((e) => e.prescription && conventionalWork(e.sets).length)
    .map((e) => ({ uid: e.uid, exerciseId: e.exerciseId, role: 'secondary' as const, superset: e.superset, prescription: { ...e.prescription!, setGroups: undefined, sets: timedSets(e) } }))
  if (!exercises.length || exercises.length < s.exercises.length) return null
  return dayDuration({ id: 'x', name: '', exercises } as unknown as RoutineDay).minutes
}

/** Minutos reales, solo si se pueden creer: sesión terminada, anotada en el momento, sin huecos largos sin explicar. */
export function realMinutes(s: Session): number | null {
  if (s.status !== 'completed' || s.backdated || s.isDemo || !s.endedAt) return null
  // Una duración escrita a mano no está medida, y una que parece olvidada espera a que se revise.
  if (s.durationFix?.how === 'typed' || oddDuration(s)) return null
  const marks = [s.startedAt, ...s.exercises.flatMap((e) => e.sets).map((x) => x.completedAt ?? 0).filter((t) => t >= s.startedAt && t <= (s.endedAt as number)), s.endedAt].sort((a, b) => a - b)
  const gap = marks.reduce((m, t, i) => (i ? Math.max(m, t - marks[i - 1]) : m), 0)
  if ((gap - s.pausedTotalMs) / 60000 > MAX_GAP_MIN) return null
  const real = sessionMinutes(s)
  const planned = plannedMinutes(s)
  return planned !== null && real < planned * 0.4 ? null : real
}

export const workSets = (s: Pick<Session, 'exercises'>): number => s.exercises.reduce((a, e) => a + timedSets(e), 0)

export interface Pace { minutes: number; planned: number; n: number; differs: boolean }

/** Lo que sueles tardar en un día de la rutina: mediana de tres a cinco veces parecidas (mismo día, series ±20 %). */
export function usualPace(sessions: Session[], routineId: string, dayId: string, sets: number): Pace | null {
  const ok = sessions
    .filter((s) => s.routineId === routineId && s.dayId === dayId && sets > 0 && Math.abs(workSets(s) - sets) <= sets * 0.2)
    .sort((a, b) => b.startedAt - a.startedAt)
    .map((s) => ({ real: realMinutes(s), planned: plannedMinutes(s) }))
    .filter((x): x is { real: number; planned: number } => x.real !== null && x.planned !== null)
    .slice(0, 5)
  if (ok.length < 3) return null
  const real = median(ok.map((x) => x.real))
  const planned = median(ok.map((x) => x.planned))
  return { minutes: r5(real), planned: r5(planned), n: ok.length, differs: Math.abs(real - planned) >= 8 && Math.abs(real - planned) >= planned * 0.15 }
}
