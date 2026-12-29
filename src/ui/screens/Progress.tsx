import { countText } from '../../domain/util'
import { useAllSessions } from '../sessionsStore'
import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarDays, CalendarRange, ChartLine, Columns2, Gauge, PersonStanding } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { weeklyBudget } from '../../domain/engine/params'
import { checkScope } from '../../domain/engine/scope'
import { doneByRegion, weeklyRegionSets } from '../../domain/records'
import { PhaseCard } from './Phase'
import { PANEL_REGIONS, REGION_LABEL } from '../../domain/engine/contribution'
import { priorityRegionsOf } from '../../domain/engine/generator'
import type { PersonalGoal, Region, RoutineVersion, Session } from '../../domain/types'
import { listGoals } from '../../data/goals'
import { RowLink, Sec } from '../components/brasa'
import { SessionRows } from '../progress/CalendarScreen'
import { ExerciseProgress } from '../progress/ExerciseProgress'
import { GoalLine } from '../progress/GoalsScreen'
import { Heat } from '../progress/Heat'
import { PeriodCard } from '../progress/PeriodCard'
import { RecoveryCard } from '../progress/RecoveryCard'
import { addDays, weekStart, formatDateShort, formatNumber, toLocalDate } from '../../domain/util'
import { go, href, useRoute } from '../router'
import { Segmented } from '../components/inputs'
import { VolumeMap, rowsFromDone, rowsFromPlan } from '../components/VolumeMap'
import { weeklyRegionVolume } from '../../domain/engine/analysis'
import { getRoutineBundle } from '../../data/repo'
import { BodyweightCard, MeasurementsCard, MuscleRecencyCard, PhotosCard } from './Body'

const muscleLink = (r: Region) => href(`progreso/musculo/${r}`)

const NO_SESSIONS: Session[] = []

export function ProgressScreen() {
  const { profile, currentRoutineId } = useApp()
  const today = toLocalDate()
  const route = useRoute()
  const view = (route.query.get('vista') as 'entreno' | 'ejercicios' | 'cuerpo' | null) ?? 'entreno'
  const setView = (v: string) => go(`progreso?vista=${v}`, true)
  const sessions = useAllSessions() ?? NO_SESSIONS
  const versions = useLiveQuery(() => db().routineVersions.toArray(), [], [] as RoutineVersion[])
  const goals = useLiveQuery(() => listGoals(), [], [] as PersonalGoal[])
  const bundle = useLiveQuery(async () => (currentRoutineId ? await getRoutineBundle(currentRoutineId) : null), [currentRoutineId])
  const finished = sessions.filter((s) => s.status === 'completed' || s.status === 'partial').sort((a, b) => b.startedAt - a.startedAt)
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
  const hasDemo = finished.some((s) => s.isDemo)
  const planRows = useMemo(() => (bundle ? rowsFromPlan(weeklyRegionVolume(bundle.version)) : []), [bundle])
  const doneRows = useMemo(() => rowsFromDone(doneByRegion(sessions, monday)), [sessions, monday])

  const active = goals.filter((g) => g.status === 'active').slice(0, 2)
  const real = finished.some((s) => !s.isDemo)
  return (
    <>
      <header className="topbar home"><h1 className="grow">Progreso</h1><a className="icon-btn round" href={href('progreso/calendario')} aria-label="Calendario e historial"><CalendarDays /></a></header>
      <main className="page">
        <Segmented label="Vista de progreso" value={view} onChange={setView} options={[{ value: 'entreno', label: 'Resumen' }, { value: 'ejercicios', label: 'Ejercicios' }, { value: 'cuerpo', label: 'Cuerpo' }]} />
        {view === 'entreno' && (
          <>
            {hasDemo && <div className="note warn"><span className="badge demo">Ejemplo</span><span className="small">Hay datos de ejemplo. No cuentan en tus resúmenes. <a href={href('ajustes/demo')}>Quitarlos</a></span></div>}
            {finished.length === 0 && (
              <div className="empty">
                <ChartLine aria-hidden />
                <p>Aquí verás tus entrenamientos y lo que has trabajado.</p>
                <a className="btn soft" href={href('ajustes/demo')}>Ver con datos de ejemplo</a>
              </div>
            )}
            {real && <PeriodCard sessions={sessions} versions={versions} routineId={currentRoutineId} today={today} />}
            {real && (
              <section className="card stack" aria-label="Constancia">
                <div className="row wrap between"><h3>Constancia</h3><span className="small muted">{finished.length} {finished.length === 1 ? 'entrenamiento' : 'entrenamientos'} en total</span></div>
                <a className="plain-link" href={href('progreso/calendario')} aria-label="Ver el calendario"><Heat sessions={sessions} weeks={16} today={today} /></a>
              </section>
            )}
            {real && <div className="card flat list set-list"><RowLink icon={<Gauge />} title="Rendimiento" desc="Fuerza, resistencia, potencia y lo demás, cada uno por su lado" href={href('progreso/rendimiento')} /></div>}
            {(real || active.length > 0) && (
              <section aria-label="Objetivos">
                <Sec title="Objetivos" to={href('progreso/objetivos')} link={active.length ? 'Ver todos' : 'Poner uno'} />
                {active.length > 0 ? <div className="list">{active.map((g) => <GoalLine key={g.id} g={g} sessions={sessions} />)}</div> : <p className="small muted">Una marca o un número de entrenamientos.</p>}
              </section>
            )}
            <PhaseCard />
            {real && <RecoveryCard sessions={sessions} today={today} />}
            <section className="card stack" aria-label="Reparto muscular">
              <h3>Reparto muscular</h3>
              <a className="btn soft" href={href('progreso/semana')}><PersonStanding size={18} aria-hidden /> La semana en tu cuerpo</a>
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
                          <div className="vol-track" role="img" aria-label={`${REGION_LABEL[r]}: ${countText(d, 'serie directa', 'series directas')} y ${formatNumber(ind)} de ayuda esta semana${b ? `; la app propone sola de ${b.min} a ${b.max}` : ''}`}>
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
            {finished.length > 0 && (
              <section aria-label="Últimas sesiones">
                <Sec title="Últimas sesiones" to={href('progreso/calendario')} link="Ver todas" />
                <SessionRows list={finished.slice(0, 5)} />
              </section>
            )}
            {real && (
              <div className="list">
                <RowLink icon={<Columns2 />} title="Comparar rutinas" desc="Dos rutinas o versiones, con tus datos" href={href('progreso/comparar')} />
                <RowLink icon={<CalendarRange />} title="Tu año" desc="Sesiones, días y marcas" href={href('progreso/anual')} />
              </div>
            )}
          </>
        )}
        {view === 'ejercicios' && (sel ? <ExerciseProgress sessions={finished} ids={exIds} sel={sel} onSel={setExSel} allowE1rm={allowE1rm} /> : <div className="empty"><ChartLine aria-hidden /><p>Aquí verás cómo avanzas en cada ejercicio.</p></div>)}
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
