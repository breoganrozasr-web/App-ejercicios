import type { BodyWeightEntry, MeasureSite, MeasurementEntry } from './types'
import { formatDateShort, formatNumber } from './util'

/**
 * Objetivos corporales (1.20): un peso o una medida a los que se quiere llegar. Solo para adultos. No dicen cuánto comer, no ponen
 * fecha ni ritmo y no cambian la rutina. Un peso muy por debajo del de partida no se puede poner aquí.
 */
export type BodySite = 'weight' | MeasureSite
export interface BodyGoal { id: string; site: BodySite; target: number; from: string; start: { value: number; date: string } | null; status: 'active' | 'paused' | 'done' | 'archived'; doneAt: string | null; createdAt: number; updatedAt: number }
export const BODY_GOALS_META = 'bodyGoals'
export const BODY_SITE: Record<BodySite, string> = { weight: 'Peso corporal', waist: 'Cintura', hips: 'Cadera', chest: 'Pecho', arm: 'Brazo', thigh: 'Muslo', calf: 'Gemelo', neck: 'Cuello' }
export const cleanBodyGoals = (x: unknown): BodyGoal[] => (Array.isArray(x) ? (x as BodyGoal[]).filter((g) => g && typeof g.id === 'string' && g.site in BODY_SITE && typeof g.target === 'number' && g.target > 0) : [])
/** Lo más que se puede bajar de peso con un objetivo de la app. Más que eso, con un profesional. */
export const MAX_LOSS = 0.1

type Row = { value: number; date: string }
export function bodyRows(site: BodySite, weights: BodyWeightEntry[], measures: MeasurementEntry[]): Row[] {
  const l = site === 'weight' ? weights.filter((w) => !w.isDemo).map((w) => ({ value: w.kg, date: w.date })) : measures.filter((m) => m.site === site && !m.isDemo).map((m) => ({ value: m.cm, date: m.date }))
  return l.sort((a, b) => a.date.localeCompare(b.date))
}
export const unitOf = (site: BodySite) => (site === 'weight' ? 'kg' : 'cm')
export const bodyValue = (site: BodySite, v: number) => `${formatNumber(v)} ${unitOf(site)}`
export const bodyTitle = (g: Pick<BodyGoal, 'site' | 'target'>) => `${BODY_SITE[g.site]} · ${bodyValue(g.site, g.target)}`

export function tooLow(site: BodySite, target: number, start: number | null): boolean {
  return site === 'weight' && start !== null && target < start * (1 - MAX_LOSS)
}
export interface BodyGoalView { now: Row | null; met: string | null; state: string }
/** Se cumple al llegar al número desde el lado del que se partía. Sin punto de partida, al apuntar justo ese valor. */
export function bodyGoalView(g: BodyGoal, weights: BodyWeightEntry[], measures: MeasurementEntry[]): BodyGoalView {
  const rows = bodyRows(g.site, weights, measures), now = rows[rows.length - 1] ?? null
  const down = g.start ? g.target < g.start.value : false
  const hit = rows.find((r) => r.date >= g.from && (g.start ? (down ? r.value <= g.target : r.value >= g.target) : Math.abs(r.value - g.target) < 0.05) && !(g.start && r.date === g.start.date && r.value === g.start.value))
  const met = g.status === 'done' ? g.doneAt ?? hit?.date ?? null : hit?.date ?? null
  return { now, met, state: g.status === 'done' || met ? `Conseguido${met ? ` el ${formatDateShort(met)}` : ''}` : g.status === 'paused' ? 'En pausa' : g.status === 'archived' ? 'Archivado' : 'En marcha' }
}
