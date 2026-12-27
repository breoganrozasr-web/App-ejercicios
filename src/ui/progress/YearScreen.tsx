import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, CalendarRange } from 'lucide-react'
import { useMemo, useState } from 'react'
import { db } from '../../data/db'
import { knownMinutes, yearSummary, yearsWithData } from '../../domain/periods'
import { formatDateLong, formatDateShort, monthName, toLocalDate } from '../../domain/util'
import { Discs } from '../components/brasa'
import { Chip } from '../components/inputs'
import { Thumb } from '../components/RoutineParts'
import { back, href } from '../router'
import { hoursText } from './PeriodCard'

/** Tu año (M21): el año natural con lo apuntado de verdad. Sin calorías, sin equivalencias y sin rellenar lo que falta. */
export function YearScreen() {
  const sessions = useLiveQuery(() => db().sessions.toArray(), [], null)
  const years = useMemo(() => (sessions ? yearsWithData(sessions) : []), [sessions])
  const [pick, setPick] = useState<number | null>(null)
  const year = pick ?? years[0]
  const y = useMemo(() => (sessions && year ? yearSummary(sessions, year) : null), [sessions, year])
  if (!sessions) return null
  const max = Math.max(1, ...(y?.months.map((m) => m.sessions) ?? [1]))
  const now = toLocalDate()
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('progreso')} aria-label="Volver"><ArrowLeft /></button>
        <h1 className="title grow">Tu año</h1>
      </header>
      <main className="page">
        {!y ? <div className="empty"><CalendarRange aria-hidden /><p>Cuando guardes entrenamientos verás aquí el resumen de cada año.</p></div> : (
          <>
            {years.length > 1 && <div className="chips-scroll" role="group" aria-label="Año">{years.map((v) => <Chip key={v} on={v === year} onClick={() => setPick(v)}>{v}</Chip>)}</div>}
            <section className="brasa-hero on-dark summary" aria-label={`Resumen de ${year}`}>
              <Discs />
              <span className="kicker">{year === Number(now.slice(0, 4)) ? 'En lo que va de año' : 'Año completo'}</span>
              <div className="hero-title">{year}</div>
              <div className="summary-grid">
                <div><span className="tiny muted">Sesiones</span><strong className="num">{y.sessions}</strong></div>
                <div><span className="tiny muted">Días activos</span><strong className="num">{y.activeDays}</strong></div>
                <div><span className="tiny muted">Tiempo</span><strong className="num">{y.minutes ? `${Math.round(y.minutes / 60)} h` : '—'}</strong></div>
              </div>
              {(y.since || y.unknownTime > 0) && <span className="small muted">{y.since ? `Hay datos desde el ${formatDateLong(y.since).toLowerCase()}. ` : ''}{y.unknownTime > 0 ? `El tiempo no incluye ${y.unknownTime} ${y.unknownTime === 1 ? 'sesión' : 'sesiones'} sin una duración fiable.` : ''}</span>}
            </section>
            <section className="card stack" aria-label="Sesiones por mes">
              <h3>Mes a mes</h3>
              <ol className="year-bars">
                {y.months.map((m) => { const d = `${year}-${String(m.month).padStart(2, '0')}-01`; return <li key={m.month} aria-label={`${monthName(d)}: ${m.sessions} ${m.sessions === 1 ? 'sesión' : 'sesiones'}`}><span className="v num" aria-hidden>{m.sessions || ''}</span><i style={{ height: `${(m.sessions / max) * 100}%` }} aria-hidden /><span className="l" aria-hidden>{monthName(d).charAt(0).toUpperCase()}</span></li> })}
              </ol>
              {y.streakWeeks > 1 && <p className="small muted">Tu racha más larga: {y.streakWeeks} semanas seguidas con algún entrenamiento.</p>}
            </section>
            {y.top.length > 0 && (
              <section className="stack-sm" aria-label="Lo que más hiciste">
                <h2 className="section-title">Lo que más hiciste</h2>
                <div className="list">{y.top.map((t) => <a key={t.exerciseId} className="list-item" href={href(`ejercicios/${t.exerciseId}?vista=historial`)}><Thumb exerciseId={t.exerciseId} /><strong className="grow">{t.name}</strong><span className="small muted num">{t.days} {t.days === 1 ? 'día' : 'días'}</span></a>)}</div>
              </section>
            )}
            {y.marks.length > 0 && (
              <section className="stack-sm" aria-label="Tus marcas">
                <h2 className="section-title">Tus marcas</h2>
                <ul className="plain-list">{y.marks.slice(0, 8).map((m) => <li key={`${m.exerciseId}${m.context}`}><span><a href={href(`progreso/sesion/${m.sessionId}${m.setId ? `?serie=${m.setId}` : ''}`)}>{m.name}</a><br /><span className="small muted">{formatDateShort(m.date)} · {m.rec.detail}</span></span><strong className="num">{m.rec.value}</strong></li>)}</ul>
                <p className="tiny muted">La última marca de cada ejercicio, comparada solo con tu historial en el mismo material.</p>
              </section>
            )}
            {y.longest && <p className="small muted">La sesión más larga: <a href={href(`progreso/sesion/${y.longest.id}`)}>{y.longest.title}, {formatDateShort(y.longest.date)}</a>, {hoursText(Math.round(knownMinutes(y.longest) ?? 0))}.</p>}
          </>
        )}
      </main>
    </>
  )
}
