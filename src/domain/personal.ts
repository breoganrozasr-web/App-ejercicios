import { dayDuration } from './engine/analysis'
import { median, plannedMinutes, realMinutes, workSets } from './pace'
import type { RoutineDay, Session } from './types'

/**
 * Adaptación personal (1.20): reglas fijas sobre lo ya apuntado, en el teléfono. Se puede apagar, y «empezar de cero» mueve la fecha
 * desde la que se mira el historial, sin borrar nada. Lo que la persona elige a mano manda siempre: aquí no se cambia ningún ajuste suyo.
 */
export const PERSONAL_VERSION = 'a1.0'
export const PERSONAL_META = 'personal'
export interface PersonalState { on: boolean; /** Solo se aprende de lo hecho desde aquí (ms). null = de todo. */ from: number | null }
export const DEFAULT_PERSONAL: PersonalState = { on: true, from: null }
export function cleanPersonal(x: unknown): PersonalState {
  const o = (x && typeof x === 'object' ? x : {}) as Partial<PersonalState>
  return { on: typeof o.on === 'boolean' ? o.on : true, from: typeof o.from === 'number' && Number.isFinite(o.from) ? o.from : null }
}
const finished = (s: Session) => !s.isDemo && (s.status === 'completed' || s.status === 'partial')
/** Lo que se puede usar para adaptarse: nada si está apagado; sin datos de ejemplo. */
export const learnFrom = (sessions: Session[], p: PersonalState): Session[] => (p.on ? sessions.filter((s) => finished(s) && (p.from === null || s.startedAt >= p.from)) : [])

// ───────────────────────── Duración ─────────────────────────

export interface PersonalTime {
  /** «same»: ese mismo día de la rutina. «pace»: otros días, con tu ritmo aplicado a la cuenta de la app. */
  basis: 'same' | 'pace'
  low: number
  high: number
  mid: number
  n: number
  /** Lo que calcula la app para todo el mundo. */
  general: number
  /** Solo se han mirado las hechas en ese gimnasio. */
  gym: boolean
  /** Minutos desde que abres hasta la primera serie, y entre serie y serie frente a lo previsto. */
  prep: number | null
  gap: { yours: number; plan: number } | null
}

const quant = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b), i = (s.length - 1) * q, a = Math.floor(i); return s[a] + (s[Math.min(s.length - 1, a + 1)] - s[a]) * (i - a) }
const r5 = (n: number) => Math.max(5, Math.round(n / 5) * 5)

/** Quita lo que se sale mucho de lo normal (más de tres desviaciones medianas y de diez minutos). */
export function withoutOutliers(xs: number[]): number[] {
  if (xs.length < 4) return xs
  const m = median(xs), mad = median(xs.map((x) => Math.abs(x - m))) * 1.4826
  return xs.filter((x) => Math.abs(x - m) <= Math.max(10, 3 * mad))
}

/** De abrir la sesión a la primera serie marcada, y lo que pasa entre serie y serie del mismo ejercicio. Sin pausas dudosas. */
function rhythm(list: Session[]): Pick<PersonalTime, 'prep' | 'gap'> {
  const prep: number[] = [], mine: number[] = [], plan: number[] = []
  for (const s of list) {
    const first = Math.min(...s.exercises.flatMap((e) => e.sets).map((x) => x.completedAt ?? Infinity))
    if (Number.isFinite(first) && first > s.startedAt && first - s.startedAt < 40 * 60000) prep.push((first - s.startedAt) / 60000)
    for (const e of s.exercises) {
      const rest = e.prescription?.restSec
      if (!rest || e.superset) continue
      const t = e.sets.filter((x) => x.kind === 'work' && x.completed && x.completedAt).map((x) => x.completedAt as number).sort((a, b) => a - b)
      for (let i = 1; i < t.length; i++) { const g = (t[i] - t[i - 1]) / 1000; if (g > 20 && g < 900) { mine.push(g); plan.push(rest + 40) } }
    }
  }
  return { prep: prep.length >= 3 ? Math.round(median(prep)) : null, gap: mine.length >= 12 ? { yours: Math.round(median(mine)), plan: Math.round(median(plan)) } : null }
}

/**
 * Cuánto sueles tardar en un día de tu rutina. Primero, ese mismo día (series ±20 %, las últimas diez veces creíbles y, si hay tres o
 * más en el mismo gimnasio, solo esas). Si aún no hay tres, tu ritmo en otros días —con cinco o más— sobre la cuenta de la app.
 * No entran las abandonadas ni las parciales, las de duración dudosa, las escritas a mano ni las de ejemplo; las pausas se descuentan.
 */
