import { dayDuration, weeklyRegionVolume, type RegionVolume, type VersionLike } from './engine/analysis'
import { weeklyCap } from './engine/balance'
import { BUDGET_REGIONS, REGION_LABEL } from './engine/contribution'
import { withGroups } from './setGroups'
import type { Profile, Region, RoutineDay, RoutineExercise } from './types'
import { WEEKDAY_NAME, listText, upperFirst } from './util'

/**
 * Cambiar las series a mano (1.13): qué semana queda antes de guardarla. Vale para el editor y para la revisión por músculo.
 * Las 8 o 12 series que la app no supera SOLA son una decisión de producto: aquí se dice al pasarlas y no se impide nada.
 */

/** Suma o quita series de un ejercicio (mínimo una). Con objetivos distintos por serie, cambia el último grupo. */
export function changeSets(days: RoutineDay[], uid: string, delta: number): RoutineDay[] {
  const next = (e: RoutineExercise): RoutineExercise => {
    const g = e.prescription.setGroups
    if (!g?.length) return { ...e, prescription: { ...e.prescription, sets: Math.max(1, e.prescription.sets + delta) } }
    const count = Math.max(1, g[g.length - 1].count) + delta
    const groups = count > 0 ? [...g.slice(0, -1), { ...g[g.length - 1], count }] : g.length > 1 ? g.slice(0, -1) : g
    return { ...e, prescription: withGroups(e.prescription, groups) }
  }
  return days.map((d) => (d.exercises.some((e) => e.uid === uid) ? { ...d, exercises: d.exercises.map((e) => (e.uid === uid ? next(e) : e)) } : d))
}

export interface RegionChange {
  region: Region
  label: string
  /** Series directas a la semana. */
  now: number
  after: number
  daysNow: number
  daysAfter: number
  /** Cómo quedan repartidas: «lunes 6», «jueves 4». */
  split: { name: string; sets: number }[]
}
export interface WeekChange {
  regions: RegionChange[]
  /** Días cuya duración cambia, en minutos. */
  days: { name: string; now: number; after: number }[]
  /** Grupos que suben por encima de lo que la app propone sola. */
  over: RegionChange[]
  limit: number | null
  /** Días que se pasan de los minutos puestos en el perfil (y antes no se pasaban). */
  late: { name: string; minutes: number; available: number }[]
}

const split = (v: RegionVolume | undefined) => {
  const m = new Map<string, number>()
  for (const s of v?.sources ?? []) if (s.weight === 1 && s.sets > 0) { const k = s.weekday === null ? s.dayName : WEEKDAY_NAME[s.weekday]; m.set(k, (m.get(k) ?? 0) + s.sets) }
  return [...m].map(([name, sets]) => ({ name, sets }))
}

/** Antes y después de un cambio en la rutina. `profile`: solo el de un adulto al que la app propone rutinas. */
export function weekChange(before: VersionLike, after: VersionLike, profile?: Pick<Profile, 'level' | 'goal' | 'minutesPerSession'> | null): WeekChange {
  const a = new Map(weeklyRegionVolume(before).map((v) => [v.region, v]))
  const b = new Map(weeklyRegionVolume(after).map((v) => [v.region, v]))
  const same = (x: { name: string; sets: number }[], y: { name: string; sets: number }[]) => x.length === y.length && x.every((v, i) => v.name === y[i].name && v.sets === y[i].sets)
  const regions: RegionChange[] = []
  for (const region of new Set([...a.keys(), ...b.keys()])) {
    const [x, y] = [a.get(region), b.get(region)]
    const c = { region, label: REGION_LABEL[region], now: x?.direct ?? 0, after: y?.direct ?? 0, daysNow: x?.directDays ?? 0, daysAfter: y?.directDays ?? 0, split: split(y) }
    if (c.now !== c.after || c.daysNow !== c.daysAfter || !same(split(x), c.split)) regions.push(c)
  }
  const old = new Map(before.days.map((d) => [d.id, dayDuration(d).minutes]))
  const left = new Set(after.days.map((d) => d.id))
  const all = [
    ...after.days.map((d) => ({ name: d.name, now: old.get(d.id) ?? 0, after: dayDuration(d).minutes })),
    ...before.days.filter((d) => !left.has(d.id)).map((d) => ({ name: d.name, now: old.get(d.id) ?? 0, after: 0 })),
  ]
  const limit = profile ? weeklyCap(profile.level, profile.goal) : null
  const available = profile?.minutesPerSession ?? null
  return {
    regions,
    days: all.filter((d) => d.now !== d.after),
    over: limit === null ? [] : regions.filter((r) => BUDGET_REGIONS.includes(r.region) && r.after > r.now && r.after > limit),
    limit,
    late: available === null ? [] : all.filter((d) => d.after > available && d.now <= available).map((d) => ({ name: d.name, minutes: d.after, available })),
  }
}

const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`

/** El cambio contado en frases cortas: series, días y reparto por músculo; después, los minutos. */
export function weekChangeLines(c: WeekChange, max = 8): string[] {
  const out = c.regions.map((r) => {
    const sets = r.now === r.after ? `${n(r.after, 'serie', 'series')} a la semana, igual que antes` : `de ${r.now} a ${n(r.after, 'serie', 'series')} a la semana`
    if (!r.after) return `${r.label}: ${sets}.`
    const days = `en ${n(r.daysAfter, 'día', 'días')}${r.daysNow !== r.daysAfter ? ` (antes, ${r.daysNow})` : ''}`
    return `${r.label}: ${sets}, ${days}${r.split.length ? `: ${listText(r.split.map((d) => `${d.name} ${d.sets}`))}` : ''}.`
  })
  const shown = out.slice(0, max)
  if (out.length > max) shown.push(`Y cambian ${n(out.length - max, 'músculo', 'músculos')} más.`)
  for (const d of c.days) shown.push(!d.now ? `${d.name}: unos ${d.after} min.` : !d.after ? `${d.name}: se queda sin ejercicios.` : `${d.name}: de unos ${d.now} a ${d.after} min.`)
  return shown
}

/** Lo que conviene saber antes de aceptar. Informa: no impide guardar. */
export function weekChangeNotes(c: WeekChange): string[] {
  const out: string[] = []
  if (c.over.length) out.push(`${upperFirst(listText(c.over.map((r) => r.label.toLowerCase())))}: pasas de las ${c.limit} series que la app propone sola para un músculo. No es un máximo ni una meta: puedes hacerlas igual.`)
  for (const d of c.late) out.push(`${d.name} se va a unos ${d.minutes} min y en tu perfil pusiste ${d.available}.`)
  return out
}
