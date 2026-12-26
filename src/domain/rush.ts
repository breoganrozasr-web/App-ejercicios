import { getExercise } from './catalog'
import { REGION_LABEL, contributionOf, muscleMapFor } from './engine/contribution'
import { supersetPartner } from './sessions'
import { pendingMinutes } from './timeLeft'
import type { Region, Session, SessionExercise, SetEntry, TrimmedWork } from './types'

/**
 * «Tengo prisa» (M06). Recorta solo hoy y solo lo pendiente: primero series de los accesorios, después accesorios enteros y al
 * final series de los básicos. Nunca toca lo hecho, lo protegido, un bloque empezado, los descansos ni la rutina.
 */
export interface RushLine { uid: string; name: string; /** Series de trabajo que se dejan. */ off: number; left: number; whole: boolean }
export interface RushPlan {
  session: Session
  before: number
  after: number
  fits: boolean
  lines: RushLine[]
  /** Músculos con trabajo directo previsto que hoy se quedarían sin ninguna serie. */
  lost: string[]
}

const isWork = (x: SetEntry) => x.kind === 'work'
const free = (x: SetEntry) => isWork(x) && !x.completed && !x.block?.segments.length
const workOf = (e: SessionExercise) => e.sets.filter(isWork).length
const doneOf = (e: SessionExercise) => e.sets.filter((x) => isWork(x) && (x.completed || (x.block?.segments.length ?? 0) > 0)).length

function regions(s: Pick<Session, 'exercises' | 'engineVersion' | 'routineVersionId'>, list: SessionExercise[]): Set<Region> {
  const out = new Set<Region>()
  for (const e of list) if (e.sets.some(isWork)) for (const c of contributionOf(e.exerciseId, muscleMapFor(s as Session)).items) if (c.weight === 1) out.add(c.region)
  return out
}

/** Quita la última serie libre; si se apunta por lados, también la de su otro lado. */
function dropOne(e: SessionExercise): SessionExercise | null {
  const last = [...e.sets].reverse().find(free)
  if (!last || workOf(e) <= 1) return null
  const mate = last.side === 'both' ? undefined : [...e.sets].reverse().find((x) => free(x) && x !== last && x.side !== 'both' && x.side !== last.side)
  const sets = e.sets.filter((x) => x !== last && x !== mate)
  return sets.some(isWork) ? { ...e, sets } : null
}

export function rushPlan(s: Session, minutes: number, keep: string[] = [], factor = 1): RushPlan {
  const cost = (list: SessionExercise[]) => pendingMinutes({ exercises: list }) * factor
  const before = cost(s.exercises)
  let list = s.exercises
  const order = s.exercises.map((e) => e.uid)
  const kept = new Set(keep)
  for (const u of keep) { const p = supersetPartner(s.exercises, u); if (p >= 0) kept.add(s.exercises[p].uid) }
  // Básico principal: las referencias de fuerza y el primer multiarticular del día.
  const main = new Set(s.exercises.filter((e) => e.prescription?.reference).map((e) => e.uid))
  const first = s.exercises.find((e) => getExercise(e.exerciseId)?.category === 'compound')
  if (first) main.add(first.uid)
  const accessory = (e: SessionExercise) => getExercise(e.exerciseId)?.category !== 'compound'
  const lowFirst = () => [...list].reverse().sort((a, b) => Number(accessory(b)) - Number(accessory(a)))
  const over = () => cost(list) > minutes + 0.01
  const shave = (pick: (e: SessionExercise) => boolean, floor: number): boolean => {
    for (const e of lowFirst()) {
      if (kept.has(e.uid) || !pick(e) || workOf(e) <= floor) continue
      const p = supersetPartner(list, e.uid)
      const both = p >= 0 ? [e.uid, list[p].uid] : [e.uid]
      if (p >= 0 && (kept.has(list[p].uid) || workOf(list[p]) <= floor)) continue
      const next = list.map((x) => (both.includes(x.uid) ? dropOne(x) ?? x : x))
      if (next.some((x, i) => x !== list[i])) { list = next; return true }
    }
    return false
  }
  const drop = (pick: (e: SessionExercise) => boolean): boolean => {
    for (const e of lowFirst()) {
      if (kept.has(e.uid) || main.has(e.uid) || !pick(e)) continue
      const p = supersetPartner(list, e.uid)
      const both = p >= 0 ? [list.find((x) => x.uid === e.uid)!, list[p]] : [e]
      if (both.some((x) => doneOf(x) > 0 || kept.has(x.uid) || main.has(x.uid))) continue
      // Lo empezado (un calentamiento hecho) tampoco se quita entero.
      if (both.some((x) => x.sets.some((y) => y.completed))) continue
      list = list.filter((x) => !both.some((y) => y.uid === x.uid))
      return true
    }
    return false
  }
  const steps: (() => boolean)[] = [
    () => shave(accessory, 2),
    () => drop(accessory),
    () => shave((e) => !accessory(e) && !main.has(e.uid), 2),
    () => shave((e) => main.has(e.uid), 2),
    () => drop((e) => !accessory(e)),
    () => shave(() => true, 1),
  ]
  for (const step of steps) while (over() && step()) { /* un recorte cada vez, hasta que quepa */ }

  const now = new Map(list.map((e) => [e.uid, e]))
  const lines: RushLine[] = []
  const trimmed: TrimmedWork = { at: 0, minutes, sets: [], exercises: [] }
  s.exercises.forEach((e, index) => {
    const x = now.get(e.uid)
    const off = workOf(e) - (x ? workOf(x) : 0)
    if (!off) return
    lines.push({ uid: e.uid, name: e.nameSnapshot, off, left: x ? workOf(x) : 0, whole: !x })
    if (!x) trimmed.exercises.push({ index, exercise: e })
    else trimmed.sets.push({ exUid: e.uid, sets: e.sets.filter((y) => !x.sets.includes(y)) })
  })
  const had = regions(s, s.exercises)
  const has = regions(s, list)
  const merged = mergeTrimmed(s.trimmed, trimmed)
  return {
    session: { ...s, exercises: order.flatMap((u) => now.get(u) ?? []), ...(lines.length ? { trimmed: merged } : {}) },
    before, after: cost(list), fits: !over(), lines, lost: [...had].filter((r) => !has.has(r)).map((r) => REGION_LABEL[r]),
  }
}

function mergeTrimmed(a: TrimmedWork | null | undefined, b: TrimmedWork): TrimmedWork {
  if (!a) return b
  const sets = [...a.sets]
  for (const x of b.sets) {
    const i = sets.findIndex((y) => y.exUid === x.exUid)
    if (i < 0) sets.push(x)
    else sets[i] = { ...sets[i], sets: [...sets[i].sets, ...x.sets] }
  }
  return { at: b.at, minutes: b.minutes, sets, exercises: [...a.exercises, ...b.exercises] }
}

/** Recupera lo que se quitó con prisa, sin tocar lo anotado después. */
export function restoreTrimmed(s: Session): Session {
  const t = s.trimmed
  if (!t) return s
  let exercises = s.exercises.map((e) => {
    const back = t.sets.find((x) => x.exUid === e.uid)
    return back ? { ...e, sets: [...e.sets, ...back.sets.filter((x) => !e.sets.some((y) => y.id === x.id))] } : e
  })
  for (const { index, exercise } of [...t.exercises].sort((a, b) => a.index - b.index)) if (!exercises.some((e) => e.uid === exercise.uid)) exercises = [...exercises.slice(0, index), exercise, ...exercises.slice(index)]
  return { ...s, exercises, trimmed: null }
}
