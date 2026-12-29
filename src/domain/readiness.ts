import type { Readiness } from './types'

/**
 * Preparación del día (EVIDENCIA, RV43). Autoevaluación breve; no es un diagnóstico.
 * - 'low' si dormiste mal (≤2), tienes la energía baja (≤2) o muchas agujetas (≥4).
 * - 1.17: también si estás muy cansado en general (≥4) o algo te molesta. Los dos son opcionales; las horas de sueño solo se guardan.
 * - 'ok' en otro caso.
 * Con 'low' se ofrece entrenar de forma más conservadora (sin buscar récords, +1 RIR, una serie menos opcional).
 */
export type ReadinessLevel = 'low' | 'ok'

export function readinessLevel(r: Readiness | null | undefined): ReadinessLevel | null {
  if (!r) return null
  if (r.quick) return r.quick === 'low' ? 'low' : 'ok'
  return r.sleep <= 2 || r.energy <= 2 || r.soreness >= 4 || (r.fatigue ?? 0) >= 4 || !!r.discomfort ? 'low' : 'ok'
}

export function readinessReasons(r: Readiness): string[] {
  const out: string[] = []
  if (r.quick) return r.quick === 'low' ? ['llegas flojo'] : []
  if (r.sleep <= 2) out.push('has dormido poco o mal')
  if (r.energy <= 2) out.push('tienes poca energía')
  if (r.soreness >= 4) out.push('tienes bastantes agujetas')
  if ((r.fatigue ?? 0) >= 4) out.push('estás cansado')
  if (r.discomfort) out.push('algo te molesta')
  return out
}

export const READINESS_SCALES = {
  sleep: { label: 'Sueño', lo: 'Muy mal', hi: 'Muy bien' },
  energy: { label: 'Energía', lo: 'Muy baja', hi: 'Muy alta' },
  soreness: { label: 'Agujetas', lo: 'Ninguna', hi: 'Muchas' },
} as const

/** Respuesta de un toque. La persona no ha puntuado nada: los números solo cumplen el formato y no se usan en las tendencias. */
export const QUICK: { id: NonNullable<Readiness['quick']>; label: string }[] = [{ id: 'good', label: 'Bien' }, { id: 'normal', label: 'Normal' }, { id: 'low', label: 'Flojo' }]
export const quickReadiness = (id: NonNullable<Readiness['quick']>, at: number): Readiness => ({ sleep: 3, energy: id === 'good' ? 4 : id === 'low' ? 2 : 3, soreness: 2, at, quick: id })

/** Lo contestado, en una línea. */
export function readinessText(r: Readiness): string {
  if (r.quick) return `llegabas ${r.quick === 'good' ? 'bien' : r.quick === 'low' ? 'flojo' : 'normal'}`
  const n = (x: number) => String(x).replace('.', ',')
  return [`sueño ${r.sleep}/5`, `energía ${r.energy}/5`, `agujetas ${r.soreness}/5`, r.fatigue ? `cansancio ${r.fatigue}/5` : '', r.motivation ? `ganas ${r.motivation}/5` : '', r.sleepHours ? `${n(r.sleepHours)} h de sueño` : '', r.lastHard ? { easy: 'el anterior fue fácil', ok: 'el anterior, bien', hard: 'el anterior se hizo duro' }[r.lastHard] : '', r.discomfort ? 'con una molestia' : ''].filter(Boolean).join(' · ')
}
