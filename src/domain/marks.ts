import { setRecord, type SetRecord } from './records'
import { conventionalWork } from './techniques'
import type { LoadType, Session, SetEntry } from './types'
import { formatNumber } from './util'

export interface Mark { sessionId: string; date: string; exerciseId: string; name: string; context: string | null; rec: SetRecord; /** La serie que la hizo. */ setId?: string }

/** Una serie que otra iguala o mejora en todo ya no puede cambiar ningún récord: guardarlas todas haría lenta una vida entera de historial. */
function dominated(a: SetEntry, b: SetEntry, lt: LoadType): boolean {
  if (lt === 'time') return (a.durationSec ?? 0) <= (b.durationSec ?? 0)
  const [ra, rb] = [a.reps ?? 0, b.reps ?? 0]
  if (lt === 'assisted') { const [x, y] = [a.assistKg ?? a.weightKg, b.assistKg ?? b.weightKg]; return x === null ? true : y !== null && ra <= rb && x >= y }
  if (lt === 'bodyweight' || lt === 'band') return (a.assistKg ?? 0) > 0 ? true : !((b.assistKg ?? 0) > 0) && ra <= rb && (a.addedKg ?? 0) <= (b.addedKg ?? 0)
  return a.weightKg === null ? true : b.weightKg !== null && ra <= rb && a.weightKg <= b.weightKg
}

const cache = new WeakMap<Session[], Mark[]>()
/**
 * Todas las marcas de un historial en una pasada, con el mismo criterio que «Récords de hoy»: una por ejercicio, material y
 * sesión, frente a lo hecho antes. Los ejemplos no cuentan. Se guarda por lista: la misma lista no se recalcula.
 */
export function allMarks(sessions: Session[]): Mark[] {
  const hit = cache.get(sessions)
  if (hit) return hit
  const best = new Map<string, { any: boolean; sets: SetEntry[] }>()
  const out: Mark[] = []
  const list = sessions.filter((s) => (s.status === 'completed' || s.status === 'partial') && !s.isDemo).sort((a, b) => a.startedAt - b.startedAt)
  for (const s of list) {
    const today = new Map<string, { name: string; exerciseId: string; context: string | null; lt: LoadType; sets: SetEntry[] }>()
    for (const e of s.exercises) {
      const done = conventionalWork(e.sets).filter((x) => x.completed)
      if (!done.length) continue
      const context = e.equipmentContext ?? null
      const key = `${e.exerciseId}|${context ?? ''}`
      const g = today.get(key)
      if (g) g.sets.push(...done)
      else today.set(key, { name: e.nameSnapshot, exerciseId: e.exerciseId, context, lt: e.loadTypeSnapshot, sets: [...done] })
    }
    for (const [key, g] of today) {
      const prior = best.get(key)
      let rec: SetRecord | null = null
      let setId: string | undefined
      if (prior) for (const x of g.sets) { const r = setRecord(x, g.lt, prior.sets, formatNumber); if (r && (!rec || r.gain > rec.gain)) { rec = r; setId = x.id } }
      if (rec) out.push({ sessionId: s.id, date: s.date, exerciseId: g.exerciseId, name: g.name, context: g.context, rec, setId })
      let front = prior?.sets ?? []
      for (const x of g.sets) if (!front.some((y) => dominated(x, y, g.lt))) front = [...front.filter((y) => !dominated(y, x, g.lt)), x]
      // Aunque nada tenga cifra, consta que ya se había hecho.
      best.set(key, { any: true, sets: front.length ? front : g.sets.slice(0, 1) })
    }
  }
  cache.set(sessions, out)
  return out
}

/** Marcas de un periodo sin repetir: de cada ejercicio y material, la última. */
export function marksIn(sessions: Session[], from: string, to: string): Mark[] {
  const last = new Map<string, Mark>()
  for (const m of allMarks(sessions)) if (m.date >= from && m.date <= to) last.set(`${m.exerciseId}|${m.context ?? ''}`, m)
  return [...last.values()].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.rec.gain - a.rec.gain))
}
