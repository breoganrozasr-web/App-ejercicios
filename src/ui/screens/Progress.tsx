import { useLiveQuery } from 'dexie-react-hooks'
import { ChartLine, ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { getExercise } from '../../domain/catalog'
import { weeklyBudget } from '../../domain/engine/params'
import { checkScope } from '../../domain/engine/scope'
import { doneByRegion, exerciseTrend, sessionsPerWeek, setsText, weeklyRegionSets } from '../../domain/records'
import { PhaseCard } from './Phase'
import { PANEL_REGIONS, REGION_LABEL } from '../../domain/engine/contribution'
import { priorityRegionsOf } from '../../domain/engine/generator'
import type { Region, Session } from '../../domain/types'
import { WEEKDAY_SHORT, addDays, weekStart, formatDateShort, formatNumber, toLocalDate } from '../../domain/util'
import { LineChart, WeekBars } from '../components/Charts'
import { go, href, useRoute } from '../router'
import { Segmented } from '../components/inputs'
import { VolumeMap, rowsFromDone, rowsFromPlan } from '../components/VolumeMap'
import { weeklyRegionVolume } from '../../domain/engine/analysis'
import { getRoutineBundle } from '../../data/repo'
import { BodyweightCard, MeasurementsCard, MuscleRecencyCard, PhotosCard } from './Body'

const muscleLink = (r: Region) => href(`progreso/musculo/${r}`)

export function ProgressScreen() {
  const { profile, currentRoutineId } = useApp()
  const today = toLocalDate()
  const route = useRoute()
  const view = (route.query.get('vista') as 'entreno' | 'ejercicios' | 'cuerpo' | null) ?? 'entreno'
  const setView = (v: string) => go(`progreso?vista=${v}`, true)
  const sessions = useLiveQuery(() => db().sessions.toArray(), [], [] as Session[])
  const bundle = useLiveQuery(async () => (currentRoutineId ? await getRoutineBundle(currentRoutineId) : null), [currentRoutineId])
  const finished = sessions.filter((s) => s.status === 'completed' || s.status === 'partial').sort((a, b) => b.startedAt - a.startedAt)
  const perWeek = sessionsPerWeek(finished, 12, today)
  const regionWeeks = weeklyRegionSets(finished, 2, today)
  const none = { direct: {}, oneSide: {}, secondary: {}, blocks: {} }
  const thisWeek = regionWeeks[regionWeeks.length - 1] ?? none
  const lastWeek = regionWeeks[0] ?? none
  /** Solo a quien anota por lados le cambió alguna cuenta. */
  const bySide = finished.some((s) => s.exercises.some((e) => e.sets.some((x) => x.kind === 'work' && x.completed && x.side !== 'both')))
  const exIds = useMemo(() => {
    const count = new Map<string, number>()
    for (const s of finished) for (const e of s.exercises) if (e.sets.some((x) => x.kind === 'work' && x.completed)) count.set(e.exerciseId, (count.get(e.exerciseId) ?? 0) + 1)
    return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id)
  }, [finished])
  const [exSel, setExSel] = useState<string | null>(null)
  const [mapKind, setMapKind] = useState<'done' | 'plan'>('done')
  const [weekOffset, setWeekOffset] = useState(0)
  const monday = addDays(weekStart(today), -7 * weekOffset)
  const sel = exSel ?? exIds[0] ?? null
  const allowE1rm = !profile || checkScope(profile).kind === 'adult'
  const trend = sel ? exerciseTrend(finished, sel, allowE1rm) : []
  const selEx = sel ? getExercise(sel) : undefined
  const hasDemo = finished.some((s) => s.isDemo)
  const planRows = useMemo(() => (bundle ? rowsFromPlan(weeklyRegionVolume(bundle.version)) : []), [bundle])
  const doneRows = useMemo(() => rowsFromDone(doneByRegion(sessions, monday)), [sessions, monday])

  return (
    <>
      <header className="topbar"><h1 className="grow" style={{ fontSize: '1.6rem' }}>Progreso</h1></header>
      <main className="page">
        <Segmented label="Vista de progreso" value={view} onChange={setView} options={[{ value: 'entreno', label: 'Entrenamiento' }, { value: 'ejercicios', label: 'Ejercicios' }, { value: 'cuerpo', label: 'Cuerpo' }]} />
        {view === 'entreno' && (
          <>
            <PhaseCard />
            {hasDemo && <div className="note warn"><span className="badge demo">Ejemplo</span><span className="small">Hay datos de ejemplo. <a href={href('ajustes/demo')}>Quitarlos</a></span></div>}
            {finished.length === 0 && (
              <div className="card empty">
                <ChartLine aria-hidden />
                <p>Aquí verás tus entrenamientos y lo que has trabajado.</p>
                <a className="btn soft" href={href('ajustes/demo')}>Ver con datos de ejemplo</a>
              </div>
            )}
            {finished.length > 0 && (
              <section className="card stack">
                <div className="row wrap between"><h3>Constancia</h3><span className="small muted">{finished.length} {finished.length === 1 ? 'entrenamiento' : 'entrenamientos'} en total</span></div>
                <WeekBars data={perWeek.map((w) => ({ week: w.week, value: w.count }))} label="Sesiones por semana" unit="sesiones" />
              </section>
            )}
            <section className="card stack" aria-label="Reparto muscular">
              <h3>Reparto muscular</h3>
              <Segmented label="Planificado o realizado" value={mapKind} onChange={(v) => setMapKind(v as 'done' | 'plan')} options={[{ value: 'done', label: 'Realizado' }, { value: 'plan', label: 'Planificado' }]} />
              {mapKind === 'done' ? (
                <>
                  <div className="row between">
                    <button className="btn ghost small" aria-label="Semana anterior" onClick={() => setWeekOffset(weekOffset + 1)}>‹</button>
                    <span className="small">Semana del {formatDateShort(monday)} al {formatDateShort(addDays(monday, 6))}</span>
                    <button className="btn ghost small" aria-label="Semana siguiente" disabled={weekOffset === 0} onClick={() => setWeekOffset(Math.max(0, weekOffset - 1))}>›</button>
                  </div>
                  <VolumeMap rows={doneRows} title="Realizado esta semana" empty="Esta semana no hay series hechas." linkTo={muscleLink} />
                </>
              ) : (
                <>
                  <span className="small muted">{bundle ? `Una semana de «${bundle.routine.name}».` : 'No tienes rutina.'}</span>
                  <VolumeMap rows={planRows} title="Planificado en tu rutina" empty="Tu rutina no tiene series." linkTo={muscleLink} />
                </>
              )}
            </section>
            {finished.length > 0 && (
              <details className="more card flat">
                <summary>Series por músculo, en números</summary>
                <div className="stack-sm" style={{ paddingTop: 8 }}>
                  {PANEL_REGIONS.map((r) => {
                    const d = thisWeek.direct[r] ?? 0
                    const ind = (thisWeek.secondary[r] ?? 0) * 0.5
                    const b = profile ? weeklyBudget(r, profile.level, profile.goal, priorityRegionsOf(profile).includes(r)) : null
                    const scale = Math.max(12, d + ind)
                    return (
                      <div key={r} className="vol-row">
                        <span>{REGION_LABEL[r]}</span>
                        {r === 'core_iso' ? <span className="small muted">{d} {d === 1 ? 'serie' : 'series'} por tiempo</span> : (
                          <div className="vol-track" role="img" aria-label={`${REGION_LABEL[r]}: ${formatNumber(d)} series directas y ${formatNumber(ind)} de ayuda esta semana${b ? `; la app propone sola de ${b.min} a ${b.max}` : ''}`}>
                            <div className="vol-fill ind" style={{ width: `${((d + ind) / scale) * 100}%` }} />
                            <div className="vol-fill" style={{ width: `${(d / scale) * 100}%` }} />
                          </div>
                        )}
                        <span className="small num" style={{ textAlign: 'right' }}>{r === 'core_iso' ? '' : `${formatNumber(d)} + ${formatNumber(ind)}`} <span className="muted">({formatNumber(lastWeek.direct[r] ?? 0)})</span></span>
                        {thisWeek.oneSide[r] && <span className="tiny muted" style={{ gridColumn: '1 / -1', paddingLeft: 4 }}>+ {thisWeek.oneSide[r]} de un solo lado, sin pareja</span>}
                        {thisWeek.blocks[r] && <span className="tiny muted" style={{ gridColumn: '1 / -1', paddingLeft: 4 }}>+ {thisWeek.blocks[r].blocks} {thisWeek.blocks[r].blocks === 1 ? 'bloque especial' : 'bloques especiales'} ({thisWeek.blocks[r].segments} tramos)</span>}
                      </div>
                    )
                  })}
                  <p className="tiny muted">Series directas + las que solo ayudan, que cuentan la mitad. Entre paréntesis, las directas de la semana pasada.</p>
                  {bySide && <p className="tiny muted">Por lados se cuentan parejas: 3 y 3 son 3, y la que queda suelta va aparte. Es la cuenta de ahora para todas las semanas: hasta la 1.10 se sumaban los dos lados, y en la 1.11 y la 1.12 valía el que más hizo. Lo que apuntaste no ha cambiado.</p>}
                </div>
              </details>
            )}
            {finished.length > 0 && <MuscleRecencyCard sessions={finished} />}
            {finished.length > 0 && <MonthCalendar sessions={finished} />}
            {finished.length > 0 && (
              <section className="stack-sm">
                <h2 className="section-title">Historial</h2>
                <div className="card flat list" style={{ padding: '0 12px' }}>
                  {finished.slice(0, 60).map((s) => {
                    return (
                      <a key={s.id} className="list-item" href={href(`progreso/sesion/${s.id}`)}>
                        <span className="grow stack-sm" style={{ gap: 2 }}>
                          <span style={{ fontWeight: 650 }}>{s.title}</span>
                          <span className="small muted">{formatDateShort(s.date)} · {setsText(s)}</span>
                        </span>
                        {s.status === 'partial' && <span className="badge warn">Parcial</span>}
                        {s.isDemo && <span className="badge demo">Ejemplo</span>}
                        <ChevronRight size={18} aria-hidden />
                      </a>
                    )
                  })}
                </div>
              </section>
            )}
          </>
        )}
        {view === 'ejercicios' && (
          sel ? (
            <section className="card stack">
              <div className="field">
                <label htmlFor="exsel">Evolución de un ejercicio</label>
                <select id="exsel" className="input" value={sel} onChange={(e) => setExSel(e.target.value)}>
                  {exIds.map((id) => <option key={id} value={id}>{getExercise(id)?.name ?? id}</option>)}
                </select>
              </div>
              {trend.length >= 2 ? (
                <LineChart
                  points={trend.map((t) => ({ x: t.date, y: selEx?.loadType === 'time' ? t.sec : selEx?.loadType === 'bodyweight' || selEx?.loadType === 'band' ? t.reps : t.topKg }))}
                  second={allowE1rm && trend.some((t) => t.e1rm) ? trend.map((t) => ({ x: t.date, y: t.e1rm })) : undefined}
                  yLabel={selEx?.loadType === 'time' ? 's' : selEx?.loadType === 'bodyweight' || selEx?.loadType === 'band' ? 'rep.' : 'kg'}
                  label={`Evolución de ${selEx?.name ?? ''}`}
                />
              ) : (
                <p className="small muted">Con dos días de este ejercicio verás aquí la gráfica.</p>
              )}
              <a className="btn soft small" style={{ alignSelf: 'flex-start' }} href={href(`ejercicios/${sel}?vista=historial`)}>Récords e historial</a>
            </section>
          ) : <div className="card empty"><ChartLine aria-hidden /><p>Aquí verás cómo avanzas en cada ejercicio.</p></div>
        )}
        {view === 'cuerpo' && (
          <>
            <BodyweightCard />
            <MeasurementsCard />
            <PhotosCard />
          </>
        )}
      </main>
    </>
  )
}

