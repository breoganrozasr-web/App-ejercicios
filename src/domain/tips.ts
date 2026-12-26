import { getExercise } from './catalog'
import { REGION_LABEL } from './engine/contribution'
import { isTimePrescription } from './engine/prescription'
import { comparableExposures, historyFor } from './engine/progression'
import { goalView } from './goals'
import { counted, plannedWeek } from './periods'
import { regionSets } from './records'
import { contextKey, conventionalWork } from './techniques'
import type { PersonalGoal, Region, RoutineDay, RoutineVersion, Session } from './types'
import { addDays, formatDateShort, formatNumber, timeLabel, weekStart } from './util'
import type { Pace } from './pace'

/** Un consejo con sus datos a la vista: la frase, la regla y los registros de los que sale. */
export interface Tip { id: 'goal' | 'last' | 'week' | 'pace'; title: string; text: string; rule: string; data: { text: string; sessionId?: string }[] }

export interface TipInput {
  today: string
  sessions: Session[]
  /** Lo que toca y desde qué rutina. */
  next: { day: RoutineDay; routineId: string } | null
  versions: RoutineVersion[]
  goals: PersonalGoal[]
  /** Material de hoy de cada ejercicio (el mismo criterio que los kilos). */
  contextOf?: (exerciseId: string) => string | undefined
  pace: Pace | null
}

/**
 * Lo que se puede decir hoy con datos de verdad (M15). No propone kilos ni repeticiones: eso lo hace el entrenamiento, con
 * todas sus reglas. Sin registros suficientes no hay consejo.
 */
export function localTips(i: TipInput): Tip[] {
  const out: Tip[] = []
  const done = i.sessions.filter(counted)

  for (const g of i.goals) {
    if (g.status !== 'active') continue
    const v = goalView(g, done, i.today)
    if (g.kind === 'sessions' && !v.met && !v.over && v.ratio) {
      const left = (g.count ?? 0) - Number(v.now?.split(' ')[0])
      out.push({ id: 'goal', title: v.title, text: `Llevas ${v.now}. ${left === 1 ? 'Te falta 1' : `Te faltan ${left}`}.`, rule: 'Cuenta los entrenamientos guardados en ese periodo, también los que quedaron a medias.', data: [] })
      break
    }
  }

  // Última vez del primer ejercicio que se pueda comparar: mismo material, rango, método y series.
  for (const e of i.next?.day.exercises ?? []) {
    const ex = getExercise(e.exerciseId)
    if (!ex) continue
    const time = isTimePrescription(e.prescription, ex)
    const h = historyFor(e.exerciseId, done)
    if (!h.length || h[0].ex.painFlag) continue
    const mat = i.contextOf?.(e.exerciseId)
    // Con otro material hoy, los kilos de entonces no sirven de referencia.
    if ((h[0].ex.equipmentContext ?? undefined) !== mat) continue
    const same = comparableExposures(h, e.prescription, time, contextKey(h[0].ex, h[0].session.exercises))
    if (!same.length || same[0].session.id !== h[0].session.id) continue
    const sets = conventionalWork(h[0].ex.sets).filter((x) => x.completed)
    const lt = ex.loadType
    const kgs = [...new Set(sets.map((x) => (lt === 'assisted' ? x.assistKg : lt === 'bodyweight' ? x.addedKg : x.weightKg)))]
    const kg = kgs.length === 1 && kgs[0] ? `${lt === 'bodyweight' ? '+' : ''}${formatNumber(kgs[0])} kg${lt === 'assisted' ? ' de ayuda' : ''}` : null
    const reps = time ? sets.map((x) => timeLabel(x.durationSec)).join('/') : sets.map((x) => x.reps ?? '?').join('/')
    if (reps.includes('?')) continue
    out.push({
      id: 'last', title: ex.name, text: `La última vez hiciste ${reps}${kg ? ` con ${kg}` : ''}, el ${formatDateShort(h[0].date)}.`,
      rule: 'Es tu última vez con el mismo material, las mismas series y el mismo rango. El peso de hoy lo verás al empezar.',
      data: same.slice(0, 3).map((x) => ({ text: `${formatDateShort(x.date)} · ${conventionalWork(x.ex.sets).filter((s) => s.completed).map((s) => (time ? timeLabel(s.durationSec) : s.reps)).join('/')}`, sessionId: x.session.id })),
    })
    break
  }

  const monday = weekStart(i.today)
  const plan = plannedWeek(done, i.versions, monday, { routineId: i.next?.routineId ?? null, today: i.today })
  const week = done.filter((s) => s.date >= monday && s.date <= addDays(monday, 6))
  if (plan && week.length) {
    const made = regionSets(week).direct
    // El músculo empezado con más series por delante. Haber llegado o pasarse no se comenta.
    const row = (Object.entries(plan.direct) as [Region, number][]).map(([r, n]) => ({ r, n, d: made[r] ?? 0 })).filter((x) => x.d > 0 && x.d < x.n).sort((a, b) => b.n - b.d - (a.n - a.d))[0]
    if (row) {
      out.push({
        id: 'week', title: REGION_LABEL[row.r], text: `Has hecho ${row.d} de las ${row.n} series directas previstas esta semana.`,
        rule: 'Series de trabajo en las que ese músculo es el principal, contadas igual en la rutina y en lo hecho. No incluye las que solo ayudan ni los bloques.',
        data: week.map((s) => ({ text: `${formatDateShort(s.date)} · ${s.title}`, sessionId: s.id })),
      })
    }
  }

  if (i.pace && i.next) {
    const like = done.filter((s) => s.routineId === i.next?.routineId && s.dayId === i.next?.day.id).sort((a, b) => b.startedAt - a.startedAt).slice(0, i.pace.n)
    out.push({ id: 'pace', title: i.next.day.name, text: `Tus últimas ${i.pace.n} sesiones de este día duraron unos ${i.pace.minutes} min.`, rule: 'El valor del medio de tus sesiones parecidas y completas, sin las que tienen huecos largos.', data: like.map((s) => ({ text: `${formatDateShort(s.date)} · ${s.title}`, sessionId: s.id })) })
  }
  return out
}

/** Uno cada vez, y no siempre el mismo: cambia con el día, sin azar. */
export function tipOfDay(tips: Tip[], today: string): Tip | null {
  if (!tips.length) return null
  if (tips[0].id === 'goal') return tips[0]
  return tips[Number(today.slice(8)) % tips.length]
}
