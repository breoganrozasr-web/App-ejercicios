import { defaultIncrement, nextLoad } from './engine/progression'
import type { Increments, LoadType } from './types'
import { formatNumber, round2 } from './util'

/**
 * Botones − y + del peso (1.9). Suben y bajan el salto REAL: el que hayas puesto en ese ejercicio o, si no, el de tu
 * material. Sin un salto conocido no hay botones: se escribe a mano.
 */
export function weightStep(lt: LoadType, inc: Increments, override?: number): number | null {
  if (lt === 'time' || lt === 'band') return null
  const s = override && override > 0 ? override : defaultIncrement(lt, inc)
  return Number.isFinite(s) && s > 0 ? s : null
}

/**
 * El siguiente peso que de verdad se puede poner. Barra: se suma el salto a lo que lleves (62,5 + 2,5 = 65) y no baja de
 * la barra vacía. Máquinas, poleas y mancuernas: el escalón de al lado, aunque lo escrito caiga entre dos.
 */
export function bumpWeight(current: number, dir: 1 | -1, step: number, lt: LoadType, barKg = 0): number {
  if (dir === 1) return nextLoad(current, step, lt)
  if (lt === 'barbell_total') return current >= barKg ? Math.max(barKg, round2(current - step)) : Math.max(0, round2(current - step))
  const k = current / step
  const aligned = Math.abs(k - Math.round(k)) < 1e-6
  return Math.max(0, round2((aligned ? Math.round(k) - 1 : Math.floor(k)) * step))
}

/** Qué significa ese salto, en tres palabras. */
export function stepNote(lt: LoadType, step: number, assist: boolean): string {
  if (assist || lt === 'assisted') return 'Con menos ayuda es más difícil'
  if (lt === 'barbell_total') return `${formatNumber(round2(step / 2))} kg por lado`
  if (lt === 'dumbbell_each') return 'en cada mancuerna'
  return ''
}
