import { CURRENT_MUSCLE_MAP, REGION_LABEL } from './engine/contribution'
import { dayRegionSets } from './engine/analysis'
import { dayKind, shownConflicts } from './hybridWeek'
import type { Prescription, Region, RoutineDay, RoutineVersion, ScheduleOverride, Session } from './types'
import { WEEKDAY_NAME, addDays, listText, weekdayMon0 } from './util'

/**
 * Reorganizar la semana (1.20). Se trabaja con un borrador: nada se guarda hasta aceptarlo. «Solo esta semana» escribe cambios de fecha
 * que caducan solos; «Todas las semanas» crea una versión nueva de la rutina. Lo que no se hizo no se acumula ni se reprograma solo.
 */
export type PlanWeek = Pick<RoutineVersion, 'days' | 'schedule'>
/** Cardio, movilidad o descanso añadidos a un día concreto, sin tocar la rutina. */
export interface WeekExtra { id: string; routineId: string; date: string; kind: 'cardio' | 'mobility'; title: string; items: { exerciseId: string; prescription: Prescription }[] }
export const WEEK_EXTRAS_META = 'weekExtras'

export interface WeekItem {
  key: string
  dayId: string
  name: string
  kind: ReturnType<typeof dayKind>
  /** Dónde cae ahora. null = esta semana no se hace. */
  date: string | null
  original: string
  done: boolean
}
const finished = (s: Session) => !s.isDemo && (s.status === 'completed' || s.status === 'partial')
export const itemKey = (original: string, dayId: string) => `${original}|${dayId}`

/** Las sesiones previstas de una semana, con los cambios guardados y lo ya hecho. */
export function weekItems(v: PlanWeek, monday: string, overrides: ScheduleOverride[], sessions: Session[], routineId: string): WeekItem[] {
  const week = sessions.filter((s) => finished(s) && s.routineId === routineId && s.date >= monday && s.date <= addDays(monday, 6))
  const left = new Map<string, number>()
  for (const s of week) if (s.dayId) left.set(s.dayId, (left.get(s.dayId) ?? 0) + 1)
  return v.schedule.map((s) => {
    const original = addDays(monday, s.weekday), d = v.days.find((x) => x.id === s.dayId)
    const ov = overrides.find((o) => o.fromDate === original && o.dayId === s.dayId)
    const n = left.get(s.dayId) ?? 0
    if (n) left.set(s.dayId, n - 1)
    return { key: itemKey(original, s.dayId), dayId: s.dayId, name: d?.name ?? '', kind: d ? dayKind(d) : 'empty' as const, date: ov ? ov.toDate : original, original, done: n > 0 }
  }).sort((a, b) => a.original.localeCompare(b.original))
}
export const moved = (items: WeekItem[]) => items.filter((i) => i.date !== i.original)
export const moveItem = (items: WeekItem[], key: string, date: string | null): WeekItem[] => items.map((i) => (i.key === key && !i.done ? { ...i, date } : i))
/** Intercambia lo pendiente de dos días. Lo hecho se queda donde está. */
export const swapDates = (items: WeekItem[], a: string, b: string): WeekItem[] => items.map((i) => (i.done ? i : i.date === a ? { ...i, date: b } : i.date === b ? { ...i, date: a } : i))
export const originalWeek = (items: WeekItem[]): WeekItem[] => items.map((i) => (i.done ? i : { ...i, date: i.original }))

/** La semana tal como queda, como si fuera una rutina, para mirar lo que se pisa. */
function asWeek(v: PlanWeek, items: WeekItem[], extras: WeekExtra[] = []): PlanWeek {
  const days: RoutineDay[] = [...v.days, ...extras.map((x) => ({ id: `extra_${x.id}`, name: x.title, focus: 'custom' as const, exercises: x.items.map((e, i) => ({ uid: `${x.id}_${i}`, exerciseId: e.exerciseId, role: 'secondary' as const, prescription: e.prescription })) }) as unknown as RoutineDay)]
  return { days, schedule: [...items.filter((i) => i.date).map((i) => ({ weekday: weekdayMon0(i.date as string), dayId: i.dayId })), ...extras.map((x) => ({ weekday: weekdayMon0(x.date), dayId: `extra_${x.id}` }))].sort((a, b) => a.weekday - b.weekday) }
}
const BIG: Region[] = ['chest', 'back', 'quads', 'hamstrings', 'glutes']

