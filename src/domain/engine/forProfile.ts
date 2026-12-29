import { getExercise } from '../catalog'
import { DEFAULT_TARGET_REGIONS, regionsFromMuscles } from './contribution'
import { buildPrescription } from './prescription'
import { checkScope } from './scope'
import type { SlotRole } from './params'
import type { Prescription, Profile, Region } from '../types'

/** Lo que se necesita del perfil sin cargar el generador entero (1.21). El generador usa exactamente esto mismo. */

/** Prioridades por región (las antiguas por músculo se convierten). */
export function priorityRegionsOf(p: Pick<Profile, 'priorityRegions' | 'priorityMuscles'>): Region[] {
  return p.priorityRegions ?? regionsFromMuscles(p.priorityMuscles)
}

/** Grupos a los que se aplica la frecuencia pedida (3.4): por defecto pecho, espalda, cuádriceps, isquios y glúteos + prioridades + avanzados. */
export function targetRegionsFor(p: Pick<Profile, 'priorityRegions' | 'priorityMuscles' | 'frequencyExtraRegions'>): Region[] {
  const s = new Set<Region>(DEFAULT_TARGET_REGIONS)
  for (const r of p.priorityRegions ?? regionsFromMuscles(p.priorityMuscles)) if (r !== 'core_iso' && r !== 'delt_unspecified') s.add(r)
  for (const r of p.frequencyExtraRegions ?? []) s.add(r)
  return [...s]
}

export function prescriptionFor(exId: string, role: SlotRole, profile: Profile): Prescription | null {
  const ex = getExercise(exId)
  if (!ex) return null
  const youth = checkScope(profile).kind === 'youth'
  return buildPrescription(ex, role, { level: profile.level, goal: profile.goal, youth })
}
