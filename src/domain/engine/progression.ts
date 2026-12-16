import { getExercise } from '../catalog'
import { groupPrescription } from '../setGroups'
import type { SetGroup } from '../types'
import { blockModified, blockText, blocksOf, contextKey, conventionalWork, segmentLoad } from '../techniques'
import type { Exercise, Increments, LoadType, Prescription, Session, SessionExercise, SetEntry } from '../types'
import { daysBetween, formatNumber, round2 } from '../util'
import { INCREMENT_REVIEW_FRACTION, RETURN_AFTER_DAYS, STALL_EXPOSURES } from './params'
import { isTimePrescription } from './prescription'

/**
 * Doble progresión (docs/EVIDENCIA.md · R10 y matriz de la 1.11). Se decide en este orden:
 *  1. Salud, dolor, pausa, vuelta, familiarización y contexto distinto (otra máquina, otro rango…): no se propone subir.
 *  2. Las series previstas tienen que estar todas hechas y con sus datos. El calentamiento y los bloques no cuentan.
 *  3. Margen: un RIR conocido por debajo del objetivo, o un 0, manda sobre los que faltan. Un vacío es «no se sabe».
 *  4. Todas arriba del rango y con margen anotado → siguiente peso REAL disponible, desde el principio del rango.
 *  5. Todas arriba pero sin saber el margen, con un salto mayor del 10 % o en un día flojo → se queda el peso conocido y el
 *     siguiente va aparte (`alt…`): solo se usa si la persona lo elige.
 *  - Con pesos distintos en las series no hay una subida común: cada fila conserva el suyo.
 *  - Isométricos: tiempo dentro del rango y luego variante; sin RIR.
 *  - Nunca modifica datos históricos ni marca series: solo devuelve una recomendación.
 */

export type SuggestionKind =
  | 'first_time'
  | 'increase'
  | 'increase_optional'
  | 'increment_review'
  | 'repeat'
  | 'mixed_loads'
  | 'check_data'
  | 'harder_variant'
  | 'reduce_assistance'
  | 'more_time'
  | 'return_after_break'
  | 'stalled'
  | 'familiarization'
  | 'scheme_changed'
  | 'context_changed'
  | 'paused_pain'
  | 'paused_scope'
  | 'cardio'

export interface Suggestion {
  kind: SuggestionKind
  title: string
  detail: string
  targetWeightKg?: number
  targetAssistKg?: number
  targetAddedKg?: number
  /**
   * Opción que la app no puede decidir sola (subir sin saber el margen, un salto grande, bajar un poco…). Nunca se
   * precarga ni la confirma el ✓: se adopta con su propio toque.
   */
  altWeightKg?: number
  altAssistKg?: number
  altAddedKg?: number
  altReason?: AltReason
  /** Cambio del siguiente peso respecto al actual, en %. */
  incrementPct?: number
  /** No hay una referencia válida para hoy (otro rango, otra máquina, una pausa): no se propone ningún peso anterior. */
  fresh?: boolean
  /** Para la línea corta: por qué se repite el peso. */
  cue?: 'reps' | 'limit_last' | 'limit' | 'margin' | 'sets' | 'side'
  /** Días sin hacer el ejercicio, si ya es una pausa. */
  gapDays?: number
  targetReps?: [number, number]
  targetTimeSec?: number
  harderExerciseId?: string
  /** Opciones de ayuda (estancamiento). */
  options?: string[]
  basedOnDate?: string
}

/** Por qué la opción no es la propuesta. `easier`: bajar un poco porque no se llegó al rango. */
export type AltReason = 'margin' | 'jump' | 'easy_day' | 'old' | 'easier'

export interface HistoryItem {
  date: string
  session: Session
  ex: SessionExercise
}

/** Ejercicios comparables previos: MISMO id de ejercicio (las variantes y máquinas distintas no se mezclan). */
export function historyFor(exerciseId: string, sessions: Session[], beforeDate?: string, excludeSessionId?: string): HistoryItem[] {
  const out: HistoryItem[] = []
  for (const s of sessions) {
    if (s.status !== 'completed' && s.status !== 'partial') continue
    if (excludeSessionId && s.id === excludeSessionId) continue
    if (beforeDate && s.date > beforeDate) continue
    for (const ex of s.exercises) {
      if (ex.exerciseId !== exerciseId) continue
      if (!ex.sets.some((x) => x.kind === 'work' && x.completed)) continue
      out.push({ date: s.date, session: s, ex })
    }
  }
  return out.sort((a, b) => (a.date === b.date ? b.session.startedAt - a.session.startedAt : a.date < b.date ? 1 : -1))
}

export function defaultIncrement(loadType: LoadType, inc: Increments): number {
  switch (loadType) {
    case 'barbell_total': return inc.barbellKg
    case 'dumbbell_each': return inc.dumbbellKg
    case 'machine': return inc.machineKg
    case 'cable': return inc.cableKg
    case 'assisted': return inc.machineKg
    case 'bodyweight': return inc.dumbbellKg
    default: return 0
  }
}

/** Siguiente carga REALMENTE disponible en la rejilla del material. */
export function nextLoad(current: number, step: number, loadType: LoadType, _inc?: Increments): number {
  if (step <= 0) return current
  if (loadType === 'barbell_total') return round2(current + step)
  const k = current / step
  if (Math.abs(k - Math.round(k)) < 1e-6) return round2((Math.round(k) + 1) * step)
  return round2(Math.ceil(k) * step > current ? Math.ceil(k) * step : current + step)
}