/** Avisos de una semana: lo de cardio y pierna de siempre, dos sesiones el mismo día y el mismo músculo grande dos días seguidos. */
export function planNotes(v: PlanWeek, items: WeekItem[], extras: WeekExtra[] = []): string[] {
  const w = asWeek(v, items, extras)
  const out = shownConflicts(w).map((c) => c.text)
  const sets = (d: RoutineDay) => { const m = dayRegionSets(d, CURRENT_MUSCLE_MAP); return new Set(BIG.filter((r) => (m.get(r)?.direct ?? 0) >= 4)) }
  for (let day = 0; day < 7; day++) {
    const here = w.schedule.filter((s) => s.weekday === day).map((s) => w.days.find((d) => d.id === s.dayId)!).filter(Boolean)
    if (here.filter((d) => ['strength', 'mixed'].includes(dayKind(d))).length > 1) out.push(`El ${WEEKDAY_NAME[day]} se juntan dos sesiones de pesas.`)
    // Después del domingo va el lunes siguiente, que ya es el de siempre.
    const next = (day === 6 ? v.schedule.filter((s) => s.weekday === 0) : w.schedule.filter((s) => s.weekday === day + 1)).map((s) => w.days.find((d) => d.id === s.dayId)!).filter(Boolean)
    const same = BIG.filter((r) => here.some((d) => sets(d).has(r)) && next.some((d) => sets(d).has(r)))
    if (same.length && !out.some((t) => t.includes('pierna pesada seguida'))) out.push(`${WEEKDAY_NAME[day].charAt(0).toUpperCase()}${WEEKDAY_NAME[day].slice(1)} y ${day === 6 ? 'el lunes siguiente' : WEEKDAY_NAME[day + 1]} repiten ${listText(same.map((r) => REGION_LABEL[r].toLowerCase()))}.`)
  }
  return out
}

export interface WeekOption { id: string; text: string; items: WeekItem[]; notes: string[] }
const nice = (d: string) => WEEKDAY_NAME[weekdayMon0(d)]

/**
 * «No puedo el miércoles»: hasta tres maneras de seguir. Pasar esa sesión a un día libre, cambiarla por otra, correr un día lo que
 * queda o dejarla. Se ordenan por lo que se pisa y por lo poco que cambian; no se mete todo lo perdido en los días que quedan.
 */
export function cannotOn(v: PlanWeek, items: WeekItem[], date: string, today: string, extras: WeekExtra[] = []): WeekOption[] {
  const hit = items.filter((i) => i.date === date && !i.done)
  if (!hit.length) return []
  const monday = addDays(date, -weekdayMon0(date))
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).filter((d) => d >= today && d !== date)
  const busy = new Set(items.filter((i) => i.date && i.date !== date).map((i) => i.date as string))
  const free = days.filter((d) => !busy.has(d))
  const before = planNotes(v, items, extras).length
  const cand: { o: WeekOption; cost: number }[] = []
  const add = (id: string, text: string, next: WeekItem[], extra = 0) => {
    const notes = planNotes(v, next, extras)
    cand.push({ o: { id, text, items: next, notes }, cost: Math.max(0, notes.length - before) * 10 + notes.length + moved(next).length * 1.5 + extra })
  }
  const names = listText(hit.map((h) => `«${h.name}»`))
  for (const d of free) add(`to_${d}`, `Pasar ${names} al ${nice(d)}`, hit.reduce((l, h) => moveItem(l, h.key, d), items), Math.abs(weekdayMon0(d) - weekdayMon0(date)) * 0.4)
  // Correr un día: esta y las siguientes pendientes, mientras quepan en la semana.
  const later = items.filter((i) => i.date && i.date >= date && !i.done).sort((a, b) => (a.date as string).localeCompare(b.date as string))
  if (later.length > 1) {
    let at = date
    let next: WeekItem[] | null = items
    for (const it of later) { const to = addDays((it.date as string) > at ? (it.date as string) : at, (it.date as string) > at ? 0 : 1); if (to > addDays(monday, 6)) { next = null; break } next = moveItem(next!, it.key, to); at = to }
    if (next) add('shift', 'Correr un día lo que queda', next, 1)
  }
  add('drop', `Esta semana, sin ${names}`, hit.reduce((l, h) => moveItem(l, h.key, null), items), 6)
  const seen = new Set<string>()
  const sorted = cand.sort((a, b) => a.cost - b.cost).filter((c) => { const k = JSON.stringify(c.o.items.map((i) => i.date)); if (seen.has(k)) return false; seen.add(k); return true }).map((c) => c.o)
  const drop = sorted.find((o) => o.id === 'drop')!
  return [...sorted.filter((o) => o.id !== 'drop').slice(0, 2), drop]
}

