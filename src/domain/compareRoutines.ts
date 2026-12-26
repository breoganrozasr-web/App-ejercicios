import { getExercise } from './catalog'
import { compareTimes, comparableExposures, historyFor } from './engine/progression'
import { isTimePrescription } from './engine/prescription'
import { counted, knownMinutes } from './periods'
import { sessionTotals } from './records'
import { contextKey, conventionalWork } from './techniques'
import type { RoutineVersion, Session } from './types'
import { addDays, daysBetween, formatNumber, round2, timeLabel, weekStart } from './util'

/** Una rutina (o una versión suya) durante unas semanas. */
export interface RoutineSide { routineId: string; versionId?: string | null; from?: string; to?: string }

export interface SideFacts {
  sessions: number
  partial: number
  from: string | null
  to: string | null
  /** Semanas del periodo: el denominador de todas las medias. */
  weeks: number
  activeWeeks: number
  perWeek: number
  /** Días previstos por semana, si todas las sesiones son de versiones con los mismos días. */
  plannedPerWeek: number | null
  minutes: number | null
  minutesFrom: number
  setsPerSession: number | null
}

export const sideSessions = (all: Session[], s: RoutineSide): Session[] =>
  all.filter((x) => counted(x) && x.routineId === s.routineId && (!s.versionId || x.routineVersionId === s.versionId) && (!s.from || x.date >= s.from) && (!s.to || x.date <= s.to)).sort((a, b) => a.startedAt - b.startedAt)

export function sideFacts(all: Session[], side: RoutineSide, versions: RoutineVersion[]): SideFacts {
  const list = sideSessions(all, side)
  // Sin fechas elegidas, de la semana de la primera sesión a la de la última, enteras.
  const from = side.from ?? (list.length ? weekStart(list[0].date) : null)
  const to = side.to ?? (list.length ? addDays(weekStart(list[list.length - 1].date), 6) : null)
  const weeks = from && to ? Math.max(1, round2((daysBetween(from, to) + 1) / 7)) : 0
  const mins = list.map(knownMinutes).filter((m): m is number => m !== null)
  const days = new Set(list.map((s) => versions.find((v) => v.id === s.routineVersionId)?.schedule.length ?? null))
  const planned = days.size === 1 ? [...days][0] : null
  const sets = list.reduce((n, s) => { const t = sessionTotals(s); return n + t.sets + t.oneSide }, 0)
  return {
    sessions: list.length, partial: list.filter((s) => s.status === 'partial').length, from, to, weeks,
    activeWeeks: new Set(list.map((s) => weekStart(s.date))).size,
    perWeek: weeks ? round2(list.length / weeks) : 0,
    plannedPerWeek: planned || null,
    minutes: mins.length ? Math.round(mins.reduce((a, b) => a + b, 0) / mins.length) : null, minutesFrom: mins.length,
    setsPerSession: list.length ? round2(sets / list.length) : null,
  }
}

export interface Evolution { from: string; to: string; days: number; way: 'up' | 'same' | 'down' | 'mixed' }
export interface CommonExercise { exerciseId: string; name: string; a: Evolution | null; b: Evolution | null }

function shortSets(e: Session['exercises'][number]): string {
  const done = conventionalWork(e.sets).filter((x) => x.completed)
  const lt = e.loadTypeSnapshot
  if (lt === 'time') return done.map((x) => timeLabel(x.durationSec)).join(' · ')
  const reps = done.map((x) => x.reps ?? '?').join('/')
  const kg = [...new Set(done.map((x) => (lt === 'assisted' ? x.assistKg : lt === 'bodyweight' ? x.addedKg ?? 0 : x.weightKg)))]
  return lt === 'band' || kg.some((k) => k === null) || (kg.length === 1 && !kg[0]) ? `${reps} rep` : `${kg.map(formatNumber).join('/')} kg · ${reps}`
}
/** Primera y última vez comparables de un ejercicio dentro de unas sesiones. null = menos de dos. */
function evolution(list: Session[], id: string): Evolution | null {
  const h = historyFor(id, list)
  const last = h.find((x) => x.ex.prescription)
  if (!last?.ex.prescription) return null
  const p = last.ex.prescription
  const time = isTimePrescription(p, getExercise(id))
  const same = comparableExposures(h, p, time, contextKey(last.ex, last.session.exercises))
  if (same.length < 2) return null
  const [now, first] = [same[0], same[same.length - 1]]
  return { from: shortSets(first.ex), to: shortSets(now.ex), days: same.length, way: compareTimes(now, first, p, time).way }
}

/** Datos de las dos, los ejercicios comunes y los que solo están en una. Nunca dice cuál es mejor. */
export function compareRoutines(all: Session[], a: RoutineSide, b: RoutineSide, versions: RoutineVersion[]): { a: SideFacts; b: SideFacts; common: CommonExercise[]; onlyA: string[]; onlyB: string[]; few: boolean } {
  const [la, lb] = [sideSessions(all, a), sideSessions(all, b)]
  const names = (l: Session[]) => { const m = new Map<string, string>(); for (const s of l) for (const e of s.exercises) if (e.sets.some((x) => x.kind === 'work' && x.completed)) m.set(e.exerciseId, e.nameSnapshot); return m }
  const [na, nb] = [names(la), names(lb)]
  return {
    a: sideFacts(all, a, versions), b: sideFacts(all, b, versions),
    common: [...na.keys()].filter((id) => nb.has(id)).map((id) => ({ exerciseId: id, name: na.get(id) as string, a: evolution(la, id), b: evolution(lb, id) })),
    onlyA: [...na.entries()].filter(([id]) => !nb.has(id)).map(([, n]) => n),
    onlyB: [...nb.entries()].filter(([id]) => !na.has(id)).map(([, n]) => n),
    few: la.length < 4 || lb.length < 4,
  }
}
