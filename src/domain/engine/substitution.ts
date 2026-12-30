import { allExercises, getExercise, hasEquipment } from '../catalog'
import { LEVEL_RANK } from '../catalog/exercises'
import { EXERCISES_18 } from '../catalog/exercises18'
import { EXERCISES_22 } from '../catalog/exercises22'
import type { EquipmentId, Exercise, Level, Pattern } from '../types'
import { MUCH_HARDER, mainImplement, swapReason, variantTrait } from '../content/functions'
import { COMMON } from '../search'
import { needsWeight } from '../setEntry'

/** Patrones "cercanos" para cuando no hay alternativa del mismo patrón. */
const NEAR: Partial<Record<Pattern, Pattern[]>> = {
  squat: ['lunge'],
  lunge: ['squat'],
  hinge: ['glute', 'back_ext', 'knee_flex'],
  glute: ['hinge'],
  pull_v: ['pull_h'],
  pull_h: ['pull_v'],
  push_h: ['push_v'],
  push_v: ['push_h'],
  chest_iso: ['push_h'],
  knee_ext: ['squat'],
  knee_flex: ['hinge'],
  core_flex: ['core_stab'],
  core_stab: ['core_flex'],
}

export interface Alternative {
  exercise: Exercise
  score: number
  /** Qué conserva o qué cambia, en una línea. */
  short: string
  available: boolean
}

/** Pasos para aprender la dominada: valen para cambiar una dominada, no un jalón o un remo con peso. */
const STEPS = new Set(['dominadas_escapulares', 'dominadas_negativas'])

/** Las variantes de la 1.18 se ofrecen después de las de siempre: quien ya conoce sus tres primeras las sigue viendo donde estaban. */
const LATER = new Set([...EXERCISES_18, ...EXERCISES_22].map((e) => e.id))

/**
 * Alternativas para sustituir un ejercicio conservando patrón, músculo principal, material y nivel en lo posible.
 * Nunca se trasladan los kg: la sustitución empieza sin carga sugerida (historial separado por ejercicio).
 */
export function alternativesFor(exerciseId: string, equipment: EquipmentId[] | null, level: Level, excluded: string[] = []): Alternative[] {
  const base = getExercise(exerciseId)
  if (!base) return []
  const out: Alternative[] = []
  const trait = variantTrait(base.id)
  for (const ex of allExercises()) {
    if (ex.id === base.id || excluded.includes(ex.id)) continue
    const same = ex.pattern === base.pattern
    const twin = trait !== null && trait === variantTrait(ex.id)
    if (!same && !twin && !NEAR[base.pattern]?.includes(ex.pattern)) continue
    const shared = ex.primary.filter((m) => base.primary.includes(m)).length
    const available = equipment ? hasEquipment(equipment, ex) : true
    const harder = LEVEL_RANK[ex.minLevel] > LEVEL_RANK[level]
    const tough = MUCH_HARDER.has(ex.id) && !MUCH_HARDER.has(base.id)
    // Orden: primero la misma función con tu material; después, lo que cambia el plan.
    let score = (same || twin ? 50 : 20) + shared * 10 - (ex.primary.length - shared) * 4 + (available ? 25 : 0) + (harder ? -10 : 5) - (tough ? 8 : 0)
    if (base.primary.length && !shared) score -= 20
    if (ex.loadType === base.loadType) score += 3
    // Quien cambia una máquina ocupada espera otro ejercicio con peso que pueda ir subiendo, no tres tipos de flexión.
    if (needsWeight(base.loadType) && !needsWeight(ex.loadType)) score -= 12
    // Un press inclinado se cambia antes por otro inclinado; uno plano, por otro plano.
    if (trait !== variantTrait(ex.id)) score -= 4
    else if (trait) score += 5
    if (ex.demoStatus === 'verificada') score += 4
    if (COMMON.has(ex.id)) score += 2
    if (STEPS.has(ex.id) && base.loadType !== 'bodyweight') score -= 30
    if (ex.id === 'dominadas_escapulares') score -= 15
    if (LATER.has(ex.id)) score -= LATER.has(base.id) ? 0 : 26
    const short = [swapReason(base, ex), available ? '' : 'no está en tu material', harder ? 'más técnico' : tough ? 'bastante más difícil' : ''].filter(Boolean).join(' · ')
    out.push({ exercise: ex, score, short, available })
  }
  // Que no salgan cuatro iguales: cada repetición del mismo material pesa un poco menos que la anterior.
  const rest = out.sort((a, b) => b.score - a.score || a.exercise.name.localeCompare(b.exercise.name, 'es'))
  const seen: Record<string, number> = { [mainImplement(base)]: 1 }
  const sorted: Alternative[] = []
  while (rest.length) {
    let best = 0
    const value = (a: Alternative) => a.score - 4 * (seen[mainImplement(a.exercise)] ?? 0)
    for (let i = 1; i < rest.length; i++) if (value(rest[i]) > value(rest[best])) best = i
    const [pick] = rest.splice(best, 1)
    seen[mainImplement(pick.exercise)] = (seen[mainImplement(pick.exercise)] ?? 0) + 1
    sorted.push(pick)
  }
  return sorted
}

/** Las favoritas que ya son compatibles (misma función, tu material y sin excluir) van delante. No se elige ninguna sola. */
export function favoritesFirst(list: Alternative[], favorites: string[]): (Alternative & { favorite: boolean })[] {
  const marked = list.map((a) => ({ ...a, favorite: a.available && favorites.includes(a.exercise.id) }))
  return [...marked.filter((a) => a.favorite), ...marked.filter((a) => !a.favorite)]
}
