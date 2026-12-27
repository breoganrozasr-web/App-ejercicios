import { useMemo, type PointerEvent } from 'react'
import { heatDays, type HeatDay } from '../../domain/periods'
import type { Session } from '../../domain/types'
import { WEEKDAY_NAME, WEEKDAY_SHORT, addDays, formatDateShort, monthName, weekStart, weekdayMon0 } from '../../domain/util'

/** Qué estaba previsto un día, solo si se sabe con la rutina de ahora. */
export type DayPlan = 'planned' | 'rest' | null
const many = (n: number) => `${n} ${n === 1 ? 'serie' : 'series'}`
export const dayText = (d: HeatDay, plan: DayPlan = null): string => `${WEEKDAY_NAME[weekdayMon0(d.date)]} ${formatDateShort(d.date)}${d.today ? ', hoy' : ''}: ${
  d.state === 'done' ? `${d.sessions.length > 1 ? `${d.sessions.length} entrenamientos` : 'entrenamiento'}, ${many(d.sets)}` : d.state === 'partial' ? `a medias, ${many(d.sets)}`
    : plan === 'planned' ? (d.state === 'future' || d.today ? 'previsto' : 'previsto, sin registro') : plan === 'rest' ? 'descanso' : d.state === 'future' ? 'aún no ha llegado' : d.state === 'before' ? 'sin datos' : 'sin registro'}`

/**
 * Mapa de constancia (M18): una columna por semana. El color dice cuántas series hubo; no dice nada del descanso ni de la
 * recuperación. En 26 semanas los cuadros son pequeños: el mapa solo se mira, y al tocarlo se elige la semana que se amplía debajo.
 */
export function Heat({ sessions, weeks, today, mark, onWeek }: { sessions: Session[]; weeks: number; today: string; /** Semanas señaladas: lunes de la primera y de la última. */ mark?: [string, string]; onWeek?: (monday: string) => void }) {
  const from = addDays(weekStart(today), -7 * (weeks - 1))
  const days = useMemo(() => heatDays(sessions, from, weeks, today), [sessions, from, weeks, today])
  const cols = Array.from({ length: weeks }, (_, i) => days.slice(i * 7, i * 7 + 7))
  const trained = days.filter((d) => d.sessions.length).length
  const cell = (d: HeatDay) => `h ${d.state} l${d.level}${d.today ? ' now' : ''}`
  const inside = (c: HeatDay[]) => !!mark && c[0].date >= mark[0] && c[0].date <= mark[1]
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    if (!onWeek) return
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.floor(((e.clientX - r.left - 17) / (r.width - 17)) * weeks)
    onWeek(cols[Math.min(weeks - 1, Math.max(0, i))][0].date)
  }
  return (
    <div className="stack-sm">
      <div className={`heat${onWeek ? ' pick' : ''}`} style={{ gridTemplateColumns: `14px repeat(${weeks}, minmax(0, 1fr))` }} role="img" aria-label={`Constancia: ${trained} ${trained === 1 ? 'día' : 'días'} con entrenamiento en ${weeks} semanas`} onClick={onWeek ? (e) => pick(e as unknown as PointerEvent<HTMLDivElement>) : undefined}>
        <span />
        {cols.map((c, i) => { const m = c.find((d) => d.date.endsWith('-01')) ?? (i === 0 ? c[0] : null); return <span key={i} className={`mon${inside(c) ? ' in' : ''}`} aria-hidden>{m && (i === 0 || i > 1) ? monthName(m.date).slice(0, 3) : ''}</span> })}
        {WEEKDAY_SHORT.map((w, r) => [
          <span key={w} className="wd" aria-hidden>{r % 2 ? '' : w}</span>,
          ...cols.map((c) => <span key={c[r].date} className={`${cell(c[r])}${mark && !inside(c) ? ' off' : ''}`} aria-hidden />),
        ])}
      </div>
      <div className="heat-key tiny muted" aria-hidden><span><i className="h done l1" />Menos series</span><span><i className="h done l3" />Más</span><span><i className="h partial l1" />A medias</span><span><i className="h none l0" />Sin entreno</span></div>
    </div>
  )
}
