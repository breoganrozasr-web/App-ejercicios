import { getExercise } from './catalog'
import { dayDuration, scheduledDays, weeklyRegionVolume } from './engine/analysis'
import { REGION_LABEL, contributionOf, muscleMapFor } from './engine/contribution'
import { RETURN_AFTER_DAYS, STALL_EXPOSURES } from './engine/params'
import { isTimePrescription } from './engine/prescription'
import { comparableExposures, compareTimes, historyContext, historyFor, historyForGroup, setsDone, type HistoryItem } from './engine/progression'
import { usualPace } from './pace'
import { doneByRegion } from './records'
import { groupPrescription } from './setGroups'
import type { Prescription, Region, RoutineDay, RoutineVersion, Session } from './types'
import { addDays, daysBetween, listText, timeRangeLabel, weekStart } from './util'

/**
 * Un músculo, con lo que has apuntado (1.13): series directas y de ayuda, días, evolución, cumplimiento, tiempo, dificultad y
 * molestias. Reúne lo que ya calculaba la app en otros sitios; no guarda nada ni añade preguntas.
 * La lectura final es una REGLA DE LA APP para decidir si merece la pena tocar las series. Mantener es lo normal. No estima
 * recuperación, fatiga ni crecimiento, y nunca propone más series solo porque sobre tiempo, por nivel o por semanas.
 */

/** Semanas completas que se miran, además de la que está en marcha. */
export const REVIEW_WEEKS = 4
/** Por debajo de esta parte de las series previstas se dice que el plan se queda largo; para sumar hacen falta casi todas. */
const DONE_LOW = 0.8
const DONE_HIGH = 0.9

export interface MuscleWeek {
  monday: string
  current: boolean
  direct: number
  /** De un solo lado, sin pareja. */
  oneSide: number
  /** Series en las que ayuda, sin convertir. */
  help: number
  blocks: number
  days: number
}

export type Way = 'up' | 'same' | 'down' | 'mixed' | 'few'
export interface ExerciseTrend {
  exerciseId: string
  name: string
  /** «8–10», «20–40 s». */
  range: string
  /** Veces comparables en estas semanas. */
  times: number
  way: Way
  text: string
}

export interface MuscleFacts {
  region: Region
  weeks: MuscleWeek[]
  /** Lo que lleva la rutina en una semana. */
  planned: { direct: number; help: number; days: number } | null
  /** Series que pedían esos entrenamientos y las que se hicieron. */
  done: { done: number; planned: number }
  sessions: number
  trends: ExerciseTrend[]
  /** Días de la rutina en los que se entrena, con lo que duran y lo que suelen durar. */
  time: { name: string; minutes: number; usual: number | null }[]
  /** Lo declarado al terminar: cuántos días se contestó y qué. */
  feel: { answered: number; hard: number; veryHard: number; discomfort: number; noTime: number }
  pain: { exerciseId: string; name: string; dates: string[] }[]
  /** Dos de los tres últimos días con este músculo, muy duros o con una molestia que limitó. */
  tough: boolean
}

export type Advice = 'few' | 'keep' | 'more' | 'less'
export interface MuscleReview {
  facts: MuscleFacts
  advice: Advice
  why: string
}

export interface ReviewInput {
  region: Region
  sessions: Session[]
  today: string
  version?: Pick<RoutineVersion, 'days' | 'schedule' | 'plan' | 'engineVersion'> | null
  routineId?: string | null
}

const rangeText = (p: Prescription, time: boolean) => (time ? timeRangeLabel(p.timeMinSec ?? 0, p.timeMaxSec ?? 0) : p.repMin === p.repMax ? `${p.repMin}` : `${p.repMin}–${p.repMax}`)

/**
 * Evolución de un rango: la vez más antigua comparable frente a las dos últimas. Un día suelto peor no es ir a menos y uno
 * mejor sí cuenta. Con menos de tres veces comparables, o con una pausa por medio, no se dice nada.
 */