/** El peso anterior que de verdad se puede poner. Con barra, nunca menos que la barra vacía. */
export function prevLoad(current: number, step: number, loadType: LoadType, barKg = 0): number {
  if (step <= 0) return current
  if (loadType === 'barbell_total') return current >= barKg ? Math.max(barKg, round2(current - step)) : Math.max(0, round2(current - step))
  const k = current / step
  const aligned = Math.abs(k - Math.round(k)) < 1e-6
  return Math.max(0, round2((aligned ? Math.round(k) - 1 : Math.floor(k)) * step))
}

function workPlanned(ex: SessionExercise): SetEntry[] {
  return conventionalWork(ex.sets)
}
function workDone(ex: SessionExercise): SetEntry[] {
  return conventionalWork(ex.sets).filter((s) => s.completed)
}

/** Contexto de comparación de una exposición del historial (bloques especiales y superserie). */
export function historyContext(h: HistoryItem): string {
  return contextKey(h.ex, h.session.exercises)
}

/** «con series normales», «con un bloque descendente», «en superserie»… */
export function describeContext(key: string, withMat = true): string {
  const [blocks, group, mat] = key.split('|')
  const parts: string[] = []
  if (blocks === 'convencional') parts.push('con series normales')
  else {
    const n = blocks.split(',').length
    const kinds = new Set(blocks.split(',').map((b) => (b.startsWith('drop') ? 'descendente' : 'rest-pause')))
    parts.push(`con ${n === 1 ? 'un bloque' : `${n} bloques`} ${[...kinds].join(' y ')}`)
  }
  parts.push(group === 'superserie' ? 'en superserie' : 'por separado')
  if (mat) parts.push(`con «${mat.replace(/^mat:/, '')}»`)
  else if (withMat) parts.push('sin máquina apuntada')
  return parts.join(', ')
}

/** Kilos de una serie según cómo se anota. Peso corporal: el lastre suma y la ayuda resta; sin nada, 0. */
function loadOf(s: SetEntry, lt: LoadType): number | null {
  if (lt === 'assisted') return s.assistKg ?? s.weightKg
  if (lt === 'bodyweight') return (s.addedKg ?? 0) - (s.assistKg ?? 0)
  return s.weightKg
}

// ───────────────────────── Datos de una exposición ─────────────────────────

/** RIR anotado y posible (0–10). Un vacío o un valor fuera de rango es «no se sabe»; un 0 es un 0. */
export function knownRir(s: Pick<SetEntry, 'rir'>): number | null {
  const r = s.rir
  return typeof r === 'number' && Number.isFinite(r) && r >= 0 && r <= 10 ? r : null
}

export interface Margin {
  known: number[]
  /** Consta en todas las series. */
  all: boolean
  min: number | null
  /** Alguna serie conocida no llegó al margen del objetivo, o acabó en 0. Manda sobre las que faltan. */
  short: boolean
  atLimit: boolean
}
export function marginOf(done: SetEntry[], p: Pick<Prescription, 'rirMin'>): Margin {
  const known = done.map(knownRir).filter((r): r is number => r !== null)
  const min = known.length ? Math.min(...known) : null
  const atLimit = known.includes(0)
  return { known, all: done.length > 0 && known.length === done.length, min, atLimit, short: atLimit || (min !== null && min < p.rirMin) }
}

const sameKg = (a: number, b: number) => Math.abs(a - b) < 0.005

/** Series contando los dos lados como una: «3 por lado» son 3, y un lado suelto no completa ninguna. */
function units(sets: SetEntry[]): number {
  const n = (side: SetEntry['side']) => sets.filter((s) => s.side === side).length
  return n('both') + Math.min(n('left'), n('right'))
}

/** Series normales que pedía la ficha ese día (las que ocupó un bloque especial van aparte). */
function plannedUnits(ex: SessionExercise): number {
  const p = ex.prescription
  if (!p) return units(workPlanned(ex))
  return Math.max(0, p.sets - blocksOf(ex.sets).reduce((n, b) => n + (b.block?.replaces ?? 1), 0))
}

/** ¿Falta un dato que hace falta para comparar? (kilos o repeticiones en blanco de una serie hecha). */
function lacksData(done: SetEntry[], lt: LoadType, time: boolean): boolean {
  return done.some((s) => (time ? s.durationSec === null : s.reps === null || (lt !== 'band' && loadOf(s, lt) === null)))
}

/** Exposición completa: todas las series previstas, hechas y con sus datos. */
function complete(h: HistoryItem, time: boolean): boolean {
  const done = workDone(h.ex)
  return done.length > 0 && units(done) >= plannedUnits(h.ex) && !lacksData(done, h.ex.loadTypeSnapshot, time)
}

export function sameScheme(a: Prescription | null, b: Prescription, time: boolean): boolean {
  if (!a) return true
  if (time) return (a.timeMinSec ?? 0) === (b.timeMinSec ?? 0) && (a.timeMaxSec ?? 0) === (b.timeMaxSec ?? 0)
  return a.repMin === b.repMin && a.repMax === b.repMax
}

/**
 * Veces que se pueden comparar ENTRE SÍ para ver si hay progreso (solo para la ayuda de estancamiento; la pantalla sigue
 * enseñando todo el historial). Mismo ejercicio, forma de anotar, lado, material, bloques o superserie, rango, margen
 * pedido y número de series, con todas hechas. Una por día: dos filas del mismo ejercicio no son dos días.
 */
