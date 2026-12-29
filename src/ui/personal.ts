import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db } from '../data/db'
import { currentGym } from '../data/places'
import { setMeta } from '../data/repo'
import type { ForYouInput } from '../domain/forYou'
import { DEFAULT_PERSONAL, EXERCISE_PREFS_META, PERSONAL_META, cleanPersonal, emptyPref, learnFrom, planProfile, type ExercisePref, type ExercisePrefs, type PersonalState } from '../domain/personal'
import type { Machine, Profile, Session } from '../domain/types'
import { toLocalDate } from '../domain/util'
import { useFavoriteExercises } from './favorites'

/** Adaptación personal: encendida o no y desde cuándo aprende. */
export const usePersonal = (): PersonalState => useLiveQuery(async () => cleanPersonal((await db().meta.get(PERSONAL_META))?.value), [], DEFAULT_PERSONAL)
export const savePersonal = (p: PersonalState) => setMeta(PERSONAL_META, p)

const NONE: ExercisePrefs = {}
export const useExercisePrefs = (): ExercisePrefs => useLiveQuery(async () => ((await db().meta.get(EXERCISE_PREFS_META))?.value as ExercisePrefs | undefined) ?? NONE, [], NONE)
/** Cambia lo apuntado de un ejercicio leyendo lo último guardado: dos toques seguidos no se pisan. */
export async function saveExercisePref(id: string, patch: Partial<ExercisePref>): Promise<void> {
  await db().transaction('rw', db().meta, async () => {
    const all = { ...(((await db().meta.get(EXERCISE_PREFS_META))?.value as ExercisePrefs | undefined) ?? {}) }
    const next = { ...all[id], ...patch }
    if (emptyPref(next)) delete all[id]
    else all[id] = next
    await db().meta.put({ key: EXERCISE_PREFS_META, value: all })
  })
}
/** El perfil para generar propuestas: el de siempre, sin lo apartado un tiempo ni lo que no hay. Solo para leer; no se guarda. */
export function usePlanProfile(profile: Profile | undefined): Profile | undefined {
  const prefs = useExercisePrefs()
  const today = toLocalDate()
  return useMemo(() => (profile ? planProfile(profile, prefs, today) : undefined), [profile, prefs, today])
}
/** Lista guardada en meta, con su limpieza. */
export function useMetaValue<T>(key: string, clean: (x: unknown) => T, empty: T): T {
  return useLiveQuery(async () => clean((await db().meta.get(key))?.value), [key], empty)
}

/** Lo que hace falta para ordenar alternativas a la medida: gustos, historial del que se puede aprender y máquinas de este gimnasio. */
export function useForYou(sessions: Session[]): Omit<ForYouInput, 'busy'> {
  const prefs = useExercisePrefs()
  const [favorites] = useFavoriteExercises()
  const p = usePersonal()
  const machines = useLiveQuery(async () => { const g = await currentGym(); return (await db().machines.toArray()).filter((m) => m.gymId === g.id && !m.archivedAt) }, [], [] as Machine[])
  const today = toLocalDate()
  return useMemo(() => ({ prefs, today, machines, favorites: [...favorites, ...machines.filter((m) => m.favorite).flatMap((m) => m.exerciseIds)], sessions: learnFrom(sessions, p) }), [prefs, today, machines, favorites, sessions, p])
}
