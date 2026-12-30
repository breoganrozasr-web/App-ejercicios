import { getExercise } from '../catalog'
import type { Exercise, Goal, Level, Pattern, Region } from '../types'
import { WEEKDAY_NAME, listText } from '../util'
import { BUDGET_REGIONS, directRegions } from './contribution'

/**
 * Último repaso de la propuesta automática (adultos): que no falte ningún grupo grande, que quepa en el tiempo, que no haya
 * sesiones de dos ejercicios y que no quede media sesión vacía. Las cifras son decisiones de producto, no límites biológicos,
 * y no se aplican a las plantillas, al editor ni a rutinas guardadas (docs/EVIDENCIA.md, RV18, RV26 y RV29).
 */

/** Series directas por semana y grupo grande que la propuesta no supera sin que se pida. */
export const weeklyCap = (level: Level, goal: Goal): number => (level === 'intermediate' ? 12 : 8) - (goal === 'general' ? (level === 'intermediate' ? 4 : 2) : 0)
/** Lo mismo para los músculos pequeños al completar el tiempo, y para los glúteos, que ya trabajan con casi toda la pierna. */
const smallCap = (level: Level): number => (level === 'intermediate' ? 6 : 4)
const glutesCap = (level: Level): number => (level === 'intermediate' ? 16 : 12)
/** Se rellena hasta este porcentaje del tiempo y se avisa por debajo de este otro. */
export const FILL_TO = 0.9
export const FREE_BELOW = 0.8
export const MIN_EXERCISES = 3
const MAX_EXERCISES = 7

export interface Row {
  exerciseId: string
  prescription: { sets: number; reference?: boolean }
  optional?: boolean
}
export interface Day<R extends Row> {
  id: string
  weekday: number | null
  exercises: R[]
}

export interface BalanceInput<R extends Row, D extends Day<R>> {
  days: D[]
  level: Level
  minutes: number
  goal: Goal
  priority: Set<Region>
  /** Series semanales pedidas para un grupo (una prioridad o «más trabajo» pueden pasar del tope). */
  asked: Partial<Record<Region, number>>
  /** Lo más que puede llegar a llevar una prioridad en esta propuesta. */
  limit?: Partial<Record<Region, number>>
  /** Tope semanal de un grupo cuando no es el de siempre (ajustes o historial de alguien avanzado). */
  caps?: Partial<Record<Region, number>>
  /** Quitar series fue una petición expresa: entonces no se rellena. */
  fill: boolean
  minutesOf: (d: D) => number
  /** Ejercicios disponibles para un patrón, en orden de preferencia. */
  candidates: (pattern: Pattern) => Exercise[]
  add: (d: D, ex: Exercise, sets: number, optional: boolean) => R
}

export interface BalanceResult {
  notices: string[]
  /** Grupos grandes que no se pueden entrenar con este material. */
  missing: Region[]
  /** Queda algún día con menos de tres ejercicios. */
  tooShort: boolean
  /** Tope de series por semana que se ha aplicado a cada prioridad. */
  caps: Partial<Record<Region, number>>
}

const COVER: [Region, Pattern[]][] = [['quads', ['squat', 'lunge', 'knee_ext']], ['chest', ['push_h', 'chest_iso']], ['back', ['pull_h', 'pull_v']], ['hamstrings', ['knee_flex', 'hinge']]]
/** Trabajo pequeño que completa una sesión. `upper` = su sitio natural es un día de torso; si no, uno de pierna. */
const SMALL: { r: Region; p: Pattern; upper: boolean }[] = [
  { r: 'delt_side', p: 'shoulder_lat', upper: true }, { r: 'biceps', p: 'biceps', upper: true }, { r: 'triceps', p: 'triceps', upper: true },
  { r: 'calves', p: 'calves', upper: false }, { r: 'core', p: 'core_flex', upper: false }, { r: 'delt_rear', p: 'shoulder_rear', upper: true }, { r: 'core_iso', p: 'core_stab', upper: false },
]

