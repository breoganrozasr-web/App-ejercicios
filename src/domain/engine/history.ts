import type { Region, Session } from '../types'
import { weeklyRegionSets } from '../records'
import { addDays, weekStart } from '../util'
import type { TrainingHistory } from './generator'

/**
 * Las series que vienes haciendo de verdad (1.22), para que alguien avanzado parta de ellas y no de una cifra igual para todos. Solo
 * mira las cuatro últimas semanas enteras con entrenamientos: la de ahora está a medias y no vale. Toma la mediana, que aguanta una
 * semana rara. Sin al menos tres semanas no hay historial y se parte de la base de siempre.
 */
export function usualWeek(sessions: Session[], today: string): TrainingHistory {
  const real = sessions.filter((s) => !s.isDemo && (s.status === 'completed' || s.status === 'partial'))
  const last = addDays(weekStart(today), -1)
  const weeks = weeklyRegionSets(real, 4, last).filter((w) => Object.keys(w.direct).length > 0)
  const sets: Partial<Record<Region, number>> = {}
  for (const r of new Set(weeks.flatMap((w) => Object.keys(w.direct))) as Set<Region>) {
    const l = weeks.map((w) => w.direct[r] ?? 0).sort((a, b) => a - b), m = l.length >> 1
    sets[r] = l.length % 2 ? l[m] : (l[m - 1] + l[m]) / 2
  }
  // Cansancio: solo con respuestas apuntadas, y si son la mayoría.
  const told = real.filter((s) => s.date >= addDays(today, -28) && s.date <= today).sort((a, b) => b.startedAt - a.startedAt).slice(0, 6).filter((s) => s.tolerance?.difficulty || s.readiness)
  const hard = told.filter((s) => s.tolerance?.difficulty === 'very_hard' || (s.readiness?.fatigue ?? 0) >= 4 || (s.readiness?.energy ?? 5) <= 2)
  return { weeks: weeks.length, sets, tired: told.length >= 3 && hard.length > told.length / 2 }
}
