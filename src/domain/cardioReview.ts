import { getExercise } from './catalog'
import { INTENSITY, KIND_LABEL, cardioDone, cardioPrescription, distanceText, isHard, isRun, paceText, paceUnit, planText, secPerKm, workCount } from './cardio'
import { hasStrength, shownConflicts } from './hybridWeek'
import { exerciseTrend } from './records'
import { planPace, programOf, slotPrescription } from './runPrograms'
import { dayDuration } from './engine/analysis'
import type { IntervalPlan, Prescription, Profile, RoutineDay, RoutineVersion, Session, SetEntry } from './types'
import { addDays, daysBetween, formatNumber, listText, timeRangeLabel, weekStart } from './util'

/**
 * Progresión del cardio (1.19). Reglas fijas y en el teléfono: con sesiones comparables suficientes ofrece una revisión y la persona
 * decide. Nunca cambia nada sola, nunca toca el entrenamiento en curso, nunca sube dos cosas a la vez ni la intensidad por el paso de
 * las semanas, y lo que no se ha apuntado se dice: no vale como señal de que todo va bien. Los umbrales son reglas prudentes de la
 * app; lo que hay detrás y lo que no, en docs/EVIDENCIA-HIBRIDO.md.
 */
/** c1.1 (app 1.22): lo que se propone es, tal cual, lo que se guarda; en un programa se calcula y se enseña la etapa entera. */
export const CARDIO_REVIEW_VERSION = 'c1.1'
export const CARDIO_RULES = {
  /** Sesiones iguales (misma actividad y misma dosis) para poder opinar, y días que tienen que abarcar. */
  minSessions: 3, minDays: 10,
  /** Solo se miran las últimas semanas. */
  windowDays: 42,
  /** Las que cuentan para decidir: las tres últimas. */
  last: 3,
  /** Sin impacto se suma tiempo de cinco en cinco. Corriendo, alrededor de un 10 % de lo más largo del mes, con un mínimo de dos minutos. */
  stepMin: 5, runStep: 0.1, runStepMin: 2,
  /** Descanso, en días, entre una revisión y la siguiente. */
  keepDays: 28, laterDays: 7,
} as const

export type CardioAction = 'keep' | 'more_time' | 'more_distance' | 'more_reps' | 'less_rest' | 'more_rest' | 'softer' | 'less' | 'next_stage' | 'prev_stage' | 'reorganize'
export const ACTION_LABEL: Record<CardioAction, string> = { keep: 'Mantener', more_time: 'Algo más de tiempo', more_distance: 'Algo más de distancia', more_reps: 'Un intervalo más', less_rest: 'Menos descanso', more_rest: 'Más descanso', softer: 'Pasarla a suave', less: 'Bajar un tiempo', next_stage: 'Siguiente etapa', prev_stage: 'Volver una etapa', reorganize: 'Cambiar de día' }

export interface CardioSignal {
  sessions: Session[]
  /** Días que abarcan. */
  span: number
  full: number
  /** Con el esfuerzo apuntado, por encima de lo previsto, y sin apuntar. */
  rated: number; hard: number; unrated: number
  pain: number
  tired: number
  answered: number
}
export interface CardioItem {
  dayId: string; uid: string; dayName: string; exerciseId: string
  action: CardioAction
  before: Prescription
  /** Sin valor = no cambia nada. */
  after?: Prescription
  used: string[]
  why: string
  keeps: string
  unsure: string
  /** Sube, baja o se queda. */
  way: 'up' | 'down' | 'same'
  /** Cambio de etapa: cada sesión del programa, como queda. Es exactamente lo que se guarda al aceptar. */
  stage?: StageChange[]
  /** Lo que conviene saber antes de aceptar: minutos o semana. */
  heads?: string[]
}
export interface StageChange { dayId: string; uid: string; dayName: string; exerciseId: string; before: Prescription; after: Prescription }
export interface CardioReview {
  status: 'none' | 'waiting' | 'ready'
  items: CardioItem[]
  /** Lo que falta para poder revisar, si aún no se puede. */
  waiting?: string
  missed: { planned: number; done: number } | null
}