export function balanceWeek<R extends Row, D extends Day<R>>(i: BalanceInput<R, D>): BalanceResult {
  const { days, minutes, level } = i
  const reg = (e: Row) => directRegions(e.exerciseId)
  const big = (e: Row) => reg(e).filter((r) => BUDGET_REGIONS.includes(r))
  const all = () => days.flatMap((d) => d.exercises)
  const has = (d: D, r: Region) => d.exercises.some((e) => reg(e).includes(r))
  const weekly = (r: Region) => all().reduce((a, e) => a + (reg(e).includes(r) ? e.prescription.sets : 0), 0)
  const capOf = (r: Region) => Math.min(i.limit?.[r] ?? 99, BUDGET_REGIONS.includes(r) ? Math.max(i.caps?.[r] ?? weeklyCap(level, i.goal), i.asked[r] ?? 0) : r === 'glutes' ? glutesCap(level) : i.priority.has(r) ? smallCap(level) + 2 : smallCap(level))
  const room = (ex: string, sets: number) => directRegions(ex).every((r) => weekly(r) + sets <= capOf(r))
  const time = (d: D) => i.minutesOf(d)
  const used = (id: string) => all().filter((e) => e.exerciseId === id).length
  /** Con experiencia se alternan dos variantes; al empezar conviene repetir la misma. */
  const pick = (p: Pattern, r: Region, d: D) => {
    const ok = i.candidates(p).filter((x) => directRegions(x.id).includes(r) && !d.exercises.some((e) => e.exerciseId === x.id))
    // Una banda no alterna con mancuernas o polea: solo se usa si es lo que hay.
    const alike = ok.filter((x) => (x.loadType === 'band') === (ok[0]?.loadType === 'band'))
    return level === 'beginner' ? ok[0] : alike.slice(0, 2).sort((a, b) => used(a.id) - used(b.id))[0]
  }
  let trimmed = false

  // 1 · Ningún grupo grande se queda a cero si hay con qué trabajarlo.
  const missing: Region[] = []
  for (const [region, patterns] of COVER) {
    if (weekly(region) > 0) continue
    const ex = patterns.flatMap((p) => i.candidates(p)).find((x) => directRegions(x.id).includes(region))
    if (!ex) { missing.push(region); continue }
    const d = [...days].sort((a, b) => time(a) - time(b))[0]
    d.exercises.push(i.add(d, ex, 2, false))
  }

  // 2 · Topes semanales: se quitan series de donde más hay, nunca el ejercicio.
  // De una prioridad se quita lo último.
  const wants = (e: R) => Number(reg(e).some((r) => i.priority.has(r)))
  const heaviest = (list: R[]) => [...list].reverse().sort((a, b) => wants(a) - wants(b) || b.prescription.sets - a.prescription.sets || Number(!!a.prescription.reference) - Number(!!b.prescription.reference))[0]
  for (const r of BUDGET_REGIONS) {
    while (weekly(r) > capOf(r)) {
      const top = heaviest(all().filter((e) => reg(e).includes(r) && e.prescription.sets > 1))
      if (!top) break
      top.prescription.sets--
    }
  }

  /**
   * Para que quepa, por este orden: lo opcional que sobra, series (hasta dejar dos), el segundo ejercicio del mismo grupo ese día
   * y, al final, una sola serie. Nunca se quita la última ni se acorta un descanso.
   */
  const fit = (d: D, floor = MIN_EXERCISES) => {
    const drop = (e: R | undefined) => { if (!e || d.exercises.length <= floor) return false; d.exercises.splice(d.exercises.indexOf(e), 1); return true }
    const less = (min: number, basicsToo = true) => { const top = heaviest(d.exercises.filter((e) => e.prescription.sets > min && (basicsToo || !e.prescription.reference))); if (!top) return false; top.prescription.sets--; trimmed = true; return true }
    const last = (ok: (e: R) => boolean) => [...d.exercises].reverse().find(ok)
    while (time(d) > minutes) {
      if (drop(last((e) => !!e.optional && !i.priority.has(reg(e)[0]) && big(e).every((r) => all().some((x) => x !== e && reg(x).includes(r)))))) continue
      // Los básicos son lo último que se recorta, y nunca se quitan aquí.
      if (less(2, false)) continue
      if (drop(last((e) => !e.prescription.reference && big(e).length > 0 && big(e).every((r) => d.exercises.some((x) => x !== e && reg(x).includes(r)))))) { trimmed = true; continue }
      if (less(2) || less(1, false)) continue
      if (!less(1)) return
    }
  }
  for (const d of days) fit(d)

  const kind = (d: D): 'upper' | 'legs' | 'full' => {
    const up = has(d, 'chest') || has(d, 'back'), leg = has(d, 'quads') || has(d, 'hamstrings')
    return up && !leg ? 'upper' : leg && !up ? 'legs' : 'full'
  }
  /** Añade un ejercicio si cabe; con `force` hace sitio quitando series al resto. */
  const addOne = (d: D, ex: Exercise | undefined, sets: number, force: boolean): boolean => {
    if (!ex || !room(ex.id, sets)) return false
    const before = d.exercises.map((e) => e.prescription.sets), was = trimmed
    d.exercises.push(i.add(d, ex, sets, true))
    if (time(d) > minutes && force) fit(d, d.exercises.length)
    if (time(d) <= minutes) return true
    d.exercises.pop()
    d.exercises.forEach((e, k) => { e.prescription.sets = before[k] })
    trimmed = was
    return false
  }
  /** Una prioridad puede ir en un día que no es el suyo, pero no pegada a otro que ya la trabaja. */
  const apart = (d: D, r: Region) => !days.some((x) => x !== d && x.weekday !== null && d.weekday !== null && ((x.weekday + 1) % 7 === d.weekday || (d.weekday + 1) % 7 === x.weekday) && has(x, r))
  const small = (d: D, anywhere: boolean) => SMALL
    .filter(({ r, upper }) => !has(d, r) && (anywhere || (i.priority.has(r) && apart(d, r)) || kind(d) === 'full' || (kind(d) === 'upper') === upper))
    .map((s, order) => ({ ...s, score: (i.priority.has(s.r) ? -100 : 0) + (kind(d) !== 'full' && (kind(d) === 'upper') !== s.upper ? 25 : 0) + weekly(s.r) * 10 + order }))
    .sort((a, b) => a.score - b.score)

  // 3 · Tres ejercicios por día. En fuerza, antes el grupo grande que menos se ha trabajado; después, lo pequeño.
  const third = (d: D, sets: number) => {
    const bigs = kind(d) === 'full' || i.goal === 'strength' ? COVER.filter(([r]) => !has(d, r)).sort((a, b) => weekly(a[0]) - weekly(b[0])) : []
    return bigs.some(([r, ps]) => ps.some((p) => addOne(d, pick(p, r, d), sets, true))) || small(d, true).some((s) => addOne(d, pick(s.p, s.r, d), sets, true))
  }
  for (const d of days) while (d.exercises.length < MIN_EXERCISES && (third(d, 2) || third(d, 1))) { /* otro más */ }

  // 4 · Si sobra tiempo, de una en una y siempre en la sesión más corta: básicos con margen y, con experiencia, lo pequeño.
  // Quien pide 30 minutos quiere una sesión corta: ahí no se añade nada.
  if (i.fill && minutes > 30) {
    const maxSets = days.length === 1 ? 3 : 4
    const moreSets = (d: D): boolean => {
      const prio = (e: R) => Number(reg(e).some((r) => i.priority.has(r)))
      return d.exercises
        .filter((e) => getExercise(e.exerciseId)?.category === 'compound' && big(e).length > 0 && e.prescription.sets < maxSets && room(e.exerciseId, 1))
        .sort((a, b) => prio(b) - prio(a) || a.prescription.sets - b.prescription.sets || Math.max(...big(a).map(weekly)) - Math.max(...big(b).map(weekly)))
        .some((e) => { e.prescription.sets++; if (time(d) <= minutes) return true; e.prescription.sets--; return false })
    }
    const moreSmall = (d: D): boolean => {
      const ok = (r: Region) => i.priority.has(r) || (level !== 'beginner' && i.goal !== 'strength')
      if (d.exercises.length < MAX_EXERCISES && small(d, false).some((s) => ok(s.r) && addOne(d, pick(s.p, s.r, d), 2, false))) return true
      return d.exercises.filter((e) => big(e).length === 0 && e.prescription.sets < 3 && reg(e).length > 0 && reg(e).every(ok) && room(e.exerciseId, 1))
        .some((e) => { e.prescription.sets++; if (time(d) <= minutes) return true; e.prescription.sets--; return false })
    }
    // Lo pequeño que se ha pedido, antes que el resto: si no, el tiempo se llena con lo de siempre y la prioridad no se nota.
    const wanted = SMALL.filter((s) => i.priority.has(s.r))
    const moreWanted = (d: D): boolean => {
      const up = kind(d)
      const fits = wanted.filter((s) => up === 'full' || (up === 'upper') === s.upper).sort((a, b) => weekly(a.r) - weekly(b.r))
      if (d.exercises.length < MAX_EXERCISES && fits.some((s) => !has(d, s.r) && addOne(d, pick(s.p, s.r, d), 2, false))) return true
      if (d.exercises.filter((e) => big(e).length === 0 && e.prescription.sets < 3 && reg(e).some((r) => i.priority.has(r)) && room(e.exerciseId, 1))
        .some((e) => { e.prescription.sets++; if (time(d) <= minutes) return true; e.prescription.sets--; return false })) return true
      // Con tres series ya puestas, una segunda variante el mismo día antes que llevarla a un día pegado.
      return d.exercises.length < MAX_EXERCISES && fits.some((s) => d.exercises.filter((e) => reg(e).includes(s.r)).length === 1 && addOne(d, pick(s.p, s.r, d), 2, false))
    }
    // En fuerza, un día con un solo básico se completa con trabajo del grupo grande que menos lleva. La pierna, con máquina: el básico
    // pesado del día siguiente no debe pagar el accesorio de hoy.
    const HELP: [Region, Pattern[]][] = [['back', ['pull_h', 'pull_v']], ['chest', ['push_h']], ['hamstrings', ['knee_flex']], ['quads', ['knee_ext']]]
    const moreHelp = (d: D): boolean => i.goal === 'strength' && level !== 'beginner' && d.exercises.length < 5
      && HELP.filter(([r]) => !has(d, r)).sort((a, b) => weekly(a[0]) - weekly(b[0])).some(([r, ps]) => ps.some((p) => addOne(d, pick(p, r, d), 2, false)))
    const open = new Set(days)
    while (open.size) {
      const d = [...open].sort((a, b) => time(a) - time(b))[0]
      if (time(d) >= minutes * FILL_TO || !((wanted.length > 0 && moreWanted(d)) || moreSets(d) || moreHelp(d) || moreSmall(d))) open.delete(d)
    }
  }

  const name = (d: D) => (d.weekday === null ? 'una sesión' : `el ${WEEKDAY_NAME[d.weekday]}`)
  const notices: string[] = []
  const over = days.filter((d) => time(d) > minutes)
  if (over.length) notices.push(`${upper(listText(over.map((d) => `${name(d)} sale en unos ${time(d)} min`)))} y tienes ${minutes}.`)
  else if (trimmed) notices.push('Hay menos series para que quepa todo sin acortar los descansos.')
  const free = days.filter((d) => time(d) < minutes * FREE_BELOW).map((d) => ({ d, min: Math.round((minutes - time(d)) / 5) * 5 })).filter((x) => x.min >= 10)
  const tooShort = days.some((d) => d.exercises.length < MIN_EXERCISES)
  if (free.length && !tooShort) {
    const groups = [...new Set(free.map((x) => x.min))].sort((a, b) => b - a).map((min) => `unos ${min} min ${listText(free.filter((x) => x.min === min).map((x) => name(x.d)))}`)
    notices.push(free.length === days.length && days.length > 1 ? `Te sobran al menos ${Math.min(...free.map((x) => x.min))} min por sesión. ${i.goal === 'general' ? 'Puedes dejarlos libres o hacer cardio suave.' : 'No hace falta llenarlos.'}` : `Te sobran ${listText(groups)}.`)
  }
  return { notices, missing, tooShort, caps: Object.fromEntries([...i.priority].map((r) => [r, capOf(r)])) }
}

const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
