import { viewRun } from './cardio'
import { sessionMinutes } from './energy'
import { isBlock } from './techniques'
import type { Session } from './types'
import { toLocalDate } from './util'

/**
 * Sesiones que se quedan abiertas (1.16). Son reglas prácticas del producto, no recomendaciones de entrenamiento: sirven para
 * PREGUNTAR. Nada de aquí cierra una sesión, borra series ni pone una hora que no conste.
 */
export const STALE = {
  /** Sin tocar nada de la sesión. */
  idleMin: 90,
  /** Sesión abierta en total, sin contar lo que estuvo en pausa. */
  totalMin: 240,
  /** Si además ha cambiado el día, basta con un rato. */
  dayIdleMin: 45,
  /** Desde aquí, una sesión ya guardada se señala por si se quedó abierta. */
  tailMin: 90,
} as const

const MIN = 60000
export interface LastSet { at: number; exUid: string; name: string; label: string }

/** La última serie (o tramo de un bloque) que se registró, con su hora real. */
export function lastSet(s: Pick<Session, 'exercises'>): LastSet | null {
  let best: LastSet | null = null
  for (const e of s.exercises) {
    let n = 0
    let w = 0
    for (const x of e.sets) {
      if (x.kind === 'warmup') w++
      else n++
      const at = Math.max(x.completed ? x.completedAt ?? 0 : 0, ...(x.block?.segments ?? []).map((g) => g.completedAt ?? 0))
      if (at > 0 && at >= (best?.at ?? 0)) best = { at, exUid: e.uid, name: e.nameSnapshot, label: x.kind === 'warmup' ? `calentamiento ${w}` : isBlock(x) ? `bloque ${n}` : `serie ${n}` }
    }
  }
  return best
}

/** Con unos intervalos en marcha no hace falta tocar el móvil: cuenta como activo hasta que acaben. */
const runEnd = (s: Session): number => (s.intervalRun ? Math.min(Date.now(), s.intervalRun.pausedAt ?? s.intervalRun.startedAt + s.intervalRun.pausedMs + viewRun(s.intervalRun, s.intervalRun.startedAt).totalSec * 1000) : 0)

/** Último momento en que la persona hizo algo en la sesión. Guardar al cerrar la app no cuenta. */
export const lastActivity = (s: Session): number => Math.max(s.startedAt, s.touchedAt ?? 0, s.pausedAt ?? 0, s.rest?.startedAt ?? 0, lastSet(s)?.at ?? 0, runEnd(s))

const pausedMs = (s: Session, now: number) => s.pausedTotalMs + (s.pausedAt ? Math.max(0, now - s.pausedAt) : 0)
/** Minutos hasta la última serie, sin las pausas anteriores. */
function untilLastSet(s: Session, last: LastSet | null): number | null {
  if (!last || last.at <= s.startedAt) return null
  const m = Math.round((last.at - s.startedAt - Math.min(s.pausedTotalMs, last.at - s.startedAt)) / MIN)
  return Math.max(1, m)
}

export interface StaleReview {
  why: 'idle' | 'long' | 'day'
  startedAt: number
  lastActivity: number
  last: LastSet | null
  totalMin: number
  pausedMin: number
  /** Desde la última actividad. */
  idleMin: number
  /** Duración hasta la última serie: es lo único que consta. null si no hay series. */
  proposedMin: number | null
}

export function staleReview(s: Session, now: number): StaleReview | null {
  if (s.status !== 'active' || s.backdated) return null
  const at = lastActivity(s)
  const idleMin = (now - at) / MIN
  const paused = pausedMs(s, now)
  const active = (now - s.startedAt - paused) / MIN
  const sinceReview = s.reviewedAt ? (now - s.reviewedAt) / MIN : Infinity
  const why = idleMin >= STALE.dayIdleMin && toLocalDate(new Date(at)) !== toLocalDate(new Date(now)) ? 'day'
    : idleMin >= STALE.idleMin ? 'idle'
      : active >= STALE.totalMin && sinceReview >= STALE.totalMin ? 'long' : null
  if (!why) return null
  const last = lastSet(s)
  return { why, startedAt: s.startedAt, lastActivity: at, last, totalMin: Math.round((now - s.startedAt) / MIN), pausedMin: Math.round(paused / MIN), idleMin: Math.round(idleMin), proposedMin: untilLastSet(s, last) }
}