/** Calendario mensual (semana de lunes a domingo) con las sesiones registradas. */
function MonthCalendar({ sessions }: { sessions: Session[] }) {
  const today = toLocalDate()
  const [month, setMonth] = useState(today.slice(0, 7))
  const first = `${month}-01`
  const start = weekStart(first)
  const [y, m] = month.split('-').map(Number)
  const monthName = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1))
  const label = monthName.charAt(0).toUpperCase() + monthName.slice(1)
  const byDate = new Map<string, Session[]>()
  for (const s of sessions) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s])
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i)).filter((d, i) => i < 35 || d.slice(0, 7) === month)
  const shift = (n: number) => { const d = new Date(y, m - 1 + n, 1); setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`) }
  return (
    <section className="card stack-sm" aria-label="Calendario de sesiones">
      <div className="row">
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="Mes anterior"><ChevronLeft /></button>
        <h3 className="grow center">{label}</h3>
        <button className="icon-btn" onClick={() => shift(1)} aria-label="Mes siguiente"><ChevronRight /></button>
      </div>
      <div className="week" style={{ gap: 4 }}>
        {WEEKDAY_SHORT.map((d) => <span key={d} className="tiny muted center">{d}</span>)}
        {cells.map((d) => {
          const list = byDate.get(d) ?? []
          const inMonth = d.slice(0, 7) === month
          const status = list.some((s) => s.status === 'completed') ? 'done' : list.length ? 'partial' : 'none'
          const content = (
            <>
              <span className="tiny">{Number(d.slice(8))}</span>
              <span className={`dot ${status}`} style={{ width: 14, height: 14 }} />
            </>
          )
          const style = { minHeight: 48, padding: '4px 0', opacity: inMonth ? 1 : 0.4, gap: 2 } as const
          return list.length ? (
            <a key={d} className={`d ${d === today ? 'today' : ''}`} style={{ ...style, textDecoration: 'none' }} href={href(`progreso/sesion/${list[0].id}`)} aria-label={`${d}: ${list.length} sesión${list.length > 1 ? 'es' : ''}`}>{content}</a>
          ) : (
            <div key={d} className={`d ${d === today ? 'today' : ''}`} style={style} aria-hidden>{content}</div>
          )
        })}
      </div>
    </section>
  )
}
