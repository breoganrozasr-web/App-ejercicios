import { countSides, isBlock } from './techniques'
import type { Session, SessionExercise, SetEntry } from './types'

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

const previousRest = (s: Session, setId: string): Session['rest'] => {
  const p = s.rest?.prev
  return p && p.setId !== setId && s.exercises.some((e) => e.sets.some((x) => x.id === p.setId && x.completed)) ? p : null
}
/**
 * Quita la marca de UNA serie, que conserva lo escrito (salvo los kilos que molestaron: `pendingAgain`). Solo se para el
 * descanso si lo había empezado esa misma serie.
 */
export function unmarkSet(s: Session, exUid: string, setId: string): Session {
  return {
    ...s,
    exercises: s.exercises.map((e) => (e.uid === exUid ? { ...e, sets: e.sets.map((x) => (x.id === setId ? pendingAgain(x, painSince(s.exercises, e.exerciseId)) : x)) } : e)),
    // El descanso que ponía en marcha se va; si había otro corriendo de una serie que sigue hecha, vuelve con su hora de inicio.
    rest: s.rest?.setId === setId ? previousRest(s, setId) : s.rest,
  }
}

// ───────────────────────── Molestia marcada hoy (1.13.1) ─────────────────────────

const LOADS = ['weightKg', 'assistKg', 'addedKg'] as const
/**
 * Una serie sin hacer, sin kilos: ni los escritos ni los que se borraron (el próximo que se haga vuelve a servir de propuesta). En
 * un bloque, los que se estaban escribiendo para el tramo que toca; los tramos hechos no se tocan.
 */
function withoutLoad(s: SetEntry): SetEntry {
  if (s.block) return s.block.draft?.weightKg == null ? s : { ...s, block: { ...s.block, draft: { ...s.block.draft, weightKg: null } } }
  const { blank, ...rest } = s
  const left = (blank ?? []).filter((k) => !(LOADS as readonly string[]).includes(k))
  return { ...rest, weightKg: null, assistKg: null, addedKg: null, ...(left.length ? { blank: left } : {}) }
}
/**
 * Marca o quita la molestia de un ejercicio del entrenamiento abierto. Al marcarla, las series que quedan se vacían de kilos y se
 * guarda la hora: lo hecho antes ya no propone su peso. Lo hecho y los calentamientos no se tocan.
 */
export function togglePain(e: SessionExercise, at: number): SessionExercise {
  const { painAt: _was, ...rest } = e
  void _was
  if (e.painFlag) return { ...rest, painFlag: false }
  return { ...rest, painFlag: true, painAt: at, sets: e.sets.map((s) => (s.kind === 'work' && !s.completed ? withoutLoad(s) : s)) }
}
/**
 * Cuándo se marcó hoy una molestia en este ejercicio (aunque esté dos veces en la lista). Null: no se ha marcado. Si no consta la
 * hora (se marcó con una versión anterior), todo lo hecho cuenta como de antes.
 */
export function painSince(list: Pick<SessionExercise, 'exerciseId' | 'painFlag' | 'painAt'>[], exerciseId: string): number | null {
  const at = list.filter((e) => e.exerciseId === exerciseId && e.painFlag).map((e) => e.painAt ?? Infinity)
  return at.length ? Math.max(...at) : null
}
/** ¿Vale lo hecho en ese momento como referencia para lo que queda? Lo de antes de la molestia, no. */
export const afterPain = (since: number | null, doneAt: number | null): boolean => since === null || (doneAt !== null && doneAt > since)
/**
 * La serie `s` como una que queda por hacer: al desmarcarla, al duplicarla o al añadir otra igual. Si se hizo antes de la molestia
 * de hoy, va sin sus kilos, como las demás. Los de una sin hacer se escribieron después (al marcarla se vaciaron) y se conservan.
 */
export function pendingAgain(s: SetEntry, since: number | null): SetEntry {
  const before = s.kind === 'work' && s.completed && !isBlock(s) && !afterPain(since, s.completedAt)
  return { ...(before ? withoutLoad(s) : s), completed: false, completedAt: null }
}

/**
 * «Quitar una serie pendiente»: la última sin hacer y, si se apunta por lados, también la de su otro lado. Siempre queda una.
 * Null: no hay ninguna que quitar.
 */
export function dropOnePending(sets: SetEntry[]): SetEntry[] | null {
  const pending = sets.filter((s) => s.kind === 'work' && !s.completed && !s.block?.segments.length)
  const { full, extra } = countSides(pending)
  if (full + extra < 2) return null
  const last = pending[pending.length - 1]
  const mate = last.side === 'both' ? undefined : pending.filter((s) => s.side !== 'both' && s.side !== last.side).pop()
  return sets.filter((s) => s !== last && s !== mate)
}