const works = (s: Session, id: string): { set: SetEntry; pain: boolean; rx: Prescription | null } | null => {
  for (const e of s.exercises) { if (e.exerciseId !== id) continue; const set = e.sets.find((x) => x.completed && x.kind === 'work'); if (set) return { set, pain: e.painFlag, rx: e.prescription } }
  return null
}
const doseKey = (p: Prescription | null | undefined): string => JSON.stringify([p?.timeMinSec, p?.timeMaxSec, p?.cardio?.kind, p?.cardio?.intervals ?? null, p?.cardio?.distanceM ?? null])
const counted = (s: Session) => (s.status === 'completed' || s.status === 'partial') && !s.isDemo

/** ¿Se hizo entera? Los intervalos por intervalos; lo demás, por tiempo o por metros. */
function complete(set: SetEntry, p: Prescription): boolean {
  if (p.cardio?.intervals) { const i = set.cardio?.intervals; return i ? i.done >= workCount(p.cardio.intervals) : (set.durationSec ?? 0) >= (p.timeMinSec ?? 0) * 0.9 }
  if (p.cardio?.distanceM) return set.distanceM ? set.distanceM >= p.cardio.distanceM * 0.95 : false
  return (set.durationSec ?? 0) >= (p.timeMinSec ?? 0) * 0.9
}

/** Sesiones comparables: misma actividad y exactamente la misma dosis, en la ventana de tiempo. Cambiar la dosis empieza de cero. */
export function comparableCardio(exerciseId: string, rx: Prescription, sessions: Session[], today: string): Session[] {
  const key = doseKey(rx)
  return sessions.filter((s) => counted(s) && s.date >= addDays(today, -CARDIO_RULES.windowDays) && s.date <= today && doseKey(works(s, exerciseId)?.rx) === key && !!works(s, exerciseId)).sort((a, b) => a.startedAt - b.startedAt)
}

export function signalOf(exerciseId: string, rx: Prescription, list: Session[]): CardioSignal {
  const l = list.slice(-CARDIO_RULES.last), top = rx.cardio?.rpe[1] ?? 10
  let full = 0, rated = 0, hard = 0, pain = 0, tired = 0, answered = 0
  for (const s of l) {
    const w = works(s, exerciseId)!
    if (complete(w.set, rx)) full++
    if (w.set.effort) { rated++; if (w.set.effort > top) hard++ }
    if (w.pain || s.tolerance?.limitingDiscomfort || s.readiness?.discomfort) pain++
    if (s.readiness || s.tolerance?.difficulty) answered++
    if ((s.readiness?.fatigue ?? 0) >= 4 || (s.readiness?.energy ?? 5) <= 2 || s.tolerance?.difficulty === 'very_hard') tired++
  }
  return { sessions: l, span: list.length ? daysBetween(list[0].date, list[list.length - 1].date) : 0, full, rated, hard, unrated: l.length - rated, pain, tired, answered }
}

/** Mismo esfuerzo y mejor (o peor) resultado, dentro de la misma actividad. Nunca se comparan dos actividades. */
export function cardioTrend(exerciseId: string, list: Session[]): { text: string; way: 'up' | 'down' | 'same' } | null {
  const unit = paceUnit(exerciseId)
  const pts = list.map((s) => works(s, exerciseId)!.set).map((x) => ({ x, e: x.effort ?? null, v: unit && x.distanceM && x.durationSec ? secPerKm(x.durationSec, x.distanceM) : null, w: x.cardio?.watts ?? null, slope: x.cardio?.inclinePct ?? null }))
  const pair = (ok: (p: (typeof pts)[number]) => boolean) => { const l = pts.filter(ok); const a = l[0], b = l[l.length - 1]; return a && b && a !== b && a.e !== null && b.e !== null && Math.abs(a.e - b.e) <= 1 && (a.slope ?? 0) === (b.slope ?? 0) ? [a, b] : null }
  const w = pair((p) => !!p.w)
  if (w) { const d = w[1].w! - w[0].w!; return { way: Math.abs(d) < w[0].w! * 0.03 ? 'same' : d > 0 ? 'up' : 'down', text: `Con un esfuerzo parecido, de ${formatNumber(w[0].w!)} a ${formatNumber(w[1].w!)} W.` } }
  const p = pair((q) => q.v !== null)
  if (!p) return null
  const d = p[0].v! - p[1].v!
  return { way: Math.abs(d) < p[0].v! * 0.02 ? 'same' : d > 0 ? 'up' : 'down', text: `Con un esfuerzo parecido, de ${paceText(p[0].x.durationSec, p[0].x.distanceM, unit)} a ${paceText(p[1].x.durationSec, p[1].x.distanceM, unit)}.` }
}