export function comparableExposures(history: HistoryItem[], p: Prescription, time: boolean, context?: string): HistoryItem[] {
  const out: HistoryItem[] = []
  const days = new Set<string>()
  const sides = (h: HistoryItem) => workDone(h.ex).map((s) => s.side).sort().join()
  for (const h of history) {
    const rx = h.ex.prescription
    if (!rx || !sameScheme(rx, p, time) || rx.sets !== p.sets || (!time && rx.rirMin !== p.rirMin) || !complete(h, time)) continue
    if (context && historyContext(h) !== context) continue
    const first = out[0]
    if (first && (h.ex.loadTypeSnapshot !== first.ex.loadTypeSnapshot || h.ex.unilateralSnapshot !== first.ex.unilateralSnapshot || workDone(h.ex).length !== workDone(first.ex).length || sides(h) !== sides(first))) continue
    if (days.has(h.date)) continue
    days.add(h.date)
    out.push(h)
  }
  return out
}

/** ¿Los mismos kilos, serie a serie? Si el peso cambió no se puede decir que vaya mejor o peor. */
function sameLoads(a: HistoryItem, b: HistoryItem): boolean {
  const la = workDone(a.ex).map((s) => loadOf(s, a.ex.loadTypeSnapshot))
  const lb = workDone(b.ex).map((s) => loadOf(s, b.ex.loadTypeSnapshot))
  return la.length === lb.length && la.every((x, i) => (x === null && lb[i] === null) || (x !== null && lb[i] !== null && sameKg(x, lb[i] as number)))
    && (a.ex.loadTypeSnapshot !== 'band' || workDone(a.ex).every((s, i) => s.bandLabel === workDone(b.ex)[i].bandLabel))
}

const totalOf = (h: HistoryItem, time: boolean) => workDone(h.ex).reduce((n, s) => n + ((time ? s.durationSec : s.reps) ?? 0), 0)

/** Mejora a los mismos kilos: más repeticiones (o segundos) en total, o las mismas con más margen anotado en todas. */
function improved(now: HistoryItem, before: HistoryItem, p: Prescription, time: boolean): boolean {
  const d = totalOf(now, time) - totalOf(before, time)
  if (d !== 0 || time) return d > 0
  const a = marginOf(workDone(now.ex), p)
  const b = marginOf(workDone(before.ex), p)
  const sum = (m: Margin) => m.known.reduce((x, y) => x + y, 0)
  return a.all && b.all && sum(a) - sum(b) >= workDone(now.ex).length
}

/**
 * Tres veces comparables con los mismos kilos y sin ninguna mejora de una a otra. Solo invita a revisar: no es un
 * diagnóstico. Si en medio hubo un día malo y luego se recupera, no cuenta como estancado.
 */
export function isStalled(history: HistoryItem[], p: Prescription, _lt: LoadType, time: boolean, context?: string): boolean {
  const last = comparableExposures(history, p, time, context).slice(0, STALL_EXPOSURES)
  if (last.length < STALL_EXPOSURES) return false
  const [c, b, a] = last
  return sameLoads(a, b) && sameLoads(b, c) && !improved(b, a, p, time) && !improved(c, b, p, time) && !improved(c, a, p, time)
}

/** Qué cambió respecto a la vez comparable anterior, en una frase. Sin comparación clara, nada. */
export function progressNote(history: HistoryItem[], p: Prescription, time: boolean, context?: string): string {
  const [now, before] = comparableExposures(history, p, time, context)
  if (!now || !before || !sameLoads(now, before)) return ''
  const d = totalOf(now, time) - totalOf(before, time)
  if (d <= 0) return improved(now, before, p, time) ? 'Igual que la vez anterior, pero con más margen: también es mejorar.' : ''
  const what = time ? `${d} s más` : d === 1 ? 'Una repetición más' : `${d} repeticiones más`
  const a = marginOf(workDone(now.ex), p)
  const b = marginOf(workDone(before.ex), p)
  if (a.min !== null && b.min !== null && b.min - a.min >= 2) return `${what} que la vez anterior, pero con menos margen (RIR ${b.min} → ${a.min}).`
  return `${what} que la vez anterior${time ? '' : ' con el mismo peso'}.`
}

export interface SuggestInput {
  exerciseId: string
  prescription: Prescription
  history: HistoryItem[]
  increments: Increments
  incrementOverride?: number
  today: string
  progressionAllowed: boolean
  /** Sesión actual dentro de la familiarización (motor 2): sin subidas automáticas. */
  familiarization?: { index: number; total: number; reason?: 'readaptation' | 'extended' } | null
  /** ¿Se puede ofrecer esta variante? (material marcado y no excluida). Sin función: se asume que sí. */
  available?: (exerciseId: string) => boolean
  /** Contexto del ejercicio en la sesión actual (bloques y superserie). Si cambia respecto a la última vez, no se compara. */
  context?: string
  /** Hoy la persona ha dicho que llega con menos margen: no se precarga ninguna subida. */
  easyDay?: boolean
}

/**
 * La vez con la que se compara la de hoy: el mismo rango y hecho de la misma forma (máquina, superserie, bloques); si no la
 * hay, la última con ese rango; y si tampoco, la última a secas, que solo se enseña.
 */
export function referenceOf(history: HistoryItem[], p: Prescription | null, time: boolean, context?: string): HistoryItem | undefined {
  const sameRange = (h: HistoryItem) => !p || (!!h.ex.prescription && sameScheme(h.ex.prescription, p, time))
  return history.find((h) => sameRange(h) && (!context || historyContext(h) === context)) ?? history.find(sameRange) ?? history[0]
}

