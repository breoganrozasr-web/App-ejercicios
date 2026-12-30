import { getExercise } from './catalog'
import type { CardioDose, CardioKind, CardioLog, Intensity, IntervalPlan, IntervalRun, Level, PowerLog, Prescription, Session, SetEntry, SportPrefs } from './types'
import { addDays, formatClock, formatNumber } from './util'

/**
 * Cardio (1.17): intensidad, ritmos, intervalos y su cronómetro. Fuentes y dudas en docs/EVIDENCIA-HIBRIDO.md. Nada de aquí
 * calcula calorías, pulso ni distancias que la persona no haya escrito.
 */

// ───────────────────────── Intensidad ─────────────────────────

export const INTENSITIES: Intensity[] = ['recovery', 'easy', 'moderate', 'hard', 'very_hard']
export const INTENSITY: Record<Intensity, { name: string; talk: string; rpe: [number, number] }> = {
  recovery: { name: 'Recuperación', talk: 'Conversación normal', rpe: [1, 2] },
  easy: { name: 'Suave', talk: 'Frases enteras sin esfuerzo', rpe: [3, 4] },
  moderate: { name: 'Moderado', talk: 'Frases cortas', rpe: [5, 6] },
  hard: { name: 'Exigente', talk: 'Pocas palabras', rpe: [7, 8] },
  very_hard: { name: 'Muy exigente', talk: 'No puedes hablar', rpe: [9, 10] },
}
export const isHard = (d?: Pick<CardioDose, 'intensity'> | null): boolean => d?.intensity === 'hard' || d?.intensity === 'very_hard'
/** La categoría de un esfuerzo declarado de 1 a 10. */
export function intensityOf(rpe: number | null | undefined): Intensity | null {
  if (rpe === null || rpe === undefined || rpe < 1) return null
  return INTENSITIES.find((k) => rpe <= INTENSITY[k].rpe[1]) ?? 'very_hard'
}

export const KIND_LABEL: Record<CardioKind, string> = { recovery: 'Muy suave', easy: 'Suave', long: 'Larga y suave', steady: 'Ritmo moderado', intervals: 'Intervalos', run_walk: 'Correr y andar' }

/** Actividades de cardio, en el orden en que se ofrecen. `impact`: se cae el peso del cuerpo en cada paso. */
export const ACTIVITIES: { id: string; short: string; impact: boolean; place: 'out' | 'gym' | 'any' }[] = [
  { id: 'carrera_exterior', short: 'Correr', impact: true, place: 'out' },
  { id: 'cinta', short: 'Cinta', impact: true, place: 'gym' },
  { id: 'caminata', short: 'Caminar', impact: false, place: 'out' },
  { id: 'caminata_inclinada', short: 'Caminar en cuesta', impact: false, place: 'gym' },
  { id: 'bici', short: 'Bici estática', impact: false, place: 'gym' },
  { id: 'bici_exterior', short: 'Bici', impact: false, place: 'out' },
  { id: 'remo_ergometro', short: 'Remo', impact: false, place: 'gym' },
  { id: 'eliptica', short: 'Elíptica', impact: false, place: 'gym' },
  { id: 'escaleras', short: 'Escaleras', impact: false, place: 'gym' },
  { id: 'natacion', short: 'Nadar', impact: false, place: 'out' },
  { id: 'comba', short: 'Comba', impact: true, place: 'any' },
  { id: 'otro_cardio', short: 'Otra', impact: false, place: 'any' },
]
export const activity = (id: string) => ACTIVITIES.find((a) => a.id === id)
export const isRun = (id: string): boolean => id === 'carrera_exterior' || id === 'cinta'
/** En qué se mide mejor el ritmo de cada actividad. */
export const paceUnit = (id: string): 'min/km' | 'km/h' | '/500 m' | '/100 m' | null =>
  id === 'remo_ergometro' ? '/500 m' : id === 'natacion' ? '/100 m' : id === 'bici' || id === 'bici_exterior' || id === 'eliptica' ? 'km/h' : id === 'escaleras' || id === 'comba' || id === 'otro_cardio' ? null : 'min/km'

// ───────────────────────── Ritmo ─────────────────────────

