import { ACTIVITIES, cardioDone, distanceText, isRun, paceText, paceUnit } from './cardio'
import { getExercise } from './catalog'
import { entriesOf } from './sessionIndex'
import { conventionalWork } from './techniques'
import type { BodyWeightEntry, MeasurementEntry, MobilityTest, Session, SetEntry } from './types'
import { addDays, countText, daysBetween, formatClock, formatNumber, minutesText, weekStart } from './util'

/**
 * «Rendimiento» (1.17): seis capacidades con lo registrado y nada más. No hay nota global ni se suman kilos con kilómetros. Donde no
 * hay datos se dice «Sin registros».
 */
export type Capacity = 'strength' | 'muscle' | 'endurance' | 'relative' | 'power' | 'mobility'
export const CAPACITY: Record<Capacity, { name: string; how: string }> = {
  strength: { name: 'Fuerza', how: 'Tu mejor serie de los básicos que más haces, comparada con las semanas anteriores.' },
  muscle: { name: 'Músculo y cuerpo', how: 'Series por semana y tus medidas. No dice cuánto músculo has ganado: eso no se puede saber con esto.' },
  endurance: { name: 'Resistencia', how: 'Minutos, metros y ritmo de lo que has apuntado.' },
  relative: { name: 'Fuerza relativa', how: 'Lo que mueves por cada kilo que pesas. Necesita tu peso corporal de esos días.' },
  power: { name: 'Potencia', how: 'La mejor altura o distancia de tus saltos y lanzamientos.' },
  mobility: { name: 'Movilidad', how: 'Minutos dedicados y las pruebas que apuntes. Compáralas contigo, hechas siempre igual y en frío: no hay una cifra que debas alcanzar.' },
}
/** Dos pruebas que cualquiera puede repetir en casa con una regla. */
export const MOBILITY_TESTS: { id: MobilityTest; name: string; how: string }[] = [
  { id: 'test_ankle', name: 'Tobillo: rodilla a la pared', how: 'Descalzo, toca la pared con la rodilla sin levantar el talón. Mide lo más lejos que llega la punta del pie. Apunta el lado peor.' },
  { id: 'test_reach', name: 'Alcance sentado', how: 'Sentado, con las piernas estiradas y los pies contra una caja. Mide cuánto pasan los dedos de la caja; si no llegas, no apuntes nada.' },
]
export const CAPACITIES: Capacity[] = ['strength', 'muscle', 'endurance', 'relative', 'power', 'mobility']

export interface PerfLine { label: string; value: string; before?: string | null; trend?: 'up' | 'down' | 'same' | null; exerciseId?: string; date?: string }
export interface PerfCard { id: Capacity; lines: PerfLine[]; empty: string }

const finished = (s: Session) => !s.isDemo && (s.status === 'completed' || s.status === 'partial')
const real = (sessions: Session[]) => sessions.filter(finished)
const trend = (now: number, before: number | null, tol = 0.005): PerfLine['trend'] => (before === null ? null : Math.abs(now - before) <= Math.abs(before) * tol ? 'same' : now > before ? 'up' : 'down')

/** El peso corporal más cercano a una fecha, si se apuntó a menos de 45 días. */
export function bodyweightAt(list: BodyWeightEntry[], date: string): number | null {
  let best: { kg: number; d: number } | null = null
  for (const w of list) {
    if (w.isDemo) continue
    const d = Math.abs(daysBetween(w.date, date))
    if (d <= 45 && (!best || d < best.d)) best = { kg: w.kg, d }
  }
  return best?.kg ?? null
}

