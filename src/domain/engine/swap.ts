import { getExercise } from '../catalog'
import { canUseMethod } from '../techniques'
import type { Profile, RoutineExercise } from '../types'
import { newId } from '../util'
import { prescriptionFor } from './forProfile'

/**
 * El mismo hueco de la rutina con otro ejercicio: conserva series, superserie y si es opcional; repeticiones, descanso y
 * calentamiento se recalculan para el nuevo. Los kilos nunca se trasladan: cada ejercicio tiene su historial.
 */
export function swappedExercise(re: RoutineExercise, toId: string, profile: Profile, dayId: string): RoutineExercise {
  const ex = getExercise(toId)
  const p = prescriptionFor(toId, re.prescription.warmupSets >= 2 ? 'main' : ex?.category === 'compound' ? 'secondary' : 'accessory', profile)
  const next: RoutineExercise = { ...re, uid: `${dayId}-${newId().slice(0, 6)}-${toId}`, exerciseId: toId, prescription: p ? { ...p, sets: re.prescription.sets } : re.prescription }
  if (next.technique && ex && !canUseMethod(next.technique.method, ex.loadType)) delete next.technique
  if (next.origin) {
    const from = getExercise(re.exerciseId)?.name ?? re.exerciseId
    // El cambio de repeticiones era del ejercicio anterior: aquí se recalculan.
    const kept = (next.origin.adaptations ?? []).filter((a) => !p || a.kind !== 'range')
    next.origin = { ...next.origin, base: undefined, adaptations: [...kept, { kind: 'substitution', text: `${from} → ${ex?.name ?? toId}`, at: Date.now() }] }
  }
  return next
}
