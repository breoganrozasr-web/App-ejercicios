import { cardioDone, distanceText, isRun } from './cardio'
import { getExercise, isCardio } from './catalog'
import { bodyweightAt, relativeOf } from './performance'
import { loadLabel, materialsOf } from './repRecords'
import { completedWorkSets, exerciseTrend } from './records'
import type { BodyWeightEntry, MeasurementEntry, PersonalGoal, Session } from './types'
import { addDays, countText, formatClock, formatNumber, timeLabel, weekStart } from './util'

/**
 * Indicadores fijados en Rendimiento (1.20). Cada uno lleva su propia unidad y se compara solo consigo mismo: primero, anterior, mejor
 * y el de ahora. No hay suma ni nota. El anillo existe solo con un objetivo puesto por la persona, y va de donde partió a donde quiere llegar.
 */
export type Indicator =
  | { kind: 'exercise'; id: string }
  | { kind: 'relative'; id: string }
  | { kind: 'race'; meters: number }
  | { kind: 'distance'; id: string }
  | { kind: 'jump'; id: string }
  | { kind: 'weight' }
  | { kind: 'measure'; site: string }
  | { kind: 'week_km' }
  | { kind: 'week_sessions' }
export const INDICATORS_META = 'indicators'
export const MAX_INDICATORS = 6
export const indicatorKey = (i: Indicator): string => ('id' in i ? `${i.kind}:${i.id}` : i.kind === 'race' ? `race:${i.meters}` : i.kind === 'measure' ? `measure:${i.site}` : i.kind)
const KINDS = new Set(['exercise', 'relative', 'race', 'distance', 'jump', 'weight', 'measure', 'week_km', 'week_sessions'])
export const cleanIndicators = (x: unknown): Indicator[] => (Array.isArray(x) ? (x as Indicator[]).filter((i) => i && KINDS.has(i.kind) && (!('id' in i) || !!getExercise(i.id))).slice(0, MAX_INDICATORS) : [])

const SITE: Record<string, string> = { waist: 'Cintura', hips: 'Cadera', chest: 'Pecho', arm: 'Brazo', thigh: 'Muslo', calf: 'Gemelo', neck: 'Cuello', test_ankle: 'Tobillo: rodilla a la pared', test_reach: 'Alcance sentado' }
export function indicatorName(i: Indicator): string {
  switch (i.kind) {
    case 'exercise': return getExercise(i.id)?.name ?? 'Ejercicio'
    case 'relative': return `${getExercise(i.id)?.name ?? 'Ejercicio'}, según tu peso`
    case 'race': return `Carrera de ${distanceText(i.meters)}`
    case 'distance': return `${getExercise(i.id)?.name ?? 'Cardio'}: la más larga`
    case 'jump': return getExercise(i.id)?.name ?? 'Salto'
    case 'weight': return 'Peso corporal'
    case 'measure': return SITE[i.site] ?? 'Medida'
    case 'week_km': return 'Kilómetros por semana'
    case 'week_sessions': return 'Entrenamientos por semana'
  }
}

export interface IndicatorPoint { date: string; v: number; text: string }
export interface IndicatorView {
  key: string
  name: string
  points: IndicatorPoint[]
  first: IndicatorPoint | null
  previous: IndicatorPoint | null
  best: IndicatorPoint | null
  last: IndicatorPoint | null
  /** null en lo que no tiene un lado «bueno» (peso, medidas). */
  way: 'up' | 'down' | 'same' | null
  diff: string | null
  /** Con qué material o condición se mide. */
  how: string
  goal: { title: string; ratio: number | null; done: string | null } | null
  to: string
}

