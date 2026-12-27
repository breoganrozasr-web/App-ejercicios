import { getExercise } from './catalog'
import { isTimePrescription } from './engine/prescription'
import { comparableExposures, compareTimes, historyFor, setsDone } from './engine/progression'
import { contextKey, conventionalWork } from './techniques'
import type { Session, SessionExercise, SetEntry } from './types'
import { formatNumber, timeLabel } from './util'

/** Una sola diferencia útil del día (E04): mismo ejercicio, material, rango, método y número de series. Si no la hay, nada. */
export interface SessionDiff { exerciseId: string; name: string; before: string; after: string; date: string; way: 'up' | 'same' }

const done = (e: SessionExercise) => conventionalWork(e.sets).filter((x) => x.completed)
function setsShort(sets: SetEntry[], lt: SessionExercise['loadTypeSnapshot']): string | null {
  if (lt === 'time') return sets.map((x) => timeLabel(x.durationSec)).join(' · ')
  const reps = sets.map((x) => x.reps ?? '?').join('/')
  const kg = sets.map((x) => (lt === 'assisted' ? x.assistKg : lt === 'bodyweight' ? x.assistKg ?? x.addedKg ?? 0 : x.weightKg))
  if (lt === 'band') return `${reps} rep`
  // Con cargas distintas dentro del día no se resume en una cifra: parecería que todas fueron con la misma.
  if (new Set(kg).size > 1 || kg[0] === null) return null
  return lt === 'bodyweight' && !kg[0] ? `${reps} rep` : `${formatNumber(kg[0])} kg · ${reps}`
}

export function sessionDiff(s: Session, finished: Session[]): SessionDiff | null {
  let same: SessionDiff | null = null
  const earlier = finished.filter((x) => x.startedAt < s.startedAt && x.id !== s.id)
  for (const e of s.exercises) {
    const p = e.prescription
    if (!p || e.painFlag || p.setGroups?.length) continue
    const now = setsDone(e)
    if (!now.done || now.done < now.planned) continue
    const time = isTimePrescription(p, getExercise(e.exerciseId))
    const ref = comparableExposures(historyFor(e.exerciseId, earlier, s.date, s.id), p, time, contextKey(e, s.exercises), 1)[0]
    if (!ref || ref.ex.painFlag || done(ref.ex).length !== done(e).length || setsDone(ref.ex).done < setsDone(ref.ex).planned) continue
    const { way } = compareTimes({ date: s.date, session: s, ex: e }, ref, p, time)
    if (way !== 'up' && way !== 'same') continue
    const [before, after] = [setsShort(done(ref.ex), ref.ex.loadTypeSnapshot), setsShort(done(e), e.loadTypeSnapshot)]
    if (!before || !after) continue
    const d: SessionDiff = { exerciseId: e.exerciseId, name: e.nameSnapshot, before, after, date: ref.date, way }
    if (way === 'up') return d
    same ??= d
  }
  return same
}
