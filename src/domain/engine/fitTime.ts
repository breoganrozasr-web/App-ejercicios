import { cardioPrescription } from '../cardio'
import { getExercise } from '../catalog'
import type { RoutineDay, RoutineExercise } from '../types'
import { dayDuration } from './analysis'

/**
 * Versión corta de una rutina (1.19): qué se quita, día a día y dicho antes de usarla. Los dos primeros ejercicios con peso de cada día
 * y sus series no se tocan. Se aprieta en este orden: cardio suave que acompaña a las pesas (nunca por debajo de 10 minutos), una
 * serie de los accesorios (nunca por debajo de dos), los intervalos que van tras las pesas (nunca por debajo de cuatro) y, si hace falta, el
 * último accesorio. Si ni así cabe, se dice.
 */
export interface ShortDay { dayId: string; name: string; before: number; after: number; changes: string[] }
export interface ShortVersion { days: RoutineDay[]; list: ShortDay[]; fits: boolean }

const ACCESSORY = 'isolation'
const name = (e: RoutineExercise) => getExercise(e.exerciseId)?.name ?? e.exerciseId
const isCardio = (e: RoutineExercise) => getExercise(e.exerciseId)?.pattern === 'cardio'

export function shorten(days: RoutineDay[], minutes: number): ShortVersion {
  const list: ShortDay[] = []
  let fits = true
  const out = days.map((d) => {
    const before = dayDuration(d).minutes
    if (before <= minutes) return d
    let cur = d
    const cut = new Map<string, number>(), gone: string[] = [], notes: string[] = []
    const long = () => dayDuration(cur).minutes > minutes
    const set = (uid: string, f: (e: RoutineExercise) => RoutineExercise) => { cur = { ...cur, exercises: cur.exercises.map((e) => (e.uid === uid ? f(e) : e)) } }
    const weights = d.exercises.filter((e) => !isCardio(e)), main = new Set(weights.slice(0, 2).map((e) => e.uid))
    for (const e of cur.exercises) {
      if (!long() || !isCardio(e) || !weights.length || e.prescription.cardio?.intervals) continue
      const hi = Math.round((e.prescription.timeMaxSec ?? 0) / 60)
      const to = Math.max(10, hi - (dayDuration(cur).minutes - minutes))
      if (to < hi) { set(e.uid, (x) => ({ ...x, prescription: { ...x.prescription, timeMinSec: Math.max(8, to - 5) * 60, timeMaxSec: to * 60 } })); notes.push(`${name(e)}: ${to} minutos en vez de ${hi}`) }
    }
    const order = () => cur.exercises.filter((e) => !isCardio(e) && !main.has(e.uid) && !e.prescription.setGroups?.length && !e.technique && !e.superset).reverse().sort((a, b) => Number(getExercise(b.exerciseId)?.category === ACCESSORY) - Number(getExercise(a.exerciseId)?.category === ACCESSORY))
    for (const e of order()) { if (!long()) break; if (e.prescription.sets > 2) { set(e.uid, (x) => ({ ...x, prescription: { ...x.prescription, sets: x.prescription.sets - 1 } })); cut.set(e.uid, (cut.get(e.uid) ?? 0) + 1) } }
    for (const e of cur.exercises) {
      const c = e.prescription.cardio
      if (!c?.intervals || !weights.length || !long()) continue
      let reps = c.intervals.reps
      while (long() && reps > 4) { reps--; const x = cardioPrescription(c.kind, [0, 0], { ...c.intervals, reps }); set(e.uid, (y) => ({ ...y, prescription: x })) }
      if (reps < c.intervals.reps) notes.push(`${name(e)}: ${reps} intervalos en vez de ${c.intervals.reps}`)
    }
    while (long()) {
      const last = order().find((e) => getExercise(e.exerciseId)?.category !== 'compound')
      if (!last || cur.exercises.length <= 2) break
      cur = { ...cur, exercises: cur.exercises.filter((e) => e.uid !== last.uid) }
      cut.delete(last.uid); gone.push(name(last))
    }
    for (const [uid, n] of cut) { const e = d.exercises.find((x) => x.uid === uid)!; notes.push(`${name(e)}: ${e.prescription.sets - n} series en vez de ${e.prescription.sets}`) }
    for (const g of gone) notes.push(`Sin ${g.charAt(0).toLowerCase() + g.slice(1)}`)
    const after = dayDuration(cur).minutes
    if (after > minutes) fits = false
    if (notes.length) list.push({ dayId: d.id, name: d.name, before, after, changes: notes })
    return cur
  })
  return { days: out, list, fits }
}