/** Ejercicios de pierna que llevan dos sesiones seguidas por debajo. Para no subir cardio cuando la fuerza que importa va hacia abajo. */
export function legsFalling(v: Pick<RoutineVersion, 'days'>, sessions: Session[], today: string): string[] {
  const ids = [...new Set(v.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))].filter((id) => ['squat', 'hinge', 'lunge'].includes(getExercise(id)?.pattern ?? ''))
  return ids.filter((id) => {
    const t = exerciseTrend(sessions.filter((s) => counted(s) && s.date >= addDays(today, -CARDIO_RULES.windowDays)), id, true).filter((x) => x.e1rm !== null).slice(-4)
    if (t.length < 4) return false
    const [a, b, c, d] = t.map((x) => x.e1rm!)
    const top = Math.max(a, b)
    return c < top * 0.97 && d < top * 0.97
  })
}

/** Días de cardio previstos y hechos en las tres últimas semanas enteras. */
export function cardioAttendance(v: Pick<RoutineVersion, 'days' | 'schedule' | 'createdAt'>, routineId: string, sessions: Session[], today: string): { planned: number; done: number } | null {
  const monday = weekStart(today), from = addDays(monday, -21)
  const since = new Date(v.createdAt), start = `${since.getFullYear()}-${String(since.getMonth() + 1).padStart(2, '0')}-${String(since.getDate()).padStart(2, '0')}`
  const ids = v.schedule.map((s) => v.days.find((d) => d.id === s.dayId)).filter((d): d is RoutineDay => !!d && d.exercises.some((e) => e.prescription.cardio))
  const weeks = [0, 1, 2].map((i) => addDays(from, i * 7)).filter((w) => w >= start)
  if (!ids.length || weeks.length < 2) return null
  const done = weeks.reduce((n, w) => n + Math.min(ids.length, sessions.filter((s) => counted(s) && s.routineId === routineId && s.date >= w && s.date < addDays(w, 7) && s.exercises.some((e) => e.prescription?.cardio && e.sets.some((x) => x.completed))).length), 0)
  return { planned: ids.length * weeks.length, done }
}

const withTime = (p: Prescription, lo: number, hi: number): Prescription => ({ ...p, timeMinSec: lo * 60, timeMaxSec: hi * 60, cardio: { ...p.cardio!, program: undefined } })
const withPlan = (p: Prescription, plan: IntervalPlan): Prescription => { const x = cardioPrescription(p.cardio!.kind, [0, 0], plan); return { ...p, timeMinSec: x.timeMinSec, timeMaxSec: x.timeMaxSec, cardio: { ...p.cardio!, intervals: x.cardio!.intervals, program: undefined } } }
const r1 = (n: number) => Math.round(n)

export function doseLine(p: Prescription): string {
  const c = p.cardio!
  const mins = timeRangeLabel(p.timeMinSec ?? 0, p.timeMaxSec ?? 0)
  return `${c.intervals ? planText(c.intervals) : c.distanceM ? `${distanceText(c.distanceM)}, unos ${mins}` : mins} · ${(c.intervals && c.kind === 'run_walk' ? KIND_LABEL.run_walk : INTENSITY[c.intensity].name).toLowerCase()}`
}

export interface CardioReviewInput { version: RoutineVersion; routineId: string; sessions: Session[]; profile: Profile; today: string }