function trendOf(exerciseId: string, history: HistoryItem[], p: Prescription, time: boolean): ExerciseTrend {
  const all = comparableExposures(history, p, time, historyContext(history[0]))
  const cut = all.findIndex((h, i) => i > 0 && daysBetween(h.date, all[i - 1].date) >= RETURN_AFTER_DAYS)
  const times = cut > 0 ? all.slice(0, cut) : all
  const base = { exerciseId, name: history[0].ex.nameSnapshot, range: rangeText(p, time), times: times.length }
  if (times.length < STALL_EXPOSURES) return { ...base, way: 'few', text: `${times.length} de ${STALL_EXPOSURES} veces para comparar` }
  const first = times[times.length - 1]
  const [last, before] = [compareTimes(times[0], first, p, time), compareTimes(times[1], first, p, time)]
  if (last.way === 'up') return { ...base, way: 'up', text: last.text }
  if (before.way === 'up') return { ...base, way: 'up', text: `${before.text}, aunque el último día fue peor` }
  if (last.way === 'down' && before.way === 'down') return { ...base, way: 'down', text: last.text }
  if (last.way === 'mixed' || before.way === 'mixed') return { ...base, way: 'mixed', text: (last.way === 'mixed' ? last : before).text }
  return { ...base, way: 'same', text: last.way === 'down' ? 'sin mejora, y el último día algo peor' : last.text }
}

/** Cada ejercicio que lo trabaja de forma directa, con su último plan de cada rango. Los rangos no se mezclan. */
function trendsOf(region: Region, sessions: Session[]): ExerciseTrend[] {
  const out: ExerciseTrend[] = []
  const ids = new Set(sessions.flatMap((s) => s.exercises.filter((e) => isDirect(e.exerciseId, region, s)).map((e) => e.exerciseId)))
  for (const id of ids) {
    const history = historyFor(id, sessions)
    const seen = new Set<string>()
    for (const h of history) {
      const rx = h.ex.prescription
      if (!rx) continue
      for (const g of rx.setGroups?.length ? rx.setGroups : [null]) {
        const p = g ? groupPrescription(rx, g) : rx
        const list = g ? historyForGroup(history, g) : history
        const time = isTimePrescription(p, getExercise(id))
        const key = `${g?.id ?? ''}|${rangeText(p, time)}`
        if (seen.has(key)) continue
        seen.add(key)
        const from = list.slice(list.findIndex((x) => x.session.id === h.session.id && x.ex.uid === h.ex.uid))
        if (from.length) out.push(trendOf(id, from, p, time))
      }
    }
  }
  return out.sort((a, b) => b.times - a.times)
}

const isDirect = (exerciseId: string, region: Region, s: Session) => contributionOf(exerciseId, muscleMapFor(s)).items.some((c) => c.region === region && c.weight === 1)

const rowsOf = (d: RoutineDay) => d.exercises.reduce((a, e) => a + e.prescription.sets, 0)

