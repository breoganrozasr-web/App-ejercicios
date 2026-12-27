import { GYM_EQUIPMENT, HOME_NONE_EQUIPMENT, OUTDOOR_EQUIPMENT } from './catalog'
import type { EquipmentId, Location } from './types'

/** Material de cada sitio (1.16): preselecciones que se editan antes de guardar, y qué quiere decir una lista vacía. */
export const EQ_ORDER: EquipmentId[] = ['machine', 'cable', 'smith', 'barbell', 'ez_bar', 'rack', 'dumbbell', 'bench', 'pullup_bar', 'low_bar', 'bands', 'band_anchor', 'hyper_bench', 'dip_bars', 'ab_wheel', 'chair', 'step', 'wall', 'jump_rope', 'plyo_box', 'med_ball', 'sled']

export interface MaterialPreset { id: string; name: string; items: EquipmentId[] }
export const PRESETS: MaterialPreset[] = [
  { id: 'gym', name: 'Gimnasio completo', items: GYM_EQUIPMENT },
  { id: 'gym_basic', name: 'Gimnasio básico', items: ['machine', 'cable', 'barbell', 'rack', 'dumbbell', 'bench', 'pullup_bar', 'chair'] },
  { id: 'home', name: 'Casa sin material', items: HOME_NONE_EQUIPMENT },
  { id: 'home_dumbbells', name: 'Casa con mancuernas y banco', items: ['dumbbell', 'bench', 'chair'] },
  { id: 'park', name: 'Parque o calistenia', items: OUTDOOR_EQUIPMENT },
]
const same = (a: EquipmentId[], b: EquipmentId[]) => a.length === b.length && a.every((x) => b.includes(x))
export const presetOf = (eq: EquipmentId[]): MaterialPreset | null => PRESETS.find((p) => same(p.items, eq)) ?? null
export const inOrder = (eq: EquipmentId[]): EquipmentId[] => EQ_ORDER.filter((x) => eq.includes(x))

/**
 * `unset`: no se ha dicho qué hay (lista vacía sin más). `none`: se ha dicho que no hay nada. `set`: hay una lista y lo que
 * no está en ella es que de verdad no lo hay.
 */
export type MaterialState = 'unset' | 'none' | 'set'
export const materialState = (x: { equipment?: EquipmentId[]; noEquipment?: boolean }): MaterialState => (x.equipment?.length ? 'set' : x.noEquipment ? 'none' : 'unset')

/** Lo que se marca solo al elegir dónde se entrena. */
export function equipmentFor(locs: Location[]): EquipmentId[] {
  const s = new Set<EquipmentId>()
  for (const l of locs) (l === 'gym' ? GYM_EQUIPMENT : l === 'home' ? HOME_NONE_EQUIPMENT : OUTDOOR_EQUIPMENT).forEach((e) => s.add(e))
  return inOrder([...s])
}
/** Cambiar de sitio: si la lista era la propuesta, se cambia entera; si estaba ajustada a mano, solo se le suma lo del sitio nuevo. */
export function moveLocations(eq: EquipmentId[], from: Location[], to: Location[]): EquipmentId[] {
  if (!to.length) return same(eq, equipmentFor(from)) ? [] : eq
  if (!eq.length || same(eq, equipmentFor(from))) return equipmentFor(to)
  const added = to.filter((l) => !from.includes(l))
  const extra = equipmentFor(added).filter((x) => !equipmentFor(from).includes(x))
  return inOrder([...new Set([...eq, ...extra])])
}