type Ctx = { sessions: Session[]; weights: BodyWeightEntry[]; measures: MeasurementEntry[]; goals: PersonalGoal[]; today: string }

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** Los puntos, si más es mejor (true), menos es mejor (false) o ninguno (null), y cómo se dice la diferencia. */
function read(i: Indicator, c: Ctx): { points: IndicatorPoint[]; up: boolean | null; say: (d: number) => string; how: string; to: string } {
  const done = c.sessions.filter((s) => !s.isDemo && (s.status === 'completed' || s.status === 'partial'))
  switch (i.kind) {
    case 'exercise': {
      const ex = getExercise(i.id), lt = ex?.loadType ?? 'machine'
      const mat = materialsOf(done, i.id)[0]?.context ?? null
      const t = exerciseTrend(done, i.id, false, mat)
      const reps = lt === 'bodyweight' || lt === 'band'
      const points = t.flatMap((x): IndicatorPoint[] => {
        if (lt === 'time') return x.sec ? [{ date: x.date, v: x.sec, text: timeLabel(x.sec) }] : []
        if (reps) return x.reps ? [{ date: x.date, v: x.reps, text: countText(x.reps, 'repetición', 'repeticiones') }] : []
        return x.topKg !== null ? [{ date: x.date, v: x.topKg, text: `${loadLabel(x.topKg, lt)}${x.topReps ? ` × ${x.topReps}` : ''}` }] : []
      })
      return { points, up: lt !== 'assisted', say: (d) => (lt === 'time' ? timeLabel(d) : reps ? countText(d, 'repetición', 'repeticiones') : `${formatNumber(d)} kg`), how: `${lt === 'time' ? 'Lo que más aguantas' : reps ? 'Más repeticiones seguidas' : lt === 'assisted' ? 'La menor ayuda' : 'El peso más alto'} de cada día${mat ? `, con ${mat}` : ''}`, to: `ejercicios/${i.id}?vista=historial` }
    }
    case 'relative': {
      const by = new Map<string, IndicatorPoint>()
      for (const p of completedWorkSets(done, i.id)) { const r = relativeOf(i.id, p.set, bodyweightAt(c.weights, p.date)); if (r !== null && r > (by.get(p.sessionId)?.v ?? 0)) by.set(p.sessionId, { date: p.date, v: Math.round(r * 100) / 100, text: `${formatNumber(Math.round(r * 100) / 100)} × tu peso, ${countText(p.set.reps ?? 0, 'vez', 'veces')}` }) }
      return { points: [...by.values()].sort((a, b) => a.date.localeCompare(b.date)), up: true, say: (d) => `${formatNumber(Math.round(d * 100) / 100)} × tu peso`, how: 'Lo que mueves por cada kilo que pesas. Usa el peso apuntado más cercano a ese día', to: `ejercicios/${i.id}?vista=historial` }
    }
    case 'race': return { points: cardioDone(done).filter((x) => isRun(x.exerciseId) && !!x.meters && x.meters >= i.meters && x.meters <= i.meters * 1.02 && x.sec > 0).map((x) => ({ date: x.date, v: x.sec, text: formatClock(x.sec) })), up: false, say: (d) => formatClock(d), how: 'Solo carreras de esa distancia, no un trozo de otra más larga', to: 'progreso/rendimiento' }
    case 'distance': return { points: cardioDone(done).filter((x) => x.exerciseId === i.id && !!x.meters).map((x) => ({ date: x.date, v: x.meters as number, text: distanceText(x.meters as number) })), up: true, say: (d) => distanceText(d), how: 'Lo que hiciste seguido cada vez', to: `ejercicios/${i.id}?vista=historial` }
    case 'jump': return { points: completedWorkSets(done, i.id).flatMap((p) => { const cm = p.set.power?.heightCm ?? (p.set.power?.distanceM ? Math.round(p.set.power.distanceM * 100) : null); return cm ? [{ date: p.date, v: cm, text: `${formatNumber(cm)} cm` }] : [] }).reduce<IndicatorPoint[]>((l, p) => { const q = l[l.length - 1]; if (q?.date === p.date) { if (p.v > q.v) l[l.length - 1] = p } else l.push(p); return l }, []), up: true, say: (d) => `${formatNumber(d)} cm`, how: 'El mejor de cada día', to: `ejercicios/${i.id}?vista=historial` }
    case 'weight': return { points: c.weights.filter((w) => !w.isDemo).sort((a, b) => a.date.localeCompare(b.date)).map((w) => ({ date: w.date, v: w.kg, text: `${formatNumber(w.kg)} kg` })), up: null, say: (d) => `${formatNumber(Math.round(d * 10) / 10)} kg`, how: 'Lo que has apuntado. Subir o bajar no es mejor ni peor por sí solo', to: 'progreso?vista=cuerpo' }
    case 'measure': return { points: c.measures.filter((m) => m.site === i.site && !m.isDemo).sort((a, b) => a.date.localeCompare(b.date)).map((m) => ({ date: m.date, v: m.cm, text: `${formatNumber(m.cm)} cm` })), up: i.site.startsWith('test_') ? true : null, say: (d) => `${formatNumber(Math.round(d * 10) / 10)} cm`, how: i.site.startsWith('test_') ? 'Compárala hecha siempre igual y en frío' : 'Con cinta y siempre en el mismo sitio', to: i.site.startsWith('test_') ? 'progreso/rendimiento' : 'progreso?vista=cuerpo' }
    case 'week_km': case 'week_sessions': {
      const monday = weekStart(c.today), out: IndicatorPoint[] = [], cardio = i.kind === 'week_km' ? cardioDone(done) : []
      for (let k = 12; k >= 1; k--) {
        const from = addDays(monday, -7 * k), to = addDays(from, 6)
        const v = i.kind === 'week_km' ? sum(cardio.filter((x) => x.date >= from && x.date <= to).map((x) => x.meters ?? 0)) / 1000 : done.filter((s) => s.date >= from && s.date <= to).length
        if (out.length || v > 0) out.push({ date: from, v: Math.round(v * 10) / 10, text: i.kind === 'week_km' ? `${formatNumber(Math.round(v * 10) / 10)} km` : countText(v, 'entrenamiento', 'entrenamientos') })
      }
      return { points: out, up: null, say: (d) => (i.kind === 'week_km' ? `${formatNumber(Math.round(d * 10) / 10)} km` : countText(d, 'entrenamiento', 'entrenamientos')), how: i.kind === 'week_km' ? 'Semanas enteras, con todas las actividades que tengan distancia. Más no siempre es mejor' : 'Semanas enteras. Descansar también cuenta', to: 'progreso/calendario' }
    }
  }
}

