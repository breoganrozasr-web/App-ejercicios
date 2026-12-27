import Dexie, { type Table } from 'dexie'
import type {
  BodyWeightEntry, ChangeLogEntry, Exercise, ExerciseSetting, Gym, Machine, MachinePhoto, MeasurementEntry, MetaEntry, PersonalGoal, Profile, ProgressPhoto, Routine, RoutineVersion, ScheduleOverride, Session,
} from '../domain/types'
import { migrateProfile } from '../domain/profile'

/** Imagen o enlace de demostración aportado por la persona usuaria para un ejercicio propio. */
export interface UserMedia {
  id: string
  exerciseId: string
  kind: 'image' | 'link'
  /** data URL (imagen) o URL externa (enlace). */
  value: string
  mime?: string
  bytes?: number
  createdAt: number
}

/**
 * Esquema versionado. Para cambiarlo: añadir this.version(N+1).stores({...}).upgrade(tx => ...)
 * SIN borrar las versiones anteriores. Nunca se borra la base al actualizar la app.
 */
export const SCHEMA_VERSION = 4

export class ForjaDB extends Dexie {
  meta!: Table<MetaEntry, string>
  profile!: Table<Profile, string>
  routines!: Table<Routine, string>
  routineVersions!: Table<RoutineVersion, string>
  overrides!: Table<ScheduleOverride, string>
  sessions!: Table<Session, string>
  bodyweight!: Table<BodyWeightEntry, string>
  changelog!: Table<ChangeLogEntry, string>
  customExercises!: Table<Exercise, string>
  exerciseSettings!: Table<ExerciseSetting, string>
  userMedia!: Table<UserMedia, string>
  measurements!: Table<MeasurementEntry, string>
  photos!: Table<ProgressPhoto, string>
  gyms!: Table<Gym, string>
  machines!: Table<Machine, string>
  machinePhotos!: Table<MachinePhoto, string>
  goals!: Table<PersonalGoal, string>

  constructor(name = 'forja') {
    // Dexie 4 guarda cada consulta y la copia entera cada vez que se lee: con años de sesiones, eso tardaba más que leerlas.
    super(name, { cache: 'disabled' })
    this.version(1).stores({
      meta: 'key',
      profile: 'id',
      routines: 'id, status, updatedAt',
      routineVersions: 'id, routineId',
      overrides: 'id, routineId, fromDate',
      sessions: 'id, status, date, routineId, startedAt',
      bodyweight: 'id, date',
      changelog: 'id, at, entityId',
      customExercises: 'id',
      exerciseSettings: 'exerciseId',
      userMedia: 'id, exerciseId',
    })
    // v2: medidas corporales y fotos de progreso. Solo añade tablas: los datos de v1 no se tocan.
    this.version(2).stores({
      measurements: 'id, date, site',
      photos: 'id, date',
    })
    // v3 (app 1.5): experiencia y situación actual separadas en el perfil. Migración transaccional del perfil; no se
    // regeneran rutinas ni se tocan sesiones. El antiguo «vuelvo» queda con experiencia «sin confirmar».
    this.version(3).stores({}).upgrade(async (tx) => {
      await tx.table('profile').toCollection().modify((p: Profile) => {
        const m = migrateProfile(p)
        p.experience = m.experience
        p.continuity = m.continuity
        p.level = m.level
      })
    })
    // v4 (app 1.15): lugares, máquinas con sus ajustes y su foto, y objetivos. Solo añade tablas vacías.
    this.version(4).stores({
      gyms: 'id',
      machines: 'id, gymId',
      machinePhotos: 'id',
      goals: 'id, status',
    })
  }
}

export const TABLES = [
  'meta', 'profile', 'routines', 'routineVersions', 'overrides', 'sessions', 'bodyweight', 'changelog', 'customExercises', 'exerciseSettings', 'userMedia', 'measurements', 'photos', 'gyms', 'machines', 'machinePhotos', 'goals',
] as const
export type TableName = (typeof TABLES)[number]

let instance: ForjaDB | null = null
export function db(): ForjaDB {
  if (!instance) instance = new ForjaDB()
  return instance
}
/** Solo para pruebas: usar una base distinta. */
export function useDatabase(name: string): ForjaDB {
  instance = new ForjaDB(name)
  return instance
}
