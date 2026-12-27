import { BASE_GYM, contextAt, uniqueContext } from '../domain/places'
import { DEFAULT_PLATES } from '../domain/plates'
import type { EquipmentId, Gym, Machine, MachinePhoto, Profile, Session, SessionExercise } from '../domain/types'
import { newId } from '../domain/util'
import { db } from './db'
import { getMeta, saveProfile, setMeta } from './repo'

export const CURRENT_GYM = 'currentGymId'

/** Lugares sin archivar, con el de siempre delante. Si nunca se ha tocado nada, solo sale el de siempre. */
export async function listGyms(all = false): Promise<Gym[]> {
  const rows = await db().gyms.toArray()
  const base = rows.find((g) => g.id === BASE_GYM) ?? { id: BASE_GYM, name: 'Mi gimnasio', createdAt: 0, updatedAt: 0 }
  const list = [base, ...rows.filter((g) => g.id !== BASE_GYM).sort((a, b) => a.createdAt - b.createdAt)]
  return all ? list : list.filter((g) => !g.archivedAt)
}
export async function currentGym(): Promise<Gym> {
  const id = await getMeta<string>(CURRENT_GYM, BASE_GYM)
  const list = await listGyms()
  return list.find((g) => g.id === id) ?? list[0] ?? (await listGyms(true))[0]
}
export const setCurrentGym = (id: string): Promise<void> => setMeta(CURRENT_GYM, id)

export async function saveGym(g: Omit<Gym, 'createdAt' | 'updatedAt'> & { createdAt?: number }): Promise<Gym> {
  const row: Gym = { ...g, name: g.name.trim() || 'Sin nombre', createdAt: g.createdAt || Date.now(), updatedAt: Date.now() }
  await db().gyms.put(row)
  return row
}
/** Solo el material de un sitio. El de siempre lo guarda en el perfil, que es de donde salen las rutinas propuestas. */
export async function saveMaterial(gym: Gym, profile: Profile, equipment: EquipmentId[], none: boolean): Promise<void> {
  const noEquipment = !equipment.length && none
  if (gym.id === BASE_GYM) await saveProfile({ ...profile, equipment, noEquipment }, 'Material actualizado')
  else await saveGym({ ...gym, equipment, noEquipment })
}
/** Archivar no borra nada: sus máquinas y lo entrenado allí se conservan. Siempre queda al menos un lugar. */
export async function archiveGym(id: string, on: boolean): Promise<boolean> {
  return db().transaction('rw', db().gyms, db().meta, async () => {
    const list = await listGyms()
    if (on && list.length < 2) return false
    const g = (await listGyms(true)).find((x) => x.id === id)
    if (!g) return false
    await db().gyms.put({ ...g, createdAt: g.createdAt || Date.now(), archivedAt: on ? Date.now() : null, updatedAt: Date.now() })
    if (on && (await getMeta(CURRENT_GYM, BASE_GYM)) === id) await setMeta(CURRENT_GYM, list.find((x) => x.id !== id)!.id)
    return true
  })
}
export async function platesAt(gym: Gym | null | undefined): Promise<number[]> {
  if (gym && gym.id !== BASE_GYM && gym.plates) return gym.plates
  return getMeta<number[]>('plates', DEFAULT_PLATES)
}

// ───────────────────────── Máquinas ─────────────────────────

/** Sin nombre: solo los ajustes de ese ejercicio en ese lugar. */
export const fitId = (gymId: string, exerciseId: string): string => `fit:${gymId}:${exerciseId}`

export async function saveMachine(m: Omit<Machine, 'createdAt' | 'updatedAt' | 'id'> & { id?: string }): Promise<Machine> {
  return db().transaction('rw', db().machines, db().gyms, db().exerciseSettings, async () => {
    const old = m.id ? await db().machines.get(m.id) : undefined
    const name = m.name.trim()
    let context = old?.context
    if (name && !context) {
      const rest = (await db().machines.toArray()).filter((x) => x.id !== m.id)
      const place = (await listGyms(true)).find((g) => g.id === m.gymId)?.name ?? ''
      // Si ese nombre ya se usaba como «qué máquina uso» en este ejercicio, se sigue con su historial.
      context = uniqueContext(name, place, rest.map((x) => x.context ?? '').filter(Boolean))
    }
    const row: Machine = { ...old, ...m, id: m.id ?? newId('maq'), name, ...(context ? { context } : {}), createdAt: old?.createdAt ?? Date.now(), updatedAt: Date.now() }
    await db().machines.put(row)
    return row
  })
}
export async function deleteMachine(id: string): Promise<void> {
  await db().transaction('rw', db().machines, db().machinePhotos, async () => {
    await db().machines.delete(id)
    await db().machinePhotos.delete(id)
  })
}
export const putMachinePhoto = (p: MachinePhoto): Promise<unknown> => db().machinePhotos.put(p)

/** La última máquina con la que se hizo cada ejercicio en ese lugar: la que se propone hoy, sin preguntar. */
function lastMachine(sessions: Session[], exerciseId: string, gymId: string, machines: Machine[]): Machine | undefined {
  const here = machines.filter((m) => m.gymId === gymId && m.name && !m.archivedAt && m.exerciseIds.includes(exerciseId))
  if (!here.length) return undefined
  const past = [...sessions].sort((a, b) => b.startedAt - a.startedAt)
  for (const s of past) for (const e of s.exercises) if (e.exerciseId === exerciseId && (e.gymId ?? BASE_GYM) === gymId) return here.find((m) => m.id === e.machineId)
  return here.length === 1 ? here[0] : undefined
}

/** Pone a un ejercicio recién creado el lugar y la máquina que tocan. */
export function placeExercise(e: SessionExercise, gym: Gym, machines: Machine[], sessions: Session[]): SessionExercise {
  const m = lastMachine(sessions, e.exerciseId, gym.id, machines)
  const context = contextAt(e.exerciseId, gym, m)
  return { ...e, ...(context ? { equipmentContext: context } : {}), ...(m ? { machineId: m.id } : {}), ...(gym.id === BASE_GYM ? {} : { gymId: gym.id }) }
}