/** Cuánto se ha andado del punto de partida al objetivo. Solo con un objetivo y un punto de partida; nunca es una nota del cuerpo. */
function goalOf(i: Indicator, c: Ctx, last: IndicatorPoint | null, points: IndicatorPoint[]): IndicatorView['goal'] {
  const match = (g: PersonalGoal): number | null => {
    if (i.kind === 'exercise' && g.exerciseId === i.id) return g.kind === 'load' ? g.kg ?? null : g.kind === 'reps' && !g.kg ? g.reps ?? null : g.kind === 'time' ? g.sec ?? null : null
    if (i.kind === 'relative' && g.kind === 'relative' && g.exerciseId === i.id) return g.ratio ?? null
    if (i.kind === 'race' && g.kind === 'race' && g.meters === i.meters) return g.sec ?? null
    if (i.kind === 'distance' && g.kind === 'distance' && g.exerciseId === i.id) return g.meters ?? null
    if (i.kind === 'jump' && g.kind === 'jump' && g.exerciseId === i.id) return g.cm ?? null
    return null
  }
  const g = c.goals.filter((x) => (x.status === 'active' || x.status === 'done') && match(x) !== null).sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || b.updatedAt - a.updatedAt)[0]
  if (!g) return null
  const target = match(g) as number
  const title = i.kind === 'race' ? formatClock(target) : i.kind === 'distance' ? distanceText(target) : i.kind === 'jump' ? `${formatNumber(target)} cm` : i.kind === 'relative' ? `${formatNumber(target)} × tu peso` : g.kind === 'load' ? `${loadLabel(target, getExercise((i as { id: string }).id)?.loadType ?? 'machine')} × ${g.reps ?? 1}` : g.kind === 'time' ? timeLabel(target) : countText(target, 'repetición', 'repeticiones')
  if (g.status === 'done') return { title, ratio: 1, done: g.doneAt ?? null }
  const start = [...points].reverse().find((p) => p.date <= g.from) ?? points[0]
  const since = points.filter((p) => p.date >= g.from)
  const better = target >= (start?.v ?? 0)
  const best = since.length ? since.reduce((m, p) => (better ? Math.max(m, p.v) : Math.min(m, p.v)), start.v) : last?.v
  if (!start || best === undefined || Math.abs(target - start.v) < 1e-9) return { title, ratio: null, done: null }
  // Con peso, llegar a los kilos no es cumplirlo: hacen falta también las repeticiones. Hasta entonces el anillo no se cierra.
  return { title, ratio: Math.min(0.99, Math.max(0, (best - start.v) / (target - start.v))), done: null }
}

