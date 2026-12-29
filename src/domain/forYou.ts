import { MUCH_HARDER } from './content/functions'
import { getExercise } from './catalog'
import type { Alternative } from './engine/substitution'
import { heldBack, type ExercisePrefs } from './personal'
import type { Machine, Session } from './types'
import { countText } from './util'

/**
 * Orden de las alternativas para una persona (1.20). La función, el material y el nivel ya vienen puntuados (`alternativesFor`); aquí se
 * suma lo que se sabe de quien pregunta y se dice por qué. Sin datos ni gustos apuntados el orden es exactamente el de siempre.
 */
export interface ForYou extends Alternative { favorite: boolean; reasons: string[] }
export interface ForYouInput {
  favorites?: string[]
  prefs?: ExercisePrefs
  today: string
  /** Historial del que se puede aprender (vacío si la adaptación está apagada). */
  sessions?: Session[]
  /** Fichas de máquina del gimnasio de ahora. */
  machines?: Machine[]
  /** Material que se acaba de decir que está ocupado. */
  busy?: string[]
}
const YEAR = 365 * 864e5

export function timesDone(sessions: Session[], now: number): Map<string, number> {
  const out = new Map<string, number>()
  for (const s of sessions) if (now - s.startedAt < YEAR) for (const id of new Set(s.exercises.filter((e) => e.sets.some((x) => x.kind === 'work' && x.completed)).map((e) => e.exerciseId))) out.set(id, (out.get(id) ?? 0) + 1)
  return out
}
/** Lo último que se hizo con cada ejercicio acabó con una molestia marcada. */
function lastPained(sessions: Session[]): Set<string> {
  const seen = new Set<string>(), out = new Set<string>()
  for (const s of [...sessions].sort((a, b) => b.startedAt - a.startedAt)) for (const e of s.exercises) { if (seen.has(e.exerciseId)) continue; seen.add(e.exerciseId); if (e.painFlag) out.add(e.exerciseId) }
  return out
}

export function forYou(list: Alternative[], i: ForYouInput): ForYou[] {
  const prefs = i.prefs ?? {}, held = new Set(heldBack(prefs, i.today)), fav = new Set(i.favorites ?? [])
  const last = i.sessions?.length ? Math.max(...i.sessions.map((s) => s.startedAt)) : 0
  const done = i.sessions?.length ? timesDone(i.sessions, last) : new Map<string, number>()
  const pained = i.sessions?.length ? lastPained(i.sessions) : new Set<string>()
  const rows = list.filter((a) => !held.has(a.exercise.id)).map((a, at) => {
    const id = a.exercise.id, p = prefs[id], n = done.get(id) ?? 0
    const reasons: string[] = []
    let plus = 0
    const favorite = a.available && fav.has(id)
    if (p?.comfortable) { plus += 14; reasons.push('te resulta cómodo') }
    if (p?.other) { plus -= 18; reasons.push('dijiste que prefieres otra') }
    if (n > 0 && a.available) { plus += Math.min(12, 3 + n * 1.5); reasons.push(`lo has hecho ${countText(n, 'vez', 'veces')}`) }
    const m = i.machines?.find((x) => !x.archivedAt && x.exerciseIds.includes(id) && (x.seat || x.back || x.pulley || x.grip || x.name))
    if (m) { plus += 5; reasons.push('tienes la máquina apuntada') }
    if (pained.has(id)) { plus -= 25; reasons.push('la última vez marcaste una molestia') }
    if (i.busy?.length && a.exercise.equipment.some((q) => i.busy!.includes(q))) { plus -= 9 }
    if (n === 0 && MUCH_HARDER.has(id)) plus -= 4
    return { a: { ...a, favorite, reasons }, at, plus }
  })
  // El orden de partida pesa: cada puesto equivale a unos puntos, así que un gusto adelanta algo, no pone delante cualquier cosa.
  const value = (r: (typeof rows)[number]) => (r.a.favorite ? 1000 : 0) + r.a.score + r.plus
  const touched = rows.some((r) => r.plus !== 0)
  if (!touched) return [...rows.filter((r) => r.a.favorite), ...rows.filter((r) => !r.a.favorite)].map((r) => r.a)
  return rows.sort((x, y) => value(y) - value(x) || x.at - y.at).map((r) => r.a)
}
/** La línea bajo cada alternativa: qué conserva o cambia y, si lo hay, por qué va ahí. */
export const forYouLine = (a: ForYou): string => [a.favorite ? 'Favorito' : '', a.short, ...a.reasons.slice(0, 2)].filter(Boolean).join(' · ')
/** Material de un ejercicio que puede estar cogido. */
export const busyGear = (exerciseId: string): string[] => (getExercise(exerciseId)?.equipment ?? []).filter((q) => q !== 'bench')