/** Segundos por kilómetro. 5 km en 25 min = 300. Sin tiempo o sin metros no hay ritmo. */
export function secPerKm(sec: number | null | undefined, meters: number | null | undefined): number | null {
  return sec && meters && sec > 0 && meters > 0 ? (sec * 1000) / meters : null
}
export const kmh = (sec: number | null | undefined, meters: number | null | undefined): number | null => (sec && meters && sec > 0 && meters > 0 ? (meters / 1000) / (sec / 3600) : null)
/** «5:00». El redondeo no deja nunca «4:60». */
export const paceClock = (s: number): string => formatClock(Math.round(s))
export function paceText(sec: number | null | undefined, meters: number | null | undefined, unit: ReturnType<typeof paceUnit> = 'min/km'): string | null {
  const k = secPerKm(sec, meters)
  if (k === null || unit === null) return null
  if (unit === 'km/h') return `${formatNumber(Math.round(3_600_000 / k / 100) / 10)} km/h`
  if (unit === '/500 m') return `${paceClock(k / 2)} /500 m`
  if (unit === '/100 m') return `${paceClock(k / 10)} /100 m`
  return `${paceClock(k)} min/km`
}
export const distanceText = (m: number): string => (m >= 1000 ? `${formatNumber(Math.round(m / 10) / 100)} km` : `${formatNumber(Math.round(m))} m`)

// ───────────────────────── Intervalos ─────────────────────────

export type StepKind = 'warmup' | 'work' | 'recover' | 'block_rest' | 'cooldown'
export interface IntervalStep { kind: StepKind; sec: number; /** Número de intervalo de trabajo, desde 1. */ n?: number; block?: number }
export const STEP_LABEL: Record<StepKind, string> = { warmup: 'Calentamiento', work: 'Trabajo', recover: 'Recupera', block_rest: 'Entre bloques', cooldown: 'Vuelta a la calma' }

export const MAX_STEPS = 400
const int = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number.isFinite(v) ? v : min)))
/** Un plan escrito a mano, dentro de lo que el cronómetro sabe llevar. */
export function cleanPlan(p: IntervalPlan): IntervalPlan {
  return { warmupSec: int(p.warmupSec, 0, 3600), workSec: int(p.workSec, 5, 3600), recoverSec: int(p.recoverSec, 0, 3600), reps: int(p.reps, 1, 40), blocks: int(p.blocks, 1, 5), blockRestSec: int(p.blockRestSec, 0, 1800), cooldownSec: int(p.cooldownSec, 0, 3600) }
}
/** Los tramos seguidos. Tras el último trabajo de un bloque no se recupera: viene la pausa entre bloques o el final. */
export function stepsOf(p: IntervalPlan, extra: Record<number, number> = {}): IntervalStep[] {
  const out: IntervalStep[] = []
  let n = 0
  if (p.warmupSec > 0) out.push({ kind: 'warmup', sec: p.warmupSec })
  for (let b = 1; b <= p.blocks; b++) {
    for (let r = 1; r <= p.reps; r++) {
      out.push({ kind: 'work', sec: p.workSec, n: ++n, block: b })
      if (r < p.reps && p.recoverSec > 0) out.push({ kind: 'recover', sec: p.recoverSec, block: b })
    }
    if (b < p.blocks && p.blockRestSec > 0) out.push({ kind: 'block_rest', sec: p.blockRestSec })
  }
  if (p.cooldownSec > 0) out.push({ kind: 'cooldown', sec: p.cooldownSec })
  return out.map((s, i) => (extra[i] ? { ...s, sec: Math.max(0, s.sec + extra[i]) } : s))
}
export const planSec = (p: IntervalPlan): number => stepsOf(p).reduce((a, s) => a + s.sec, 0)
export const workCount = (p: IntervalPlan): number => p.reps * p.blocks

const clock = (sec: number) => (sec % 60 === 0 && sec >= 60 ? `${sec / 60} min` : sec > 60 ? formatClock(sec) : `${sec} s`)
/** «6 × 1 min, con 2 min suaves». */
export function planText(p: IntervalPlan): string {
  return `${p.blocks > 1 ? `${p.blocks} bloques de ` : ''}${p.reps} × ${clock(p.workSec)}${p.recoverSec ? `, con ${clock(p.recoverSec)} suaves` : ''}`
}

