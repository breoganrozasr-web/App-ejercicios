import { sameScheme, type HistoryItem } from './engine/progression'
import { contextKey, conventionalWork } from './techniques'
import type { LoadType, SetEntry } from './types'
import { formatNumber, timeLabel } from './util'

/** Antes, ahora y diferencia de un ejercicio (1.16). Solo compara días hechos igual: mismo material, forma de hacerlo y rango. */
export interface BeforeAfter { before: string; beforeDate: string; now: string; nowDate: string; /** null = cambian peso y repeticiones a la vez: no hay una sola cifra que lo resuma. */ diff: string | null; better: boolean; days: number }

const loadOf = (x: SetEntry, lt: LoadType) => (lt === 'assisted' ? x.assistKg ?? x.weightKg : lt === 'bodyweight' ? x.addedKg ?? 0 : x.weightKg)
/** La mejor serie de un día: más peso (o menos ayuda) y, a igual peso, más repeticiones. */
export function bestOfDay(sets: SetEntry[], lt: LoadType): SetEntry | null {
  const ok = conventionalWork(sets).filter((x) => x.completed && (lt === 'time' ? x.durationSec !== null : x.reps !== null && (lt === 'band' || lt === 'bodyweight' || loadOf(x, lt) !== null)))
  const v = (x: SetEntry) => (lt === 'time' ? x.durationSec ?? 0 : (lt === 'assisted' ? -(loadOf(x, lt) ?? 0) : lt === 'band' ? 0 : loadOf(x, lt) ?? 0) * 1000 + (x.reps ?? 0))
  return ok.reduce<SetEntry | null>((m, x) => (!m || v(x) > v(m) ? x : m), null)
}
export function setLabel(x: SetEntry, lt: LoadType): string {
  if (lt === 'time') return timeLabel(x.durationSec)
  const kg = loadOf(x, lt)
  if (lt === 'band' || (lt === 'bodyweight' && !kg)) return `${x.reps} ${x.reps === 1 ? 'repetición' : 'repeticiones'}`
  return `${lt === 'bodyweight' ? '+' : ''}${formatNumber(kg)}\u00a0kg${lt === 'assisted' ? ' de ayuda' : ''} × ${x.reps}`
}

export function beforeAfter(items: HistoryItem[], from: string, time: boolean): BeforeAfter | null {
  const list = [...items].filter((h) => h.date >= from && !h.ex.painFlag).sort((a, b) => (a.date < b.date ? 1 : -1))
  const last = list[0]
  if (!last) return null
  const lt = last.ex.loadTypeSnapshot
  const now = bestOfDay(last.ex.sets, lt)
  if (!now) return null
  const key = contextKey(last.ex, last.session.exercises)
  const same = list.slice(1).filter((h) => h.date < last.date && h.ex.loadTypeSnapshot === lt && contextKey(h.ex, h.session.exercises) === key && (last.ex.prescription && h.ex.prescription ? sameScheme(h.ex.prescription, last.ex.prescription, time) : !last.ex.prescription === !h.ex.prescription))
  const rows = same.map((h) => ({ h, x: bestOfDay(h.ex.sets, lt) })).filter((r): r is { h: HistoryItem; x: SetEntry } => !!r.x)
  if (!rows.length) return null
  // El primer día del periodo con las mismas repeticiones da la diferencia más limpia; si no lo hay, el primero comparable.
  const pick = [...rows].reverse().find((r) => lt !== 'time' && r.x.reps === now.reps) ?? rows[rows.length - 1]
  const [a, b] = [pick.x, now]
  const kg = (loadOf(b, lt) ?? 0) - (loadOf(a, lt) ?? 0)
  const reps = (b.reps ?? 0) - (a.reps ?? 0)
  const sign = (n: number, u: string) => `${n > 0 ? '+' : '−'}${formatNumber(Math.abs(Math.round(n * 100) / 100))} ${u}`
  let diff: string | null
  let better: boolean
  if (lt === 'time') { const d = (b.durationSec ?? 0) - (a.durationSec ?? 0); diff = d ? sign(d, 's') : 'igual'; better = d > 0 }
  else if (lt !== 'band' && kg !== 0 && reps === 0) { diff = sign(kg, 'kg'); better = lt === 'assisted' ? kg < 0 : kg > 0 }
  else if (kg === 0 || lt === 'band') { diff = reps ? sign(reps, Math.abs(reps) === 1 ? 'repetición' : 'repeticiones') : 'igual'; better = reps > 0 }
  else { diff = null; better = (lt === 'assisted' ? kg < 0 : kg > 0) && reps > 0 }
  return { before: setLabel(a, lt), beforeDate: pick.h.date, now: setLabel(b, lt), nowDate: last.date, diff, better, days: rows.length + 1 }
}