/** «Continuar»: el rato sin actividad pasa a ser pausa (se dice en el botón). Lo anotado no cambia. */
export function keepGoing(s: Session, now: number): Session {
  const r = staleReview(s, now)
  const gap = s.pausedAt ? now - s.pausedAt : r && r.why !== 'long' ? now - lastActivity(s) : 0
  return { ...s, pausedAt: null, pausedTotalMs: s.pausedTotalMs + Math.max(0, gap), rest: r && r.why !== 'long' ? null : s.rest, effort: null, touchedAt: now, reviewedAt: now }
}

/** Fin de la sesión con los minutos que dice la persona (o hasta la última serie). Guarda lo anterior para poder volver. */
export function withDuration(s: Session, minutes: number, how: 'last_set' | 'typed', now: number): Session {
  const span = Math.max(1, Math.round(minutes)) * MIN
  const last = lastSet(s)
  // Hasta la última serie, el final es justo su hora. Con minutos a mano, las pausas que consten se conservan aparte.
  const end = how === 'last_set' && last ? last.at : s.startedAt + span + s.pausedTotalMs
  const paused = how === 'last_set' ? Math.min(s.pausedTotalMs, Math.max(0, end - s.startedAt - MIN)) : s.pausedTotalMs
  return { ...s, endedAt: end, pausedTotalMs: paused, durationFix: { at: now, how, fromMs: s.endedAt === null ? null : s.endedAt - s.startedAt, fromPaused: s.pausedTotalMs } }
}
export function undoDuration(s: Session): Session {
  if (!s.durationFix) return s
  const { durationFix: f, ...rest } = s
  return { ...rest, endedAt: f.fromMs === null ? s.endedAt : s.startedAt + f.fromMs, pausedTotalMs: f.fromPaused }
}

/**
 * ¿Una sesión ya guardada parece haberse quedado abierta? Mucho rato entre la última serie y el final, o más de cuatro horas
 * activas. Mientras no se revise no cuenta para «lo que sueles tardar».
 */
export function oddDuration(s: Session): { minutes: number; proposedMin: number | null } | null {
  if ((s.status !== 'completed' && s.status !== 'partial') || s.backdated || s.isDemo || s.durationFix || !s.endedAt) return null
  const minutes = Math.round(sessionMinutes(s))
  const last = lastSet(s)
  const tail = last ? (s.endedAt - last.at) / MIN : minutes
  if (minutes < STALE.totalMin && !(tail >= STALE.tailMin && minutes >= STALE.tailMin)) return null
  const proposedMin = untilLastSet(s, last)
  return { minutes, proposedMin: proposedMin !== null && proposedMin < minutes ? proposedMin : null }
}

/** Reparto del tiempo de una sesión guardada: total, en pausa y activo. «Entre series» incluye hacer la serie siguiente. */
export function timeParts(s: Session): { total: number; paused: number; active: number; between: number | null } | null {
  if (!s.endedAt || s.backdated) return null
  const total = (s.endedAt - s.startedAt) / MIN
  const paused = s.pausedTotalMs / MIN
  const gaps = s.exercises.flatMap((e) => {
    const t = e.sets.filter((x) => x.kind === 'work' && x.completed && x.completedAt).map((x) => x.completedAt as number).sort((a, b) => a - b)
    return t.slice(1).map((x, i) => (x - t[i]) / 1000)
  }).filter((g) => g >= 20 && g <= 900).sort((a, b) => a - b)
  return { total: Math.round(total), paused: Math.round(paused), active: Math.round(total - paused), between: gaps.length >= 3 ? Math.round(gaps[gaps.length >> 1] / 5) * 5 : null }
}