/** Kilos movidos por kilo de peso. En dominadas y fondos, tu cuerpo más el lastre o menos la ayuda; con barra o mancuernas, la carga. */
export function relativeOf(exerciseId: string, set: Pick<SetEntry, 'weightKg' | 'addedKg' | 'assistKg' | 'reps'>, bw: number | null): number | null {
  const ex = getExercise(exerciseId)
  if (!ex || !bw || !(set.reps ?? 0)) return null
  if (ex.loadType === 'bodyweight') return ['pull_v', 'push_h'].includes(ex.pattern) && (ex.equipment.includes('pullup_bar') || ex.equipment.includes('dip_bars')) ? (bw + (set.addedKg ?? 0) - (set.assistKg ?? 0)) / bw : null
  if (ex.loadType === 'barbell_total' && ex.category === 'compound') return set.weightKg ? set.weightKg / bw : null
  return null
}

const work = (s: Session[], id: string) => entriesOf(s, id).filter((x) => finished(x.session)).flatMap(({ session, ex }) => conventionalWork(ex.sets).filter((x) => x.completed).map((set) => ({ set, date: session.date, sessionId: session.id })))

/** Los ejercicios que más días se han hecho, de los que cumplen algo. */
function most(sessions: Session[], ok: (id: string) => boolean, n: number): string[] {
  const c = new Map<string, number>()
  for (const s of sessions) for (const id of new Set(s.exercises.filter((e) => e.sets.some((x) => x.completed)).map((e) => e.exerciseId))) if (ok(id)) c.set(id, (c.get(id) ?? 0) + 1)
  return [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([id]) => id)
}

