import { useMemo } from 'react'
import { heatDays, type HeatDay } from '../../domain/periods'
import type { Session } from '../../domain/types'
import { WEEKDAY_NAME, WEEKDAY_SHORT, addDays, formatDateShort, monthName, weekStart, weekdayMon0 } from '../../domain/util'

export const dayText = (d: HeatDay): string => `${WEEKDAY_NAME[weekdayMon0(d.date)]} ${formatDateShort(d.date)}${d.today ? ', hoy' : ''}: ${
  d.state === 'done' ? `${d.sessions.length > 1 ? `${d.sessions.length} entrenamientos` : 'entrenamiento'}, ${d.sets} series` : d.state === 'partial' ? `a medias, ${d.sets} series` : d.state === 'future' ? 'aún no ha llegado' : d.state === 'before' ? 'sin datos' : 'sin entrenamiento'}`

/** Mapa de constancia (M18): una columna por semana. El color dice cuántas series hubo; no dice nada del descanso ni de la recuperación. */
export function Heat({ sessions, weeks, today, onPick, selected }: { sessions: Session[]; weeks: number; today: string; onPick?: (d: HeatDay) => void; selected?: string | null }) {
  const from = addDays(weekStart(today), -7 * (weeks - 1))
  const days = useMemo(() => heatDays(sessions, from, weeks, today), [sessions, from, weeks, today])
  const cols = Array.from({ length: weeks }, (_, i) => days.slice(i * 7, i * 7 + 7))
  const trained = days.filter((d) => d.sessions.length).length
  const cell = (d: HeatDay) => `h ${d.state} l${d.level}${d.today ? ' now' : ''}${selected === d.date ? ' sel' : ''}`
  return (
    <div className="stack-sm">
      <div className="heat" style={{ gridTemplateColumns: `14px repeat(${weeks}, minmax(0, 1fr))` }} role={onPick ? 'group' : 'img'} aria-label={`Constancia: ${trained} ${trained === 1 ? 'día' : 'días'} con entrenamiento en ${weeks} semanas`}>
        <span />
        {cols.map((c, i) => { const m = c.find((d) => d.date.endsWith('-01')) ?? (i === 0 ? c[0] : null); return <span key={i} className="mon" aria-hidden>{m && (i === 0 || i > 1) ? monthName(m.date).slice(0, 3) : ''}</span> })}
        {WEEKDAY_SHORT.map((w, r) => [
          <span key={w} className="wd" aria-hidden>{r % 2 ? '' : w}</span>,
          ...cols.map((c) => (onPick
            ? <button key={c[r].date} className={cell(c[r])} aria-label={dayText(c[r])} aria-pressed={selected === c[r].date} disabled={!c[r].sessions.length} onClick={() => onPick(c[r])} />
            : <span key={c[r].date} className={cell(c[r])} aria-hidden />)),
        ])}
      </div>
      <div className="heat-key tiny muted" aria-hidden><span><i className="h done l1" />Menos series</span><span><i className="h done l3" />Más</span><span><i className="h partial l1" />A medias</span><span><i className="h none l0" />Descanso</span></div>
    </div>
  )
}
