import { db } from '../data/db'

/** La última imagen propia de un ejercicio. */
export async function ownImage(exerciseId: string) {
  const list = await db().userMedia.where('exerciseId').equals(exerciseId).filter((m) => m.kind === 'image').sortBy('createdAt')
  return list[list.length - 1]
}