export interface RunView {
  /** Segundos de reloj de la sesión, sin pausas ni lo saltado. */
  activeSec: number
  index: number
  step: IntervalStep | null
  left: number
  next: IntervalStep | null
  done: boolean
  totalSec: number
  progress: number
  steps: IntervalStep[]
  /** Intervalos de trabajo terminados enteros (los saltados no). */
  workDone: number
}
export const startRun = (exUid: string, setId: string, plan: IntervalPlan, now: number): IntervalRun => ({ exUid, setId, plan: cleanPlan(plan), startedAt: now, pausedAt: null, pausedMs: 0, skippedMs: 0, extra: {}, skipped: [] })

/** Dónde va el cronómetro. Sale solo de las marcas de tiempo: recargar o bloquear el móvil no lo cambia. */
export function viewRun(r: IntervalRun, now: number): RunView {
  const steps = stepsOf(r.plan, r.extra)
  const totalSec = steps.reduce((a, s) => a + s.sec, 0)
  const activeMs = Math.max(0, (r.pausedAt ?? now) - r.startedAt - r.pausedMs)
  const at = (activeMs + r.skippedMs) / 1000
  let sum = 0
  let index = steps.length
  for (let i = 0; i < steps.length; i++) {
    if (at < sum + steps[i].sec) { index = i; break }
    sum += steps[i].sec
  }
  const step = steps[index] ?? null
  const workDone = steps.filter((s, i) => s.kind === 'work' && i < index && !r.skipped.includes(i)).length
  return {
    steps, totalSec, index, step, next: steps[index + 1] ?? null, done: !step, workDone,
    left: step ? Math.max(0, Math.ceil(sum + step.sec - at)) : 0,
    // Con el final sin tocar, lo que pase después de acabar no es entrenamiento.
    activeSec: Math.round(Math.min(activeMs / 1000, Math.max(0, totalSec - r.skippedMs / 1000))),
    progress: totalSec ? Math.min(1, at / totalSec) : 1,
  }
}
export const pauseRun = (r: IntervalRun, now: number): IntervalRun => (r.pausedAt ? r : { ...r, pausedAt: now })
export const resumeRun = (r: IntervalRun, now: number): IntervalRun => (r.pausedAt ? { ...r, pausedAt: null, pausedMs: r.pausedMs + (now - r.pausedAt) } : r)
/** Pasa al tramo siguiente. El saltado no cuenta como hecho. */
export function skipStep(r: IntervalRun, now: number): IntervalRun {
  const v = viewRun(r, now)
  if (!v.step) return r
  const before = v.steps.slice(0, v.index).reduce((a, s) => a + s.sec, 0)
  const at = ((r.pausedAt ?? now) - r.startedAt - r.pausedMs + r.skippedMs) / 1000
  return { ...r, skippedMs: r.skippedMs + Math.max(0, Math.round((before + v.step.sec - at) * 1000)), skipped: [...r.skipped, v.index] }
}
export function addTime(r: IntervalRun, sec: number, now: number): IntervalRun {
  const v = viewRun(r, now)
  return v.step ? { ...r, extra: { ...r.extra, [v.index]: (r.extra[v.index] ?? 0) + sec } } : r
}
/** Lo que se guarda en la serie al terminar o al dejarlo a medias. */
export function runResult(r: IntervalRun, now: number): { durationSec: number; intervals: NonNullable<CardioLog['intervals']> } {
  const v = viewRun(r, now)
  const total = workCount(r.plan)
  return { durationSec: Math.max(1, v.activeSec), intervals: { plan: r.plan, done: v.workDone, partial: v.workDone < total, workSec: v.steps.filter((s, i) => s.kind === 'work' && i < v.index && !r.skipped.includes(i)).reduce((a, s) => a + s.sec, 0) } }
}

/** Pasa a la serie lo hecho con el cronómetro. Lo que ya estaba escrito (metros, pulso, notas) se queda. */
export function takeRun(s: Session, now: number, complete: boolean): Session {
  const r = s.intervalRun
  if (!r) return s
  const res = runResult(r, now)
  return {
    ...s, intervalRun: null, ...(complete ? { rest: null } : {}),
    exercises: s.exercises.map((e) => (e.uid !== r.exUid ? e : { ...e, sets: e.sets.map((x) => (x.id !== r.setId || x.completed ? x : { ...x, durationSec: res.durationSec, cardio: { ...x.cardio, intervals: res.intervals }, ...(complete ? { completed: true, completedAt: now } : {}) })) })),
  }
}

// ───────────────────────── Dosis ─────────────────────────

