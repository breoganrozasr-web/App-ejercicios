import type { LoadType, SetEntry } from './types'
import type { WarmupStep } from './plates'

/**
 * Valores propuestos y datos que faltan en una fila del registro (lógica pura, con pruebas).
 * Regla 1.6: cada calentamiento propone SU peso; una serie de trabajo nunca copia el de un calentamiento.
 */

/** Tipos de carga en los que una serie sin kilos no dice nada (0 es válido: barra guiada sin discos, p. ej.). */
export function needsWeight(lt: LoadType): boolean {
  return lt === 'barbell_total' || lt === 'dumbbell_each' || lt === 'machine' || lt === 'cable'
}

export interface TargetLike {
  targetWeightKg?: number
  targetAssistKg?: number
  targetAddedKg?: number
  targetTimeSec?: number
  targetReps?: number[]
  /** Hoy no hay referencia válida: los kilos de la última vez no se proponen. */
  fresh?: boolean
}

export type LoadField = 'weightKg' | 'assistKg' | 'addedKg'

/** En qué casilla van los kilos. Bandas y tiempo: en ninguna. `assistMode`: peso corporal con ayuda. */
export function loadField(lt: LoadType, assistMode = false): LoadField | null {
  if (needsWeight(lt)) return 'weightKg'
  if (lt === 'assisted') return 'assistKg'
  return lt === 'bodyweight' ? (assistMode ? 'assistKg' : 'addedKg') : null
}

export interface PlaceholderInput {
  lt: LoadType
  /** Sugerencia de hoy para las series de trabajo. */
  sug: TargetLike | null
  /** La misma serie (por posición) de la última vez comparable. */
  last?: SetEntry
  /** La de antes de esa: dice si hoy se sigue el mismo patrón de pesos (45, 42,5, 40). */
  lastBefore?: SetEntry
  /** La última serie de TRABAJO hecha hoy en este ejercicio. */
  prevWork?: SetEntry
  /** Lo que ya tiene escrito esta fila. Con otro peso, las repeticiones empiezan por abajo. */
  own?: Partial<SetEntry>
  assistMode?: boolean
  repMin?: number
  timeMin?: number
}

const opt = (n: number | null | undefined): number | undefined => (n === null || n === undefined ? undefined : n)
const sameKg = (a: number, b: number) => Math.abs(a - b) < 0.005

/**
 * Propuesta de una serie de trabajo. `prevWork` debe ser una serie de trabajo: un calentamiento no vale de referencia.
 * Peso: el que llevas hoy; si es la primera, la sugerencia; si no hay, el de esa misma serie la última vez. Si la última vez
 * cada serie llevó su peso y hoy vas igual, se sigue el mismo patrón.
 * Repeticiones: con el mismo peso que la última vez, las que hiciste en ESA serie; si el peso cambia, el mínimo del rango.
 */
export function workPlaceholder({ lt, sug, last: lastSet, lastBefore, prevWork, own, assistMode, repMin, timeMin }: PlaceholderInput): Partial<SetEntry> {
  const prev = prevWork?.kind === 'work' ? prevWork : undefined
  const p: Partial<SetEntry> = {}
  const last = sug?.fresh ? undefined : lastSet
  if (lt === 'time') {
    p.durationSec = opt(sug?.targetTimeSec ?? last?.durationSec ?? timeMin)
    return p
  }
  const f = loadField(lt, assistMode)
  if (f) {
    const target = f === 'weightKg' ? sug?.targetWeightKg : f === 'assistKg' ? sug?.targetAssistKg : sug?.targetAddedKg
    const today = opt(prev?.[f])
    const before = opt(sug?.fresh ? undefined : lastBefore?.[f])
    const then = opt(last?.[f])
    const kg = today === undefined ? target ?? then : before !== undefined && then !== undefined && sameKg(today, before) ? then : today
    if (kg !== undefined && !(f === 'addedKg' && kg === 0)) p[f] = kg
  }
  const now = f ? opt(own?.[f] ?? p[f]) : undefined
  const then = f ? opt(last?.[f]) : undefined
  const sameLoad = !!last && (f === null ? !own?.bandLabel || own.bandLabel === last.bandLabel : f === 'addedKg' ? sameKg(now ?? 0, then ?? 0) : now !== undefined && then !== undefined ? sameKg(now, then) : now === then)
  p.reps = opt((sameLoad ? last.reps : undefined) ?? sug?.targetReps?.[0] ?? repMin ?? last?.reps)
  return p
}

/** Propuesta de una serie de calentamiento: su escalón del plan. Sin plan (primera vez), no se propone nada. */
export function warmupPlaceholder(plan: WarmupStep[], index: number): Partial<SetEntry> {
  const step = plan[index]
  return step ? { weightKg: step.kg, reps: step.reps } : {}
}

export type MissingField = 'weightKg' | 'assistKg' | 'reps' | 'durationSec'

