import { useAllSessions } from '../sessionsStore'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { db } from '../../data/db'
import { counted, heatDays, type HeatDay } from '../../domain/periods'
import { setsText } from '../../domain/records'
import type { Session } from '../../domain/types'
import { WEEKDAY_SHORT, addDays, formatDateLong, formatDateShort, monthName, toLocalDate, upperFirst, weekStart } from '../../domain/util'
import { Segmented } from '../components/inputs'
import { back, href } from '../router'
import { useApp } from '../../App'
import { getRoutineBundle, plannedForWeek } from '../../data/repo'
import { Heat, dayText, type DayPlan } from './Heat'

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
  const sessions = useAllSessions() ?? null
  const [view, setView] = useState<'month' | 'weeks'>('month')
  const [pick, setPick] = useState<HeatDay | null>(null)
  const [lines, setLines] = useState(40)
  const { currentRoutineId } = useApp()
  const plan = useLiveQuery(async () => {
    if (!currentRoutineId) return null
    const b = await getRoutineBundle(currentRoutineId)
    return b ? { version: b.version, since: toLocalDate(b.version.createdAt), overrides: await db().overrides.where('routineId').equals(currentRoutineId).toArray() } : null
  }, [currentRoutineId])
  /** Previsto o descanso, solo desde que existe la rutina de ahora: de antes no se supone nada. */
  const planOf = (date: string): DayPlan => {
    if (!plan || !plan.version.schedule.length || date < plan.since) return null
    return plannedForWeek(plan.version, weekStart(date), plan.overrides).some((p) => p.date === date) ? 'planned' : 'rest'
  }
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
          {view === 'month' ? <Month sessions={sessions} today={today} onPick={setPick} selected={pick?.date ?? null} planOf={planOf} /> : <Weeks sessions={sessions} today={today} onPick={setPick} selected={pick?.date ?? null} planOf={planOf} />}
          {pick && (
            <div className="stack-sm" aria-live="polite">
              <strong>{formatDateLong(pick.date)}</strong>
              <SessionRows list={pick.sessions} />
            </div>
          )}
          <div className="heat-key tiny muted" aria-hidden><span><i className="h done l2" />Hecho</span><span><i className="h partial l1" />A medias</span>{plan && <span><i className="h plan" />Previsto</span>}<span><i className="h bare" />{plan ? 'Descanso o sin registro' : 'Sin registro'}</span></div>
          {!pick && sessions.some(counted) && <p className="tiny muted">Toca un día con marca para ver qué hiciste. Descansar no cuenta como fallo.</p>}
        </section>
        {plan && plan.version.schedule.length > 0 && <a className="btn soft block" href={href('rutinas/semana')}><CalendarRange size={18} aria-hidden /> Organizar la semana</a>}
        <h2 className="section-title">Historial</h2>
        {!list.length ? <p className="muted">Aún no hay entrenamientos.</p> : <SessionRows list={list.slice(0, lines)} />}
        {list.length > lines && <button className="btn soft" onClick={() => setLines(lines + 60)}>Ver más ({list.length - lines})</button>}
      </main>
    </>
  )
}

interface GridProps { sessions: Session[]; today: string; onPick: (d: HeatDay | null) => void; selected: string | null; planOf: (date: string) => DayPlan }

/** Días en filas de semana, cada uno con sitio para el dedo. */
function Days({ days, month, selected, onPick, planOf }: Omit<GridProps, 'sessions' | 'today'> & { days: HeatDay[]; month?: string }) {
  return (
    <div className="month">
      {WEEKDAY_SHORT.map((d) => <span key={d} className="tiny muted center" aria-hidden>{d}</span>)}
      {days.map((d) => {
        const out = !!month && d.date.slice(0, 7) !== month
        const plan = planOf(d.date)
        const cls = `md ${d.state} l${d.level}${d.today ? ' now' : ''}${out ? ' out' : ''}${selected === d.date ? ' sel' : ''}${!d.sessions.length && plan === 'planned' ? ' plan' : ''}`
        const day = Number(d.date.slice(8))
        const text = <>{day}{!month && (day === 1 || d === days[0]) && <small>{monthName(d.date).slice(0, 3)}</small>}</>
        return d.sessions.length && !out
          ? <button key={d.date} className={cls} aria-label={dayText(d, plan)} aria-pressed={selected === d.date} onClick={() => onPick(d)}>{text}</button>
          : <span key={d.date} className={cls} role="img" aria-label={out ? undefined : dayText(d, plan)} aria-hidden={out}>{text}</span>
      })}
    </div>
  )
}

const SPAN = 5
/** 26 semanas de un vistazo y, debajo, cinco ampliadas. Se cambian tocando el mapa o con las flechas. */
function Weeks({ sessions, today, planOf, onPick, selected }: GridProps) {
  const thisWeek = weekStart(today)
  const first = addDays(thisWeek, -7 * 25)
  const [end, setEnd] = useState(thisWeek)
  const start = addDays(end, -7 * (SPAN - 1))
  const days = heatDays(sessions, start, SPAN, today)
  const clampEnd = (d: string) => { const min = addDays(first, 7 * (SPAN - 1)); return d > thisWeek ? thisWeek : d < min ? min : d }
  const move = (d: string) => { setEnd(clampEnd(d)); onPick(null) }
  return (
    <>
      <Heat sessions={sessions} weeks={26} today={today} mark={[start, end]} onWeek={(w) => move(addDays(w, 14))} />
      <div className="row">
        <button className="icon-btn" onClick={() => move(addDays(end, -7 * SPAN))} aria-label="Semanas anteriores" disabled={start <= first}><ChevronLeft /></button>
        <h3 className="grow center plain-h" aria-live="polite">Del {formatDateShort(start)} al {formatDateShort(addDays(end, 6))}</h3>
        <button className="icon-btn" onClick={() => move(addDays(end, 7 * SPAN))} aria-label="Semanas siguientes" disabled={end >= thisWeek}><ChevronRight /></button>
      </div>
      <Days days={days} onPick={onPick} selected={selected} planOf={planOf} />
    </>
  )
}

function Month({ sessions, today, planOf, onPick, selected }: GridProps) {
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
      <Days days={days} month={month} onPick={onPick} selected={selected} planOf={planOf} />
    </>
  )
}
