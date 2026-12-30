import { generateRoutine, type GenerateOptions, type RoutineDraft } from '../src/domain/engine/generator'
import { dayDuration, weeklyRegionVolume } from '../src/domain/engine/analysis'
import { getExercise } from '../src/domain/catalog'
import { defaultProfile, effectiveLevel } from '../src/domain/profile'
import type { Profile, Region, RoutineExercise } from '../src/domain/types'

/** Calendarios y perfiles inventados con los que se repasa el motor. Los usan las pruebas y la documentación de la auditoría. */

/** Todas las maneras de elegir k días de la semana (0 = lunes). Con 4 salen 35. */
export function calendars(k: number): number[][] {
  const out: number[][] = [], cur: number[] = []
  const rec = (s: number): void => { if (cur.length === k) { out.push([...cur]); return } for (let i = s; i < 7; i++) { cur.push(i); rec(i + 1); cur.pop() } }
  rec(0)
  return out
}
export const mkProfile = (x: Partial<Profile>): Profile => ({ ...defaultProfile(0), continuity: 'regular', ...x, level: effectiveLevel(x.experience ?? 'intermediate') })
/** Los nueve perfiles ficticios de la auditoría que pasan por el generador de pesas. */
export const PROFILE_04 = (days: number[]) => mkProfile({ experience: 'intermediate', goal: 'strength', days, minutesPerSession: 75, strengthRefs: ['sentadilla_barra', 'press_banca_barra', 'peso_muerto_rumano'] })
export const PROFILE_05 = (days: number[]) => mkProfile({ experience: 'intermediate', goal: 'mixed', days, minutesPerSession: 75 })
export const PROFILE_02 = (days: number[], priorityRegions?: Region[]) => mkProfile({ experience: 'intermediate', goal: 'hypertrophy', days, minutesPerSession: 60, ...(priorityRegions ? { priorityRegions } : {}) })

export function draftOf(p: Profile, o: GenerateOptions = {}): RoutineDraft {
  const r = generateRoutine(p, o)
  if (r.status !== 'ok') throw new Error(`${r.status}: ${r.message}`)
  return r.draft
}
type Row = { weekday: number; e: RoutineExercise }
export const rows = (d: Pick<RoutineDraft, 'days' | 'schedule'>): Row[] => d.schedule.flatMap((s) => d.days.find((x) => x.id === s.dayId)!.exercises.map((e) => ({ weekday: s.weekday, e })))
/** Un básico cuenta como pesado si va marcado como referencia y no lleva escrita otra exigencia. */
export const isHeavy = (e: RoutineExercise): boolean => !!e.prescription.reference && ((e.prescription as { exposure?: string }).exposure ?? 'heavy') === 'heavy'
export const heavyIds = (d: RoutineDraft): string[] => [...new Set(rows(d).filter((r) => isHeavy(r.e)).map((r) => r.e.exerciseId))]
/** Básicos que se repiten en días seguidos (el domingo va antes del lunes). `heavy` = solo si los dos días son pesados. */
export function repeatsNextDay(d: RoutineDraft, heavy = true): string[] {
  const l = rows(d).filter((r) => (heavy ? isHeavy(r.e) : !!r.e.prescription.reference))
  return [...new Set(l.filter((a) => l.some((b) => b.e.exerciseId === a.e.exerciseId && b.weekday === (a.weekday + 1) % 7)).map((r) => r.e.exerciseId))]
}
export const directOf = (d: RoutineDraft, r: Region): number => weeklyRegionVolume({ days: d.days, schedule: d.schedule, engineVersion: d.engineVersion }).find((v) => v.region === r)?.direct ?? 0
export const longest = (d: RoutineDraft): number => Math.max(...d.days.map((x) => dayDuration(x).minutes))
export const structure = (d: RoutineDraft): string => JSON.stringify(d.days.map((x) => x.exercises.map((e) => [e.exerciseId, e.prescription.sets])))
export const patternOf = (id: string) => getExercise(id)?.pattern
