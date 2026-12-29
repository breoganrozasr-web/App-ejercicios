import { median } from './pace'
import { readinessLevel } from './readiness'
import type { Session } from './types'
import { countText, formatNumber } from './util'

/**
 * Cómo vienes llegando (1.20). Compara tus últimas respuestas con las tuyas de antes: nada de porcentajes de recuperación, ni del músculo
 * ni del sistema nervioso, y nada de diagnósticos. Con pocas respuestas no se dice nada. Las de un solo toque cuentan como «bien»,
 * «normal» o «flojo», no como notas.
 */
export interface RecoveryLine { label: string; now: string; usual: string; way: 'worse' | 'same' | 'better' }
export interface RecoveryView { answers: number; lines: RecoveryLine[]; low: number; of: number; advice: { text: string; why: string } | null; pain: boolean }

const finished = (s: Session) => !s.isDemo && (s.status === 'completed' || s.status === 'partial')
const RECENT = 4

export function recoveryView(sessions: Session[], today: string): RecoveryView | null {
  const all = sessions.filter((s) => finished(s) && s.readiness && s.date <= today).sort((a, b) => b.startedAt - a.startedAt)
  if (all.length < 3) return null
  const now = all.slice(0, RECENT), old = all.slice(RECENT, RECENT + 16)
  const lines: RecoveryLine[] = []
  const take = (list: Session[], f: (r: NonNullable<Session['readiness']>) => number | null | undefined) => list.map((s) => f(s.readiness!)).filter((x): x is number => typeof x === 'number' && x > 0)
  const add = (label: string, f: (r: NonNullable<Session['readiness']>) => number | null | undefined, up: boolean, say: (n: number) => string, tol: number) => {
    const a = take(now, f), b = take(old, f)
    if (a.length < 2 || b.length < 4) return
    const x = median(a), y = median(b), d = (x - y) * (up ? 1 : -1)
    lines.push({ label, now: say(x), usual: say(y), way: Math.abs(x - y) < tol ? 'same' : d > 0 ? 'better' : 'worse' })
  }
  const five = (n: number) => `${formatNumber(n)} de 5`
  const real = <T,>(f: (r: NonNullable<Session['readiness']>) => T) => (r: NonNullable<Session['readiness']>) => (r.quick ? null : f(r))
  add('Horas de sueño', (r) => r.sleepHours, true, (n) => `${formatNumber(n)} h`, 0.75)
  add('Cómo dormiste', real((r) => r.sleep), true, five, 1)
  add('Energía', real((r) => r.energy), true, five, 1)
  add('Cansancio', (r) => r.fatigue, false, five, 1)
  add('Agujetas', real((r) => r.soreness), false, five, 1)
  add('Ganas de entrenar', (r) => r.motivation, true, five, 1)
  const low = now.filter((s) => readinessLevel(s.readiness) === 'low').length
  const hard = now.filter((s) => s.readiness!.lastHard === 'hard').length
  const pain = now.filter((s) => s.readiness!.discomfort).length >= 2
  const worse = lines.filter((l) => l.way === 'worse').length
  const advice = pain ? { text: 'Llevas varios días con una molestia', why: 'Evita lo que la provoca. Si no mejora o va a más, consúltalo con un profesional: la app no puede saber qué es.' }
    : low >= 3 || (low >= 2 && worse >= 2) ? { text: 'Unos días más suaves te pueden venir bien', why: `Llegaste con menos margen en ${low} de tus ${countText(now.length, 'última respuesta', 'últimas respuestas')}${worse ? ', y peor que lo tuyo habitual' : ''}. Quitar una serie por ejercicio o dejar más repeticiones sin hacer es suficiente; no hace falta parar.` }
      : hard >= 3 ? { text: 'Varios entrenamientos se te hicieron duros', why: 'Si además llegas cansado, prueba una semana con algo menos de peso o de series.' }
        : null
  return { answers: all.length, lines, low, of: now.length, advice, pain }
}
