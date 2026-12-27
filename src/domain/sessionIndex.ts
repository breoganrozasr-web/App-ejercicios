import type { Session, SessionExercise } from './types'

interface Entry { session: Session; ex: SessionExercise }
const byExercise = new WeakMap<Session[], { n: number; last: Session | undefined; map: Map<string, Entry[]> }>()
/**
 * Dónde sale cada ejercicio en una lista de sesiones, en una sola pasada. Solo guarda la posición: estado, fecha y series se
 * miran cada vez, así que corregir una sesión no deja nada viejo. Con años de historial, cada ejercicio la recorría entera.
 */
export function entriesOf(sessions: Session[], exerciseId: string): Entry[] {
  let hit = byExercise.get(sessions)
  if (!hit || hit.n !== sessions.length || hit.last !== sessions[sessions.length - 1]) {
    const map = new Map<string, Entry[]>()
    for (const session of sessions) for (const ex of session.exercises) { const l = map.get(ex.exerciseId); if (l) l.push({ session, ex }); else map.set(ex.exerciseId, [{ session, ex }]) }
    hit = { n: sessions.length, last: sessions[sessions.length - 1], map }
    byExercise.set(sessions, hit)
  }
  return hit.map.get(exerciseId) ?? []
}
