import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarRange, ChevronRight, Gauge, Play, Route as RouteIcon, Target, Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { db } from '../../data/db'
import { listGoals } from '../../data/goals'
import { cardioDone } from '../../domain/cardio'
import { INDICATORS_META, cleanIndicators } from '../../domain/indicators'
import { allMarks } from '../../domain/marks'
import type { BodyWeightEntry, MeasurementEntry, PersonalGoal, RoutineDay, Session } from '../../domain/types'
import { WEEKDAY_NAME, addDays, formatDateShort, formatNumber, toLocalDate, weekStart, weekdayMon0 } from '../../domain/util'
import { extraDone, type WeekExtra } from '../../domain/weekPlan'
import { Sec } from '../components/brasa'
import { useMetaValue } from '../personal'
import type { HomeModule } from '../prefs'
import { GoalLine } from '../progress/GoalsScreen'
import { IndicatorCard, NO_IND, useIndicatorViews } from '../progress/Pinned'
import { href } from '../router'

/**
 * Módulos opcionales de Hoy (1.20). Van debajo del entrenamiento y cada uno se calcula solo si está puesto. Sin datos no ocupa sitio.
 * Son partes de esta pantalla, no widgets del iPhone.
 */
export function HomeModules({ list, sessions, after }: { list: HomeModule[]; sessions: Session[]; /** El día que viene después del de hoy. */ after: { day: RoutineDay; date: string | null } | null }) {
  return (
    <>
      {list.includes('next') && after && (
        <a className="card tight row plain-link" href={href('rutinas/semana')} aria-label="Próxima sesión"><CalendarRange className="accent-ic" size={20} aria-hidden /><span className="grow"><span className="small muted">Después{after.date ? `, el ${WEEKDAY_NAME[weekdayMon0(after.date)]}` : ''}</span><br /><strong>{after.day.name}</strong></span><ChevronRight size={18} className="faint" aria-hidden /></a>
      )}
      {list.includes('goal') && <GoalModule sessions={sessions} />}
      {list.includes('progress') && <ProgressModule sessions={sessions} />}
      {list.includes('record') && <RecordModule sessions={sessions} />}
      {list.includes('km') && <KmModule sessions={sessions} />}
      {list.includes('links') && (
        <nav className="quick" aria-label="Accesos rápidos">
          <a className="btn soft" href={href('rutinas/semana')}><CalendarRange size={18} aria-hidden /> Mi semana</a>
          <a className="btn soft" href={href('progreso/objetivos')}><Target size={18} aria-hidden /> Objetivos</a>
          <a className="btn soft" href={href('progreso/rendimiento')}><Gauge size={18} aria-hidden /> Rendimiento</a>
        </nav>
      )}
    </>
  )
}
const NO_G: PersonalGoal[] = [], NO_W: BodyWeightEntry[] = [], NO_M: MeasurementEntry[] = []

function GoalModule({ sessions }: { sessions: Session[] }) {
  const goals = useLiveQuery(() => listGoals(), [], NO_G)
  const g = goals.filter((x) => x.status === 'active').sort((a, b) => b.updatedAt - a.updatedAt)[0]
  if (!g) return null
  return <section aria-label="Objetivo principal"><Sec title="Objetivo" to={href('progreso/objetivos')} link="Todos" /><div className="list"><GoalLine g={g} sessions={sessions} /></div></section>
}
function ProgressModule({ sessions }: { sessions: Session[] }) {
  const chosen = useMetaValue(INDICATORS_META, cleanIndicators, NO_IND)
  const weights = useLiveQuery(() => db().bodyweight.toArray(), [], NO_W), measures = useLiveQuery(() => db().measurements.toArray(), [], NO_M)
  const first = useMemo(() => chosen.slice(0, 1), [chosen])
  const [v] = useIndicatorViews(first, { sessions, weights, measures, today: toLocalDate() })
  return (
    <section aria-label="Progreso reciente"><Sec title="Progreso" to={href('progreso/rendimiento')} link={v ? 'Todos' : 'Elegir uno'} />{v ? <IndicatorCard v={v} /> : <p className="small muted">Elige en Rendimiento qué quieres ver aquí.</p>}</section>
  )
}
function RecordModule({ sessions }: { sessions: Session[] }) {
  const m = useMemo(() => allMarks(sessions).at(-1), [sessions])
  if (!m) return null
  return <a className="card tight row plain-link" href={href(`progreso/sesion/${m.sessionId}?ej=${m.exerciseId}`)} aria-label="Récord reciente"><Trophy className="accent-ic" size={20} aria-hidden /><span className="grow"><span className="small muted">Tu última marca, {formatDateShort(m.date)}</span><br /><strong>{m.name}: {m.rec.value}</strong></span><ChevronRight size={18} className="faint" aria-hidden /></a>
}
function KmModule({ sessions }: { sessions: Session[] }) {
  const monday = weekStart(toLocalDate())
  const [now, before] = useMemo(() => { const c = cardioDone(sessions), sum = (a: string, b: string) => c.filter((x) => x.date >= a && x.date <= b).reduce((t, x) => t + (x.meters ?? 0), 0) / 1000; return [sum(monday, addDays(monday, 6)), sum(addDays(monday, -7), addDays(monday, -1))] }, [sessions, monday])
  if (!now && !before) return null
  const km = (n: number) => `${formatNumber(Math.round(n * 10) / 10)} km`
  return <a className="card tight row plain-link" href={href('progreso/rendimiento')} aria-label="Kilómetros de la semana"><RouteIcon className="accent-ic" size={20} aria-hidden /><span className="grow"><span className="small muted">Kilómetros esta semana</span><br /><strong className="num">{km(now)}</strong> {before > 0 && <span className="small muted">· la pasada, {km(before)}</span>}</span><ChevronRight size={18} className="faint" aria-hidden /></a>
}

/** Lo añadido a mano para hoy desde «Organizar la semana». */
export function TodayExtras({ list, sessions, busy, onStart }: { list: WeekExtra[]; sessions: Session[]; busy: boolean; onStart: (x: WeekExtra) => void }) {
  const left = list.filter((x) => !extraDone(x, sessions))
  return <>{left.map((x) => <div key={x.id} className="card tight row" role="group" aria-label={`También hoy: ${x.title}`}><span className="grow"><span className="small muted">También hoy</span><br /><strong>{x.title}</strong></span><button className="btn soft small" disabled={busy} onClick={() => onStart(x)}><Play size={16} aria-hidden /> Empezar</button></div>)}</>
}