export function performance(all: Session[], weights: BodyWeightEntry[], measures: MeasurementEntry[], today: string, adult = true): PerfCard[] {
  const sessions = real(all)
  const since = addDays(today, -56)
  const prev = addDays(today, -112)
  const now = (d: string) => d > since && d <= today
  const old = (d: string) => d > prev && d <= since

  // Fuerza: misma vara para antes y ahora, el mejor peso con al menos cinco repeticiones (o las que haya, si nunca llega).
  const strength: PerfLine[] = []
  for (const id of most(sessions, (x) => { const e = getExercise(x); return !!e && e.category === 'compound' && ['barbell_total', 'dumbbell_each', 'machine'].includes(e.loadType) }, 4)) {
    const sets = work(sessions, id).filter((x) => x.set.weightKg !== null && (x.set.reps ?? 0) > 0)
    const top = (f: (d: string) => boolean, min: number) => sets.filter((x) => f(x.date) && (x.set.reps ?? 0) >= min).sort((a, b) => (b.set.weightKg ?? 0) - (a.set.weightKg ?? 0) || (b.set.reps ?? 0) - (a.set.reps ?? 0))[0]
    const min = top(now, 5) ? 5 : 1
    const a = top(now, min)
    if (!a) continue
    const b = top(old, min)
    strength.push({ label: getExercise(id)!.name, exerciseId: id, date: a.date, value: `${formatNumber(a.set.weightKg)} kg × ${a.set.reps}`, before: b ? `${formatNumber(b.set.weightKg)} kg × ${b.set.reps}` : null, trend: trend(a.set.weightKg ?? 0, b?.set.weightKg ?? null) })
  }

  const muscle: PerfLine[] = []
  const strengthSets = (from: string, to: string) => sessions.filter((s) => s.date >= from && s.date <= to).reduce((n, s) => n + s.exercises.filter((e) => !['cardio', 'mobility', 'power'].includes(getExercise(e.exerciseId)?.pattern ?? '')).reduce((m, e) => m + e.sets.filter((x) => x.kind === 'work' && x.completed).length, 0), 0)
  const monday = weekStart(today)
  const four = strengthSets(addDays(monday, -28), addDays(monday, -1))
  const fourBefore = strengthSets(addDays(monday, -56), addDays(monday, -29))
  if (four > 0) muscle.push({ label: 'Series de pesas por semana', value: formatNumber(Math.round(four / 4)), before: fourBefore ? formatNumber(Math.round(fourBefore / 4)) : null, trend: null })
  const SITE: Record<string, string> = { waist: 'Cintura', hips: 'Cadera', chest: 'Pecho', arm: 'Brazo', thigh: 'Muslo', calf: 'Gemelo', neck: 'Cuello' }
  for (const site of ['arm', 'chest', 'thigh', 'waist']) {
    const l = measures.filter((m) => m.site === site && !m.isDemo).sort((a, b) => a.date.localeCompare(b.date))
    if (l.length) { const a = l[l.length - 1], b = l.length > 1 ? l[0] : null; muscle.push({ label: SITE[site], date: a.date, value: `${formatNumber(a.cm)} cm`, before: b ? `${formatNumber(b.cm)} cm` : null, trend: null }) }
  }

  const endurance: PerfLine[] = []
  const done = cardioDone(sessions)
  if (done.length) {
    const sum = (f: string, t: string, k: 'sec' | 'meters') => done.filter((x) => x.date >= f && x.date <= t).reduce((a, x) => a + (x[k] ?? 0), 0)
    const week = Math.round(sum(addDays(monday, -28), addDays(monday, -1), 'sec') / 60 / 4)
    const weekB = Math.round(sum(addDays(monday, -56), addDays(monday, -29), 'sec') / 60 / 4)
    endurance.push({ label: 'Esta semana', value: minutesText(sum(monday, today, 'sec') / 60) })
    if (week > 0) endurance.push({ label: 'De media, las 4 semanas anteriores', value: `${minutesText(week)} por semana`, before: weekB ? `${minutesText(weekB)}` : null, trend: trend(week, weekB || null, 0.05) })
    for (const a of ACTIVITIES) {
      const mine = done.filter((x) => x.exerciseId === a.id && x.date > since)
      if (!mine.length) continue
      const m = mine.reduce((t, x) => t + (x.meters ?? 0), 0)
      const long = [...mine].sort((x, y) => (y.meters ?? 0) - (x.meters ?? 0) || y.sec - x.sec)[0]
      endurance.push({ label: `${a.short}, 8 semanas`, exerciseId: a.id, value: m ? distanceText(m) : minutesText(mine.reduce((t, x) => t + x.sec, 0) / 60), before: null })
      if (long.meters) endurance.push({ label: isRun(a.id) ? 'La carrera más larga' : 'La más larga', exerciseId: a.id, date: long.date, value: [distanceText(long.meters), paceText(long.sec, long.meters, paceUnit(a.id))].filter(Boolean).join(' · ') })
    }
  }

  // Mejor tiempo en distancias conocidas: solo carreras que miden eso (hasta un 2 % más), no un trozo de otra más larga.
  for (const [m, name] of [[1000, '1 km'], [5000, '5 km'], [10000, '10 km'], [21097, 'media maratón']] as const) {
    const of = (f: (d: string) => boolean) => done.filter((x) => isRun(x.exerciseId) && f(x.date) && !!x.meters && x.meters >= m && x.meters <= m * 1.02 && x.sec > 0).sort((a, b) => a.sec - b.sec)[0]
    const best = of(() => true)
    if (!best) continue
    const last = of(now)
    endurance.push({ label: `Mejor ${name}`, exerciseId: best.exerciseId, date: best.date, value: formatClock(best.sec), before: last && last !== best ? `en estas 8 semanas, ${formatClock(last.sec)}` : null })
  }

  const relative: PerfLine[] = []
  if (adult) for (const id of most(sessions, (x) => relativeOf(x, { weightKg: 1, addedKg: 0, assistKg: 0, reps: 1 }, 1) !== null, 4)) {
    const best = (f: (d: string) => boolean) => work(sessions, id).filter((x) => f(x.date)).map((x) => ({ ...x, r: relativeOf(id, x.set, bodyweightAt(weights, x.date)) })).filter((x): x is typeof x & { r: number } => x.r !== null).sort((a, b) => b.r - a.r || (b.set.reps ?? 0) - (a.set.reps ?? 0))[0]
    const a = best(now)
    if (!a) continue
    const b = best(old)
    const say = (x: NonNullable<typeof a>) => `${formatNumber(Math.round(x.r * 100) / 100)} × tu peso, ${countText(x.set.reps ?? 0, 'vez', 'veces')}`
    relative.push({ label: getExercise(id)!.name, exerciseId: id, date: a.date, value: say(a), before: b ? say(b) : null, trend: trend(a.r, b?.r ?? null, 0.01) })
  }

  const power: PerfLine[] = []
  for (const id of most(sessions, (x) => getExercise(x)?.pattern === 'power', 5)) {
    const key = (s: SetEntry) => s.power?.heightCm ?? s.power?.distanceM ?? null
    const best = (f: (d: string) => boolean) => work(sessions, id).filter((x) => f(x.date) && key(x.set) !== null).sort((a, b) => (key(b.set) ?? 0) - (key(a.set) ?? 0))[0]
    const a = best(now)
    const say = (s: SetEntry) => (s.power?.heightCm ? `${formatNumber(s.power.heightCm)} cm` : id === 'salto_horizontal' ? `${formatNumber(Math.round((s.power?.distanceM ?? 0) * 100))} cm` : `${formatNumber(s.power?.distanceM)} m`)
    if (a) { const b = best(old); power.push({ label: getExercise(id)!.name, exerciseId: id, date: a.date, value: say(a.set), before: b ? say(b.set) : null, trend: trend(key(a.set) ?? 0, b ? key(b.set) : null, 0.02) }) } else {
      const n = new Set(work(sessions, id).filter((x) => now(x.date)).map((x) => x.date)).size
      if (n) power.push({ label: getExercise(id)!.name, exerciseId: id, value: `${countText(n, 'día', 'días')}, sin medir` })
    }
  }

  const mobility: PerfLine[] = []
  const mob = sessions.flatMap((s) => s.exercises.filter((e) => getExercise(e.exerciseId)?.pattern === 'mobility').flatMap((e) => e.sets.filter((x) => x.completed).map((x) => ({ date: s.date, sec: (x.durationSec ?? 0) * (e.unilateralSnapshot && x.side === 'both' ? 2 : 1) }))))
  const mNow = mob.filter((x) => x.date > addDays(today, -28))
  if (mNow.length) mobility.push({ label: 'Últimas 4 semanas', value: `${minutesText(Math.max(1, mNow.reduce((a, x) => a + x.sec, 0) / 60))} en ${countText(new Set(mNow.map((x) => x.date)).size, 'día', 'días')}` })

  for (const t of MOBILITY_TESTS) {
    const l = measures.filter((m) => m.site === t.id && !m.isDemo).sort((a, b) => a.date.localeCompare(b.date))
    if (l.length) { const a = l[l.length - 1], b = l.length > 1 ? l[0] : null; mobility.push({ label: t.name, date: a.date, value: `${formatNumber(a.cm)} cm`, before: b ? `${formatNumber(b.cm)} cm` : null, trend: b ? trend(a.cm, b.cm, 0.05) : null }) }
  }

  return [
    { id: 'strength', lines: strength, empty: 'Apunta kilos y repeticiones en algún básico.' },
    { id: 'muscle', lines: muscle, empty: 'Entrena unas semanas o apunta una medida en Cuerpo.' },
    { id: 'endurance', lines: endurance, empty: 'Apunta una carrera, bici, remo o caminata.' },
    { id: 'relative', lines: relative, empty: weights.some((w) => !w.isDemo) ? 'Haz dominadas, fondos o básicos con barra.' : 'Falta tu peso corporal: apúntalo en Cuerpo.' },
    { id: 'power', lines: power, empty: 'Apunta la altura o los metros de un salto o un lanzamiento.' },
    { id: 'mobility', lines: mobility, empty: 'Haz una rutina corta de movilidad o apunta una prueba.' },
  ]
}
