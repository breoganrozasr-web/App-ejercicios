import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { REGION_LABEL } from '../../domain/engine/contribution'
import { periodOf, periodSummary, plannedWeek, regionRows, shiftPeriod, type PeriodKind } from '../../domain/periods'
import type { RoutineVersion, Session } from '../../domain/types'
import { addDays, formatDateShort, formatNumber, monthName, upperFirst } from '../../domain/util'
import { href } from '../router'

export const hoursText = (min: number): string => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`)

/** Una semana o un mes de verdad (M12): lo hecho, y al lado lo previsto solo cuando se sabe con seguridad. */
export function PeriodCard({ sessions, versions, routineId, today }: { sessions: Session[]; versions: RoutineVersion[]; routineId: string | null; today: string }) {
  const [kind, setKind] = useState<PeriodKind>('week')
  const [at, setAt] = useState(0)
  const period = shiftPeriod(periodOf(kind, today), at)
  const s = useMemo(() => periodSummary(sessions, period), [sessions, period.from, period.kind])
  const plan = useMemo(() => (kind === 'week' ? plannedWeek(sessions, versions, period.from, { routineId, today }) : null), [sessions, versions, kind, period.from, routineId, today])
  const rows = regionRows(s.regions)
  const name = kind === 'week' ? (at === 0 ? 'Esta semana' : at === -1 ? 'La semana pasada' : `${formatDateShort(period.from)} – ${formatDateShort(addDays(period.from, 6))}`) : upperFirst(monthName(period.from, period.from.slice(0, 4) !== today.slice(0, 4)))
  return (
    <section className="card stack" aria-label="Resumen del periodo">
      <div className="row between">
        <button className="icon-btn" aria-label={kind === 'week' ? 'Ver la semana anterior' : 'Ver el mes anterior'} onClick={() => setAt(at - 1)}><ChevronLeft /></button>
        <h3 className="center grow">{name}</h3>
        <button className="icon-btn" aria-label={kind === 'week' ? 'Ver la semana siguiente' : 'Ver el mes siguiente'} disabled={at === 0} onClick={() => setAt(at + 1)}><ChevronRight /></button>
      </div>
      {!s.sessions ? <p className="small muted center">No hay entrenamientos apuntados.</p> : (
        <>
          <div className="stat-row">
            <div><strong className="num">{s.sessions}{plan ? <span className="of"> de {plan.days}</span> : null}</strong><span>{s.sessions === 1 ? 'entrenamiento' : 'entrenamientos'}</span></div>
            <div><strong className="num">{s.activeDays}</strong><span>{s.activeDays === 1 ? 'día activo' : 'días activos'}</span></div>
            <div><strong className="num">{s.sets}</strong><span>series</span></div>
          </div>
          <p className="small muted">
            {s.minutes > 0 ? `${hoursText(s.minutes)} entrenando` : 'Sin tiempo conocido'}
            {s.unknownTime > 0 && s.minutes > 0 ? `, sin contar ${s.unknownTime} ${s.unknownTime === 1 ? 'sesión' : 'sesiones'} con un tiempo que no cuadra` : ''}
            {s.partial > 0 ? ` · ${s.partial} a medias` : ''}{s.blocks > 0 ? ` · ${s.blocks} ${s.blocks === 1 ? 'bloque especial' : 'bloques especiales'}` : ''}.
          </p>
          {s.marks.length > 0 && (
            <div className="stack-sm">
              <span className="label"><Trophy size={17} className="accent-ic" aria-hidden /> {s.marks.length === 1 ? 'Una marca' : `${s.marks.length} marcas`}</span>
              <ul className="plain-list">
                {s.marks.slice(0, 3).map((m) => <li key={`${m.exerciseId}${m.context}`}><a href={href(`progreso/sesion/${m.sessionId}${m.setId ? `?serie=${m.setId}` : ''}`)}>{m.name}</a><strong className="num">{m.rec.value}</strong></li>)}
              </ul>
              {s.marks.length > 3 && <details className="more"><summary>Ver las demás</summary><ul className="plain-list">{s.marks.slice(3).map((m) => <li key={`${m.exerciseId}${m.context}`}><a href={href(`progreso/sesion/${m.sessionId}${m.setId ? `?serie=${m.setId}` : ''}`)}>{m.name}</a><strong className="num">{m.rec.value}</strong></li>)}</ul></details>}
            </div>
          )}
          {rows.length > 0 && (
            <details className="more">
              <summary>Por músculo</summary>
              <ul className="plain-list small">
                {rows.map((r) => {
                  const p = plan?.direct[r.region]
                  return <li key={r.region}><a href={href(`progreso/musculo/${r.region}`)}>{REGION_LABEL[r.region]}</a><span className="num">{p ? `${r.direct} de ${p}` : r.direct} {r.direct === 1 && !p ? 'serie directa' : 'series directas'}{r.secondary ? <span className="muted"> · {formatNumber(r.secondary)} de ayuda</span> : null}{r.blocks ? <span className="muted"> · {r.blocks} bl.</span> : null}</span></li>
                })}
              </ul>
            </details>
          )}
          {kind === 'week' && !plan && <p className="tiny muted">Sin «previsto»: esa semana hubo cambios de rutina o sesiones libres, y no se inventa.</p>}
        </>
      )}
      <button className="btn soft small" style={{ alignSelf: 'center' }} onClick={() => { setKind(kind === 'week' ? 'month' : 'week'); setAt(0) }}>{kind === 'week' ? 'Ver por meses' : 'Ver por semanas'}</button>
    </section>
  )
}
