import { getExercise } from './catalog'
import { comparableExposures, compareTimes, historyFor, isStalled, marginOf, type HistoryItem } from './engine/progression'
import { isTimePrescription } from './engine/prescription'
import { readinessLevel } from './readiness'
import { contextKey, conventionalWork } from './techniques'
import type { Session } from './types'
import { addDays, countText, daysBetween } from './util'

/**
 * Cómo va un ejercicio (1.20). Distingue qué ha cambiado —peso, repeticiones, esfuerzo, técnica que tú has dicho— y cuándo no se puede
 * comparar. Repetir lo mismo tres veces no demuestra nada: se dice «igual» y se dan cosas que mirar, sin añadir series ni cambiar el
 * ejercicio solo. Usa las mismas comparaciones que el entrenamiento; no recalcula ninguna sesión.
 */
export type EvolutionKind = 'load' | 'reps' | 'effort' | 'technique' | 'steady' | 'down' | 'context' | 'nodata'
export interface EvolutionOption { id: 'keep' | 'rest' | 'rir' | 'step' | 'form' | 'plan' | 'ease' | 'variant'; text: string; why: string }
export interface Evolution {
  kind: EvolutionKind
  title: string
  text: string
  /** Días comparables que se han mirado. */
  days: number
  options: EvolutionOption[]
  /** Lo que no se puede saber con esto. */
  unsure: string | null
}
export const EVOLUTION_LABEL: Record<EvolutionKind, string> = { load: 'Más peso', reps: 'Más repeticiones', effort: 'Menos esfuerzo', technique: 'Mejor técnica', steady: 'Se mantiene', down: 'Va a menos', context: 'No comparable', nodata: 'Faltan días' }

/** Descanso real medio entre series normales del día, en segundos. null si no hay horas. */
function restOf(h: HistoryItem): number | null {
  const t = conventionalWork(h.ex.sets).filter((x) => x.completed && x.completedAt).map((x) => x.completedAt as number).sort((a, b) => a - b)
  const gaps = t.slice(1).map((x, i) => (x - t[i]) / 1000).filter((g) => g > 20 && g < 900)
  return gaps.length ? gaps.reduce((a, g) => a + g, 0) / gaps.length : null
}
const formOf = (h: HistoryItem) => h.ex.form ?? null

