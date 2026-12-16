import { supersetPartner } from './sessions'
import type { SessionExercise, SetEntry } from './types'

type Ex = Pick<SessionExercise, 'uid' | 'superset' | 'sets'>
const pendingWork = (e: Ex) => e.sets.some((s) => s.kind === 'work' && !s.completed)

/** Siguiente fila de un ejercicio: un calentamiento que te saltaste no vuelve a pedirse después de empezar a trabajar. */
function nextIn(e: Ex): SetEntry | undefined {
  const works = e.sets.some((s) => s.kind === 'work' && s.completed)
  const lastDone = e.sets.reduce((m, s, i) => (s.completed ? i : m), -1)
  if (works) return e.sets.find((s) => s.kind === 'work' && !s.completed)
  return e.sets.find((s, i) => !s.completed && i > lastDone) ?? e.sets.find((s) => s.kind === 'work' && !s.completed)
}

/**
 * La serie que toca ahora (1.9): se sigue con el ejercicio que estás haciendo, no con el primero de la lista. En una
 * superserie, tras A1 va A2 y, al cerrar la ronda, vuelve A1. Solo sirve para señalarla: no mueve la pantalla ni marca nada.
 */
export function nextUp(list: Ex[]): { uid: string; setId: string } | null {
  let at = -1
  let when = -1
  list.forEach((e, i) => e.sets.forEach((s) => { if (s.completed && (s.completedAt ?? 0) >= when) { when = s.completedAt ?? 0; at = i } }))
  if (at >= 0) {
    const p = supersetPartner(list, list[at].uid)
    if (p >= 0) {
      const [a, b] = p > at ? [list[at], list[p]] : [list[p], list[at]]
      const wa = a.sets.filter((s) => s.kind === 'work')
      const wb = b.sets.filter((s) => s.kind === 'work')
      const started = wa.some((s) => s.completed) || wb.some((s) => s.completed)
      if (started) {
        for (let r = 0; r < Math.max(wa.length, wb.length); r++) {
          if (wa[r] && !wa[r].completed) return { uid: a.uid, setId: wa[r].id }
          if (wb[r] && !wb[r].completed) return { uid: b.uid, setId: wb[r].id }
        }
      }
    }
  }
  const order = at < 0 ? list : [list[at], ...list.slice(at + 1), ...list.slice(0, at)]
  const e = order.find(pendingWork)
  const s = e && nextIn(e)
  return e && s ? { uid: e.uid, setId: s.id } : null
}
