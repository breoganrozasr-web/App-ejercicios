import { cardioDone, isRun } from './cardio'
import { allMarks } from './marks'
import type { Session } from './types'
import { addDays, weekStart } from './util'

/**
 * Hitos personales (1.20): cosas que ya has hecho, con su fecha. No hay rachas que se pierdan ni avisos por descansar. Salen del
 * historial cada vez, así que corregir una sesión los corrige; no se guarda nada. Se pueden ocultar.
 */
export type MilestoneId = 'first' | 'month' | 'fifty' | 'hundred' | 'pullup' | 'five_k' | 'record'
export interface Milestone { id: MilestoneId; name: string; what: string; date: string | null; sessionId: string | null; /** «32 de 50», solo en las cuentas. */ progress: string | null }

const PULLUPS = new Set(['dominadas', 'dominadas_supinas', 'dominadas_neutras', 'dominadas_explosivas'])

export function milestones(sessions: Session[], today: string): Milestone[] {
  const list = sessions.filter((s) => !s.isDemo && (s.status === 'completed' || s.status === 'partial') && s.exercises.some((e) => e.sets.some((x) => x.completed)) && s.date <= today).sort((a, b) => a.startedAt - b.startedAt)
  const nth = (n: number) => list[n - 1] ?? null
  // Un mes de constancia: cuatro semanas naturales seguidas con dos días o más, o las que pida un plan de un solo día (mínimo una, en ocho).
  const per = new Map<string, Session[]>()
  for (const s of list) { const w = weekStart(s.date); per.set(w, [...(per.get(w) ?? []), s]) }
  const weeks = [...per.keys()].sort()
  const run = (need: number, days: number): Session | null => { for (const w of weeks) { const set = Array.from({ length: need }, (_, i) => per.get(addDays(w, 7 * i))); if (set.every((x) => x && new Set(x.map((s) => s.date)).size >= days)) { const l = set[need - 1]!; return l[Math.min(l.length - 1, days - 1)] } } return null }
  const month = [run(4, 2), run(8, 1)].filter((s): s is Session => !!s).sort((a, b) => a.startedAt - b.startedAt)[0] ?? null
  const pull = list.find((s) => s.exercises.some((e) => PULLUPS.has(e.exerciseId) && e.sets.some((x) => x.kind === 'work' && x.completed && (x.reps ?? 0) >= 1 && !((x.assistKg ?? 0) > 0)))) ?? null
  const five = cardioDone(list).find((x) => isRun(x.exerciseId) && (x.meters ?? 0) >= 5000) ?? null
  const mark = allMarks(sessions)[0] ?? null
  const m = (id: MilestoneId, name: string, what: string, s: { date: string; id: string } | null, progress: string | null = null): Milestone => ({ id, name, what, date: s?.date ?? null, sessionId: s?.id ?? null, progress: s ? null : progress })
  return [
    m('first', 'Primer entrenamiento', 'El que lo empezó todo', nth(1)),
    m('record', 'Primer récord personal', 'Una serie mejor que cualquiera anterior del mismo ejercicio', mark ? { date: mark.date, id: mark.sessionId } : null),
    m('month', 'Primer mes de constancia', 'Cuatro semanas seguidas con dos días o más, u ocho con uno', month),
    m('pullup', 'Primera dominada', 'Una, sin ayuda', pull),
    m('five_k', 'Primeros 5 km', 'Corriendo o alternando con andar, en una salida', five ? { date: five.date, id: five.sessionId } : null),
    m('fifty', '50 entrenamientos', 'Sin prisa y sin fecha', nth(50), list.length ? `${list.length} de 50` : null),
    m('hundred', '100 entrenamientos', 'Sin prisa y sin fecha', nth(100), list.length >= 50 ? `${list.length} de 100` : null),
  ]
}
/** Los conseguidos en esta sesión, para decirlo en su resumen con una línea. */
export const milestonesOf = (list: Milestone[], sessionId: string): Milestone[] => list.filter((x) => x.sessionId === sessionId)
