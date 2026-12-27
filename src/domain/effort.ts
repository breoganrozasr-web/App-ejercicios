import { pauseRun, resumeRun } from './cardio'
import type { EffortTimer, Session } from './types'

/** Cronómetro por ejercicio (M07). Solo marcas de tiempo: no hay contador que se pare al bloquear el móvil. */

export function startEffort(exUid: string, setId: string, targetSec: number | null, prepSec: number, now: number): EffortTimer {
  return { exUid, setId, targetSec: targetSec && targetSec > 0 ? targetSec : null, prepSec, runningSince: now, elapsedMs: 0 }
}
const total = (t: EffortTimer, now: number): number => t.elapsedMs + (t.runningSince === null ? 0 : Math.max(0, now - t.runningSince))
/** Segundos de esfuerzo hechos: la preparación y las pausas no cuentan. */
export const effortSec = (t: EffortTimer, now: number): number => Math.max(0, Math.floor((total(t, now) - t.prepSec * 1000) / 1000))
/** Segundos de preparación que quedan. */
export const prepLeft = (t: EffortTimer, now: number): number => Math.max(0, Math.ceil((t.prepSec * 1000 - total(t, now)) / 1000))
export const effortDone = (t: EffortTimer, now: number): boolean => t.targetSec !== null && effortSec(t, now) >= t.targetSec

export function pauseEffort(t: EffortTimer, now: number, bySession = false): EffortTimer {
  if (t.runningSince === null) return t
  return { ...t, elapsedMs: total(t, now), runningSince: null, ...(bySession ? { pausedBySession: true } : {}) }
}
export function resumeEffort(t: EffortTimer, now: number): EffortTimer {
  if (t.runningSince !== null) return t
  const { pausedBySession: _p, ...rest } = t
  void _p
  return { ...rest, runningSince: now }
}

/** Pasa el tiempo hecho a la casilla, como borrador: no marca la serie ni empieza el descanso. */
export function takeEffort(s: Session, now: number): Session {
  const t = s.effort
  if (!t) return s
  // En una cuenta atrás no se apunta más de lo previsto: si se vuelve tarde al móvil, el resto no fue esfuerzo.
  const sec = t.targetSec ? Math.min(t.targetSec, effortSec(t, now)) : effortSec(t, now)
  return {
    ...s,
    effort: null,
    exercises: s.exercises.map((e) => (e.uid === t.exUid ? { ...e, sets: e.sets.map((x) => (x.id === t.setId && !x.completed && sec > 0 ? { ...x, durationSec: sec } : x)) } : e)),
  }
}

/** Pausar o seguir el entrenamiento entero arrastra el esfuerzo en marcha, pero no el que la persona ya había parado. */
export function toggleSessionPause(s: Session, now: number): Session {
  if (s.pausedAt) {
    const effort = s.effort?.pausedBySession ? resumeEffort(s.effort, now) : s.effort
    const { pausedBySession: held, ...run } = s.intervalRun ?? { pausedBySession: false }
    return { ...s, pausedTotalMs: s.pausedTotalMs + (now - s.pausedAt), pausedAt: null, ...(s.effort ? { effort } : {}), ...(s.intervalRun && held ? { intervalRun: resumeRun(run as NonNullable<Session['intervalRun']>, now) } : {}) }
  }
  return { ...s, pausedAt: now, ...(s.effort?.runningSince ? { effort: pauseEffort(s.effort, now, true) } : {}), ...(s.intervalRun && !s.intervalRun.pausedAt ? { intervalRun: { ...pauseRun(s.intervalRun, now), pausedBySession: true } } : {}) }
}