/**
 * Primer dato que falta para dar por hecha una serie. Un calentamiento se puede marcar sin números (no cuenta para nada).
 */
export function missingField(set: SetEntry, lt: LoadType): MissingField | null {
  if (set.kind === 'warmup') return null
  if (lt === 'time') return set.durationSec === null ? 'durationSec' : null
  if (needsWeight(lt) && set.weightKg === null) return 'weightKg'
  if (lt === 'assisted' && set.assistKg === null && set.weightKg === null) return 'assistKg'
  return set.reps === null ? 'reps' : null
}

/** Lo que admite una casilla de kilos. Es alto a propósito: una errata se enseña y se pregunta, no se recorta en silencio. */
export const KG_MAX = 9999

/**
 * Peso que probablemente es un error al teclear: mucho más que lo que has movido nunca en este ejercicio, o 500 kg o más
 * la primera vez (una prensa puede llegar; 5000 no). Solo hace preguntar: nunca lo rechaza.
 */
export function looksWrong(kg: number | null, bestKg: number | null): boolean {
  if (kg === null) return false
  if (kg >= 500 && kg > (bestKg ?? 0)) return true
  if (bestKg !== null && bestKg > 0) return kg > bestKg * 2 && kg - bestKg > 20
  return kg > 400
}

// ───────────────────────── Cambios de la persona en una fila ─────────────────────────

const TYPED = ['weightKg', 'reps', 'assistKg', 'addedKg', 'durationSec'] as const

/**
 * Cambia lo escrito en una serie. Un dato que la persona BORRA se queda en blanco: no se vuelve a proponer el de otro día
 * (tampoco al recargar) hasta que escriba otro.
 */
export function editSet(set: SetEntry, patch: Partial<SetEntry>): SetEntry {
  const next = { ...set, ...patch }
  const blank = new Set(set.blank ?? [])
  for (const k of TYPED) {
    if (!(k in patch)) continue
    if (patch[k] === null && set[k] !== null) blank.add(k)
    else if (patch[k] !== null) blank.delete(k)
  }
  if (blank.size) next.blank = [...blank]
  else delete next.blank
  return next
}

/** Lo que se propone en una fila, sin los datos que la persona borró a propósito. */
export function withoutBlanks(ph: Partial<SetEntry>, set: SetEntry): Partial<SetEntry> {
  if (!set.blank?.length) return ph
  const out = { ...ph }
  for (const k of set.blank) delete out[k]
  return out
}

/**
 * La persona elige una opción de carga («Probar 42,5», «Usar último peso») o vuelve atrás (`to` = null). `ids`: las series que
 * enseñan el peso que se cambia; lo dice la pantalla, porque una fila vacía puede estar proponiendo otro (el que ya llevas
 * hoy). `from` = null: hoy no se proponía ninguno y solo se rellenan las vacías. No toca lo hecho, los calentamientos, los
 * bloques, otro peso ni un dato borrado a propósito. Tampoco rellena el RIR ni marca nada.
 */
export function adoptLoad<T extends { sets: SetEntry[] }>(ex: T, field: LoadField, from: number | null, to: number | null, ids: readonly string[]): T {
  return {
    ...ex,
    sets: ex.sets.map((s) => {
      if (s.kind !== 'work' || s.completed || (s.method && s.block) || !ids.includes(s.id)) return s
      const v = s[field]
      // Con las filas vacías no hay nada propuesto que respetar: pedir el último peso también rellena la que se borró.
      if (from === null) return v === null ? editSet(s, { [field]: to }) : s
      return (v === null ? s.blank?.includes(field) : !sameKg(v, from)) ? s : { ...s, [field]: to }
    }),
  }
}

/**
 * Deja de usar la opción elegida. Las filas se vacían y vuelven a proponer solas el de antes. Si hoy ya hay una serie hecha
 * con otro peso, propondrían ese: entonces el de antes se escribe.
 */
export function leaveLoad<T extends { sets: SetEntry[] }>(ex: T, field: LoadField, from: number | null, to: number, ids: readonly string[]): T {
  const groupId = ex.sets.find((s) => ids.includes(s.id))?.groupId
  const moved = from !== null && ex.sets.some((s) => s.kind === 'work' && s.completed && !(s.method && s.block) && s.groupId === groupId && s[field] !== null && !sameKg(s[field] as number, from))
  return adoptLoad(ex, field, to, moved ? from : null, ids)
}

/**
 * Da por hecha una serie con lo que se ve en su fila: lo escrito y lo propuesto en gris. Si la persona borró el lastre o la
 * ayuda, es que no llevaba: queda un 0 y no se le vuelve a proponer al desmarcarla.
 */
export function completeSet(set: SetEntry, fill: Partial<SetEntry>, at: number): SetEntry {
  const { blank, ...rest } = set
  const next: SetEntry = { ...rest, ...fill, completed: true, completedAt: at }
  for (const k of blank ?? []) if ((k === 'addedKg' || k === 'assistKg') && next[k] === null) next[k] = 0
  return next
}