export function evolutionOf(exerciseId: string, sessions: Session[], today: string): Evolution | null {
  const all = historyFor(exerciseId, sessions.filter((s) => !s.isDemo))
  const h = all.filter((x) => x.ex.prescription)
  const last = h[0]
  if (!last?.ex.prescription) return null
  const p = last.ex.prescription, ex = getExercise(exerciseId)
  if (['cardio', 'mobility', 'power'].includes(ex?.pattern ?? '')) return null
  const time = isTimePrescription(p, ex)
  const ctx = contextKey(last.ex, last.session.exercises)
  const list = comparableExposures(h, p, time, ctx, 6)
  const [now, before] = list
  const recent = h.filter((x) => x.date >= addDays(today, -56))
  if (!now || !before) {
    // Hay días, pero con otra máquina, otras series u otro rango: no es estancamiento, es que no se puede comparar.
    const other = recent.length >= 2
    return other
      ? { kind: 'context', title: 'Ha cambiado cómo lo haces', text: 'Los últimos días tienen otra máquina, otras series u otro rango, o alguna serie sin hacer. Comparar esos kilos no diría nada.', days: list.length, options: [], unsure: null }
      : { kind: 'nodata', title: 'Faltan días para saberlo', text: 'Con dos días iguales en material, series y rango se podrá comparar.', days: list.length, options: [], unsure: null }
  }
  if (daysBetween(before.date, now.date) >= 21) return { kind: 'context', title: 'Vuelves de un parón', text: `Entre los dos últimos días comparables pasaron ${daysBetween(before.date, now.date)}. Lo normal es que cueste volver al punto de antes.`, days: list.length, options: [{ id: 'keep', text: 'Seguir igual', why: 'Un par de semanas suelen aclararlo.' }], unsure: null }
  const c = compareTimes(now, before, p, time)
  const a = marginOf(conventionalWork(now.ex.sets).filter((x) => x.completed), p), b = marginOf(conventionalWork(before.ex.sets).filter((x) => x.completed), p)
  const kg = now.ex.loadTypeSnapshot !== 'bodyweight' && now.ex.loadTypeSnapshot !== 'band' && !time
  const base = { days: list.length, options: [] as EvolutionOption[], unsure: a.known.length ? null : 'Sin el RIR apuntado no se sabe si te costó más o menos.' }
  const said = formOf(now) === 'better' && c.way !== 'down'
  const alsoForm = said ? ' Y apuntaste mejor técnica.' : ''
  if (c.way === 'up') {
    if (/margen/.test(c.text)) return { ...base, kind: 'effort', title: 'Lo mismo, con menos esfuerzo', text: `Los mismos kilos y repeticiones que la vez anterior, con más margen${b.min !== null && a.min !== null ? ` (RIR ${b.min} → ${a.min})` : ''}. También es mejorar.${alsoForm}` }
    const harder = a.min !== null && b.min !== null && b.min - a.min >= 2
    const load = kg && /^de /.test(c.text)
    return { ...base, kind: load ? 'load' : 'reps', title: load ? 'Subes de peso' : time ? 'Aguantas más' : 'Haces más repeticiones', text: `${c.text.charAt(0).toUpperCase()}${c.text.slice(1)} que la vez anterior.${harder ? ' Con menos margen que antes: parte de la mejora puede ser que apretaste más.' : ''}${alsoForm}`.replace(/(de .+ a .+) que la vez anterior/, '$1') }
  }
  if (c.way === 'mixed') return { ...base, kind: 'context', title: 'No se puede decir si es mejor', text: `La última vez, ${c.text}. Cambian a la vez el peso y las repeticiones.` }
  if (said) return { ...base, kind: 'technique', title: 'Igual en kilos, mejor técnica', text: 'Lo apuntaste tú. Los números no lo recogen, pero cuenta: con el gesto más limpio, el peso suele venir detrás.' }

  const third = list[2]
  const downTwice = c.way === 'down' && third && compareTimes(before, third, p, time).way === 'down'
  const options: EvolutionOption[] = []
  const rests = list.slice(0, 3).map(restOf).filter((x): x is number => x !== null)
  const shortRest = rests.length >= 2 && rests.reduce((x, y) => x + y, 0) / rests.length < p.restSec * 0.8
  const tough = list.slice(0, 3).filter((x) => readinessLevel(x.session.readiness) === 'low' || x.session.tolerance?.difficulty === 'very_hard').length
  const pain = list.slice(0, 3).some((x) => x.ex.painFlag)
  const late = list.slice(0, 3).filter((x) => { const i = x.session.exercises.findIndex((e) => e.uid === x.ex.uid); return x.session.exercises.length >= 4 && i >= x.session.exercises.length - 2 }).length >= 2
  options.push({ id: 'keep', text: 'Seguir igual', why: c.way === 'down' ? 'Un día peor es normal. Con uno más se verá.' : 'Mantener es avanzar despacio: no siempre se puede subir.' })
  if (pain) options.push({ id: 'ease', text: 'Bajar el peso mientras moleste', why: 'Marcaste una molestia en estos días. Si sigue, consúltalo con un profesional.' })
  if (shortRest) options.push({ id: 'rest', text: `Descansar los ${Math.round(p.restSec / 30) / 2} min previstos`.replace('.', ','), why: `Entre serie y serie estás pasando bastante menos.` })
  if (!pain && tough >= 2) options.push({ id: 'ease', text: 'Una semana más tranquila', why: 'Llegaste cansado o lo terminaste muy justo en al menos dos de los tres últimos días.' })
  if (a.atLimit && b.atLimit) options.push({ id: 'rir', text: 'Dejar alguna repetición sin hacer', why: 'Llegas al límite en alguna serie todos los días. Las siguientes series lo notan.' })
  else if (!a.known.length) options.push({ id: 'rir', text: 'Apuntar el RIR', why: 'Con eso se ve si repites lo mismo costándote menos.' })
  else if ((a.min ?? 0) > p.rirMax) options.push({ id: 'rir', text: 'Acercarte un poco más al objetivo', why: `Te sobran más repeticiones de las previstas (RIR ${p.rirMin}–${p.rirMax}).` })
  if (kg && c.way === 'same' && conventionalWork(now.ex.sets).some((x) => (x.reps ?? 0) >= p.repMax)) options.push({ id: 'step', text: 'Subir menos de cada vez', why: 'Si el salto de peso se te hace grande, prueba con discos pequeños o sube primero una repetición.' })
  if (late) options.push({ id: 'plan', text: 'Hacerlo antes', why: 'Suele ser de lo último del entrenamiento y llegas cansado.' })
  options.push({ id: 'form', text: 'Repasar la técnica y la máquina', why: 'Un asiento, un agarre o un recorrido distintos cambian los kilos.' })
  if (list.length >= 6 && list.slice(0, 5).every((x, i) => compareTimes(x, list[i + 1], p, time).way !== 'up')) options.push({ id: 'variant', text: 'Valorar otra variante', why: `Llevas ${countText(6, 'día', 'días')} comparables sin mejorar. No hace falta si te va bien con él.` })
  const top = options.slice(0, 4)
  if (c.way === 'down') return { ...base, kind: 'down', title: downTwice ? 'Dos veces seguidas a menos' : 'La última vez, algo menos', text: `${c.text.charAt(0).toUpperCase()}${c.text.slice(1)} respecto a la vez anterior.`, options: downTwice ? top : top.slice(0, 2) }
  const three = isStalled(h, p, last.ex.loadTypeSnapshot, time, ctx)
  return { ...base, kind: 'steady', title: three ? 'Llevas tres veces igual' : 'Se mantiene', text: three ? 'Con el mismo material, series y rango. Puede ser normal: tres días no bastan para decir que te has estancado.' : 'Igual que la vez anterior.', options: three ? top : [] }
}