const plan = (reps: number, workSec: number, recoverSec: number, warm = 600, cool = 300): IntervalPlan => ({ warmupSec: warm, workSec, recoverSec, reps, blocks: 1, blockRestSec: 0, cooldownSec: cool })

/** La prescripción de una sesión de cardio: un solo bloque de tiempo, sin series ni descansos. */
export function cardioPrescription(kind: CardioKind, minutes: [number, number], intervals?: IntervalPlan): Prescription {
  const intensity: Intensity = kind === 'recovery' ? 'recovery' : kind === 'steady' ? 'moderate' : kind === 'intervals' ? 'hard' : kind === 'run_walk' ? 'easy' : 'easy'
  const p = intervals ? cleanPlan(intervals) : undefined
  const sec = p ? planSec(p) : null
  return {
    sets: 1, repMin: 0, repMax: 0, rirMin: 0, rirMax: 0, restSec: 0, warmupSets: 0, unit: 'time',
    timeMinSec: sec ?? minutes[0] * 60, timeMaxSec: sec ?? minutes[1] * 60,
    cardio: { kind, intensity, rpe: INTENSITY[intensity].rpe, ...(p ? { intervals: p } : {}) },
  }
}

/** Intervalos según el nivel y el tiempo que hay (minutos totales, con calentamiento y vuelta a la calma). */
export function intervalsFor(level: Level, minutes: number): IntervalPlan {
  const warm = minutes >= 28 ? 600 : 300
  const cool = minutes >= 28 ? 300 : 180
  const room = minutes * 60 - warm - cool
  // Primero cortos y con mucha recuperación. Con experiencia se alarga el intervalo; el ritmo lo pone la persona.
  const [w, r, max, min] = level === 'intermediate' && room >= 4 * 300 ? [180, 120, 5, 3] : [60, 120, 8, 4]
  const reps = Math.min(max, Math.max(min, Math.floor((room + r) / (w + r))))
  return plan(reps, w, r, warm, cool)
}
/** Correr y andar a ratos: para quien empieza a correr o vuelve tras una pausa larga. */
export function runWalkFor(minutes: number): IntervalPlan {
  const room = minutes * 60 - 600
  return { ...plan(Math.min(12, Math.max(4, Math.floor((room + 120) / 180))), 60, 120, 300, 300) }
}

export const isIntervalDose = (p?: Prescription | null): boolean => !!p?.cardio?.intervals
/** «Suave · frases enteras sin esfuerzo · esfuerzo 3–4 de 10». */
export function doseGuide(d: CardioDose): string {
  const i = INTENSITY[d.intensity]
  const talk = i.talk.toLowerCase()
  if (d.distanceM) return `${distanceText(d.distanceM)} sin mirar el ritmo · ${talk} · esfuerzo ${d.rpe[0]}–${d.rpe[1]} de 10`
  return d.kind === 'run_walk' ? `Trota de forma que puedas hablar y anda para recuperarte · esfuerzo ${d.rpe[0]}–${d.rpe[1]} de 10`
    : `${i.name}: ${talk} · esfuerzo ${d.rpe[0]}–${d.rpe[1]} de 10`
}
/** Lo que falta de la dosis en una línea corta para las listas: «Suave», «6 × 1 min». */
export const doseTag = (d: CardioDose): string => (d.distanceM ? `${distanceText(d.distanceM)}, ${KIND_LABEL[d.kind].toLowerCase()}` : d.intervals ? planText(d.intervals) : KIND_LABEL[d.kind])

// ───────────────────────── Lo apuntado ─────────────────────────

