import { dayDuration } from './engine/analysis'
import { DURATION } from './engine/params'
import { getExercise } from './catalog'
import { median, plannedMinutes, realMinutes, timedSets, workSets } from './pace'
import { blockExecSec, conventionalWork, isBlock } from './techniques'
import type { RoutineDay, Session, SessionExercise, SetMethod } from './types'

/** Tiempo que queda y hora de salida (M05). Solo cuenta lo pendiente; el ritmo propio sale de sesiones comparables. */

export interface OwnPace { minutes: number; planned: number; n: number }
/** Mediana de los minutos útiles de hasta las seis últimas veces parecidas (mismo día de la rutina, series ±20 %). Mínimo, tres. */
export function ownPace(sessions: Session[], ref: Pick<Session, 'id' | 'routineId' | 'dayId'>, sets: number): OwnPace | null {
  if (!ref.routineId || !ref.dayId || sets <= 0) return null
  const ok = sessions
    .filter((s) => s.id !== ref.id && s.routineId === ref.routineId && s.dayId === ref.dayId && Math.abs(workSets(s) - sets) <= sets * 0.2)
    .sort((a, b) => b.startedAt - a.startedAt)
    .map((s) => ({ real: realMinutes(s), planned: plannedMinutes(s) }))
    .filter((x): x is { real: number; planned: number } => x.real !== null && x.planned !== null)
    .slice(0, 6)
  return ok.length < 3 ? null : { minutes: median(ok.map((x) => x.real)), planned: median(ok.map((x) => x.planned)), n: ok.length }
}

/** Series y aproximaciones por hacer de un ejercicio, para el modelo de duración. */
function pendingOf(e: SessionExercise): { sets: number; warm: number; blocks: SessionExercise['sets'] } {
  const work = e.sets.filter((x) => x.kind === 'work' && !x.completed)
  const started = e.sets.some((x) => x.kind === 'work' && x.completed)
  return {
    sets: timedSets({ sets: conventionalWork(work) }),
    // Un calentamiento que se saltó no vuelve a pedirse: tampoco suma tiempo.
    warm: started ? 0 : e.sets.filter((x) => x.kind === 'warmup' && !x.completed).length,
    blocks: work.filter(isBlock),
  }
}

/** Minutos de trabajo pendiente según el modelo de la app, sin contar el descanso que ya corre. */
export function pendingMinutes(s: Pick<Session, 'exercises'>): number {
  let extra = 0
  const exercises = s.exercises.flatMap((e) => {
    const p = pendingOf(e)
    const rest = e.prescription?.restSec ?? 90
    for (const b of p.blocks) extra += (blockExecSec(b.method as SetMethod, Math.max(0, (b.block?.plannedSegments ?? 2) - 1 - (b.block?.segments.length ?? 0)), DURATION.secPerRep, getExercise(e.exerciseId)?.unilateral ? 2 : 1) + (p.sets ? rest : 0)) / 60
    if (!p.sets && !p.blocks.length) return []
    const rx = e.prescription ?? { sets: p.sets, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 90, warmupSets: 0 }
    return [{ uid: e.uid, exerciseId: e.exerciseId, superset: e.superset, prescription: { ...rx, setGroups: undefined, sets: p.sets, warmupSets: p.warm } }]
  })
  if (!exercises.length) return 0
  const d = dayDuration({ id: 'x', name: '', focus: 'custom', exercises } as RoutineDay)
  const started = s.exercises.some((e) => e.sets.some((x) => x.completed))
  const b = d.breakdown
  return (started ? 0 : b.generalWarmupMin) + b.warmupSetsMin + b.workMin + b.restMin + b.transitionsMin + extra
}

export interface TimeLeft { low: number; high: number; minutes: number; /** Hora aproximada de salida; null en pausa. */ end: number | null; basis: 'own' | 'model'; n: number }
export function timeLeft(s: Session, now: number, pace: OwnPace | null): TimeLeft | null {
  if (s.backdated) return null
  const at = s.pausedAt ?? now
  const work = pendingMinutes(s)
  if (work <= 0) return null
  const factor = pace && pace.planned > 0 ? Math.min(2, Math.max(0.5, pace.minutes / pace.planned)) : 1
  // El descanso en marcha se cuenta una sola vez, con lo que le quede ahora.
  const rest = s.rest ? Math.max(0, (s.rest.startedAt + s.rest.durationSec * 1000 - at) / 60000) : 0
  const minutes = work * factor + rest
  const margin = Math.max(1, minutes * (pace ? 0.1 : 0.15))
  return { low: Math.max(1, Math.round(minutes - margin)), high: Math.max(2, Math.round(minutes + margin)), minutes, end: s.pausedAt ? null : now + minutes * 60000, basis: pace ? 'own' : 'model', n: pace?.n ?? 0 }
}
/** «19:40», redondeada a cinco minutos: no se finge más precisión. */
export function endClock(end: number): string {
  const d = new Date(Math.round(end / 300000) * 300000)
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}