const day = (d: string) => d.split('-').reverse().join('/')
const rangeOf = (p: Pick<Prescription, 'repMin' | 'repMax'>) => (p.repMin === p.repMax ? `${p.repMin}` : `${p.repMin}–${p.repMax}`)
/** Añade a una explicación los detalles que quepan: más de 220 letras no se leen entre series. */
const fit = (base: string, ...extra: string[]) => extra.reduce((s, x) => (x && s.length + x.length < 220 ? `${s} ${x}` : s), base)
const more = (n: number) => (n === 1 ? 'te sobre 1' : `te sobren ${n}`)
/** «40 kg», «45/42,5/40 kg», «30 kg de ayuda», «+10 kg»; peso corporal solo y bandas, nada. */
function loadsText(done: SetEntry[], lt: LoadType): string {
  if (lt === 'band' || lt === 'time') return ''
  const ls = done.map((s) => loadOf(s, lt))
  if (ls.some((x) => x === null)) return ''
  const all = ls as number[]
  const list = (xs: number[]) => (xs.every((x) => sameKg(x, xs[0])) ? formatNumber(xs[0]) : xs.map(formatNumber).join('/'))
  if (lt === 'assisted') return `${list(all)} kg de ayuda`
  if (lt !== 'bodyweight') return `${list(all)} kg`
  if (all.every((x) => x === 0)) return ''
  return all.every((x) => x <= 0) ? `${list(all.map((x) => -x))} kg de ayuda` : `+${list(all)} kg`
}