/** La revisión entera. Como mucho sube una sesión; bajar o suavizar puede tocar más de una. */
export function reviewCardio({ version, routineId, sessions, profile, today }: CardioReviewInput): CardioReview {
  const slots = version.days.flatMap((d) => d.exercises.filter((e) => e.prescription.cardio).map((e) => ({ d, e })))
  if (!slots.length) return { status: 'none', items: [], missed: null }
  const missed = cardioAttendance(version, routineId, sessions, today)
  const falling = legsFalling(version, sessions, today)
  const strengthFirst = profile.sport?.focus !== 'endurance' && profile.modality !== 'endurance'
  const max = Math.max(20, profile.minutesPerSession)
  const seen = new Set<string>()
  const done = cardioDone(sessions)
  const items: CardioItem[] = []
  const waits: number[] = []
  for (const { d, e } of slots) {
    const rx = e.prescription, c = rx.cardio!, key = `${e.exerciseId}|${doseKey(rx)}`
    // Dos días con la misma sesión se miran juntos: son la misma dosis.
    if (seen.has(key)) continue
    seen.add(key)
    const twins = slots.filter((x) => `${x.e.exerciseId}|${doseKey(x.e.prescription)}` === key)
    const list = comparableCardio(e.exerciseId, rx, sessions, today)
    const sig = signalOf(e.exerciseId, rx, list)
    if (list.length < CARDIO_RULES.minSessions || sig.span < CARDIO_RULES.minDays) { waits.push(Math.max(CARDIO_RULES.minSessions - list.length, 0)); continue }
    const n = sig.sessions.length, trend = cardioTrend(e.exerciseId, list)
    const used = [
      `${list.length} sesiones iguales en ${sig.span} días.`,
      `Las ${n} últimas: ${sig.full === n ? 'todas enteras' : `${sig.full} de ${n} enteras`}.`,
      sig.rated ? `Esfuerzo apuntado en ${sig.rated} de ${n}${sig.hard ? `; ${sig.hard} por encima de lo previsto` : ', dentro de lo previsto'}.` : 'Esfuerzo: sin apuntar.',
      ...(sig.pain ? [`Molestias en ${sig.pain} de ${n}.`] : []), ...(sig.tired ? [`Cansancio alto en ${sig.tired} de ${n}.`] : []),
      ...(trend ? [trend.text] : []),
      ...(missed && missed.done < missed.planned ? [`En las últimas semanas, ${missed.done} de ${missed.planned} sesiones de cardio previstas.`] : []),
      ...(falling.length && hasStrength(d) ? [] : falling.length ? [`${listText(falling.slice(0, 2).map((id) => getExercise(id)!.name))}: por debajo de lo habitual en las dos últimas veces.`] : []),
    ]
    const gaps = [...(sig.unrated ? ['falta el esfuerzo de algunas sesiones'] : []), ...(sig.answered < n ? ['no consta cómo te recuperaste de todas'] : [])]
    const unsure = `${gaps.length ? `${gaps.map((g, i) => (i ? g : g.charAt(0).toUpperCase() + g.slice(1))).join(' y ')}. ` : ''}Son reglas prudentes de Forja: nadie puede asegurar cómo te sentará a ti.`
    const base = { dayId: d.id, uid: e.uid, dayName: twins.length > 1 ? listText([...new Set(twins.map((t) => t.d.name))]) : d.name, exerciseId: e.exerciseId, before: rx, used, unsure }
    const add = (action: CardioAction, way: CardioItem['way'], why: string, keeps: string, after?: Prescription, more: Partial<CardioItem> = {}) => items.push({ ...base, action, way, why, keeps, ...(after ? { after } : {}), ...more })
    const prog = programOf(c.program?.id), stage = c.program?.stage ?? 0
    const own = planPace(done, e.exerciseId, today), pace = own.secPerKm
    /** La etapa entera con el ritmo de ahora, y si cabe. Es la misma lista que se guarda. */
    const move = (to: number): { list: StageChange[]; main: Prescription; over: string | null; heads: string[] } => {
      const p = prog!
      const list = slots.filter((x) => x.e.prescription.cardio?.program?.id === p.id).map((x): StageChange => {
        const q = x.e.prescription.cardio!.program!
        const sk = x.e.exerciseId === e.exerciseId ? pace : planPace(done, x.e.exerciseId, today).secPerKm
        return { dayId: x.d.id, uid: x.e.uid, dayName: x.d.name, exerciseId: x.e.exerciseId, before: x.e.prescription, after: slotPrescription(p, to, Math.min(q.slot, p.stages[to].slots.length - 1), sk) }
      })
      const days = applyStage(version.days, list)
      const minutesOf = (d: RoutineDay | undefined) => (d ? dayDuration(d).minutes : 0)
      // En un día de solo cardio cuentan los minutos de la sesión y cinco de colocarse, como en el resto de la revisión; si además hay pesas, los del día entero.
      const long = list.map((c) => { const d = days.find((x) => x.id === c.dayId)!, prev = version.days.find((x) => x.id === c.dayId); const m = hasStrength(d) ? minutesOf(d) : r1((c.after.timeMaxSec ?? 0) / 60) + 5; const was = hasStrength(d) ? minutesOf(prev) : r1((c.before.timeMaxSec ?? 0) / 60) + 5; return { c, m, was } }).filter((x) => x.m > max && x.m > x.was)
      const known = new Set(shownConflicts(version).map((x) => x.text))
      const fresh = shownConflicts({ days, schedule: version.schedule }).filter((x) => !known.has(x.text)).map((x) => x.text)
      const heads = [...(list.some((c) => c.after.cardio?.distanceM) ? [own.own ? `Los minutos salen de tu ritmo suave de las últimas semanas: ${formatNumber(Math.floor(pace / 60))}:${String(Math.round(pace) % 60).padStart(2, '0')} por km, de ${own.used} sesiones.` : 'Los minutos son una estimación: aún no constan dos carreras suaves con tiempo y distancia.'] : []), ...fresh]
      return { list, main: list.find((c) => c.uid === e.uid)!.after, over: long.length ? `«${long[0].c.dayName}» pasaría a unos ${long[0].m} minutos y tienes ${max}` : null, heads }
    }

    // ── Primero, lo que pide aflojar ──
    const short = n - sig.full
    if (sig.pain >= 2 || (sig.hard >= 2 && short >= 1) || short >= 2) {
      const cause = sig.pain >= 2 ? 'Ha habido molestias en más de una sesión' : short >= 2 ? 'Más de una sesión se quedó a medias' : 'Se te hizo más dura de lo previsto y alguna se quedó a medias'
      const care = sig.pain >= 2 ? ' Si la molestia sigue, consúltalo antes de continuar.' : ''
      if (prog && stage > 0) { const m = move(stage - 1); add('prev_stage', 'down', `${cause}: la etapa anterior ya te salía.${care}`, 'El programa y los días.', m.main, { stage: m.list, heads: m.heads }) }
      else if (c.kind === 'intervals') {
        if (sig.pain >= 2 || c.intervals!.recoverSec >= c.intervals!.workSec * 3) add('softer', 'down', `${cause}. Una temporada en suave mantiene la costumbre con menos castigo.${care}`, 'El día y más o menos el tiempo.', { ...cardioPrescription('easy', [Math.max(15, r1((rx.timeMinSec ?? 0) / 60) - 10), Math.max(20, r1((rx.timeMaxSec ?? 0) / 60) - 5)]) })
        else add('more_rest', 'down', `${cause}: con más descanso entre medias puedes acabar todos.`, 'Los intervalos, el ritmo y el día.', withPlan(rx, { ...c.intervals!, recoverSec: c.intervals!.recoverSec + 30 }))
      } else if (c.intervals) add('more_rest', 'down', `${cause}: con más caminata entre medias es más fácil acabar.${care}`, 'Los ratos de trote y el día.', withPlan(rx, { ...c.intervals, recoverSec: c.intervals.recoverSec + 30 }))
      else if (c.distanceM) add('less', 'down', `${cause}.${care}`, 'La actividad, el ritmo suave y el día.', { ...rx, timeMinSec: r1((rx.timeMinSec ?? 0) * 0.8 / 60) * 60, timeMaxSec: r1((rx.timeMaxSec ?? 0) * 0.8 / 60) * 60, cardio: { ...c, distanceM: Math.round((c.distanceM * 0.8) / 100) * 100, program: undefined } })
      else { const lo = Math.max(10, r1((rx.timeMinSec ?? 0) / 60 * 0.8)), hi = Math.max(lo + 5, r1((rx.timeMaxSec ?? 0) / 60 * 0.8)); add('less', 'down', `${cause}.${care}`, 'La actividad, el ritmo suave y el día.', withTime(rx, lo, hi)) }
      continue
    }
    // En un programa manda su sesión principal: las otras solo pueden pedir aflojar.
    if (prog && c.program!.slot > 0 && slots.some((x) => x.e.prescription.cardio?.program?.id === prog.id && x.e.prescription.cardio.program.slot === 0)) continue
    // ── Después, lo que pide esperar ──
    if (missed && missed.planned >= 4 && missed.done < missed.planned / 2) { add('reorganize', 'same', 'Estas semanas se han quedado sin hacer más de la mitad. Antes que subir, conviene un día o una duración que puedas cumplir.', 'La dosis.'); continue }
    if (sig.pain) { add('keep', 'same', 'Hubo una molestia hace poco: mejor repetir igual hasta que pasen varias sesiones sin ella.', 'Todo.'); continue }
    if (sig.hard) { add('keep', 'same', 'Alguna te costó más de lo previsto. Repetir la misma dosis suele hacer que cueste menos.', 'Todo.'); continue }
    if (sig.tired >= 2) { add('keep', 'same', 'Llegaste cansado a más de una. No es momento de sumar.', 'Todo.'); continue }
    if (falling.length >= 2 && strengthFirst) { add('keep', 'same', 'Tus ejercicios de pierna van algo por debajo. No se sabe si es por el cardio, pero sumar ahora no ayuda a averiguarlo.', 'Todo, también las series de pesas.'); continue }
    if (sig.rated < 2) { add('keep', 'same', 'Las has hecho enteras, pero falta apuntar cómo de duras fueron. Sin eso no sé si te sobra margen.', 'Todo.'); continue }
    if (short) { add('keep', 'same', 'Una se quedó corta. Una más entera y vemos.', 'Todo.'); continue }
    // ── Y si todo ha ido bien, una sola cosa ──
    if (prog) {
      if (prog.flat) { add('keep', 'same', 'Este programa es para mantener: va bien así.', 'Todo.'); continue }
      if (stage >= prog.stages.length - 1) { add('keep', 'same', `Has completado «${prog.name}». Puedes mantenerlo o elegir otro programa cuando quieras.`, 'Todo.'); continue }
      const m = move(stage + 1)
      if (m.over) { add('keep', 'same', `Te sale bien, pero la etapa siguiente no cabe: ${m.over}. Puedes repetir esta o cambiar tus minutos en el perfil.`, 'Todo.'); continue }
      add('next_stage', 'up', `Las últimas te han salido enteras y con el esfuerzo previsto. Toca «${prog.stages[stage + 1].name}».`, 'Los días, la intensidad y las pesas.', m.main, { stage: m.list, heads: m.heads })
      continue
    }
    const hi = r1((rx.timeMaxSec ?? 0) / 60), lo = r1((rx.timeMinSec ?? 0) / 60)
    if (c.kind === 'intervals' || c.kind === 'run_walk') {
      const p = c.intervals!, room = r1((rx.timeMaxSec ?? 0) / 60) + Math.ceil((p.workSec + p.recoverSec) / 60) <= max - 5
      const top = c.kind === 'run_walk' ? 10 : p.workSec <= 60 ? 8 : p.workSec <= 120 ? 6 : 5
      if (p.reps * p.blocks < top && room) add('more_reps', 'up', 'Has hecho todos los intervalos sin pasarte de esfuerzo. Uno más es el cambio más pequeño.', 'El ritmo, lo que dura cada uno, el descanso y el día.', withPlan(rx, { ...p, reps: p.reps + 1 }))
      else if (p.recoverSec > Math.max(60, p.workSec * 0.5)) add('less_rest', 'up', 'Ya haces los que caben. Ahora, un poco menos de descanso entre ellos.', 'El número de intervalos, el ritmo y el día.', withPlan(rx, { ...p, recoverSec: Math.max(60, p.recoverSec - 30) }))
      else add('keep', 'same', 'Es una sesión completa. Si quieres más, lo siguiente es cambiar de tipo de intervalo, y eso lo eliges tú.', 'Todo.')
      continue
    }
    const longest = Math.max(0, ...sessions.filter((s) => counted(s) && s.date >= addDays(today, -30)).flatMap((s) => s.exercises.filter((x) => isRun(x.exerciseId)).flatMap((x) => x.sets.filter((y) => y.completed && !y.cardio?.intervals).map((y) => (y.durationSec ?? 0) / 60))))
    if (c.distanceM) {
      const m = Math.round((c.distanceM * 1.1) / 100) * 100
      if (((m / 1000) * pace) / 60 <= max - 5) add('more_distance', 'up', 'Las has completado con el esfuerzo previsto.', 'El ritmo suave y el día.', { ...rx, timeMinSec: r1((m / 1000) * pace * 0.95 / 60) * 60, timeMaxSec: r1((m / 1000) * pace * 1.1 / 60) * 60, cardio: { ...c, distanceM: m, program: undefined } })
      else add('keep', 'same', `Con ${max} minutos por sesión no cabe más.`, 'Todo.')
      continue
    }
    const step = isRun(e.exerciseId) ? Math.max(CARDIO_RULES.runStepMin, Math.round(Math.max(longest, hi) * CARDIO_RULES.runStep)) : CARDIO_RULES.stepMin
    const cap = c.kind === 'recovery' ? 25 : c.kind === 'steady' ? 30 : 90
    if (hi + step > max - 5 || hi >= cap) add('keep', 'same', hi >= cap ? 'Para este tipo de sesión, ya es bastante.' : `Ya usas casi todo el tiempo que tienes (${max} min).`, 'Todo.')
    else add('more_time', 'up', `Las últimas te han salido enteras y con el esfuerzo previsto. ${step} ${step === 1 ? 'minuto' : 'minutos'} más es un cambio pequeño.`, 'El ritmo suave, la actividad y el día.', withTime(rx, lo + step, hi + step))
  }
  if (!items.length) {
    const need = Math.max(1, Math.min(...waits.filter((x) => x > 0), 3))
    return { status: 'waiting', items, missed, waiting: waits.every((x) => x === 0) ? `Hacen falta al menos ${CARDIO_RULES.minDays} días entre la primera y la última.` : `${need === 1 ? 'Falta 1 sesión igual' : `Faltan ${need} sesiones iguales`} para poder revisar.` }
  }
  // Solo una sube. En un programa, la etapa avanza entera: es un único cambio pensado así.
  // Si el programa vuelve una etapa por una de sus sesiones, no se propone dos veces.
  const back = items.findIndex((i) => i.action === 'prev_stage')
  if (back >= 0) items.splice(0, items.length, ...items.filter((i, k) => k === back || !i.before.cardio!.program || i.before.cardio!.program.id !== items[back].before.cardio!.program!.id))
  const ups = items.filter((i) => i.way === 'up')
  const anyDown = items.some((i) => i.way === 'down')
  const stageUp = ups.filter((i) => i.action === 'next_stage')
  const rank = (i: CardioItem) => (i.before.cardio!.kind === 'long' ? 0 : isHard(i.before.cardio) ? 2 : 1)
  const chosen = stageUp.length ? stageUp : [...ups].sort((a, b) => rank(a) - rank(b)).slice(0, 1)
  const out = items.map((i) => (i.way !== 'up' || (!anyDown && chosen.includes(i)) ? i : { ...i, action: 'keep' as const, way: 'same' as const, after: undefined, stage: undefined, heads: undefined, why: anyDown ? 'Va bien, pero otra sesión pide aflojar: ahora no se sube nada.' : 'Va bien. En cada revisión sube una sola sesión, y esta vez es otra.', keeps: 'Todo.' }))
  return { status: 'ready', items: out, missed }
}