export function muscleFacts({ region, sessions, today, version, routineId }: ReviewInput): MuscleFacts {
  const real = sessions.filter((s) => !s.isDemo && (s.status === 'completed' || s.status === 'partial') && s.date <= today)
  const now = weekStart(today)
  const start = addDays(now, -7 * REVIEW_WEEKS)
  // Las semanas de antes de empezar no son semanas sin entrenar.
  const first = real.reduce<string | null>((m, s) => (m === null || s.date < m ? s.date : m), null)
  const mondays = Array.from({ length: REVIEW_WEEKS + 1 }, (_, i) => addDays(start, 7 * i)).filter((m) => first !== null && m >= weekStart(first))
  const weeks = mondays.map((monday): MuscleWeek => {
    const r = doneByRegion(real, monday).find((x) => x.region === region)
    return { monday, current: monday === now, direct: r?.direct ?? 0, oneSide: r?.oneSide ?? 0, help: r?.secondary ?? 0, blocks: r?.blocks ?? 0, days: r?.days ?? 0 }
  })
  const recent = real.filter((s) => s.date >= start)
  const own = recent.map((s) => ({ s, list: s.exercises.filter((e) => isDirect(e.exerciseId, region, s)) })).filter((x) => x.list.length).sort((a, b) => b.s.startedAt - a.s.startedAt)
  const done = { done: 0, planned: 0 }
  const pain = new Map<string, { name: string; dates: Set<string> }>()
  for (const { s, list } of own) for (const e of list) {
    const c = setsDone(e)
    done.done += c.done
    done.planned += c.planned
    if (e.painFlag) pain.set(e.exerciseId, { name: e.nameSnapshot, dates: (pain.get(e.exerciseId)?.dates ?? new Set<string>()).add(s.date) })
  }
  const told = own.map(({ s }) => s.tolerance).filter((t) => t?.difficulty || t?.limitingDiscomfort != null || t?.enoughTime != null)
  const is = (f: (t: NonNullable<Session['tolerance']>) => boolean) => told.filter((t) => !!t && f(t)).length
  const vol = version ? weeklyRegionVolume(version).find((v) => v.region === region) : undefined
  const map = version ? muscleMapFor(version) : undefined
  const days = version ? [...new Set(scheduledDays(version).map(({ day }) => day))].filter((day) => day.exercises.some((e) => contributionOf(e.exerciseId, map).items.some((c) => c.region === region && c.weight === 1))) : []
  return {
    region,
    weeks,
    planned: version ? { direct: vol?.direct ?? 0, help: vol?.secondary ?? 0, days: vol?.directDays ?? 0 } : null,
    done,
    sessions: own.length,
    trends: trendsOf(region, recent),
    time: days.map((day) => ({ name: day.name, minutes: dayDuration(day).minutes, usual: routineId ? usualPace(real, routineId, day.id, rowsOf(day))?.minutes ?? null : null })),
    feel: { answered: told.length, hard: is((t) => t.difficulty === 'hard'), veryHard: is((t) => t.difficulty === 'very_hard'), discomfort: is((t) => t.limitingDiscomfort === true), noTime: is((t) => t.enoughTime === false) },
    pain: [...pain].map(([exerciseId, p]) => ({ exerciseId, name: p.name, dates: [...p.dates].sort() })).sort((a, b) => b.dates.length - a.dates.length),
    tough: own.slice(0, 3).filter(({ s }) => s.tolerance?.difficulty === 'very_hard' || s.tolerance?.limitingDiscomfort === true).length >= 2,
  }
}

/** Un nombre en mitad de una frase: «Press de banca» → «press de banca». */
const inText = (name: string) => `${name.charAt(0).toLowerCase()}${name.slice(1)}`
const times = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/**
 * ¿Seguir igual, probar una más o una menos? En este orden: lo que pesa en contra (molestias, días muy duros, series que no se
 * llegan a hacer), si hay con qué comparar y, solo entonces, si de verdad no se avanza haciéndolo todo. Siempre decide la
 * persona, con vista previa.
 */