export function suggestNext(input: SuggestInput): Suggestion {
  const ex = getExercise(input.exerciseId)
  const p = input.prescription
  if (!input.progressionAllowed) {
    return { kind: 'paused_scope', title: 'Sugerencias de progresión en pausa', detail: 'En tu perfil hay un aviso de salud, así que no te propongo subir peso. Anota lo que hagas y consulta a un profesional antes de subir.' }
  }
  const time = isTimePrescription(p, ex)
  const anyLast = input.history[0]
  if (ex?.pattern === 'cardio') {
    const prev = anyLast ? workDone(anyLast.ex)[0]?.durationSec ?? undefined : undefined
    return { kind: 'cardio', title: 'Cardio', detail: 'Ve a un ritmo en el que puedas hablar a frases cortas. Para progresar, suma un par de minutos o algo de resistencia, no las dos cosas.', targetTimeSec: prev ?? p.timeMinSec, basedOnDate: anyLast?.date }
  }
  if (!anyLast || !ex) return firstTime(ex, p, time)
  // Cada rango y cada forma de hacerlo tiene su propia referencia: la banca de 4–6 del lunes no mira la de 8–10 del jueves,
  // ni una máquina la de otra. Si no hay ninguna igual, se enseña la última, pero no se usan sus kilos.
  const last = referenceOf(input.history, p, time, input.context) as HistoryItem
  const lt = last.ex.loadTypeSnapshot
  const basedOnDate = last.date
  if (anyLast.ex.painFlag) {
    return { kind: 'paused_pain', title: 'Sin subida: marcaste molestia', detail: `La última vez marcaste molestia${loadsText(workDone(anyLast.ex), anyLast.ex.loadTypeSnapshot) ? ` con ${loadsText(workDone(anyLast.ex), anyLast.ex.loadTypeSnapshot)}` : ''}. Baja el peso o cambia de ejercicio. Si el dolor sigue, consulta a un profesional sanitario.`, fresh: true, basedOnDate: anyLast.date }
  }
  const done = workDone(last.ex)
  const step = input.incrementOverride ?? defaultIncrement(lt, input.increments)
  const gap = daysBetween(anyLast.date, input.today)
  const loads = done.map((s) => loadOf(s, lt))
  const uniform = done.length > 0 && loads.every((l) => l !== null && sameKg(l, loads[0] as number))
  const ref = uniform ? (loads[0] as number) : null
  const weighted = lt === 'barbell_total' || lt === 'dumbbell_each' || lt === 'machine' || lt === 'cable'
  /** Lo que ya se hizo: es lo que se enseña y confirma el ✓ mientras no toque subir de verdad. */
  const keep: Partial<Suggestion> = ref === null ? {}
    : weighted ? { targetWeightKg: ref }
    : lt === 'assisted' ? { targetAssistKg: ref }
    : lt === 'bodyweight' && ref > 0 ? { targetAddedKg: ref }
    : lt === 'bodyweight' && ref < 0 ? { targetAssistKg: -ref }
    : {}
  const targetReps: [number, number] | undefined = time ? undefined : [p.repMin, p.repMax]
  const loadTxt = loadsText(done, lt)
  const withLoad = loadTxt ? ` con ${loadTxt}` : ''

  // ───── 1 · Pausa, vuelta, familiarización y contexto ─────
  const lastRx = last.ex.prescription
  const prevCtx = historyContext(last)
  const material = (k: string) => k.split('|').find((x) => x.startsWith('mat:')) ?? ''
  const otherRange = !!lastRx && !sameScheme(lastRx, p, time)
  const otherMachine = !!input.context && material(prevCtx) !== material(input.context)
  /** Los kilos de otro rango o de otra máquina no valen de punto de partida para hoy. */
  const known: Partial<Suggestion> = otherRange || otherMachine ? { fresh: true } : keep
  if (gap >= RETURN_AFTER_DAYS) {
    // No se precarga la carga anterior ni se calcula una «segura»: se enseña con su fecha y la persona elige la de hoy.
    return {
      kind: 'return_after_break',
      title: `Vuelta gradual (${gap} días sin hacerlo)`,
      detail: `${loadTxt ? `La última vez: ${loadTxt} el ${day(last.date)}. ` : ''}Elige el de hoy: uno con el que te sobren 3 o 4 repeticiones, aunque sea bastante menos. Si has entrenado fuera, pon el que uses.`,
      fresh: true,
      gapDays: gap,
      targetReps,
      basedOnDate,
    }
  }
  if (input.familiarization?.reason === 'readaptation') {
    // Vuelta aceptada y el ejercicio ya hecho hace poco: se repite lo de ese día, sin proponer subidas.
    return {
      kind: 'return_after_break',
      title: 'Vuelta gradual',
      detail: `${loadTxt ? `La última vez: ${loadTxt} el ${day(last.date)}. ` : ''}Estás volviendo poco a poco: usa un peso con el que te sobren 3 o 4 repeticiones. Estos días no toca subir.`,
      ...known,
      targetReps,
      basedOnDate,
    }
  }
  if (input.familiarization) {
    return {
      kind: 'familiarization',
      title: `Familiarización · sesión ${input.familiarization.index} de ${input.familiarization.total}`,
      detail: time
        ? 'Para antes de perder la postura. Estos días son para aprender: todavía no toca aguantar más.'
        : 'Ajusta el peso para que te sobren 3 o 4 repeticiones. Estos días son para aprender el movimiento: todavía no toca subir.',
      ...known,
      basedOnDate,
    }
  }
  if (lastRx && otherRange) {
    return {
      kind: 'scheme_changed',
      title: time ? 'Tiempo distinto al de la última vez' : 'Rango nuevo: elige el peso',
      detail: time
        ? `La última vez eran ${lastRx.timeMinSec ?? '?'}–${lastRx.timeMaxSec ?? '?'} s y ahora son ${p.timeMinSec}–${p.timeMaxSec} s.`
        : `La última vez eran ${rangeOf(lastRx)} repeticiones${withLoad}, y ahora son ${rangeOf(p)}. Busca un peso con el que llegues a ${p.repMin} y ${more(p.rirMin || 1)}: este rango lleva su propia cuenta.`,
      ...(time ? {} : { fresh: true, targetReps }),
      basedOnDate,
    }
  }
  if (input.context && prevCtx !== input.context) {
    const withMat = `${prevCtx}${input.context}`.includes('|mat:')
    return {
      kind: 'context_changed',
      title: 'Nueva referencia: estructura distinta',
      detail: `La última vez lo hiciste ${describeContext(prevCtx, withMat)}; hoy, ${describeContext(input.context, withMat)}. No se puede comparar, así que hoy empiezas una referencia nueva: no es que vayas peor.`,
      // Los kilos de otra máquina no valen para esta. Con la misma, en superserie o con un bloque, sirven de punto de partida.
      ...known,
      targetReps,
      basedOnDate,
    }
  }

  // ───── 2 · Series previstas, hechas y con sus datos ─────
  // Sin ficha (un ejercicio añadido sobre la marcha) no consta cuántas tocaban: se compara con las de hoy.
  const need = lastRx ? plannedUnits(last.ex) : Math.max(plannedUnits(last.ex), p.sets)
  if (!workPlanned(last.ex).length) {
    return {
      kind: 'repeat',
      title: 'La última vez solo hubo bloques especiales',
      detail: 'La última vez solo hiciste series descendentes o rest-pause. Elige tú el peso de las normales.',
      fresh: true,
      targetReps,
      basedOnDate,
    }
  }
  if (units(done) < need || !done.length) {
    const oneSide = done.filter((s) => s.side === 'left').length !== done.filter((s) => s.side === 'right').length
    return {
      kind: 'repeat',
      title: oneSide ? 'Falta un lado por apuntar' : 'Completa las series antes de subir',
      detail: oneSide ? 'La última vez quedó un lado sin apuntar. Repite el peso y haz los dos antes de subir.' : `La última vez hiciste ${units(done)} ${lastRx ? `de ${need} series` : `${units(done) === 1 ? 'serie' : 'series'} y hoy tocan ${need}`}. Repite el peso y hazlas todas antes de subir.`,
      ...keep,
      cue: oneSide ? 'side' : 'sets',
      targetReps,
      basedOnDate,
    }
  }
  if (lacksData(done, lt, time)) {
    return {
      kind: 'check_data',
      title: 'Falta un dato de la última vez',
      detail: time ? 'En alguna serie no quedaron los segundos. Anótalos hoy y ya podré compararte.' : 'En alguna serie no quedaron los kilos o las repeticiones. Elige tú el peso de hoy; también puedes corregirla en Progreso.',
      ...keep,
      targetReps,
      basedOnDate,
    }
  }

  // ───── Isométricos (5.3): tiempo dentro del rango y después una variante más exigente ─────
  if (time) {
    const maxT = p.timeMaxSec ?? 30
    if (done.every((s) => (s.durationSec ?? 0) >= maxT)) {
      const harder = ex.harder && (input.available?.(ex.harder) ?? true) ? getExercise(ex.harder) : undefined
      return {
        kind: 'harder_variant',
        title: 'Máximo del rango con control',
        detail: `Llegaste a ${maxT} s en todas las series. ${harder ? `Puedes pasar a «${harder.name}» o seguir igual.` : 'Sigue igual o prueba una variante más difícil.'}`,
        harderExerciseId: harder?.id,
        targetTimeSec: maxT,
        basedOnDate,
      }
    }
    if (isStalled(input.history, p, lt, true, input.context)) return stalled(last, p, true, keep)
    const best = Math.max(...done.map((s) => s.durationSec ?? 0))
    const note = progressNote(input.history, p, true, input.context)
    return { kind: 'more_time', title: 'Suma tiempo dentro del rango', detail: fit(`La última vez: ${done.map((s) => `${s.durationSec ?? 0} s`).join(' / ')}. Acércate a ${maxT} s en todas, sin perder la postura.`, note), targetTimeSec: Math.min(maxT, Math.max(p.timeMinSec ?? 15, best)), basedOnDate }
  }

  const { repMin, repMax } = p
  const reps = done.map((s) => s.reps as number)
  const repsTxt = reps.join('/')
  const m = marginOf(done, p)
  const rirTxt = done.map((s) => knownRir(s) ?? '–').join('/')
  const goal = `El objetivo es RIR ${p.rirMin === p.rirMax ? p.rirMin : `${p.rirMin}–${p.rirMax}`}`
  const top = reps.every((r) => r >= repMax)
  const loaded = weighted || lt === 'assisted' || (lt === 'bodyweight' && loads.some((l) => l !== 0))

  // Pesos distintos en las series: no hay «el peso de la última vez» ni una subida común.
  if (!uniform && loaded) {
    return {
      kind: 'mixed_loads',
      title: 'La última vez usaste pesos distintos',
      detail: `Fueron ${done.map((s, i) => `${loadsText([s], lt) || 'sin lastre'} × ${reps[i]}`).join(', ')}. Cada fila propone el suyo. ${m.short ? `${goal}: repítelos hasta que ${more(Math.max(1, p.rirMin))}.` : 'Para subir, hazlo solo en la serie en la que te sobre margen.'}`,
      targetReps,
      basedOnDate,
    }
  }

  // ───── 3 · Aún no están todas arriba del rango ─────
  if (!top) {
    if (isStalled(input.history, p, lt, false, input.context)) return stalled(last, p, false, keep)
    const below = weighted && ref !== null && ref > 0 && reps.every((r) => r < repMin)
    const down = below ? prevLoad(ref as number, step, lt, input.increments.barKg) : null
    if (down !== null && down > 0 && down < (ref as number)) {
      return {
        kind: 'repeat',
        title: 'Por debajo del rango',
        detail: `Hiciste ${repsTxt}${withLoad} y el rango empieza en ${repMin}. Si te falta poco, repite. Si no, baja a ${formatNumber(down)} kg y busca ${repMin} con margen: otra serie no lo arregla.`,
        ...keep,
        altWeightKg: down,
        altReason: 'easier',
        targetReps,
        basedOnDate,
      }
    }
    const note = progressNote(input.history, p, false, input.context)
    const sinking = reps.length > 1 && reps[0] >= repMin && reps[reps.length - 1] < repMin
    const rest = sinking ? `Las últimas bajaron de ${repMin}: descansa 30 o 60 s más antes de cambiar nada.` : ''
    const sets = lastRx && lastRx.sets !== p.sets ? 'Has cambiado el número de series: aún faltan días para comparar.' : ''
    if (m.short) {
      return {
        kind: 'repeat',
        title: m.atLimit ? 'Repite el peso: una serie fue al límite' : 'Repite el peso: te faltó margen',
        detail: fit(`La última vez: ${repsTxt}${withLoad} y RIR ${rirTxt}. ${goal}: repite y no busques más repeticiones hasta que ${more(Math.max(1, p.rirMin))}.`, rest, note, sets),
        ...keep,
        cue: m.atLimit ? 'limit' : 'margin',
        targetReps,
        basedOnDate,
      }
    }
    return {
      kind: 'repeat',
      title: 'Mantén la carga y suma repeticiones',
      detail: fit(`La última vez: ${repsTxt}${withLoad}. Si te queda margen, busca una repetición más en alguna serie. Cuando llegues a ${repMax} en todas${lt === 'assisted' ? ' con la misma ayuda, quita un poco' : lt === 'band' ? ', prueba una banda más dura' : ', toca subir'}.`, rest, note, sets),
      ...keep,
      cue: 'reps',
      targetReps,
      basedOnDate,
    }
  }

  // ───── 4 · Rango completado: el margen conocido manda sobre el que falta ─────
  if (m.short) {
    const lastAtLimit = knownRir(done[done.length - 1]) === 0
    return {
      kind: 'repeat',
      title: 'Rango completo, pero con menos margen del objetivo',
      detail: `Hiciste ${repsTxt}${withLoad} con RIR ${rirTxt}${m.atLimit ? `: ${lastAtLimit ? 'la última' : 'una'} fue al límite` : ''}. ${goal}. Repite el peso hasta que ${more(Math.max(1, p.rirMin))}.`,
      ...keep,
      cue: lastAtLimit ? 'limit_last' : m.atLimit ? 'limit' : 'margin',
      targetReps,
      basedOnDate,
    }
  }
  const oldRef = daysBetween(last.date, input.today) >= RETURN_AFTER_DAYS
  const why: AltReason | null = !m.all ? 'margin' : input.easyDay ? 'easy_day' : oldRef ? 'old' : null
  const did = `Hiciste ${repsTxt}${withLoad}`
  const leftover = `Si te ${p.rirMin <= 1 ? 'sobraba al menos 1 repetición' : `sobraban al menos ${p.rirMin} repeticiones`}`
  /** La misma explicación para kilos, ayuda y lastre: qué falta para poder subir y qué pasa si no se toca nada. */
  const optional = (next: string, stay: string) => (why === 'margin' ? `${did}, pero no consta el margen en todas. ${leftover}, ${next} y vuelve a ${repMin}. Si no te acuerdas, repite ${stay}.`
    : why === 'easy_day' ? `${did} con margen, así que tocaría subir. Hoy llegas más justo: repite ${stay} y, si al calentar te ves bien, ${next}.`
    : `${did}, pero hace ${daysBetween(last.date, input.today)} días que no lo haces en este rango. Repite ${stay} o, si te ves bien, ${next}.`)

  if (lt === 'band') {
    return { kind: 'harder_variant', title: m.all ? 'Rango completado' : 'Rango completado: podrías avanzar si te quedó margen', detail: `${did}. ${m.all ? 'Prueba' : `${leftover}, prueba`} una banda más dura y vuelve a ${repMin} repeticiones. Apunta cuál usas: las bandas no tienen kilos equivalentes.`, targetReps, basedOnDate }
  }
  const assist = lt === 'assisted' ? ref : lt === 'bodyweight' && ref !== null && ref < 0 ? -ref : null
  if (assist !== null && assist > 0) {
    const next = step > 0 ? Math.max(0, round2(assist - step)) : assist
    const less = `prueba con ${formatNumber(next)} kg de ayuda`
    return why
      ? { kind: 'reduce_assistance', title: why === 'margin' ? 'Podrías reducir la asistencia si te quedó margen' : 'Hoy, la misma ayuda', detail: optional(less, `con ${formatNumber(assist)} kg de ayuda`), ...keep, altAssistKg: next, altReason: why, targetReps, basedOnDate }
      : { kind: 'reduce_assistance', title: 'Reduce la asistencia', detail: `${did} y RIR ${rirTxt}. Ahora ${less}, que es más difícil, y vuelve a ${repMin} repeticiones.`, targetAssistKg: next, targetReps, basedOnDate }
  }
  if (lt === 'assisted' || (lt === 'bodyweight' && !(ref !== null && ref > 0))) {
    const harder = ex.harder && (input.available?.(ex.harder) ?? true) ? getExercise(ex.harder) : undefined
    return {
      kind: 'harder_variant',
      title: m.all ? 'Rango completado' : 'Rango completado: podrías avanzar si te quedó margen',
      detail: `${did}: llegaste arriba en todas.${m.all ? '' : ` ${leftover},`} ${harder ? `${m.all ? 'Puedes' : 'puedes'} pasar a «${harder.name}» o ` : m.all ? 'Puedes ' : 'puedes '}añadir lastre.`,
      harderExerciseId: harder?.id,
      targetReps,
      basedOnDate,
    }
  }
  if (ref === null) return firstTime(ex, p, false)
  const next = nextLoad(ref, step, lt, input.increments)
  const unit = lt === 'bodyweight' ? 'kg de lastre' : 'kg'
  const alt = (kg: number): Partial<Suggestion> => (lt === 'bodyweight' ? { altAddedKg: kg } : { altWeightKg: kg })
  if (next <= ref) {
    return { kind: 'repeat', title: 'Rango completado', detail: `${did}. Pon el siguiente peso que tengas y vuelve a ${repMin}: no sé cuánto salta tu material.`, ...keep, targetReps, basedOnDate }
  }
  const pct = ref > 0 ? Math.round(((next - ref) / ref) * 100) : 0
  // ───── 5 · Salto grande: lo decide la persona. Es un aviso de la app, no un límite de seguridad ─────
  if (ref > 0 && lt !== 'bodyweight' && (next - ref) / ref > INCREMENT_REVIEW_FRACTION + 1e-9) {
    return {
      kind: 'increment_review',
      title: 'El siguiente salto es grande: elige tú',
      detail: `${did}. El siguiente peso que puedes poner es ${formatNumber(next)} kg (+${pct} %), un salto grande: ${why === 'margin' ? `pruébalo solo si ${p.rirMin <= 1 ? 'te sobraba alguna' : `te sobraban ${p.rirMin} o más`}` : 'súbelo'} o sigue sumando repeticiones con ${formatNumber(ref)} kg.`,
      ...keep,
      ...alt(next),
      altReason: why ?? 'jump',
      incrementPct: pct,
      targetReps,
      basedOnDate,
    }
  }
  if (why) {
    return {
      kind: 'increase_optional',
      title: why === 'margin' ? 'Podrías subir si te quedó margen' : why === 'easy_day' ? 'Hoy, mejor repetir' : 'Hace tiempo que no haces este rango',
      detail: optional(`prueba ${formatNumber(next)} ${unit}`, `${formatNumber(ref)} ${unit}`),
      ...keep,
      ...alt(next),
      altReason: why,
      incrementPct: pct,
      targetReps,
      basedOnDate,
    }
  }
  return {
    kind: 'increase',
    title: `Propuesta: ${formatNumber(next)} ${unit}`,
    detail: `${did} y RIR ${rirTxt}. Ahora tocan ${formatNumber(next)} ${unit}${lt === 'bodyweight' || !pct ? '' : ` (+${pct} %)`}, volviendo a ${repMin} repeticiones.`,
    ...(lt === 'bodyweight' ? { targetAddedKg: next } : { targetWeightKg: next }),
    incrementPct: pct,
    targetReps,
    basedOnDate,
  }
}

