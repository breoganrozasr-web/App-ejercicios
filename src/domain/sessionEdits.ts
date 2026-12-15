import type { Session } from './types'

/** Cambios sobre un entrenamiento abierto (lógica pura, con pruebas). */

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

/**
 * Deshace SOLO el cambio que llevó de `prev` a `next`, dejando como está lo que se anotó después (`cur`).
 * Si lo que habría que deshacer ya se ha vuelto a tocar, devuelve null: no se borra nada sin avisar.
 */
export function undoEdit(prev: Session, next: Session, cur: Session): Session | null {
  const out: Session = { ...cur }
  const keys = new Set([...Object.keys(prev), ...Object.keys(next)]) as Set<keyof Session>
  for (const k of keys) {
    if (k === 'exercises' || k === 'updatedAt') continue
    if (!same(prev[k], next[k]) && same(cur[k], next[k])) Object.assign(out, { [k]: prev[k] })
  }
  const by = (s: Session) => new Map(s.exercises.map((e) => [e.uid, e]))
  const [p, n, c] = [by(prev), by(next), by(cur)]
  const touched = new Set([...p.keys(), ...n.keys()].filter((u) => !same(p.get(u), n.get(u))))
  for (const u of touched) if (!same(c.get(u), n.get(u))) return null
  const later = cur.exercises.map((e) => e.uid).filter((u) => !p.has(u) && !n.has(u))
  out.exercises = [...prev.exercises.map((e) => e.uid), ...later].flatMap((u) => {
    const e = touched.has(u) ? p.get(u) : c.get(u)
    return e ? [e] : []
  })
  return out
}

/** Quita la marca de UNA serie. Solo se para el descanso si lo había empezado esa misma serie. */
export function unmarkSet(s: Session, exUid: string, setId: string): Session {
  return {
    ...s,
    exercises: s.exercises.map((e) => (e.uid === exUid ? { ...e, sets: e.sets.map((x) => (x.id === setId ? { ...x, completed: false, completedAt: null } : x)) } : e)),
    rest: s.rest?.setId === setId ? null : s.rest,
  }
}
