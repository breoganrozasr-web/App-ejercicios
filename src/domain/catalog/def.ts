import type { EquipmentId, Exercise, Level, LoadType, MuscleId, Pattern } from '../types'

/** Forma corta de escribir una ficha del catálogo. */
export interface Def {
  id: string
  name: string
  syn?: string[]
  p: MuscleId[]
  s?: MuscleId[]
  eq: EquipmentId[]
  pattern: Pattern
  cat: Exercise['category']
  lvl?: Level
  load: LoadType
  uni?: boolean
  reps: Exercise['repProfile']
  ins: string[]
  err: string[]
  easier?: string
  harder?: string
  note?: string
  demo?: Exercise['demoStatus']
  /** id del medio si no es Everkinetic (p. ej. 'wc-...' de Wikimedia Commons). */
  media?: string
  keys?: string[]
  sources?: string[]
}

export function ex(d: Def): Exercise {
  const demoStatus = d.demo ?? 'verificada'
  return {
    id: d.id,
    name: d.name,
    synonyms: d.syn ?? [],
    primary: d.p,
    secondary: d.s ?? [],
    equipment: d.eq,
    pattern: d.pattern,
    category: d.cat,
    minLevel: d.lvl ?? 'beginner',
    loadType: d.load,
    unilateral: d.uni ?? false,
    repProfile: d.reps,
    instructions: d.ins,
    errors: d.err,
    media: demoStatus === 'verificada' ? [{ mediaId: d.media ?? `ek-${d.id}` }] : [],
    demoStatus,
    easier: d.easier,
    harder: d.harder,
    variantNote: d.note,
    ...(d.keys ? { keys: d.keys } : {}),
    ...(d.sources ? { sources: d.sources } : {}),
  }
}
