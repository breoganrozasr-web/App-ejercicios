import type { EquipmentId, Exercise, Location } from '../types'
import { EXERCISES, EXERCISE_BY_ID } from './exercises'

let customExercises: Exercise[] = []
/** Sin prototipo: un id raro venido de un archivo («__proto__») no existe, en vez de devolver otra cosa. */
const table = (): Record<string, Exercise> => Object.assign(Object.create(null) as Record<string, Exercise>, EXERCISE_BY_ID)
let merged = table()
let byId: Exercise[] | null = null

/** Registra los ejercicios propios guardados en la base de datos (contenido de la persona usuaria). */
export function setCustomExercises(list: Exercise[]): void {
  customExercises = list.map((e) => ({ ...e, custom: true }))
  merged = table()
  byId = null
  for (const e of customExercises) merged[e.id] = e
}

export function getExercise(id: string): Exercise | undefined {
  return merged[id]
}

export function allExercises(includeArchived = false): Exercise[] {
  const list = [...EXERCISES, ...customExercises]
  return includeArchived ? list : list.filter((e) => !e.archived)
}

/** Los que no están archivados, ordenados por identificador. Se guarda hecho: ordenarlos en cada consulta era casi todo el tiempo del generador. */
export function exercisesById(): Exercise[] {
  return (byId ??= allExercises().sort((a, b) => a.id.localeCompare(b.id)))
}

export const GYM_EQUIPMENT: EquipmentId[] = [
  'barbell', 'ez_bar', 'rack', 'dumbbell', 'bench', 'machine', 'cable', 'smith', 'pullup_bar', 'low_bar', 'bands', 'hyper_bench', 'chair', 'dip_bars', 'ab_wheel',
]
export const HOME_BASIC_EQUIPMENT: EquipmentId[] = ['dumbbell', 'bands', 'pullup_bar', 'chair']
export const HOME_NONE_EQUIPMENT: EquipmentId[] = ['chair']
export const OUTDOOR_EQUIPMENT: EquipmentId[] = ['pullup_bar', 'low_bar', 'chair', 'step', 'dip_bars']

export const LOCATION_DEFAULT_EQUIPMENT: Record<Location, EquipmentId[]> = {
  gym: GYM_EQUIPMENT,
  home: HOME_NONE_EQUIPMENT,
  outdoor: OUTDOOR_EQUIPMENT,
}

/** Cardio: se anota en minutos, sin series por músculo ni descansos. */
export const isCardio = (id: string): boolean => merged[id]?.pattern === 'cardio'
/** Potencia y movilidad (1.17): tampoco cuentan como series de músculo ni proponen subir kilos. */
export const isPower = (id: string): boolean => merged[id]?.pattern === 'power'
export const isMobility = (id: string): boolean => merged[id]?.pattern === 'mobility'

export type Discipline = 'weights' | 'cardio' | 'calisthenics' | 'power' | 'mobility'
export const DISCIPLINE_LABEL: Record<Discipline, string> = { weights: 'Pesas y máquinas', cardio: 'Cardio', calisthenics: 'Calistenia', power: 'Potencia', mobility: 'Movilidad' }
/** Categoría de la biblioteca (1.17). Es para buscar: no cambia lo que cuenta cada ejercicio. */
export function disciplineOf(ex: Pick<Exercise, 'pattern' | 'loadType' | 'equipment'>): Discipline {
  if (ex.pattern === 'cardio' || ex.pattern === 'power' || ex.pattern === 'mobility') return ex.pattern
  if ((ex.loadType === 'bodyweight' || ex.loadType === 'assisted' || ex.loadType === 'time') && !ex.equipment.some((e) => ['dumbbell', 'barbell', 'cable', 'hyper_bench'].includes(e))) return 'calisthenics'
  return 'weights'
}

/** ¿Está disponible todo el material que necesita el ejercicio? Un banco sirve como "silla o banco estable". */
export function hasEquipment(available: EquipmentId[], ex: Exercise): boolean {
  const set = new Set(available)
  if (set.has('bench')) set.add('chair')
  // Los perfiles creados antes de la 1.6 no tienen este material marcado, aunque entrenen en un gimnasio o en un parque.
  if (set.has('machine')) set.add('dip_bars').add('ab_wheel')
  if (set.has('low_bar') && set.has('pullup_bar')) set.add('dip_bars')
  return ex.equipment.every((e) => set.has(e))
}