/** ¿Hay que enseñarla? Solo si propone algo, y respetando «mantener» y «más adelante». */
export function reviewDue(r: CardioReview, state: { cardioReview?: { versionId: string; until: string } | null }, versionId: string, today: string): boolean {
  if (r.status !== 'ready' || !r.items.some((i) => i.after || i.action === 'reorganize')) return false
  const s = state.cardioReview
  return !s || s.versionId !== versionId || s.until <= today
}

/** Pone en su sitio, y solo ahí, las sesiones de la etapa. */
function applyStage(days: RoutineDay[], list: StageChange[]): RoutineDay[] {
  const by = new Map(list.map((c) => [`${c.dayId}|${c.uid}`, c.after]))
  return days.map((d) => (d.exercises.some((e) => by.has(`${d.id}|${e.uid}`)) ? { ...d, exercises: d.exercises.map((e) => { const a = by.get(`${d.id}|${e.uid}`); return a ? { ...e, prescription: a } : e }) } : d))
}

/**
 * Los días con lo aceptado, sin volver a calcular nada: se guarda la misma prescripción que se ha enseñado. En un cambio de etapa,
 * cada sesión lleva la suya; si una se ha tocado a mano, esa manda en sus gemelas y el resto sigue con la etapa. Las sesiones iguales
 * de fuera de un programa cambian a la vez. No toca ningún ejercicio de pesas ni un día ajeno.
 */
