import { countText } from './util'
import { entriesOf } from './sessionIndex'
import { getExercise } from './catalog'
import { INDIRECT_WEIGHT } from './engine/analysis'
import { PANEL_REGIONS, contributionOf, muscleMapFor } from './engine/contribution'
import { blocksOf, contextKey, conventionalWork, countSides, exerciseTonnage, isBlock, type SideCount } from './techniques'
import type { LoadType, Region, Session, SessionExercise, SetEntry } from './types'
import { addDays, round2, weekStart, timeLabel } from './util'

/**
 * Récords y estimaciones con criterios explícitos (EVIDENCIA, RV40):
 *  - Solo series de TRABAJO completadas del MISMO ejercicio (id) y mismo tipo de carga.
 *  - "Mejor carga para N repeticiones": la carga más alta con al menos N repeticiones.
 *  - 1RM estimado (Epley) solo con series de 1–10 repeticiones y en ejercicios con carga externa comparable.
 *    Es una ESTIMACIÓN orientativa, no un máximo real, y no se muestra en perfiles de menores.
 *  - Los bloques especiales (descendente, rest-pause) NUNCA entran en récords, 1RM ni tendencias: sus tramos tienen
 *    cargas distintas y no se suman (40 × 10 → 30 × 8 no es 40 × 18).
 */

export const E1RM_MAX_REPS = 10

export function epley(weight: number, reps: number): number {
  return weight * (1 + reps / 30)
}

/** Solo pesos libres en ejercicios multiarticulares: en máquinas/poleas la carga no es comparable y el 1RM no es pertinente. */
const E1RM_TYPES: LoadType[] = ['barbell_total', 'dumbbell_each']

export interface ExerciseSetPoint {
  date: string
  sessionId: string
  set: SetEntry
}