/** Resumen de una sesión de cardio: «5 km · 25 min · 5:00 min/km · esfuerzo 4». Solo con lo escrito. */
export function cardioText(set: Pick<SetEntry, 'durationSec' | 'distanceM' | 'effort' | 'cardio'>, exerciseId: string): string {
  const out: string[] = []
  if (set.distanceM) out.push(distanceText(set.distanceM))
  if (set.durationSec) out.push(set.durationSec % 60 === 0 && set.durationSec < 3600 ? `${set.durationSec / 60} min` : formatClock(set.durationSec))
  const p = paceText(set.durationSec, set.distanceM, paceUnit(exerciseId))
  if (p) out.push(p)
  const iv = set.cardio?.intervals
  if (iv) out.push(`${iv.done} de ${workCount(iv.plan)} intervalos`)
  if (set.cardio?.inclinePct) out.push(`${formatNumber(set.cardio.inclinePct)} % de cuesta`)
  if (set.cardio?.elevationM) out.push(`${formatNumber(set.cardio.elevationM)} m de subida`)
  if (set.cardio?.watts) out.push(`${formatNumber(set.cardio.watts)} W`)
  if (set.cardio?.hrAvg) out.push(`${formatNumber(set.cardio.hrAvg)} ppm`)
  if (set.effort) out.push(`esfuerzo ${formatNumber(set.effort)}`)
  return out.join(' · ')
}
const QUALITY = { 1: 'floja', 2: 'normal', 3: 'buena' } as const
export function powerText(p: PowerLog | undefined): string {
  if (!p) return ''
  return [p.loadKg ? `${formatNumber(p.loadKg)} kg` : '', p.heightCm ? `${formatNumber(p.heightCm)} cm` : '', p.distanceM ? `${formatNumber(p.distanceM)} m` : '', p.timeSec ? `${formatNumber(p.timeSec)} s` : '', p.quality ? `calidad ${QUALITY[p.quality]}` : ''].filter(Boolean).join(' · ')
}

export interface CardioDone { sessionId: string; date: string; at: number; exerciseId: string; set: SetEntry; sec: number; meters: number | null; /** Lo que pedía el plan ese día, si lo había. */ dose?: CardioDose | null }
/** Todo el cardio hecho, del más antiguo al más nuevo. Los ejemplos no cuentan. */
export function cardioDone(sessions: Session[]): CardioDone[] {
  const out: CardioDone[] = []
  for (const s of sessions) {
    if (s.isDemo || (s.status !== 'completed' && s.status !== 'partial')) continue
    for (const e of s.exercises) {
      if (getExercise(e.exerciseId)?.pattern !== 'cardio') continue
      for (const x of e.sets) if (x.completed && x.kind === 'work' && ((x.durationSec ?? 0) > 0 || (x.distanceM ?? 0) > 0)) out.push({ sessionId: s.id, date: s.date, at: s.startedAt, exerciseId: e.exerciseId, set: x, sec: x.durationSec ?? 0, meters: x.distanceM ?? null, dose: e.prescription?.cardio ?? null })
    }
  }
  return out.sort((a, b) => a.at - b.at)
}

/**
 * ¿La carrera es bastante más larga que la más larga de los 30 días anteriores? En un estudio con 5205 corredores, pasar del
 * 10 % se asoció a más lesiones por sobreuso (H11). Se avisa y no se bloquea. Sin carreras recientes no hay con qué comparar.
 */
export function longJump(done: CardioDone[], today: string, meters: number | null, sec: number | null): { pct: number; best: string } | null {
  const recent = done.filter((x) => isRun(x.exerciseId) && x.date < today && x.date >= addDays(today, -30))
  const m = Math.max(0, ...recent.map((x) => x.meters ?? 0))
  if (meters && m) return meters > m * 1.1 ? { pct: Math.round((meters / m - 1) * 100), best: distanceText(m) } : null
  const t = Math.max(0, ...recent.map((x) => x.sec))
  if (sec && t && !meters) return sec > t * 1.1 ? { pct: Math.round((sec / t - 1) * 100), best: `${Math.round(t / 60)} min` } : null
  return null
}

// ───────────────────────── Pulso (opcional) ─────────────────────────

/** Las fórmulas por edad fallan en unos 21 latidos por persona (H17, H18): no se usan. Solo vale lo que la persona haya medido. */

/** Dónde cae un pulso medio con lo que la persona ha escrito: sus zonas si las tiene; si no, el porcentaje de su máximo medido. */
export function hrText(hr: SportPrefs['hr'], avg: number | null | undefined): string | null {
  if (!hr || !avg) return null
  const z = hr.zones
  if (z && z.easy && z.moderate && z.hard) return `Tu zona ${avg <= z.easy ? 'suave' : avg <= z.moderate ? 'moderada' : avg <= z.hard ? 'exigente' : 'muy exigente'}`
  return hr.max ? `${Math.round((avg / hr.max) * 100)} % de tu máximo` : null
}
/** Las zonas solo valen si están las tres y van de menos a más. */
export const zonesOk = (z: { easy: number | null; moderate: number | null; hard: number | null }): z is { easy: number; moderate: number; hard: number } => !!z.easy && !!z.moderate && !!z.hard && z.easy < z.moderate && z.moderate < z.hard