export function applyCardio(days: RoutineDay[], items: CardioItem[]): RoutineDay[] {
  const staged = items.find((i) => i.stage?.length && i.after)
  if (staged) {
    const byHand = !staged.after!.cardio?.program
    const list = staged.stage!.map((c) => (byHand && c.exerciseId === staged.exerciseId && doseKey(c.before) === doseKey(staged.before) ? { ...c, after: staged.after! } : c))
    days = applyStage(days, list)
  }
  const map = new Map(items.filter((i) => i.after && i !== staged).map((i) => [`${i.exerciseId}|${doseKey(i.before)}`, i.after!]))
  if (!map.size) return days
  // Lo que ya ha movido la etapa no se vuelve a mirar: su dosis nueva podría coincidir con la de otra revisión.
  const moved = new Set(staged?.stage!.map((c) => `${c.dayId}|${c.uid}`) ?? [])
  return days.map((d) => ({ ...d, exercises: d.exercises.map((e) => { const a = !moved.has(`${d.id}|${e.uid}`) && e.prescription.cardio && map.get(`${e.exerciseId}|${doseKey(e.prescription)}`); return a ? { ...e, prescription: a } : e }) }))
}

/** Sube o baja a mano lo propuesto antes de aceptarlo: minutos, intervalos o metros. */
export function tweak(after: Prescription, dir: 1 | -1): Prescription {
  const c = after.cardio!
  if (c.intervals) return withPlan(after, { ...c.intervals, reps: Math.min(20, Math.max(1, c.intervals.reps + dir)) })
  if (c.distanceM) { const m = Math.max(500, c.distanceM + dir * 200), k = m / c.distanceM; return { ...after, timeMinSec: r1((after.timeMinSec ?? 0) * k / 60) * 60, timeMaxSec: r1((after.timeMaxSec ?? 0) * k / 60) * 60, cardio: { ...c, distanceM: m, program: undefined } } }
  const lo = r1((after.timeMinSec ?? 0) / 60), hi = r1((after.timeMaxSec ?? 0) / 60)
  return lo + dir * 2 < 5 || hi + dir * 2 > 180 ? after : withTime(after, lo + dir * 2, hi + dir * 2)
}