export function completedWorkSets(sessions: Session[], exerciseId: string, context?: string | null): ExerciseSetPoint[] {
  const out: ExerciseSetPoint[] = []
  for (const { session: s, ex } of entriesOf(sessions, exerciseId)) {
    if ((s.status !== 'completed' && s.status !== 'partial') || !sameMaterial(ex, context)) continue
    for (const set of conventionalWork(ex.sets)) if (set.completed) out.push({ date: s.date, sessionId: s.id, set })
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
}

export interface RecordsSummary {
  loadType: LoadType
  /** reps → mejor carga (kg) con al menos esas repeticiones */
  bestLoadForReps: { reps: number; kg: number; date: string }[]
  bestE1rm: { kg: number; fromKg: number; reps: number; date: string } | null
  bestReps: { reps: number; date: string; extraKg: number | null } | null
  bestTimeSec: { sec: number; date: string } | null
  minAssist: { kg: number; reps: number; date: string } | null
}

export function computeRecords(sessions: Session[], exerciseId: string, allowE1rm: boolean, context?: string | null): RecordsSummary | null {
  const ex = getExercise(exerciseId)
  if (!ex) return null
  const lt = ex.loadType
  const pts = completedWorkSets(sessions, exerciseId, context)
  if (!pts.length) return null
  const res: RecordsSummary = { loadType: lt, bestLoadForReps: [], bestE1rm: null, bestReps: null, bestTimeSec: null, minAssist: null }
  if (lt === 'time') {
    for (const p of pts) if (p.set.durationSec !== null && (!res.bestTimeSec || p.set.durationSec > res.bestTimeSec.sec)) res.bestTimeSec = { sec: p.set.durationSec, date: p.date }
    return res
  }
  if (lt === 'assisted') {
    for (const p of pts) {
      const a = p.set.assistKg ?? p.set.weightKg
      if (a === null || (p.set.reps ?? 0) < 1) continue
      if (!res.minAssist || a < res.minAssist.kg) res.minAssist = { kg: a, reps: p.set.reps ?? 0, date: p.date }
    }
    return res
  }
  if (lt === 'bodyweight' || lt === 'band') {
    for (const p of pts) {
      // Solo se comparan series sin asistencia; el lastre se indica aparte.
      if ((p.set.assistKg ?? 0) > 0) continue
      const r = p.set.reps ?? 0
      if (!res.bestReps || r > res.bestReps.reps) res.bestReps = { reps: r, date: p.date, extraKg: p.set.addedKg }
    }
    return res
  }
  const byReps = new Map<number, { kg: number; date: string }>()
  for (const p of pts) {
    const w = p.set.weightKg
    const r = p.set.reps
    if (w === null || r === null || r < 1) continue
    for (let n = 1; n <= Math.min(r, 20); n++) {
      const cur = byReps.get(n)
      if (!cur || w > cur.kg) byReps.set(n, { kg: w, date: p.date })
    }
    if (allowE1rm && E1RM_TYPES.includes(lt) && ex.category === 'compound' && r <= E1RM_MAX_REPS && w > 0) {
      const e = round2(epley(w, r))
      if (!res.bestE1rm || e > res.bestE1rm.kg) res.bestE1rm = { kg: e, fromKg: w, reps: r, date: p.date }
    }
  }
  // Mostrar solo rangos útiles (sin repetir la misma carga en rangos contiguos).
  const keys = [1, 3, 5, 6, 8, 10, 12, 15, 20]
  let lastKg = -1
  for (const k of keys.reverse()) {
    const v = byReps.get(k)
    if (v && v.kg !== lastKg) {
      res.bestLoadForReps.unshift({ reps: k, ...v })
      lastKg = v.kg
    }
  }
  return res
}

/** Serie por sesión para gráficos de tendencia: carga máxima de trabajo y 1RM estimado de la sesión. */
export function exerciseTrend(sessions: Session[], exerciseId: string, allowE1rm: boolean, context?: string | null): { date: string; topKg: number | null; topReps: number | null; e1rm: number | null; reps: number | null; sec: number | null }[] {
  const ex = getExercise(exerciseId)
  const lt = ex?.loadType
  const bySession = new Map<string, ExerciseSetPoint[]>()
  for (const p of completedWorkSets(sessions, exerciseId, context)) {
    const arr = bySession.get(p.sessionId) ?? []
    arr.push(p)
    bySession.set(p.sessionId, arr)
  }
  const out = [...bySession.values()].map((arr) => {
    const date = arr[0].date
    let topKg: number | null = null
    let topReps: number | null = null
    let e1rm: number | null = null
    let reps: number | null = null
    let sec: number | null = null
    for (const { set } of arr) {
      const w = lt === 'assisted' ? set.assistKg ?? set.weightKg : set.weightKg
      if (w !== null && (topKg === null || w > topKg || (w === topKg && (set.reps ?? 0) > (topReps ?? 0)))) {
        topKg = w
        topReps = set.reps
      }
      if (set.reps !== null && (reps === null || set.reps > reps)) reps = set.reps
      if (set.durationSec !== null && (sec === null || set.durationSec > sec)) sec = set.durationSec
      if (allowE1rm && lt && E1RM_TYPES.includes(lt) && ex?.category === 'compound' && set.weightKg && set.reps && set.reps <= E1RM_MAX_REPS) {
        const e = round2(epley(set.weightKg, set.reps))
        if (e1rm === null || e > e1rm) e1rm = e
      }
    }
    return { date, topKg, topReps, e1rm, reps, sec }
  })
  return out.sort((a, b) => (a.date < b.date ? -1 : 1))
}

export interface WeekRegionSets {
  week: string
  /** Series convencionales de trabajo hechas con contribución principal (peso 1). Por lados, las completas. */
  direct: Record<string, number>
  /** Series directas de un solo lado que se quedaron sin pareja: aparte, para que se vean. */
  oneSide: Record<string, number>
  /** Series convencionales con contribución secundaria (sin ponderar). */
  secondary: Record<string, number>
  /** Bloques especiales hechos con contribución principal y sus tramos reales: aparte, sin conversión a series. */
  blocks: Record<string, { blocks: number; segments: number }>
}

/** Suma a un recuento las series de una sesión, cada una con el mapa muscular de su versión. */
function addRegions(bucket: Omit<WeekRegionSets, 'week'>, s: Session): void {
  for (const ex of s.exercises) {
    const { full: n, extra } = countSides(conventionalWork(ex.sets).filter((x) => x.completed))
    const doneBlocks = blocksOf(ex.sets).filter((x) => x.completed)
    const segs = doneBlocks.reduce((a, b) => a + (b.block?.segments.length ?? 0), 0)
    if (!n && !extra && !doneBlocks.length) continue
    // Cada sesión se cuenta con el mapa de su versión de motor (no se reescribe el cálculo del historial).
    for (const c of contributionOf(ex.exerciseId, muscleMapFor(s)).items) {
      if (c.weight === 1) {
        if (n) bucket.direct[c.region] = (bucket.direct[c.region] ?? 0) + n
        if (extra) bucket.oneSide[c.region] = (bucket.oneSide[c.region] ?? 0) + extra
        if (doneBlocks.length) {
          const cur = bucket.blocks[c.region] ?? { blocks: 0, segments: 0 }
          bucket.blocks[c.region] = { blocks: cur.blocks + doneBlocks.length, segments: cur.segments + segs }
        }
      } else if (c.weight === 0.5 && n) bucket.secondary[c.region] = (bucket.secondary[c.region] ?? 0) + n
    }
  }
}

/** Series por músculo de unas sesiones cualesquiera (un mes, un año). */
export function regionSets(sessions: Session[]): Omit<WeekRegionSets, 'week'> {
  const out = { direct: {}, oneSide: {}, secondary: {}, blocks: {} }
  for (const s of sessions) if (s.status === 'completed' || s.status === 'partial') addRegions(out, s)
  return out
}

/** Series de trabajo completadas por región y semana: directas y secundarias por separado (motor 2, política de familias). */
export function weeklyRegionSets(sessions: Session[], weeks: number, today: string): WeekRegionSets[] {
  const start = addDays(weekStart(today), -7 * (weeks - 1))
  const res = new Map<string, Omit<WeekRegionSets, 'week'>>()
  for (let i = 0; i < weeks; i++) res.set(addDays(start, i * 7), { direct: {}, oneSide: {}, secondary: {}, blocks: {} })
  for (const s of sessions) {
    if (s.status !== 'completed' && s.status !== 'partial') continue
    const bucket = res.get(weekStart(s.date))
    if (!bucket) continue
    addRegions(bucket, s)
  }
  return [...res.entries()].map(([week, v]) => ({ week, ...v }))
}

/** Compatibilidad: directas + 0,5 × secundarias por región (estimación). */
export function weeklyMuscleSets(sessions: Session[], weeks: number, today: string): { week: string; perMuscle: Record<string, number> }[] {
  return weeklyRegionSets(sessions, weeks, today).map((w) => {
    const perMuscle: Record<string, number> = {}
    for (const r of new Set([...Object.keys(w.direct), ...Object.keys(w.secondary)])) perMuscle[r] = (w.direct[r] ?? 0) + INDIRECT_WEIGHT * (w.secondary[r] ?? 0)
    return { week: w.week, perMuscle }
  })
}

export function sessionsPerWeek(sessions: Session[], weeks: number, today: string): { week: string; count: number }[] {
  const start = addDays(weekStart(today), -7 * (weeks - 1))
  const counts = new Map<string, number>()
  for (let i = 0; i < weeks; i++) counts.set(addDays(start, i * 7), 0)
  for (const s of sessions) {
    if (s.status !== 'completed' && s.status !== 'partial') continue
    const wk = weekStart(s.date)
    if (counts.has(wk)) counts.set(wk, (counts.get(wk) ?? 0) + 1)
  }
  return [...counts.entries()].map(([week, count]) => ({ week, count }))
}

export const TRACKED_REGIONS: Region[] = PANEL_REGIONS

// ───────────────────────── Último entrenamiento por región ─────────────────────────

/**
 * Fecha más reciente con al menos una serie de trabajo completada con trabajo DIRECTO de la región
 * (EVIDENCIA, RV46; política de familias del motor 2). Es un dato, no una medida de recuperación.
 */
export function lastTrainedByRegion(sessions: Session[], regions: Region[] = PANEL_REGIONS): Record<string, string | null> {
  const out: Record<string, string | null> = Object.fromEntries(regions.map((m) => [m, null]))
  for (const s of sessions) {
    if (s.status !== 'completed' && s.status !== 'partial') continue
    for (const ex of s.exercises) {
      if (!ex.sets.some((x) => x.kind === 'work' && x.completed)) continue
      for (const c of contributionOf(ex.exerciseId, muscleMapFor(s)).items) {
        if (c.weight !== 1 || !(c.region in out)) continue
        if (out[c.region] === null || (out[c.region] as string) < s.date) out[c.region] = s.date
      }
    }
  }
  return out
}
/** Compatibilidad con la versión anterior. */
export const lastTrainedByMuscle = lastTrainedByRegion

// ───────────────────────── Récords de una serie / sesión ─────────────────────────

export interface SetRecord {
  kind: 'load' | 'reps_at_load' | 'reps' | 'time' | 'assist'
  /** Texto corto: «62,5 kg × 8». */
  value: string
  /** Explicación: «más peso que nunca para 8 o más repeticiones (antes 60 kg)». */
  detail: string
  /** Para ordenar: mejora relativa. */
  gain: number
}

/**
 * ¿Supera esta serie a todo lo registrado ANTES en el mismo ejercicio? (EVIDENCIA, RV40)
 * Solo cuenta si hay historial con el que comparar (la primera vez no es un récord):
 *  - Con carga: más kg que nunca con al menos esas repeticiones, o más repeticiones que nunca con al menos esa carga.
 *  - Peso corporal / banda: más repeticiones sin asistencia. Tiempo: más segundos. Asistida: menos asistencia con ≥ repeticiones.
 */
export function setRecord(set: SetEntry, lt: LoadType, prior: SetEntry[], fmt: (n: number) => string): SetRecord | null {
  if (set.kind !== 'work' || isBlock(set)) return null
  const prev = prior.filter((p) => p.kind === 'work' && p.completed && !isBlock(p))
  if (!prev.length) return null
  if (lt === 'time') {
    const sec = set.durationSec
    if (sec === null) return null
    const best = Math.max(...prev.map((p) => p.durationSec ?? 0))
    return best > 0 && sec > best ? { kind: 'time', value: timeLabel(sec), detail: `antes ${timeLabel(best)}`, gain: sec / best - 1 } : null
  }
  const reps = set.reps
  if (reps === null || reps < 1) return null
  if (lt === 'assisted') {
    const a = set.assistKg ?? set.weightKg
    if (a === null) return null
    const cands = prev.filter((p) => (p.reps ?? 0) >= reps && (p.assistKg ?? p.weightKg) !== null)
    if (!cands.length) return null
    const min = Math.min(...cands.map((p) => (p.assistKg ?? p.weightKg) as number))
    return a < min ? { kind: 'assist', value: `${reps} rep · asist. ${fmt(a)} kg`, detail: `antes ${fmt(min)} kg de ayuda`, gain: (min - a) / Math.max(1, min) } : null
  }
  if (lt === 'bodyweight' || lt === 'band') {
    if ((set.assistKg ?? 0) > 0) return null
    const added = set.addedKg ?? 0
    const cands = prev.filter((p) => !((p.assistKg ?? 0) > 0) && (p.addedKg ?? 0) >= added)
    if (!cands.length) return null
    const best = Math.max(...cands.map((p) => p.reps ?? 0))
    return best > 0 && reps > best
      ? { kind: 'reps', value: `${reps} rep${added ? ` (+${fmt(added)} kg)` : ''}`, detail: `antes ${best}`, gain: reps / best - 1 }
      : null
  }
  const w = set.weightKg
  if (w === null || w <= 0) return null
  const withReps = prev.filter((p) => p.weightKg !== null && (p.reps ?? 0) >= reps)
  if (withReps.length) {
    const bestKg = Math.max(...withReps.map((p) => p.weightKg as number))
    if (w > bestKg) return { kind: 'load', value: `${fmt(w)} kg × ${reps}`, detail: `antes ${fmt(bestKg)} kg`, gain: w / bestKg - 1 }
  }
  const withLoad = prev.filter((p) => p.weightKg !== null && (p.weightKg as number) >= w)
  if (withLoad.length) {
    const bestReps = Math.max(...withLoad.map((p) => p.reps ?? 0))
    if (bestReps > 0 && reps > bestReps) return { kind: 'reps_at_load', value: `${fmt(w)} kg × ${reps}`, detail: `antes ${bestReps}`, gain: (reps / bestReps - 1) * 0.5 }
  }
  return null
}

/** ¿Se hizo con el mismo material? Dos poleas o dos prensas distintas no comparten kilos ni récords. */
const sameMaterial = (e: Pick<SessionExercise, 'equipmentContext'>, context: string | null | undefined): boolean => context === undefined || (e.equipmentContext ?? null) === context

/**
 * Series de trabajo completadas de un ejercicio en sesiones terminadas ANTERIORES a `before`. Con `context` (null = sin
 * máquina apuntada), solo las hechas con ese mismo material.
 */
export function priorSets(sessions: Session[], exerciseId: string, before: { id: string; startedAt: number }, context?: string | null): SetEntry[] {
  const out: SetEntry[] = []
  for (const { session: s, ex } of entriesOf(sessions, exerciseId)) {
    if (s.id === before.id || (s.status !== 'completed' && s.status !== 'partial') || s.startedAt >= before.startedAt || !sameMaterial(ex, context)) continue
    for (const set of conventionalWork(ex.sets)) if (set.completed) out.push(set)
  }
  return out
}

/** Mejor récord por ejercicio conseguido en una sesión (comparado con las sesiones anteriores). */
export function sessionRecords(session: Session, all: Session[], fmt: (n: number) => string): { exerciseId: string; name: string; rec: SetRecord }[] {
  const out: { exerciseId: string; name: string; rec: SetRecord }[] = []
  const seen = new Set<string>()
  for (const ex of session.exercises) {
    const mat = ex.equipmentContext ?? null
    const key = `${ex.exerciseId}|${mat ?? ''}`
    if (seen.has(key)) continue
    seen.add(key)
    const prior = priorSets(all, ex.exerciseId, session, mat)
    if (!prior.length) continue
    // Un único récord por ejercicio: la serie que más mejora lo anterior.
    let best: SetRecord | null = null
    const sets = session.exercises.filter((e) => e.exerciseId === ex.exerciseId && sameMaterial(e, mat)).flatMap((e) => e.sets)
    for (const set of sets) {
      if (set.kind !== 'work' || !set.completed || isBlock(set)) continue
      const r = setRecord(set, ex.loadTypeSnapshot, prior, fmt)
      if (r && (!best || r.gain > best.gain)) best = r
    }
    if (best) out.push({ exerciseId: ex.exerciseId, name: ex.nameSnapshot, rec: best })
  }
  return out
}

/** Comparación con la sesión anterior del mismo día de rutina (o con el mismo título si es libre). */
export function previousComparable(session: Session, all: Session[]): Session | null {
  const cands = all.filter((s) => s.id !== session.id && (s.status === 'completed' || s.status === 'partial') && s.startedAt < session.startedAt && (session.dayId ? s.routineId === session.routineId && s.dayId === session.dayId : !s.routineId && s.title === session.title))
  return cands.sort((a, b) => b.startedAt - a.startedAt)[0] ?? null
}

/**
 * Series de una sesión para enseñarlas: tres por lado son tres, la que se quedó sin pareja va aparte y un bloque especial
 * cuenta como una. (El porcentaje hecho, que decide si el día es válido, sigue mirando fila a fila.)
 */
export function setsText(s: Pick<Session, 'exercises' | 'status'>): string {
  let [done, oneSide, planned] = [0, 0, 0]
  for (const e of s.exercises) {
    const work = e.sets.filter((x) => x.kind === 'work')
    const d = countSides(work.filter((x) => x.completed))
    const all = countSides(work)
    done += d.full
    oneSide += d.extra
    planned += all.full + all.extra
  }
  const one = oneSide ? `${oneSide} de un solo lado` : ''
  if (s.status !== 'completed') return `${done} de ${countText(planned, 'serie', 'series')}${one ? `, y ${one}` : ''}`
  return `${done} ${done === 1 ? 'serie' : 'series'}${one ? ` y ${one}` : ''}`
}

export interface SessionTotals {
  /** Series convencionales de trabajo hechas. Por lados, las completas. */
  sets: number
  /** Series de un solo lado que se quedaron sin pareja. */
  oneSide: number
  /** Repeticiones de las series convencionales (las de los tramos van aparte). */
  reps: number
  exercises: number
  /** Bloques especiales hechos y sus tramos reales. */
  blocks: number
  segments: number
  segmentReps: number
  /** Tonelaje anotado (kg × repeticiones), solo cargas externas numéricas. No mide crecimiento muscular. */
  tonnage: number
  tonnageBlocks: number
}

export function sessionTotals(s: Session): SessionTotals {
  const t: SessionTotals = { sets: 0, oneSide: 0, reps: 0, exercises: 0, blocks: 0, segments: 0, segmentReps: 0, tonnage: 0, tonnageBlocks: 0 }
  for (const e of s.exercises) {
    const done = conventionalWork(e.sets).filter((x) => x.completed)
    const blocks = blocksOf(e.sets).filter((x) => x.completed)
    if (done.length || blocks.length) t.exercises++
    const c = countSides(done)
    t.sets += c.full
    t.oneSide += c.extra
    for (const x of done) t.reps += x.reps ?? 0
    t.blocks += blocks.length
    for (const b of blocks) for (const seg of b.block?.segments ?? []) {
      t.segments++
      t.segmentReps += seg.reps ?? 0
    }
    const ton = exerciseTonnage(e)
    t.tonnage += ton.conventional + ton.blocks
    t.tonnageBlocks += ton.blocks
  }
  t.tonnage = round2(t.tonnage)
  t.tonnageBlocks = round2(t.tonnageBlocks)
  return t
}

/**
 * ¿Tienen dos sesiones la misma estructura? (mismos ejercicios con los mismos bloques especiales, el mismo contexto de
 * superserie y anotados igual: por lados o los dos a la vez, que no suman las mismas repeticiones). Si no, no se comparan.
 */
export function sameStructure(a: Session, b: Session): boolean {
  const bySide = (sets: SetEntry[]) => (sets.some((x) => x.kind === 'work' && x.completed && x.side !== 'both') ? ':lados' : '')
  const sig = (s: Session) => s.exercises.map((e) => `${e.exerciseId}:${contextKey(e, s.exercises)}${bySide(e.sets)}`).sort().join(';')
  return sig(a) === sig(b)
}

// ───────────────────────── Realizado por región en una semana (1.5) ─────────────────────────

export interface DoneSource {
  exerciseId: string
  name: string
  date: string
  /** Series de trabajo convencionales completas (tres por lado son tres). */
  sets: number
  /** Las que se quedaron en un solo lado, y cuál. */
  extra: number
  side: SideCount['side']
  /** Bloques especiales completados: aparte, sin «series equivalentes». */
  blocks: number
  weight: 1 | 0.5 | 0
}

export interface DoneRegion {
  region: Region
  direct: number
  /** Series directas de un solo lado, sin pareja: no están en `direct`. */
  oneSide: number
  secondary: number
  blocks: number
  days: number
  sources: DoneSource[]
}

/**
 * Trabajo REALIZADO por región en la semana local [lunes, domingo] que empieza en `monday`. Solo series de trabajo
 * completadas (las parciales aportan lo hecho); sin calentamientos ni datos de ejemplo; cada sesión con el mapa de su
 * versión; las correcciones ya están aplicadas en los valores guardados. Los bloques van aparte.
 */
export function doneByRegion(sessions: Session[], monday: string): DoneRegion[] {
  const sunday = addDays(monday, 6)
  const out = new Map<Region, DoneRegion & { dayset: Set<string> }>()
  const get = (r: Region) => {
    let v = out.get(r)
    if (!v) { v = { region: r, direct: 0, oneSide: 0, secondary: 0, blocks: 0, days: 0, sources: [], dayset: new Set() }; out.set(r, v) }
    return v
  }
  for (const s of sessions) {
    if ((s.status !== 'completed' && s.status !== 'partial') || s.isDemo || s.date < monday || s.date > sunday) continue
    for (const ex of s.exercises) {
      const { full: n, extra, side } = countSides(conventionalWork(ex.sets).filter((x) => x.completed))
      const b = blocksOf(ex.sets).filter((x) => x.completed || (x.block?.segments.length ?? 0) > 0).length
      if (!n && !extra && !b) continue
      for (const c of contributionOf(ex.exerciseId, muscleMapFor(s)).items) {
        if (c.weight === 0) continue
        const v = get(c.region)
        if (c.weight === 1) { v.direct += n; v.oneSide += extra; v.blocks += b; v.dayset.add(s.date) } else v.secondary += n
        v.sources.push({ exerciseId: ex.exerciseId, name: ex.nameSnapshot, date: s.date, sets: n, extra, side, blocks: c.weight === 1 ? b : 0, weight: c.weight })
      }
    }
  }
  return [...out.values()].map(({ dayset, ...v }) => ({ ...v, days: dayset.size }))
}
