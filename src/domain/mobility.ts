import { getExercise } from './catalog'
import type { Prescription } from './types'

/**
 * Rutinas cortas de movilidad (1.17). Tres cosas distintas: movilidad (moverte por todo el recorrido), estiramiento (mantener la
 * posición) y calentamiento (preparar lo que viene). Nada de aquí promete evitar lesiones: no está demostrado (H24).
 */
export type MobilityZone = 'general' | 'ankle' | 'hip' | 'shoulder' | 'thoracic' | 'wrist'
export const ZONES: { id: MobilityZone; name: string }[] = [
  { id: 'general', name: 'General' }, { id: 'ankle', name: 'Tobillo' }, { id: 'hip', name: 'Cadera' }, { id: 'shoulder', name: 'Hombro' }, { id: 'thoracic', name: 'Espalda alta' }, { id: 'wrist', name: 'Muñeca' },
]
export const MOBILITY_MINUTES = [5, 10, 15] as const
export type MobilityMinutes = (typeof MOBILITY_MINUTES)[number]
/** Moverse (true) o mantener (false). */
export const MOVES: Record<string, boolean> = { mov_zancada_giro: true, mov_cadera_90: true, mov_flexor: true, mov_gato: true, mov_tobillo: true, mov_muneca: true, mov_gemelo: false, mov_nino: false, mov_hombro: false, mov_sentadilla: false }

/** Por zona, del más al menos importante. Primero lo de moverse; lo de mantener, después. */
const LIST: Record<MobilityZone, string[]> = {
  general: ['mov_zancada_giro', 'mov_gato', 'mov_cadera_90', 'mov_gemelo', 'mov_hombro', 'mov_nino'],
  ankle: ['mov_tobillo', 'mov_sentadilla', 'mov_gemelo'],
  hip: ['mov_cadera_90', 'mov_flexor', 'mov_sentadilla', 'mov_zancada_giro'],
  shoulder: ['mov_gato', 'mov_hombro', 'mov_nino', 'mov_zancada_giro'],
  thoracic: ['mov_zancada_giro', 'mov_gato', 'mov_nino'],
  wrist: ['mov_muneca', 'mov_gato'],
}
const REST = 10
const cost = (id: string, sec: number, sets: number) => sets * (sec * (getExercise(id)?.unilateral ? 2 : 1) + REST)

/** Qué hacer en esos minutos: vueltas y segundos de cada ejercicio, sin pasarse. `ok` deja fuera lo que no tienes o has excluido. */
export function mobilityPlan(zone: MobilityZone, minutes: MobilityMinutes, ok: (id: string) => boolean = () => true): { id: string; prescription: Prescription }[] {
  const ids = LIST[zone].filter(ok)
  if (!ids.length) return []
  const room = minutes * 60
  const sets = new Map<string, number>()
  let left = room
  const sec = 40
  for (let round = 0; round < 5; round++) for (const id of ids) {
    const c = cost(id, sec, 1)
    if (c <= left) { sets.set(id, (sets.get(id) ?? 0) + 1); left -= c }
  }
  return ids.filter((id) => sets.has(id)).map((id) => ({ id, prescription: { sets: sets.get(id)!, repMin: 0, repMax: 0, rirMin: 0, rirMax: 0, restSec: REST, warmupSets: 0, timeMinSec: 30, timeMaxSec: 50, unit: 'time' as const } }))
}
