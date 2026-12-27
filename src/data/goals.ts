import { refreshGoals } from '../domain/goals'
import type { PersonalGoal } from '../domain/types'
import { newId, toLocalDate } from '../domain/util'
import { db } from './db'

export const listGoals = (): Promise<PersonalGoal[]> => db().goals.toArray()

export async function saveGoal(g: Omit<PersonalGoal, 'id' | 'createdAt' | 'updatedAt' | 'status'> & Partial<Pick<PersonalGoal, 'id' | 'createdAt' | 'status'>>): Promise<PersonalGoal> {
  const now = Date.now()
  const row: PersonalGoal = { status: 'active', createdAt: now, ...g, id: g.id ?? newId('goal'), updatedAt: now }
  await db().goals.put(row)
  return row
}

/** Marca cumplidos o reabre según el historial. Se llama al guardar un entrenamiento y al abrir los objetivos. */
export async function syncGoals(): Promise<PersonalGoal[]> {
  return db().transaction('rw', db().goals, db().sessions, db().bodyweight, async () => {
    const goals = await db().goals.toArray()
    if (!goals.some((g) => g.status === 'active' || g.status === 'done')) return []
    const changed = refreshGoals(goals, await db().sessions.toArray(), toLocalDate(), Date.now(), await db().bodyweight.toArray())
    if (changed.length) await db().goals.bulkPut(changed)
    return changed.filter((g) => g.status === 'done')
  })
}
