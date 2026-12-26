import { completedWorkSets } from './records'
import { conventionalWork } from './techniques'
import type { LoadType, Session, SetEntry } from './types'
import { formatNumber } from './util'

/** Repeticiones que se enseñan de entrada (M08). Las demás que haya registradas se pueden desplegar. */
export const REP_ROWS = [5, 6, 8, 10, 12]

export interface RepRecord { reps: number; kg: number; date: string; sessionId: string; setId: string }

/** Kilos de una serie en la dirección de su ejercicio. null = no hay una cifra comparable. */
export function loadOfSet(s: SetEntry, lt: LoadType): number | null {
  if (lt === 'time' || lt === 'band') return null
  if (lt === 'assisted') return s.assistKg ?? s.weightKg
  if (lt === 'bodyweight') return (s.assistKg ?? 0) > 0 ? null : s.addedKg ?? 0
  return s.weightKg !== null && s.weightKg > 0 ? s.weightKg : null
}
/** ¿Es mejor `a` que `b`? Con ayuda, menos kilos; en lo demás, más. */
export const betterLoad = (a: number, b: number, lt: LoadType): boolean => (lt === 'assisted' ? a < b : a > b)

/**
 * Mejor carga REAL con cada número EXACTO de repeticiones, con el mismo material. 72,5 × 6 no es una marca de cinco.
 * Fuera calentamientos, bloques, ejemplos y sesiones sin terminar. En tiempo y bandas no hay kilos que ordenar: null.
 */
export function repRecords(sessions: Session[], exerciseId: string, lt: LoadType, context?: string | null): RepRecord[] | null {
  if (lt === 'time' || lt === 'band') return null
  const best = new Map<number, RepRecord>()
  for (const { set, date, sessionId } of completedWorkSets(sessions.filter((s) => !s.isDemo), exerciseId, context)) {
    const kg = loadOfSet(set, lt)
    if (kg === null || set.reps === null || set.reps < 1) continue
    const cur = best.get(set.reps)
    // A igual carga manda la primera vez que se hizo.
    if (!cur || betterLoad(kg, cur.kg, lt)) best.set(set.reps, { reps: set.reps, kg, date, sessionId, setId: set.id })
  }
  return [...best.values()].sort((a, b) => a.reps - b.reps)
}

/** «70 kg», «+10 kg», «20 kg de ayuda», «sin peso». */
export function loadLabel(kg: number, lt: LoadType): string {
  if (lt === 'assisted') return `${formatNumber(kg)} kg de ayuda`
  if (lt === 'bodyweight') return kg > 0 ? `+${formatNumber(kg)} kg` : 'sin peso'
  return `${formatNumber(kg)} kg`
}

/** Con qué material se ha hecho, del más reciente al más antiguo (null = sin máquina apuntada). */
export function materialsOf(sessions: Session[], exerciseId: string): { context: string | null; days: number }[] {
  const by = new Map<string | null, { last: number; days: Set<string> }>()
  for (const s of sessions) {
    if ((s.status !== 'completed' && s.status !== 'partial') || s.isDemo) continue
    for (const e of s.exercises) {
      if (e.exerciseId !== exerciseId || !conventionalWork(e.sets).some((x) => x.completed)) continue
      const k = e.equipmentContext ?? null
      const cur = by.get(k) ?? { last: 0, days: new Set<string>() }
      cur.last = Math.max(cur.last, s.startedAt)
      cur.days.add(s.date)
      by.set(k, cur)
    }
  }
  return [...by.entries()].sort((a, b) => b[1].last - a[1].last).map(([context, v]) => ({ context, days: v.days.size }))
}