/** Ayuda, no diagnóstico: en orden, lo que menos cambia el plan primero. Mantener siempre vale. */
function stalled(last: HistoryItem, p: Prescription, time: boolean, keep: Partial<Suggestion>): Suggestion {
  const done = workDone(last.ex)
  const m = marginOf(done, p)
  const lt = last.ex.loadTypeSnapshot
  const what = time ? done.map((s) => `${s.durationSec ?? 0} s`).join(' / ') : `${done.map((s) => s.reps).join('/')}${loadsText(done, lt) ? ` con ${loadsText(done, lt)}` : ''}`
  return {
    kind: 'stalled',
    title: 'Llevas varias sesiones parecido',
    detail: `Tres veces comparables sin mejorar; la última, ${what}. Si te va bien, sigue igual. Si quieres cambiar algo, prueba una sola cosa, en este orden:`,
    options: [
      'Repetir el mismo recorrido y descansar 30 o 60 s más',
      time ? 'Buscar unos segundos más en la primera serie' : m.short ? 'Bajar un poco el peso y volver a subir' : 'Buscar una repetición más, si te queda margen',
      'Quitar o añadir una serie',
      'Cambiar a otra variante',
    ],
    ...keep,
    ...(time ? {} : { targetReps: [p.repMin, p.repMax] as [number, number] }),
    basedOnDate: last.date,
  }
}