/** Los cambios de fecha que hay que guardar para «Solo esta semana»: los que cambian y los que vuelven a su sitio (borrar). */
export function weekOverrides(items: WeekItem[], routineId: string, existing: ScheduleOverride[], makeId: () => string): { put: ScheduleOverride[]; remove: string[] } {
  const put: ScheduleOverride[] = [], remove: string[] = []
  for (const i of items) {
    const old = existing.filter((o) => o.routineId === routineId && o.fromDate === i.original && o.dayId === i.dayId)
    if (i.date === i.original) { remove.push(...old.map((o) => o.id)); continue }
    if (old[0]?.toDate !== i.date) put.push({ id: old[0]?.id ?? makeId(), routineId, fromDate: i.original, toDate: i.date, dayId: i.dayId })
  }
  return { put, remove }
}

/** El mismo cambio para todas las semanas: días de la semana nuevos y los días en ese orden. null si alguna sesión se quedaba fuera o dos caen el mismo día. */
export function foreverWeek(v: PlanWeek, items: WeekItem[]): PlanWeek | null {
  if (items.some((i) => !i.date) || new Set(items.map((i) => i.date)).size !== items.length) return null
  const schedule = items.map((i) => ({ weekday: weekdayMon0(i.date as string), dayId: i.dayId })).sort((a, b) => a.weekday - b.weekday)
  const order = new Map<string, number>()
  schedule.forEach((s, n) => { if (!order.has(s.dayId)) order.set(s.dayId, n) })
  return { schedule, days: [...v.days].sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99)) }
}

/**
 * Lo que toca según la semana reorganizada. Solo opina si la persona ha cambiado algo esta semana: lo de hoy o, si hoy no hay nada, lo
 * siguiente pendiente. Lo que se quedó atrás no se amontona. null = que decida el orden de siempre.
 */
export function pendingByPlan(items: WeekItem[], today: string): string | null {
  if (!moved(items).length) return null
  const next = items.filter((i) => i.date && i.date >= today && !i.done).sort((a, b) => (a.date as string).localeCompare(b.date as string))[0]
  return next?.dayId ?? null
}

export const cleanExtras = (x: unknown): WeekExtra[] => (Array.isArray(x) ? (x as WeekExtra[]).filter((e) => e && typeof e.id === 'string' && typeof e.date === 'string' && Array.isArray(e.items) && e.items.length > 0) : [])
export const extrasOf = (list: WeekExtra[], routineId: string | null, from: string, to = addDays(from, 6)): WeekExtra[] => list.filter((x) => x.routineId === routineId && x.date >= from && x.date <= to)
/** Hecho si ese día hay una sesión guardada con lo mismo. No hace falta apuntarlo aparte. */
export const extraDone = (x: WeekExtra, sessions: Session[]): boolean => sessions.some((s) => finished(s) && s.date === x.date && x.items.some((i) => s.exercises.some((e) => e.exerciseId === i.exerciseId && e.sets.some((k) => k.completed))))