export function reviewMuscle(input: ReviewInput): MuscleReview {
  const facts = muscleFacts(input)
  const of = (w: Way) => facts.trends.filter((t) => t.way === w)
  const names = (l: ExerciseTrend[]) => listText([...new Set(l.map((t) => inText(t.name)))].slice(0, 2))
  const answer = (advice: Advice, why: string): MuscleReview => ({ facts, advice, why })
  const ratio = facts.done.planned ? facts.done.done / facts.done.planned : null
  const sore = facts.pain.find((p) => p.dates.length >= 2)
  if (sore) return answer('less', `${sore.name} te molestó ${sore.dates.length} días. Lo primero es cambiar ese ejercicio; también puedes quitarle una serie.`)
  if (facts.tough) return answer('less', 'Dos de los tres últimos días fueron muy duros o con molestias. Quitar una serie es algo que puedes probar.')
  if (ratio !== null && facts.done.planned >= 6 && ratio < DONE_LOW) return answer('less', `En estas semanas hiciste ${facts.done.done} de las ${facts.done.planned} series que tocaban. Con una menos sería más fácil hacerlas todas.`)
  const known = facts.trends.filter((t) => t.way !== 'few')
  if (!known.length) {
    const best = facts.trends[0]
    return answer('few', `Aún no hay con qué comparar: hacen falta tres días iguales de un mismo ejercicio${best?.times ? ` y el que más lleva es ${inText(best.name)}, con ${best.times}` : ''}. Mientras, sigue igual.`)
  }
  const [up, down, same] = [of('up'), of('down'), of('same')]
  if (up.length && !down.length) return answer('keep', `Con las series de ahora vas a más en ${names(up)}. No hace falta cambiar nada.`)
  if (down.length > up.length) return answer('keep', `En ${names(down)} haces menos que hace unas semanas. Los datos no dicen por qué: mira antes el descanso, el sueño y el peso. Ahora no es momento de añadir series.`)
  if (same.length && same.length === known.length) {
    if (facts.pain.length) return answer('keep', `No mejoras en ${names(same)}, pero ${inText(facts.pain[0].name)} te molestó hace poco. Primero resuelve eso.`)
    if (facts.feel.veryHard) return answer('keep', `No mejoras en ${names(same)} y algún día fue muy duro. Antes de añadir series, prueba a descansar más entre ellas.`)
    if (ratio !== null && ratio >= DONE_HIGH) return answer('more', `${times(Math.max(...same.map((t) => t.times)), 'día', 'días')} sin mejorar en ${names(same)}, haciendo las series que tocan y sin molestias apuntadas. Si ya descansas lo suficiente, una serie más es algo que puedes probar.`)
    return answer('keep', `No mejoras en ${names(same)}, pero faltan series por hacer. Primero hazlas todas unos días.`)
  }
  if (known.every((t) => t.way === 'mixed')) return answer('keep', 'Has cambiado de peso de una forma que no deja decir si vas a más o a menos. Sigue igual unos días y se verá.')
  return answer('keep', 'Unos ejercicios van a más y otros no: no hay un motivo claro para cambiar las series.')
}

/** Lo que se puede tocar: los ejercicios de la rutina que lo trabajan de forma directa y con series normales. */
export interface SetTarget { uid: string; exerciseId: string; name: string; dayId: string; dayName: string; sets: number }
export function setTargets(version: Pick<RoutineVersion, 'days' | 'schedule' | 'plan' | 'engineVersion'>, region: Region, delta: number): SetTarget[] {
  const map = muscleMapFor(version)
  return version.days.flatMap((d) => d.exercises
    .filter((e) => !e.technique && contributionOf(e.exerciseId, map).items.some((c) => c.region === region && c.weight === 1) && e.prescription.sets + delta >= 1)
    .map((e) => ({ uid: e.uid, exerciseId: e.exerciseId, name: getExercise(e.exerciseId)?.name ?? e.exerciseId, dayId: d.id, dayName: d.name, sets: e.prescription.sets })))
}

/**
 * Por dónde empezar: sumar, en el día más corto; quitar, del ejercicio que más series lleva. Si alguno molestó estas semanas
 * (`pain`), de ese se quita primero y en ese no se suma mientras haya otro. Se puede elegir cualquiera.
 */
export function firstTarget(version: Pick<RoutineVersion, 'days' | 'schedule' | 'plan' | 'engineVersion'>, region: Region, delta: number, pain: MuscleFacts['pain'] = []): SetTarget | null {
  const minutes = new Map(version.days.map((d) => [d.id, dayDuration(d).minutes]))
  const of = (t: SetTarget) => minutes.get(t.dayId) ?? 0
  const hurt = (t: SetTarget) => pain.find((p) => p.exerciseId === t.exerciseId)?.dates.length ?? 0
  return [...setTargets(version, region, delta)].sort((a, b) => (delta > 0 ? hurt(a) - hurt(b) || of(a) - of(b) || a.sets - b.sets : hurt(b) - hurt(a) || b.sets - a.sets || of(b) - of(a)))[0] ?? null
}

/** Región escrita en la dirección de la pantalla. */
export const isRegion = (x: string | undefined): x is Region => !!x && x in REGION_LABEL
