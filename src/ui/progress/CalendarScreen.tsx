import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { db } from '../../data/db'
import { counted, heatDays, type HeatDay } from '../../domain/periods'
import { setsText } from '../../domain/records'
import type { Session } from '../../domain/types'
import { WEEKDAY_SHORT, addDays, formatDateLong, formatDateShort, monthName, toLocalDate, upperFirst, weekStart } from '../../domain/util'
import { Segmented } from '../components/inputs'
import { back, href } from '../router'
import { Heat, dayText } from './Heat'

export function SessionRows({ list }: { list: Session[] }) {
  return (
    <div className="list">
      {list.map((s) => (
        <a key={s.id} className="list-item" href={href(`progreso/sesion/${s.id}`)}>
          <span className="grow stack-sm" style={{ gap: 2 }}><strong>{s.title}</strong><span className="small muted">{formatDateShort(s.date)} · {setsText(s)}</span></span>
          {s.status === 'partial' && <span className="badge warn">A medias</span>}
          {s.isDemo && <span className="badge demo">Ejemplo</span>}
          <ChevronRight size={18} className="faint" aria-hidden />
        </a>
      ))}
    </div>
  )
}

export function CalendarScreen() {
  const today = toLocalDate()
  const sessions = useLiveQuery(() => db().sessions.toArray(), [], null)
  const [view, setView] = useState<'month' | 'weeks'>('month')
  const [pick, setPick] = useState<HeatDay | null>(null)
  const [lines, setLines] = useState(40)
  if (!sessions) return null
  const list = sessions.filter((s) => s.status === 'completed' || s.status === 'partial').sort((a, b) => b.startedAt - a.startedAt)
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('progreso')} aria-label="Volver"><ArrowLeft /></button>
        <h1 className="title grow">Calendario</h1>
      </header>
      <main className="page">
        <Segmented label="Vista del calendario" value={view} onChange={(v) => { setView(v); setPick(null) }} options={[{ value: 'month', label: 'Mes' }, { value: 'weeks', label: '26 semanas' }]} />
        <section className="card stack" aria-label="Calendario de sesiones">
          {view === 'month' ? <Month sessions={sessions} today={today} onPick={setPick} selected={pick?.date ?? null} /> : <Heat sessions={sessions} weeks={26} today={today} onPick={setPick} selected={pick?.date ?? null} />}
          {pick && (
            <div className="stack-sm" aria-live="polite">
              <strong>{formatDateLong(pick.date)}</strong>
              <SessionRows list={pick.sessions} />
            </div>
          )}
          {!pick && sessions.some(counted) && <p className="tiny muted">Toca un día con marca para ver qué hiciste. Descansar no cuenta como fallo.</p>}
        </section>
        <h2 className="section-title">Historial</h2>
        {!list.length ? <p className="muted">Aún no hay entrenamientos.</p> : <SessionRows list={list.slice(0, lines)} />}
        {list.length > lines && <button className="btn soft" onClick={() => setLines(lines + 60)}>Ver más ({list.length - lines})</button>}
      </main>
    </>
  )
}

function Month({ sessions, today, onPick, selected }: { sessions: Session[]; today: string; onPick: (d: HeatDay) => void; selected: string | null }) {
  const [month, setMonth] = useState(today.slice(0, 7))
  const [y, m] = month.split('-').map(Number)
  const start = weekStart(`${month}-01`)
  const last = `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`
  const weeks = addDays(start, 34) >= last ? (addDays(start, 27) >= last ? 4 : 5) : 6
  const days = heatDays(sessions, start, weeks, today)
  const shift = (n: number) => setMonth(toLocalDate(new Date(y, m - 1 + n, 1)).slice(0, 7))
  return (
    <>
      <div className="row">
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="Mes anterior"><ChevronLeft /></button>
        <h3 className="grow center">{upperFirst(monthName(month, true))}</h3>
        <button className="icon-btn" onClick={() => shift(1)} aria-label="Mes siguiente" disabled={month >= today.slice(0, 7)}><ChevronRight /></button>
      </div>
      <div className="month">
        {WEEKDAY_SHORT.map((d) => <span key={d} className="tiny muted center" aria-hidden>{d}</span>)}
        {days.map((d) => {
          const out = d.date.slice(0, 7) !== month
          const cls = `md ${d.state} l${d.level}${d.today ? ' now' : ''}${out ? ' out' : ''}${selected === d.date ? ' sel' : ''}`
          return d.sessions.length && !out
            ? <button key={d.date} className={cls} aria-label={dayText(d)} aria-pressed={selected === d.date} onClick={() => onPick(d)}>{Number(d.date.slice(8))}</button>
            : <span key={d.date} className={cls} role="img" aria-label={out ? undefined : dayText(d)} aria-hidden={out}>{Number(d.date.slice(8))}</span>
        })}
      </div>
    </>
  )
}
