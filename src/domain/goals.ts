import { countText } from './util'
import { getExercise } from './catalog'
import { loadLabel, loadOfSet } from './repRecords'
import { completedWorkSets } from './records'
import { distanceText, paceText, paceUnit } from './cardio'
import { bodyweightAt, relativeOf } from './performance'
import type { BodyWeightEntry, LoadType, PersonalGoal, Session, SetEntry } from './types'
import { addDays, formatClock, formatDateShort, formatNumber, monthName, timeLabel, weekStart } from './util'

/** 1.17: lo que da una serie en los objetivos nuevos y si lo cumple. null = no se puede comparar (falta el dato y no se inventa). */
type NewKind = 'distance' | 'race' | 'relative' | 'jump'
const NEW = new Set<PersonalGoal['kind']>(['distance', 'race', 'relative', 'jump'])
function scoreOf(g: Pick<PersonalGoal, 'kind' | 'exerciseId' | 'reps' | 'meters' | 'sec' | 'ratio' | 'cm'>, set: SetEntry, bw: () => number | null): { score: number; value: string; ok: boolean } | null {
  const id = g.exerciseId ?? ''
  const m = set.distanceM ?? 0
  const sec = set.durationSec ?? 0
  switch (g.kind as NewKind) {
    case 'distance': return m > 0 ? { score: m, value: distanceText(m), ok: m >= (g.meters ?? Infinity) } : null
    // Vale una salida de esa distancia o más hecha entera por debajo del tiempo. El ritmo medio de otra más larga no lo demuestra.
    case 'race': return m >= (g.meters ?? Infinity) && sec > 0 ? { score: -sec, value: `${distanceText(m)} en ${formatClock(sec)}${m > (g.meters ?? 0) * 1.02 ? '' : ` (${paceText(sec, m, paceUnit(id))})`}`, ok: sec <= (g.sec ?? 0) } : null
    case 'relative': {
      if ((set.reps ?? 0) < (g.reps ?? 1)) return null
      const r = relativeOf(id, set, bw())
      return r === null ? null : { score: r, value: `${formatNumber(Math.round(r * 100) / 100)} × tu peso`, ok: r >= (g.ratio ?? Infinity) - 0.001 }
    }
    case 'jump': {
      const cm = set.power?.heightCm ?? (set.power?.distanceM ? Math.round(set.power.distanceM * 100) : null)
      return cm ? { score: cm, value: `${formatNumber(cm)} cm`, ok: cm >= (g.cm ?? Infinity) } : null
    }
    default: return null
  }
}

const finished = (s: Session) => (s.status === 'completed' || s.status === 'partial') && !s.isDemo

/** Semana o mes natural en que se puso un objetivo de entrenamientos. */
export function goalPeriod(g: Pick<PersonalGoal, 'from' | 'period'>): { start: string; end: string } {
  if (g.period === 'week') { const start = weekStart(g.from); return { start, end: addDays(start, 6) } }
  const [y, m] = g.from.split('-').map(Number)
  return { start: `${g.from.slice(0, 7)}-01`, end: `${g.from.slice(0, 7)}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}` }
}

export interface GoalView {
  title: string
  /** Mejor dato comparable. null = todavía no hay nada con lo que medirlo. */
  now: string | null
  nowDate: string | null
  /** Sesión que lo cumplió, contando solo desde que se puso. */
  met: { date: string; sessionId: string | null } | null
  /** De 0 a 1, solo cuando es una cuenta (entrenamientos). En los kilos no se dibuja una barra que parezca una predicción. */
  ratio: number | null
  /** El periodo o la fecha ya pasó sin cumplirse. */
  over: boolean
}

const ltOf = (g: PersonalGoal): LoadType | null => (g.exerciseId ? getExercise(g.exerciseId)?.loadType ?? null : null)

export function goalTitle(g: PersonalGoal): string {
  if (g.kind === 'sessions') return `${g.count ?? 0} ${g.count === 1 ? 'entrenamiento' : 'entrenamientos'} ${g.period === 'week' ? `la semana del ${formatDateShort(goalPeriod(g).start)}` : `en ${monthName(g.from)}`}`
  const name = g.exerciseId ? getExercise(g.exerciseId)?.name ?? 'Ejercicio' : 'Ejercicio'
  const lt = ltOf(g)
  if (g.kind === 'distance') return `${name} · ${distanceText(g.meters ?? 0)}`
  if (g.kind === 'race') return `${name} · ${distanceText(g.meters ?? 0)} en ${formatClock(g.sec ?? 0)}`
  if (g.kind === 'relative') return `${name} · ${formatNumber(g.ratio)} × tu peso${(g.reps ?? 1) > 1 ? `, ${g.reps} veces` : ''}`
  if (g.kind === 'jump') return `${name} · ${formatNumber(g.cm)} cm`
  if (g.kind === 'time') return `${name} · ${timeLabel(g.sec ?? 0)}`
  if (g.kind === 'reps' && !g.kg) return `${name} · ${countText(g.reps ?? 0, 'repetición', 'repeticiones')}`
  return `${name} · ${loadLabel(g.kg ?? 0, lt ?? 'barbell_total')} × ${g.reps}`
}

