import type { AnatRegion } from './catalog/anatomy'
import { weeklyRegionVolume } from './engine/analysis'
import { PANEL_REGIONS, muscleMapFor } from './engine/contribution'
import { doneByRegion, lastTrainedByRegion } from './records'
import { plannedWeek } from './periods'
import type { Region, RoutineVersion, Session } from './types'
import { addDays, weekStart } from './util'

/**
 * La semana en el cuerpo (1.20): qué se ha trabajado, cuánto falta de lo previsto y qué músculos son prioridad. Son series apuntadas:
 * el color no mide recuperación ni crecimiento. Cada sesión se cuenta con el mapa muscular con el que se guardó.
 */
export const REGION_ANAT: Partial<Record<Region, AnatRegion[]>> = {
  chest: ['chest'], back: ['lats', 'upper_back'], delt_front: ['delt_front'], delt_side: ['delt_side'], delt_rear: ['delt_rear'], delt_unspecified: ['delt_front', 'delt_side', 'delt_rear'],
  biceps: ['biceps'], triceps: ['triceps'], quads: ['quads'], hamstrings: ['hamstrings'], glutes: ['glutes'], calves: ['calves'], core: ['abs', 'obliques'], abductors: ['abductors'],
  traps: ['upper_back'], lower_back: ['lower_back'], forearms: ['forearms'], adductors: ['adductors'],
}
export type WeekState = 'done' | 'plan' | 'prio' | 'none'
export interface BodyWeekRow {
  region: Region
  state: WeekState
  direct: number
  /** Series de otros ejercicios en las que ayuda; cada una cuenta la mitad. */
  help: number
  days: number
  /** null = no se sabe qué tocaba esa semana. */
  planned: number | null
  plannedDays: number | null
  last: string | null
  priority: boolean
  /** Series directas de las cuatro semanas anteriores y esta, de más antigua a más nueva. */
  trail: { monday: string; sets: number }[]
}

export function bodyWeek(i: { sessions: Session[]; versions: RoutineVersion[]; version: RoutineVersion | null; monday: string; today: string; routineId: string | null; priorities: Region[] }): { rows: BodyWeekRow[]; planKnown: boolean } {
  const { sessions, monday, today } = i
  const done = new Map(doneByRegion(sessions, monday).map((d) => [d.region, d]))
  const current = weekStart(today) === monday
  // Esta semana, lo que lleva la rutina de ahora; las pasadas, solo si consta qué versión estaba en marcha.
  const past = current ? null : plannedWeek(sessions, i.versions, monday, { routineId: i.routineId, today })?.version ?? null
  const v = current ? i.version : past
  const comparable = !v || !sessions.some((s) => !s.isDemo && s.date >= monday && s.date <= addDays(monday, 6) && muscleMapFor(s) !== muscleMapFor(v))
  const plan = v && comparable ? new Map(weeklyRegionVolume(v).map((r) => [r.region, r])) : null
  const last = lastTrainedByRegion(sessions.filter((s) => !s.isDemo && s.date <= addDays(monday, 6)), Object.keys(REGION_ANAT).concat('core_iso') as Region[])
  const weeks = [4, 3, 2, 1, 0].map((k) => { const m = addDays(monday, -7 * k); return { monday: m, by: k === 0 ? done : new Map(doneByRegion(sessions, m).map((d) => [d.region, d])) } })
  const regions = new Set<Region>([...PANEL_REGIONS, ...done.keys(), ...(plan?.keys() ?? [])])
  const rows: BodyWeekRow[] = []
  for (const region of regions) {
    const d = done.get(region), p = plan?.get(region)
    const direct = (d?.direct ?? 0) + (d?.oneSide ?? 0) + (d?.blocks ?? 0)
    const planned = plan ? (p?.direct ?? 0) + (p?.blocks ?? 0) : null
    const priority = i.priorities.includes(region)
    const state: WeekState = direct > 0 ? 'done' : (planned ?? 0) > 0 ? 'plan' : priority ? 'prio' : 'none'
    if (region === 'delt_unspecified' && !direct && !planned) continue
    rows.push({ region, state, direct, help: d?.secondary ?? 0, days: d?.days ?? 0, planned, plannedDays: plan ? p?.directDays ?? 0 : null, last: last[region] ?? null, priority, trail: weeks.map((w) => { const x = w.by.get(region); return { monday: w.monday, sets: (x?.direct ?? 0) + (x?.oneSide ?? 0) + (x?.blocks ?? 0) } }) })
  }
  return { rows, planKnown: !!plan }
}
/** Estado de cada zona del dibujo: manda el más avanzado de los grupos que la pintan. */
export function mapOfWeek(rows: BodyWeekRow[]): Partial<Record<AnatRegion, WeekState>> {
  const rank: Record<WeekState, number> = { none: 0, prio: 1, plan: 2, done: 3 }
  const out: Partial<Record<AnatRegion, WeekState>> = {}
  for (const r of rows) for (const a of REGION_ANAT[r.region] ?? []) if (rank[r.state] > rank[out[a] ?? 'none']) out[a] = r.state
  return out
}