export function indicatorView(i: Indicator, c: Ctx): IndicatorView {
  const r = read(i, c)
  const p = r.points, last = p[p.length - 1] ?? null, previous = p[p.length - 2] ?? null, first = p.length > 1 ? p[0] : null
  const best = r.up === null || !p.length ? null : p.reduce((m, x) => ((r.up ? x.v > m.v : x.v < m.v) ? x : m), p[0])
  const d = first && last ? last.v - first.v : 0
  const way = !first || r.up === null ? null : Math.abs(d) < 1e-9 ? 'same' : d > 0 === r.up ? 'up' : 'down'
  return { key: indicatorKey(i), name: indicatorName(i), points: p, first, previous, best, last, way, diff: first && Math.abs(d) > 1e-9 ? `${d > 0 ? '+' : '−'}${r.say(Math.abs(d))}` : null, how: r.how, goal: goalOf(i, c, last, p), to: r.to }
}

/** Ideas para fijar: solo de lo que ya hay datos. La persona elige; no se fija nada solo. */
export function indicatorIdeas(c: Ctx, chosen: Indicator[]): Indicator[] {
  const taken = new Set(chosen.map(indicatorKey))
  const count = new Map<string, number>()
  const done = c.sessions.filter((s) => !s.isDemo && (s.status === 'completed' || s.status === 'partial'))
  for (const s of done) for (const id of new Set(s.exercises.filter((e) => e.sets.some((x) => x.completed && x.kind === 'work')).map((e) => e.exerciseId))) count.set(id, (count.get(id) ?? 0) + 1)
  const top = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id)
  const out: Indicator[] = []
  for (const id of top.filter((x) => { const e = getExercise(x); return e && !isCardio(x) && !['mobility', 'power'].includes(e.pattern) && e.category === 'compound' }).slice(0, 5)) out.push({ kind: 'exercise', id })
  const cd = cardioDone(done)
  for (const m of [5000, 10000, 21097]) if (cd.some((x) => isRun(x.exerciseId) && !!x.meters && x.meters >= m && x.meters <= m * 1.02)) out.push({ kind: 'race', meters: m })
  for (const id of top.filter((x) => isCardio(x) && cd.some((y) => y.exerciseId === x && y.meters)).slice(0, 2)) out.push({ kind: 'distance', id })
  if (cd.some((x) => x.meters)) out.push({ kind: 'week_km' })
  if (c.weights.some((w) => !w.isDemo)) { out.push({ kind: 'weight' }); for (const id of top.filter((x) => relativeOf(x, { weightKg: 1, addedKg: 0, assistKg: 0, reps: 1 }, 1) !== null).slice(0, 2)) out.push({ kind: 'relative', id }) }
  for (const site of ['waist', 'arm', 'chest', 'thigh', 'test_ankle', 'test_reach']) if (c.measures.some((m) => m.site === site && !m.isDemo)) out.push({ kind: 'measure', site })
  for (const id of top.filter((x) => getExercise(x)?.pattern === 'power').slice(0, 2)) out.push({ kind: 'jump', id })
  if (done.length >= 4) out.push({ kind: 'week_sessions' })
  return out.filter((i) => !taken.has(indicatorKey(i)))
}
