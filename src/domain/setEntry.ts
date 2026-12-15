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
  targetTimeSec?: number
  targetReps?: number[]
}

export interface PlaceholderInput {
  lt: LoadType
  /** Sugerencia de hoy para las series de trabajo. */
  sug: TargetLike | null
  /** La misma serie de la última vez. */
  last?: SetEntry
  /** La última serie de TRABAJO hecha hoy en este ejercicio. */
  prevWork?: SetEntry
  repMin?: number
  timeMin?: number
}

const opt = (n: number | null | undefined): number | undefined => (n === null || n === undefined ? undefined : n)

/**
 * Propuesta de una serie de trabajo. `prevWork` debe ser una serie de trabajo: un calentamiento no vale de referencia.
 * Peso: el que llevas hoy; si es la primera, la sugerencia; si no hay, el de la última vez.
 * Repeticiones: con el mismo peso que la última vez, las que hiciste entonces; si el peso cambia, el mínimo del rango.
 */
export function workPlaceholder({ lt, sug, last, prevWork, repMin, timeMin }: PlaceholderInput): Partial<SetEntry> {
  const prev = prevWork?.kind === 'work' ? prevWork : undefined
  const p: Partial<SetEntry> = {}
  if (lt === 'assisted') p.assistKg = opt(prev?.assistKg ?? sug?.targetAssistKg ?? last?.assistKg)
  else if (needsWeight(lt)) p.weightKg = opt(prev?.weightKg ?? sug?.targetWeightKg ?? last?.weightKg)
  if (lt === 'time') {
    p.durationSec = opt(sug?.targetTimeSec ?? last?.durationSec ?? timeMin)
    return p
  }
  const sameLoad = !!last && (lt === 'assisted' ? last.assistKg === p.assistKg : needsWeight(lt) ? last.weightKg === p.weightKg : true)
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