export function personalTime(all: Session[], p: PersonalState, routineId: string, day: RoutineDay, gymId?: string | null): PersonalTime | null {
  const sets = day.exercises.reduce((a, e) => a + e.prescription.sets, 0)
  if (!sets) return null
  const general = dayDuration(day).minutes
  const pool = learnFrom(all, p).filter((s) => s.status === 'completed').sort((a, b) => b.startedAt - a.startedAt)
  const ok = (s: Session) => { const real = realMinutes(s), planned = plannedMinutes(s); return real !== null && planned !== null ? { s, real, planned } : null }
  type Row = { s: Session; real: number; planned: number }
  const near = pool.filter((s) => s.routineId === routineId && s.dayId === day.id && Math.abs(workSets(s) - sets) <= sets * 0.2).slice(0, 14).map(ok).filter((x): x is Row => !!x)
  const here = near.filter((x) => (x.s.gymId ?? 'base') === (gymId ?? 'base'))
  const gym = here.length >= 3 && here.length < near.length
  const rows = (gym ? here : near).slice(0, 10)
  const make = (basis: PersonalTime['basis'], xs: number[], list: Session[]): PersonalTime => {
    const clean = withoutOutliers(xs)
    const low = r5(quant(clean, 0.25)), high = r5(quant(clean, 0.75))
    return { basis, low, high: Math.max(low, high), mid: r5(median(clean)), n: clean.length, general: r5(general), gym, ...rhythm(list) }
  }
  if (rows.length >= 3) return make('same', rows.map((x) => x.real), rows.map((x) => x.s))
  const other = pool.slice(0, 20).map(ok).filter((x): x is Row => !!x && x.planned >= 15).slice(0, 12)
  if (other.length < 5) return null
  const ratios = withoutOutliers(other.map((x) => (x.real / x.planned) * 100)).map((x) => Math.min(1.8, Math.max(0.6, x / 100)))
  return make('pace', ratios.map((x) => x * general), other.map((x) => x.s))
}

export const rangeText = (t: Pick<PersonalTime, 'low' | 'high'>): string => (t.low === t.high ? `unos ${t.low} min` : `${t.low}–${t.high} min`)
/** «Normalmente terminas en 65–70 min» o, sin ese día repetido, «Con tu ritmo, 65–70 min». */
export const timeLine = (t: PersonalTime): string => (t.basis === 'same' ? `Normalmente terminas en ${rangeText(t)}` : `Con tu ritmo, ${rangeText(t)}`)
/** De dónde sale, en frases. */
export function timeWhy(t: PersonalTime): string[] {
  const out = [t.basis === 'same' ? `Sale de las ${t.n} últimas veces que hiciste este día${t.gym ? ' en este gimnasio' : ''}, sin contar pausas.` : `Todavía no has hecho este día tres veces. Sale de tus ${t.n} últimos entrenamientos: cuánto tardaste frente a lo que calculaba la app.`]
  out.push(`La cuenta general de la app es de unos ${t.general} min.`)
  if (t.prep !== null && t.prep >= 3) out.push(`Desde que abres el entrenamiento hasta la primera serie pasan unos ${t.prep} min.`)
  if (t.gap && Math.abs(t.gap.yours - t.gap.plan) >= 20) out.push(`Entre una serie y la siguiente pasan ${mmss(t.gap.yours)}; lo previsto son ${mmss(t.gap.plan)}, contando la serie.`)
  return out
}
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

// ───────────────────────── Lo que piensas de cada ejercicio ─────────────────────────

/** Hasta cuándo no se quiere ver un ejercicio y por qué. Una molestia no es un gusto: se guarda aparte y nunca se borra sola en silencio. */
export interface Avoid { why: 'pain' | 'other'; since: string; /** YYYY-MM-DD; null = hasta que lo quite. */ until: string | null }
export interface ExercisePref { comfortable?: boolean; other?: boolean; noGear?: boolean; avoid?: Avoid | null }
export type ExercisePrefs = Record<string, ExercisePref>
export const EXERCISE_PREFS_META = 'exercisePrefs'
export const emptyPref = (p: ExercisePref | undefined): boolean => !p || (!p.comfortable && !p.other && !p.noGear && !p.avoid)
export const avoiding = (p: ExercisePref | undefined, today: string): Avoid | null => (p?.avoid && (p.avoid.until === null || p.avoid.until >= today) ? p.avoid : null)
/** Los que hoy no se proponen: sin material o apartados un tiempo. Los excluidos del todo siguen en el perfil. */
export const heldBack = (prefs: ExercisePrefs, today: string): string[] => Object.keys(prefs).filter((id) => prefs[id].noGear || avoiding(prefs[id], today))
/** El perfil con el que se generan propuestas: igual que el guardado, más lo apartado. Nunca se guarda. */
export function planProfile<T extends { excludedExercises: string[] }>(profile: T, prefs: ExercisePrefs, today: string): T {
  const held = heldBack(prefs, today).filter((id) => !profile.excludedExercises.includes(id))
  return held.length ? { ...profile, excludedExercises: [...profile.excludedExercises, ...held] } : profile
}
