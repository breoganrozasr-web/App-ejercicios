import type { Session } from './types'

/**
 * Conserva las piezas que no han cambiado entre dos copias de una sesión (1.21). Cada cambio trabaja sobre una copia entera, para que
 * nada se modifique a medias; así, después, quien pinta sabe qué ejercicios son exactamente los de antes y no los repite. Lo que se
 * guarda es lo mismo, valor a valor.
 */
const same = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const ka = Object.keys(a), kb = Object.keys(b)
  // Una clave con undefined no es lo mismo que no tenerla: ante la duda, ha cambiado.
  return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
}
export function shareSession(prev: Session, next: Session): Session {
  const old = new Map(prev.exercises.map((e) => [e.uid, e]))
  const exercises = next.exercises.map((e) => { const o = old.get(e.uid); return o && same(o, e) ? o : e })
  const out = { ...next, exercises: exercises.length === prev.exercises.length && exercises.every((e, i) => e === prev.exercises[i]) ? prev.exercises : exercises } as Session
  for (const k of Object.keys(out) as (keyof Session)[]) if (k !== 'exercises' && typeof out[k] === 'object' && same(prev[k], out[k])) (out as unknown as Record<string, unknown>)[k] = prev[k]
  return out
}