function firstTime(ex: Exercise | undefined, p: Prescription, time: boolean): Suggestion {
  if (time) {
    return { kind: 'first_time', title: 'Primera vez', detail: `Aguanta ${p.timeMinSec ?? 15}–${p.timeMaxSec ?? 30} s respirando normal y para antes de perder la postura.` }
  }
  if (ex?.loadType === 'bodyweight') {
    return { kind: 'first_time', title: 'Primera vez', detail: 'Haz una serie para ver cuántas te salen bien. Si es muy fácil o muy difícil, cambia de variante.', targetReps: [p.repMin, p.repMax] }
  }
  if (ex?.loadType === 'assisted') {
    return { kind: 'first_time', title: 'Primera vez', detail: 'Empieza con bastante ayuda y quítala poco a poco hasta que te sobren 2 o 3 repeticiones.' }
  }
  return {
    kind: 'first_time',
    title: 'Primera vez: busca una carga cómoda',
    detail: `Elige un peso con el que llegues a ${p.repMin} y sientas que podrías hacer ${p.rirMin === p.rirMax ? p.rirMin : `${p.rirMin}–${p.rirMax}`} más. Si te quedas corto o te pasas, cámbialo en la siguiente serie.`,
    targetReps: [p.repMin, p.repMax],
  }
}

