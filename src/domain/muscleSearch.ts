import { allExercises, hasEquipment } from './catalog'
import { FINE, FINE_IDS, fineOf, type Fine } from './catalog/anatomyFine'
import { mainImplement } from './content/functions'
import { COMMON } from './search'
import type { EquipmentId, Exercise, Session } from './types'

export interface MuscleHit {
  exercise: Exercise
  role: 'primary' | 'secondary'
  available: boolean
  favorite: boolean
  /** Va dirigido a esta porción y no solo al músculo entero: el press inclinado, para la parte alta del pecho. */
  aimed: boolean
  /** Días que se ha hecho, según el historial. */
  days: number
  line: string
}

const gymOnly: EquipmentId[] = ['machine', 'cable', 'smith', 'barbell', 'rack', 'hyper_bench', 'ez_bar', 'sled']
/** Dónde se puede hacer, por el material que pide. */
export function placeOf(ex: Exercise): string {
  return ex.equipment.some((e) => gymOnly.includes(e)) ? 'gimnasio' : ex.equipment.includes('pullup_bar') || ex.equipment.includes('dip_bars') || ex.equipment.includes('low_bar') ? 'gimnasio, parque o casa con barra' : 'casa o gimnasio'
}

/**
 * Ejercicios en los que participa un músculo. Orden: material, papel, preferencias e historial, y al final el nombre. No se ordena
 * por eficacia: no hay una medida que permita decir cuál hace crecer más a cada persona.
 */
export function exercisesForMuscle(muscle: Fine, ctx: { equipment: EquipmentId[] | null; favorites: string[]; sessions: Session[]; excluded?: string[] }): MuscleHit[] {
  const days = new Map<string, number>()
  for (const s of ctx.sessions) for (const id of new Set(s.exercises.filter((e) => e.sets.some((x) => x.completed && x.kind === 'work')).map((e) => e.exerciseId))) days.set(id, (days.get(id) ?? 0) + 1)
  const twins = FINE_IDS.filter((f) => f !== muscle && FINE[f].group === FINE[muscle].group && f !== 'serratus' && f !== 'cuff')
  const out: MuscleHit[] = []
  for (const ex of allExercises()) {
    if (ctx.excluded?.includes(ex.id)) continue
    const roles = fineOf(ex), role = roles[muscle]
    if (role !== 'primary' && role !== 'secondary') continue
    if (ex.pattern === 'cardio' || ex.pattern === 'power' || ex.pattern === 'mobility') continue
    const available = ctx.equipment ? hasEquipment(ctx.equipment, ex) : true
    const n = days.get(ex.id) ?? 0, favorite = ctx.favorites.includes(ex.id)
    const imp = mainImplement(ex)
    out.push({ exercise: ex, role, available, favorite, aimed: role === 'primary' && twins.some((f) => roles[f] === 'secondary'), days: n, line: [imp.charAt(0).toUpperCase() + imp.slice(1), placeOf(ex), n ? `${n} ${n === 1 ? 'día' : 'días'}` : '', available ? '' : 'sin tu material'].filter(Boolean).join(' · ') })
  }
  return out.sort((a, b) => Number(b.available) - Number(a.available) || (a.role === b.role ? 0 : a.role === 'primary' ? -1 : 1) || Number(b.aimed) - Number(a.aimed) || Number(b.favorite) - Number(a.favorite) || b.days - a.days || Number(COMMON.has(b.exercise.id)) - Number(COMMON.has(a.exercise.id)) || a.exercise.name.localeCompare(b.exercise.name, 'es'))
}