/** Mejor dato real del mismo material: con carga, la mejor con AL MENOS esas repeticiones (80 × 3 no vale para 80 × 5). */
export function goalBest(g: Pick<PersonalGoal, 'kind' | 'exerciseId' | 'reps' | 'kg' | 'context'> & Partial<Pick<PersonalGoal, 'meters' | 'sec' | 'ratio' | 'cm'>>, sessions: Session[], weights: BodyWeightEntry[] = []): { value: string; date: string; sessionId: string } | null {
  const ex = g.exerciseId ? getExercise(g.exerciseId) : undefined
  if (!ex) return null
  let best: { score: number; value: string; date: string; sessionId: string } | null = null
  for (const { set, date, sessionId } of completedWorkSets(sessions.filter(finished), ex.id, g.context)) {
    let score: number | null = null
    let value = ''
    if (NEW.has(g.kind)) { const x = scoreOf(g, set, () => bodyweightAt(weights, date)); if (!x) continue; score = x.score; value = x.value } else
    if (g.kind === 'time') { score = set.durationSec; value = timeLabel(set.durationSec) } else if (g.kind === 'reps') {
      const kg = loadOfSet(set, ex.loadType) ?? 0
      if ((set.assistKg ?? 0) > 0 || kg < (g.kg ?? 0)) continue
      score = set.reps
      value = countText(set.reps ?? 0, 'repetición', 'repeticiones')
    } else {
      const kg = loadOfSet(set, ex.loadType)
      if (kg === null || (set.reps ?? 0) < (g.reps ?? 1)) continue
      score = ex.loadType === 'assisted' ? -kg : kg
      value = `${loadLabel(kg, ex.loadType)} × ${set.reps}`
    }
    if (score !== null && (!best || score > best.score)) best = { score, value, date, sessionId }
  }
  return best ? { value: best.value, date: best.date, sessionId: best.sessionId } : null
}

/** ¿Cumple esta serie el objetivo? */
function meets(g: PersonalGoal, sessions: Session[], weights: BodyWeightEntry[]): { date: string; sessionId: string } | null {
  const ex = g.exerciseId ? getExercise(g.exerciseId) : undefined
  if (!ex) return null
  for (const { set, date, sessionId } of completedWorkSets(sessions.filter(finished), ex.id, g.context)) {
    if (date < g.from) continue
    if (NEW.has(g.kind)) { if (scoreOf(g, set, () => bodyweightAt(weights, date))?.ok) return { date, sessionId }; continue }
    if (g.kind === 'time') { if ((set.durationSec ?? 0) >= (g.sec ?? Infinity)) return { date, sessionId }; continue }
    if ((set.reps ?? 0) < (g.reps ?? Infinity)) continue
    const kg = loadOfSet(set, ex.loadType)
    if (g.kind === 'reps') { if (!((set.assistKg ?? 0) > 0) && (kg ?? 0) >= (g.kg ?? 0)) return { date, sessionId }; continue }
    if (kg !== null && (ex.loadType === 'assisted' ? kg <= (g.kg ?? -1) : kg >= (g.kg ?? Infinity))) return { date, sessionId }
  }
  return null
}

export function goalView(g: PersonalGoal, sessions: Session[], today: string, weights: BodyWeightEntry[] = []): GoalView {
  if (g.kind === 'sessions') {
    const { start, end } = goalPeriod(g)
    const list = sessions.filter((s) => finished(s) && s.date >= start && s.date <= end).sort((a, b) => a.startedAt - b.startedAt)
    const count = g.count ?? 1
    const hit = list[count - 1]
    return { title: goalTitle(g), now: `${list.length} de ${count}`, nowDate: list.at(-1)?.date ?? null, met: hit ? { date: hit.date, sessionId: hit.id } : null, ratio: Math.min(1, list.length / count), over: !hit && end < today }
  }
  const best = goalBest(g, sessions, weights)
  const met = meets(g, sessions, weights)
  return { title: goalTitle(g), now: best?.value ?? null, nowDate: best?.date ?? null, met, ratio: null, over: !met && !!g.due && g.due < today }
}

/**
 * Pone al día los objetivos con el historial: marca los cumplidos y, si una corrección quita la serie que lo cumplió, lo
 * reabre. Lo que la persona marcó a mano (sin sesión) no se toca. Devuelve solo los que cambian.
 */
export function refreshGoals(goals: PersonalGoal[], sessions: Session[], today: string, now = Date.now(), weights: BodyWeightEntry[] = []): PersonalGoal[] {
  const out: PersonalGoal[] = []
  for (const g of goals) {
    if (g.status !== 'active' && !(g.status === 'done' && g.doneSessionId)) continue
    const { met } = goalView(g, sessions, today, weights)
    if (g.status === 'active' && met) out.push({ ...g, status: 'done', doneAt: met.date, doneSessionId: met.sessionId, updatedAt: now })
    else if (g.status === 'done' && !met) out.push({ ...g, status: 'active', doneAt: null, doneSessionId: null, updatedAt: now })
    else if (g.status === 'done' && met && met.sessionId !== g.doneSessionId) out.push({ ...g, doneAt: met.date, doneSessionId: met.sessionId, updatedAt: now })
  }
  return out
}

export const goalState = (g: PersonalGoal, v: GoalView): string =>
  g.status === 'done' ? `Conseguido${g.doneAt ? ` el ${formatDateShort(g.doneAt)}` : ''}`
    : g.status === 'paused' ? 'En pausa'
      : g.status === 'archived' ? 'Archivado'
        : v.over ? 'El plazo ha pasado' : g.due ? `Hasta el ${formatDateShort(g.due)}` : 'En marcha'