// ───────────────────────── Bloques especiales ─────────────────────────

export interface BlockAdvice {
  /** Carga orientativa para el tramo inicial: la del último bloque comparable (los bloques no suben carga solos). */
  firstLoad: number | null
  last: { date: string; text: string } | null
  previous: { date: string; text: string } | null
  /** Diferencias entre los dos últimos bloques comparables (solo si la estructura y las cargas coinciden). */
  diff: string | null
  comparable: number
}

/**
 * Evolución de un bloque: solo se compara con bloques del MISMO ejercicio, método, número de tramos y pausa objetivo, sin
 * cambios de carga indebidos. No propone subidas de kg automáticamente; la persona puede ajustarlas.
 */
export function blockAdvice(set: SetEntry, lt: LoadType, history: HistoryItem[], fmt: (n: number) => string): BlockAdvice {
  const found: { date: string; set: SetEntry }[] = []
  for (const h of history) {
    const b = blocksOf(h.ex.sets).find((x) => x.method === set.method && x.block?.plannedSegments === set.block?.plannedSegments && (x.block?.target.pauseSec ?? null) === (set.block?.target.pauseSec ?? null) && (x.block?.segments.length ?? 0) > 0 && !blockModified(x, lt))
    if (b) found.push({ date: h.date, set: b })
  }
  const last = found[0] ?? null
  const prev = found[1] ?? null
  let diff: string | null = null
  if (last && prev) {
    const a = last.set.block?.segments ?? []
    const b = prev.set.block?.segments ?? []
    const sameLoads = a.length === b.length && a.every((s, i) => segmentLoad(s, lt) === segmentLoad(b[i], lt))
    if (sameLoads) {
      const d = a.map((s, i) => (s.reps ?? 0) - (b[i].reps ?? 0))
      diff = `Con los mismos pesos: ${d.map((x) => (x > 0 ? `+${x}` : `${x}`)).join(' / ')} repeticiones por tramo que la vez anterior.`
    } else diff = 'Con otros pesos que la vez anterior.'
  }
  return {
    firstLoad: last ? segmentLoad(last.set.block?.segments[0] ?? { weightKg: null }, lt) : null,
    last: last ? { date: last.date, text: blockText(last.set, lt, fmt) } : null,
    previous: prev ? { date: prev.date, text: blockText(prev.set, lt, fmt) } : null,
    diff,
    comparable: found.length,
  }
}

export type { SessionExercise }

/**
 * Historial de UN grupo de prescripción (objetivos por serie, 1.5): de cada exposición solo cuentan las series de ese
 * grupo (por id estable, no por posición en pantalla) y su prescripción. Las exposiciones sin grupos se conservan tal
 * cual: solo serán comparables si su rango coincide (referencia coherente con la prescripción anterior); las que tenían
 * grupos distintos no se mezclan.
 */
export function historyForGroup(history: HistoryItem[], g: SetGroup): HistoryItem[] {
  const out: HistoryItem[] = []
  for (const h of history) {
    const hp = h.ex.prescription
    if (!hp?.setGroups?.length) { out.push(h); continue }
    const hg = hp.setGroups.find((x) => x.id === g.id)
    if (!hg) continue
    out.push({ ...h, ex: { ...h.ex, prescription: groupPrescription(hp, hg), sets: h.ex.sets.filter((x) => x.kind !== 'work' || (!x.method && x.groupId === g.id)) } })
  }
  return out
}
