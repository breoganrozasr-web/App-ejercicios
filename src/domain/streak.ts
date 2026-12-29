import type { RoutinePlanInfo, Session } from './types'

/** ¿Consta que las series de esta versión son las que repartió la app? Lo que cambie la persona va apuntado en cada ejercicio. */
export const setsFromSplit = (v: { plan?: Partial<RoutinePlanInfo> | null; version?: number; setsFrom?: 'split' }): boolean => !!v.plan && !v.plan.template && ((v.version ?? 1) === 1 || v.setsFrom === 'split')

/** Dos de las tres últimas sesiones marcadas como muy duras o con molestia limitante (dato declarado, no diagnóstico). */
export function toughStreak(done: Session[]): boolean {
  const last = done.filter((s) => !s.isDemo && (s.status === 'completed' || s.status === 'partial')).sort((a, b) => b.startedAt - a.startedAt).slice(0, 3)
  return last.filter((s) => s.tolerance?.difficulty === 'very_hard' || s.tolerance?.limitingDiscomfort === true).length >= 2
}
