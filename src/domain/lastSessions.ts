import { LOAD_LABEL } from './catalog/exercises'
import { sameScheme, type HistoryItem } from './engine/progression'
import type { LoadType, Prescription } from './types'

export interface PastLabel { item: HistoryItem; why: string }

/**
 * «Última vez» desplegada (1.9): las tres últimas veces que se pueden comparar con hoy (mismo rango, mismo material y
 * misma forma de anotar el peso). Lo hecho de otra manera se enseña aparte y con su motivo, sin flechas ni récords.
 */
export function lastSessions(history: HistoryItem[], now: { p: Prescription | null; time: boolean; lt: LoadType; context?: string }, max = 3): { same: HistoryItem[]; other: PastLabel[] } {
  const same: HistoryItem[] = []
  const other: PastLabel[] = []
  for (const h of history) {
    const why: string[] = []
    if (h.ex.loadTypeSnapshot !== now.lt) why.push(`anotado en ${LOAD_LABEL[h.ex.loadTypeSnapshot].field.toLowerCase()}`)
    if ((h.ex.equipmentContext ?? null) !== (now.context ?? null)) why.push(h.ex.equipmentContext ? `con «${h.ex.equipmentContext}»` : 'sin material apuntado')
    const rx = h.ex.prescription
    if (now.p && rx && !sameScheme(rx, now.p, now.time)) why.push(now.time ? `${rx.timeMinSec ?? '?'}–${rx.timeMaxSec ?? '?'} s` : `a ${rx.repMin}–${rx.repMax} repeticiones`)
    if (!why.length) { if (same.length < max) same.push(h) }
    else if (other.length < 2) other.push({ item: h, why: why.join(', ') })
    if (same.length >= max && other.length >= 2) break
  }
  return { same, other }
}
