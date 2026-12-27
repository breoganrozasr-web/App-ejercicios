import { weeklyRegionVolume } from './engine/analysis'
import { PANEL_REGIONS, muscleMapFor } from './engine/contribution'
import { marksIn, type Mark } from './marks'
import { realMinutes } from './pace'
import { regionSets, sessionTotals, type WeekRegionSets } from './records'
import { sessionMinutes } from './energy'
import type { Region, RoutineVersion, Session } from './types'
import { addDays, toLocalDate, weekStart } from './util'

export type PeriodKind = 'week' | 'month' | 'year'
export interface Period { kind: PeriodKind; from: string; to: string }

const pad = (n: number) => String(n).padStart(2, '0')
/** Semana de lunes a domingo, mes natural o año natural en que cae una fecha. Todo en fecha local. */
export function periodOf(kind: PeriodKind, date: string): Period {
  if (kind === 'week') { const from = weekStart(date); return { kind, from, to: addDays(from, 6) } }
  const [y, m] = date.split('-').map(Number)
  if (kind === 'year') return { kind, from: `${y}-01-01`, to: `${y}-12-31` }
  return { kind, from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${pad(new Date(y, m, 0).getDate())}` }
}
/** El periodo anterior (−1) o siguiente (+1). */
export function shiftPeriod(p: Period, n: number): Period {
  if (p.kind === 'week') return periodOf('week', addDays(p.from, 7 * n))
  const [y, m] = p.from.split('-').map(Number)
  if (p.kind === 'year') return periodOf('year', `${y + n}-01-01`)
  return periodOf('month', toLocalDate(new Date(y, m - 1 + n, 1)))
}

export const counted = (s: Session): boolean => (s.status === 'completed' || s.status === 'partial') && !s.isDemo

/**
 * Minutos que se pueden creer. Los de una sesión registrada después los escribió la persona. Los de una parcial, si no hay
 * huecos raros, también valen: es lo que estuvo entrenando. null = no se sabe, y se dice.
 */
export function knownMinutes(s: Session): number | null {
  if (s.manualDurationMin) return s.manualDurationMin
  if (s.backdated || s.durationFix) return sessionMinutes(s) || null
  return realMinutes({ ...s, status: 'completed' })
}

export interface PeriodSummary {
  period: Period
  sessions: number
  partial: number
  activeDays: number
  minutes: number
  /** Sesiones cuyo tiempo no se conoce o no cuadra. */
  unknownTime: number
  sets: number
  blocks: number
  marks: Mark[]
  regions: Omit<WeekRegionSets, 'week'>
  list: Session[]
}

export function periodSummary(sessions: Session[], period: Period): PeriodSummary {
  const list = sessions.filter((s) => counted(s) && s.date >= period.from && s.date <= period.to).sort((a, b) => a.startedAt - b.startedAt)
  let [minutes, unknownTime, sets, blocks] = [0, 0, 0, 0]
  for (const s of list) {
    const m = knownMinutes(s)
    if (m === null) unknownTime++
    else minutes += m
    const t = sessionTotals(s)
    sets += t.sets + t.oneSide
    blocks += t.blocks
  }
  return {
    period, list, sets, blocks, unknownTime,
    sessions: list.length,
    partial: list.filter((s) => s.status === 'partial').length,
    activeDays: new Set(list.map((s) => s.date)).size,
    minutes: Math.round(minutes),
    marks: marksIn(sessions, period.from, period.to),
    regions: regionSets(list),
  }
}

/**
 * Lo previsto en UNA semana, solo si se sabe: todas sus sesiones son de la misma rutina y versión, y esa versión estuvo
 * vigente toda la semana. Si se cambió a mitad, si hubo sesiones libres o si no hay ninguna, null: no se reconstruye.
 */
export function plannedWeek(sessions: Session[], versions: RoutineVersion[], monday: string, current: { routineId: string | null; today: string }): { version: RoutineVersion; days: number; direct: Partial<Record<Region, number>> } | null {
  const end = addDays(monday, 6)
  const list = sessions.filter((s) => counted(s) && s.date >= monday && s.date <= end)
  const isNow = current.today >= monday && current.today <= end
  let version: RoutineVersion | undefined
  if (list.length) {
    if (new Set(list.map((s) => s.routineVersionId)).size > 1 || !list[0].routineVersionId) return null
    version = versions.find((v) => v.id === list[0].routineVersionId)
  } else if (isNow && current.routineId) {
    version = versions.filter((v) => v.routineId === current.routineId).sort((a, b) => b.version - a.version)[0]
  }
  if (!version || !version.schedule.length || toLocalDate(version.createdAt) > monday) return null
  const later = versions.filter((v) => v.routineId === (version as RoutineVersion).routineId && v.version > (version as RoutineVersion).version).sort((a, b) => a.version - b.version)[0]
  if (later && toLocalDate(later.createdAt) <= end) return null
  if (isNow && current.routineId !== version.routineId) return null
  // Previsto y hecho solo se comparan si se cuentan con el mismo mapa muscular.
  if (list.some((s) => muscleMapFor(s) !== muscleMapFor(version))) return null
  const direct: Partial<Record<Region, number>> = {}
  for (const r of weeklyRegionVolume(version)) if (r.direct) direct[r.region] = r.direct
  return { version, days: version.schedule.length, direct }
}

/** Filas de músculos con lo hecho, de más a menos. */
export function regionRows(r: Omit<WeekRegionSets, 'week'>): { region: Region; direct: number; secondary: number; blocks: number }[] {
  return PANEL_REGIONS.map((region) => ({ region, direct: r.direct[region] ?? 0, secondary: r.secondary[region] ?? 0, blocks: r.blocks[region]?.blocks ?? 0 })).filter((x) => x.direct || x.secondary || x.blocks).sort((a, b) => b.direct - a.direct || b.secondary - a.secondary)
}

// ───────────────────────── Año (M21) ─────────────────────────

export interface YearSummary extends PeriodSummary {
  year: number
  months: { month: number; sessions: number }[]
  /** Primer día con datos, si el historial empieza a mitad de año. */
  since: string | null
  top: { exerciseId: string; name: string; days: number }[]
  longest: Session | null
  /** Semanas seguidas con algún entrenamiento: la racha más larga dentro del año. */
  streakWeeks: number
}
export function yearsWithData(sessions: Session[]): number[] {
  return [...new Set(sessions.filter(counted).map((s) => Number(s.date.slice(0, 4))))].sort((a, b) => b - a)
}
export function yearSummary(sessions: Session[], year: number): YearSummary {
  const base = periodSummary(sessions, periodOf('year', `${year}-06-01`))
  const days = new Map<string, { name: string; dates: Set<string> }>()
  for (const s of base.list) for (const e of s.exercises) {
    if (!e.sets.some((x) => x.kind === 'work' && x.completed)) continue
    const cur = days.get(e.exerciseId) ?? { name: e.nameSnapshot, dates: new Set<string>() }
    cur.name = e.nameSnapshot
    cur.dates.add(s.date)
    days.set(e.exerciseId, cur)
  }
  const first = sessions.filter(counted).reduce<string | null>((m, s) => (m === null || s.date < m ? s.date : m), null)
  const weeks = [...new Set(base.list.map((s) => weekStart(s.date)))].sort()
  let [streak, run] = [0, 0]
  weeks.forEach((w, i) => { run = i && addDays(weeks[i - 1], 7) === w ? run + 1 : 1; streak = Math.max(streak, run) })
  const timed = base.list.filter((s) => knownMinutes(s) !== null)
  return {
    ...base, year,
    months: Array.from({ length: 12 }, (_, i) => ({ month: i + 1, sessions: base.list.filter((s) => Number(s.date.slice(5, 7)) === i + 1).length })),
    since: first && first.slice(0, 4) === String(year) && first > `${year}-01-07` ? first : null,
    top: [...days.entries()].map(([exerciseId, v]) => ({ exerciseId, name: v.name, days: v.dates.size })).sort((a, b) => b.days - a.days || a.name.localeCompare(b.name, 'es')).slice(0, 5),
    longest: timed.reduce<Session | null>((m, s) => (!m || (knownMinutes(s) as number) > (knownMinutes(m) as number) ? s : m), null),
    streakWeeks: streak,
  }
}

// ───────────────────────── Calendario de constancia (M18) ─────────────────────────

export type DayState = 'done' | 'partial' | 'none' | 'before' | 'future'
export interface HeatDay { date: string; state: DayState; /** 0 sin nada, 1 a 3 según las series hechas. No es recuperación. */ level: 0 | 1 | 2 | 3; sets: number; sessions: Session[]; today: boolean }

export function heatDays(sessions: Session[], from: string, weeks: number, today: string): HeatDay[] {
  const by = new Map<string, Session[]>()
  let first: string | null = null
  for (const s of sessions) {
    if (!counted(s)) continue
    if (!first || s.date < first) first = s.date
    by.set(s.date, [...(by.get(s.date) ?? []), s])
  }
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = addDays(from, i)
    const list = by.get(date) ?? []
    const sets = list.reduce((n, s) => { const t = sessionTotals(s); return n + t.sets + t.oneSide + t.blocks }, 0)
    const state: DayState = list.some((s) => s.status === 'completed') ? 'done' : list.length ? 'partial' : date > today ? 'future' : !first || date < first ? 'before' : 'none'
    return { date, state, level: !list.length ? 0 : sets < 10 ? 1 : sets < 20 ? 2 : 3, sets, sessions: list, today: date === today }
  })
}
