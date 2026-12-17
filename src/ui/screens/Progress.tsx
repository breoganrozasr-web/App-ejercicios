import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ChartLine, ChevronLeft, ChevronRight, Flame, Pencil, Trash2, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { deleteSession, restoreSession, resumeSession, retimeSession, sessionWorkSummary, setPartialAction, updateFinishedSession } from '../../data/repo'
import { getExercise, isCardio } from '../../domain/catalog'
import { KG_MAX, loadField } from '../../domain/setEntry'
import { weeklyBudget } from '../../domain/engine/params'
import { checkScope } from '../../domain/engine/scope'
import { bodyweightOn, kcalRange, sessionMinutes } from '../../domain/energy'
import { plannedMinutes, realMinutes, usualPace, workSets } from '../../domain/pace'
import { READINESS_SCALES, readinessLevel } from '../../domain/readiness'
import { doneByRegion, exerciseTrend, previousComparable, sameStructure, sessionRecords, sessionTotals, sessionsPerWeek, setsText, weeklyRegionSets } from '../../domain/records'
import { METHOD_LABEL, blockText, countSides, isBlock, sideName, sideText } from '../../domain/techniques'
import { PhaseCard } from './Phase'
import { PANEL_REGIONS, REGION_LABEL } from '../../domain/engine/contribution'
import { priorityRegionsOf } from '../../domain/engine/generator'
import type { BlockSegment, Region, Session, SessionTolerance, SetEntry } from '../../domain/types'
import { describeChanges, diffCorrection, lastOpenCorrection, undoLastCorrection, withStatus } from '../../domain/corrections'
import { newId } from '../../domain/util'
import { WEEKDAY_SHORT, addDays, weekStart, formatDateLong, formatDateShort, formatNumber, formatTime, timeLabel, toLocalDate } from '../../domain/util'
import { LineChart, WeekBars } from '../components/Charts'
import { DecimalInput } from '../components/inputs'
import { useConfirm, useToast } from '../components/overlay'
import { back, go, href, useRoute } from '../router'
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

export function SessionDetailScreen({ sessionId }: { sessionId: string }) {
  const s = useLiveQuery(() => db().sessions.get(sessionId), [sessionId], null)
  const logs = useLiveQuery(() => db().changelog.where('entityId').equals(sessionId).toArray(), [sessionId], [])
  const all = useLiveQuery(() => db().sessions.toArray(), [], [] as Session[])
  const bw = useLiveQuery(() => db().bodyweight.toArray(), [], [])
  const [edit, setEdit] = useState<Session | null>(null)
  const [when, setWhen] = useState<{ date: string; hhmm: string; dur: number | null } | null>(null)
  const confirm = useConfirm()
  const toast = useToast()
  if (s === null) return null
  if (!s) return <main className="page"><p>Sesión no encontrada.</p><a className="btn" href={href('progreso')}>Volver</a></main>
  if (s.status === 'active') {
    go(`entreno/${s.id}`, true)
    return null
  }
  const view = edit ?? s
  const sum = sessionWorkSummary(view)
  const durMin = Math.max(1, Math.round(sessionMinutes(s)))
  const startEdit = () => {
    setEdit(structuredClone(s))
    const d = new Date(s.startedAt)
    setWhen({ date: s.date, hhmm: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, dur: durMin })
  }
  const saveEdit = async () => {
    if (!edit) return
    let next: Session = withStatus(edit)
    // Corrección de valores (carga, repeticiones, RIR, tramos): vista previa y posibilidad de deshacer la última.
    const corr = diffCorrection(s, next)
    if (corr.length) {
      const lines = describeChanges(s, corr, formatNumber)
      if (!(await confirm({ title: 'Revisar la corrección', body: <ul style={{ margin: 0, paddingLeft: 18 }}>{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>, confirm: 'Guardar corrección' }))) return
      next = { ...next, corrections: [...(s.corrections ?? []), { id: newId('cor'), at: Date.now(), changes: corr }] }
    }
    const changes: string[] = [corr.length ? `Corrección: ${corr.length} ${corr.length === 1 ? 'valor' : 'valores'}` : 'Sesión editada a mano']
    if (when && /^\d{4}-\d{2}-\d{2}$/.test(when.date)) {
      const d0 = new Date(s.startedAt)
      const hh0 = `${String(d0.getHours()).padStart(2, '0')}:${String(d0.getMinutes()).padStart(2, '0')}`
      const durChanged = when.dur !== null && when.dur !== durMin && when.dur > 0
      if (when.date !== s.date || when.hhmm !== hh0 || durChanged) {
        next = retimeSession(next, when.date, { hhmm: when.hhmm, durationMin: durChanged ? (when.dur as number) : undefined })
        if (when.date !== s.date) changes.push(`fecha cambiada de ${formatDateShort(s.date)} a ${formatDateShort(when.date)}`)
        if (when.hhmm !== hh0) changes.push(`hora de inicio ${when.hhmm}`)
        if (durChanged) changes.push(`duración ${when.dur} min`)
      }
    }
    await updateFinishedSession(next, changes.join('; '))
    setEdit(null)
    setWhen(null)
    toast('Cambios guardados')
  }
  const setVal = (ei: number, si: number, patch: Partial<SetEntry>) => setEdit((x) => { if (!x) return x; const c = structuredClone(x); c.exercises[ei].sets[si] = { ...c.exercises[ei].sets[si], ...patch }; return c })
  const setSeg = (ei: number, si: number, gi: number, patch: Partial<BlockSegment>) => setEdit((x) => { if (!x) return x; const c = structuredClone(x); const b = c.exercises[ei].sets[si].block; if (b) b.segments[gi] = { ...b.segments[gi], ...patch }; return c })
  const openCorr = lastOpenCorrection(s)
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('progreso')} aria-label="Volver"><ArrowLeft /></button>
        <span className="title grow">Sesión</span>
        {!edit && (
          <button className="icon-btn" aria-label="Editar sesión" onClick={async () => { if (await confirm({ title: 'Editar sesión ya guardada', body: 'Puedes cambiar series, notas, fecha, hora y duración.', confirm: 'Editar' })) startEdit() }}><Pencil /></button>
        )}
      </header>
      <main className="page">
        <div className="stack-sm">
          <div className="row wrap">
            {s.status === 'partial' && <span className="badge warn">Parcial</span>}
            {s.isDemo && <span className="badge demo">Ejemplo</span>}
            {s.rampApplied && <span className="badge suggest">{s.familiarization?.reason === 'readaptation' ? 'Vuelta poco a poco' : 'Con menos series'}</span>}
            {s.backdated && <span className="badge">Registrada después</span>}
          </div>
          <h1 style={{ fontSize: '1.6rem' }}>{s.title}</h1>
          <span className="small muted">{formatDateLong(s.date)}, {formatTime(s.startedAt)}{sum.done < sum.planned ? ` · ${setsText({ ...view, status: 'partial' })}` : ''}</span>
        </div>
        {edit && when && (
          <section className="card stack-sm">
            <h3>Fecha, hora y duración</h3>
            <div className="row wrap">
              <label className="stack-sm grow" style={{ gap: 2 }}><span className="small">Fecha</span><input type="date" className="input" value={when.date} max={toLocalDate()} onChange={(ev) => setWhen({ ...when, date: ev.target.value })} /></label>
              <label className="stack-sm" style={{ gap: 2, width: 140 }}><span className="small">Hora de inicio</span><input type="time" className="input" value={when.hhmm} onChange={(ev) => setWhen({ ...when, hhmm: ev.target.value })} /></label>
              <label className="stack-sm" style={{ gap: 2, width: 110 }}><span className="small">Duración (min)</span><DecimalInput className="input" integer label="Duración en minutos" value={when.dur} onChange={(v) => setWhen({ ...when, dur: v })} max={600} /></label>
            </div>
          </section>
        )}
        {!edit && s.status === 'partial' && !s.partialAction && !s.isDemo && <PartialChoices s={s} />}
        {!edit && <SessionSummary s={s} all={all} bodyKg={bodyweightOn(bw, s.date)} minutes={durMin} />}
        {view.exercises.map((e, ei) => {
          let n = 0
          return (
            <section key={e.uid} className="card stack-sm">
              <div className="row between">
                <a className="tap" href={href(`ejercicios/${e.exerciseId}`)} style={{ fontWeight: 700, color: 'inherit' }}>{e.nameSnapshot}</a>
                {e.painFlag && <span className="badge danger">Molestia</span>}
              </div>
              <div className="stack-sm">
                {e.sets.map((x, si) => {
                  if (x.kind === 'work') n++
                  // Lo que no se hizo se cuenta al final en una línea: fila a fila solo se ve al corregir.
                  if (!x.completed && !edit && !x.block?.segments.length) return null
                  if (isBlock(x) && x.method && edit && x.block?.segments.length) {
                    return (
                      <div key={x.id} className="stack-sm" style={{ gap: 4 }}>
                        <span className="small">Bloque {n} · {METHOD_LABEL[x.method]} </span>
                        {x.block.segments.map((g, gi) => {
                          const t = gi === 0 ? 'tramo inicial' : `tramo ${gi + 1}`
                          return (
                            <div key={g.id} className="row" style={{ gap: 6 }}>
                              <span className="tiny" style={{ width: 92 }}>{gi === 0 ? 'Inicial' : `Tramo ${gi + 1}`}</span>
                              <DecimalInput label={`Peso ${t} del bloque ${n}`} className="num-input" value={g.weightKg} onChange={(v) => setSeg(ei, si, gi, { weightKg: v })} placeholder="kg" max={KG_MAX} />
                              <DecimalInput label={`Repeticiones ${t} del bloque ${n}`} className="num-input" integer value={g.reps} onChange={(v) => setSeg(ei, si, gi, { reps: v })} placeholder="rep" />
                              <DecimalInput label={`RIR ${t} del bloque ${n}`} className="num-input" integer value={g.rir} onChange={(v) => setSeg(ei, si, gi, { rir: v })} placeholder="RIR" max={10} />
                            </div>
                          )
                        })}
                      </div>
                    )
                  }
                  if (isBlock(x) && x.method) {
                    return (
                      <div key={x.id} className="row small" style={{ alignItems: 'flex-start' }}>
                        <span style={{ width: 110 }}>Bloque {n}<br /><span className="tiny muted">{METHOD_LABEL[x.method]}</span></span>
                        <span className="grow num">{blockText(x, e.loadTypeSnapshot, formatNumber)}</span>
                      </div>
                    )
                  }
                  // Al corregir hay que saber de qué lado es cada una; al leer, va detrás de las repeticiones.
                  const tag = x.kind === 'warmup' ? 'Calentamiento' : `Serie ${n}${edit ? sideName(x) : ''}`
                  if (edit) {
                    // Cada tipo guarda sus kilos en su sitio: la ayuda y el lastre no son «peso».
                    const f = loadField(e.loadTypeSnapshot, e.bwMode === 'assist' || x.assistKg !== null)
                    const what = f === 'assistKg' ? 'Ayuda' : f === 'addedKg' ? 'Lastre' : 'Peso'
                    const load = f === 'assistKg' && e.loadTypeSnapshot === 'assisted' ? x.assistKg ?? x.weightKg : f ? x[f] : null
                    return (
                      <div key={x.id} className="row" style={{ gap: 6 }}>
                        <span className="small" style={x.side === 'both' ? { width: 92 } : { width: 54, flex: 'none' }}>{x.side === 'both' ? tag : <><span style={{ whiteSpace: 'nowrap' }}>Serie {n}</span><span className="tiny muted" style={{ display: 'block' }}>{x.side === 'left' ? 'izq.' : 'dcho.'}</span></>}</span>
                        {e.loadTypeSnapshot === 'time' ? (
                          isCardio(e.exerciseId)
                            ? <DecimalInput label={`Minutos ${tag}`} className="num-input" value={x.durationSec === null ? null : Math.round(x.durationSec / 6) / 10} onChange={(v) => setVal(ei, si, { durationSec: v === null ? null : Math.round(v * 60) })} placeholder="min" />
                            : <DecimalInput label={`Segundos ${tag}`} className="num-input" integer value={x.durationSec} onChange={(v) => setVal(ei, si, { durationSec: v })} placeholder="s" />
                        ) : (
                          <>
                            {f && <DecimalInput label={`${what} ${tag}`} className="num-input" value={load} onChange={(v) => setVal(ei, si, { [f]: v })} placeholder={f === 'weightKg' ? 'kg' : what.toLowerCase()} max={KG_MAX} />}
                            <DecimalInput label={`Repeticiones ${tag}`} className="num-input" integer value={x.reps} onChange={(v) => setVal(ei, si, { reps: v })} placeholder="rep" />
                          </>
                        )}
                        {x.kind === 'work' && e.loadTypeSnapshot !== 'time' && <DecimalInput label={`RIR ${tag}`} className="num-input" integer value={x.rir} onChange={(v) => setVal(ei, si, { rir: v })} placeholder="RIR" max={10} />}
                        <input type="checkbox" className="check" aria-label={`${tag} hecha`} checked={x.completed} onChange={(ev) => setVal(ei, si, { completed: ev.target.checked, completedAt: ev.target.checked ? x.completedAt ?? s.endedAt ?? s.startedAt : null })} />
                      </div>
                    )
                  }
                  return (
                    <div key={x.id} className="row small">
                      <span style={{ width: 110 }} className={x.kind === 'warmup' ? 'muted' : ''}>{tag}</span>
                      <span className="grow num">{setText(x, e.loadTypeSnapshot)}{x.rir !== null ? ` · RIR ${x.rir}` : ''}</span>
                    </div>
                  )
                })}
                {!edit && (() => { const c = countSides(e.sets.filter((x) => x.kind === 'work' && x.completed)); return c.extra > 0 && <span className="small">{c.full} {c.full === 1 ? 'serie completa' : 'series completas'} y {sideText(c)}.</span> })()}
                {!edit && (() => { const k = e.sets.filter((x) => x.kind === 'work' && !x.completed && !x.block?.segments.length).length; return k > 0 && <span className="small muted">{k === e.sets.filter((x) => x.kind === 'work').length ? 'Sin hacer' : `${k} ${k === 1 ? 'serie' : 'series'} sin hacer`}</span> })()}
              </div>
              {e.notes && <p className="small muted">“{e.notes}”</p>}
              {e.replacedFrom && <p className="tiny muted">Sustituyó a {getExercise(e.replacedFrom)?.name ?? e.replacedFrom}.</p>}
            </section>
          )
        })}
        {edit ? (
          <div className="stack-sm">
            <textarea className="input" aria-label="Notas de la sesión" value={edit.notes} onChange={(ev) => setEdit({ ...edit, notes: ev.target.value })} />
            <button className="btn primary big block" onClick={() => void saveEdit()}>Guardar cambios</button>
            <button className="btn ghost block" onClick={() => { setEdit(null); setWhen(null) }}>Cancelar</button>
          </div>
        ) : (
          <>
            {s.notes && <section className="card"><p className="small">{s.notes}</p></section>}
            {!s.isDemo && <ToleranceCard s={s} />}
            {openCorr && (
              <section className="card flat stack-sm" aria-label="Corrección guardada">
                <span className="small">Última corrección ({new Date(openCorr.at).toLocaleString('es-ES')}): {describeChanges(s, openCorr.changes, formatNumber).join(' · ')}</span>
                <button className="btn soft small" onClick={async () => { const r = undoLastCorrection(s, Date.now()); if (r) { await updateFinishedSession(r, 'Corrección deshecha: valores originales restaurados'); toast('Corrección deshecha') } }}>Deshacer la última corrección</button>
              </section>
            )}
            {logs.length > 0 && (
              <details className="more card flat">
                <summary>Registro de cambios ({logs.length})</summary>
                <ul className="small" style={{ paddingLeft: 18 }}>{logs.sort((a, b) => b.at - a.at).map((l) => <li key={l.id}>{new Date(l.at).toLocaleString('es-ES')}: {l.summary}</li>)}</ul>
              </details>
            )}
            <button className="btn ghost danger block" onClick={async () => { if (!(await confirm({ title: '¿Borrar esta sesión?', body: 'Se eliminará del historial.', confirm: 'Borrar', danger: true }))) return; const removed = await deleteSession(s.id); go('progreso', true); if (removed) toast('Sesión borrada', { label: 'Deshacer', run: () => void restoreSession(removed) }, 8000) }}><Trash2 size={18} /> Borrar sesión</button>
          </>
        )}
      </main>
    </>
  )
}

/** Resumen al terminar: duración, series, repeticiones, calorías (rango), récords y comparación con la vez anterior. */
function SessionSummary({ s, all, bodyKg, minutes }: { s: Session; all: Session[]; bodyKg: number | null; minutes: number }) {
  const t = sessionTotals(s)
  const showKcal = (() => { try { return localStorage.getItem('forja-show-kcal') !== 'off' } catch { return true } })()
  const kcal = bodyKg && minutes >= 5 ? kcalRange(minutes, bodyKg) : null
  const recs = sessionRecords(s, all, formatNumber)
  const prev = previousComparable(s, all)
  const pt = prev ? sessionTotals(prev) : null
  const comparable = prev ? sameStructure(s, prev) : false
  const delta = (a: number, b: number) => (a === b ? 'igual' : `${a > b ? '+' : '−'}${Math.abs(a - b)}`)
  const lvl = readinessLevel(s.readiness)
  // Previsto y real, solo si las marcas de tiempo se pueden creer. No cambia ninguna serie.
  const planned = realMinutes(s) !== null ? plannedMinutes(s) : null
  const pace = s.routineId && s.dayId ? usualPace(all, s.routineId, s.dayId, workSets(s)) : null
  return (
    <section className="card stack" aria-label="Resumen de la sesión">
      <div className="summary-grid">
        <div><span className="tiny muted">Duración</span><strong className="num">{minutes} min</strong></div>
        <div><span className="tiny muted">Series</span><strong className="num">{t.sets}{t.blocks ? ` + ${t.blocks} bl.` : ''}</strong></div>
        <div><span className="tiny muted">Repetic.</span><strong className="num">{t.reps}</strong></div>
        <div><span className="tiny muted">Ejercicios</span><strong className="num">{t.exercises}</strong></div>
      </div>
      {recs.length > 0 && (
        <div className="stack-sm">
          <span className="label"><Trophy size={16} aria-hidden /> Récords de hoy</span>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
            {recs.map((r) => <li key={r.exerciseId}>{r.name}: <strong className="num">{r.rec.value}</strong> <span className="muted">({r.rec.detail})</span></li>)}
          </ul>
        </div>
      )}
      {t.oneSide > 0 && <p className="small muted">Y {t.oneSide} {t.oneSide === 1 ? 'serie' : 'series'} de un solo lado, sin pareja.</p>}
      {t.blocks > 0 && (
        <p className="small muted">Y {t.blocks} {t.blocks === 1 ? 'bloque especial' : 'bloques especiales'}: {t.segments} tramos, {t.segmentReps} repeticiones.</p>
      )}
      {t.tonnage > 0 && (
        <p className="tiny muted">Peso × repeticiones: {formatNumber(t.tonnage)} kg (con mancuernas cuenta una).</p>
      )}
      {prev && pt && (comparable ? (
        <p className="small muted">Comparado con el {formatDateShort(prev.date)}: series {delta(t.sets, pt.sets)}, repeticiones {delta(t.reps, pt.reps)}.</p>
      ) : (
        <p className="small muted">El {formatDateShort(prev.date)} lo hiciste de otra forma: no se puede comparar.</p>
      ))}
      {pace?.differs && pace.minutes > pace.planned ? (
        <p className="small">Este día te suele llevar unos {pace.minutes} min, no {pace.planned}. <a href={href(`rutinas/${s.routineId}/editar`)}>Acortarlo</a></p>
      ) : planned !== null && Math.abs(minutes - planned) >= 5 && (
        <p className="small muted">Duró {minutes} min; calculaba unos {Math.max(5, Math.round(planned / 5) * 5)}.</p>
      )}
      {showKcal && (
        <div className="row tiny muted" style={{ alignItems: 'flex-start' }}>
          <Flame size={14} aria-hidden />
          {kcal ? (
            <span className="grow">Entre {formatNumber(kcal.lo)} y {formatNumber(kcal.hi)} kcal, muy aproximado.</span>
          ) : (
            <span className="grow">{bodyKg ? 'Muy corto para estimar las calorías.' : <>Para ver las calorías, anota tu peso en <a href={href('progreso?vista=cuerpo')}>Cuerpo</a>.</>}</span>
          )}
        </div>
      )}
      {s.readiness && (
        <p className="small muted">Cómo llegabas: {READINESS_SCALES.sleep.label.toLowerCase()} {s.readiness.sleep}/5 · {READINESS_SCALES.energy.label.toLowerCase()} {s.readiness.energy}/5 · {READINESS_SCALES.soreness.label.toLowerCase()} {s.readiness.soreness}/5{lvl === 'low' ? ' (con menos margen)' : ''}.</p>
      )}
    </section>
  )
}

/** Sesión parcial: retomar lo pendiente (misma sesión), cerrar y pasar a la siguiente, o repetir el día otro día. */
function PartialChoices({ s }: { s: Session }) {
  const toast = useToast()
  return (
    <section className="card stack-sm" aria-label="Entrenamiento a medias">
      <strong>Quedó a medias. ¿Qué hacemos?</strong>
      <button className="btn primary" onClick={async () => { try { const r = await resumeSession(s.id); go(`entreno/${r.id}`) } catch (e) { toast((e as Error).message) } }}>Seguir donde lo dejé</button>
      <div className="row">
        <button className="btn soft small grow" onClick={async () => { await setPartialAction(s.id, 'next'); toast('Pasamos al siguiente día') }}>Pasar a la siguiente</button>
        <button className="btn soft small grow" onClick={async () => { await setPartialAction(s.id, 'repeat'); toast('La próxima vez toca este mismo día') }}>Repetirla otro día</button>
      </div>
    </section>
  )
}

function setText(x: SetEntry, lt: Session['exercises'][number]['loadTypeSnapshot']): string {
  const reps = x.reps ?? '—'
  const what = lt === 'time' ? timeLabel(x.durationSec)
    : lt === 'assisted' ? `${reps} rep · asistencia ${formatNumber(x.assistKg ?? x.weightKg)} kg`
    : lt === 'bodyweight' ? `${reps} rep${x.addedKg ? ` · +${formatNumber(x.addedKg)} kg lastre` : ''}${x.assistKg ? ` · asistencia ${formatNumber(x.assistKg)} kg` : ''}`
    : lt === 'band' ? `${reps} rep${x.bandLabel ? ` · banda ${x.bandLabel}` : ''}`
    : `${x.weightKg === null ? '—' : formatNumber(x.weightKg)}${lt === 'dumbbell_each' ? ' kg c/u' : ' kg'} × ${reps}`
  return `${what}${sideName(x)}${lt === 'time' && x.effort !== null && x.effort !== undefined ? ` · esfuerzo ${x.effort}/10` : ''}`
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

const DIFF_OPTS: { v: NonNullable<SessionTolerance['difficulty']>; label: string }[] = [
  { v: 'easy', label: 'Fácil' }, { v: 'normal', label: 'Normal' }, { v: 'hard', label: 'Dura' }, { v: 'very_hard', label: 'Muy dura' },
]

/**
 * Seguimiento de tolerancia (6.6): tres datos opcionales. No se convierten en una puntuación de recuperación ni en un
 * diagnóstico; solo sirven para ofrecer revisar descanso, carga o dosis si varias sesiones seguidas son muy duras.
 */
function ToleranceCard({ s }: { s: Session }) {
  const t = s.tolerance ?? {}
  const set = (patch: Partial<SessionTolerance>) => void db().sessions.update(s.id, { tolerance: { ...t, ...patch } })
  const yesNo = (label: string, value: boolean | null | undefined, key: 'limitingDiscomfort' | 'enoughTime') => (
    <div className="stack-sm" role="group" aria-label={label} style={{ gap: 4 }}>
      <span className="small">{label}</span>
      <div className="row" style={{ gap: 6 }}>
        <button className="chip" aria-pressed={value === true} onClick={() => set({ [key]: value === true ? null : true })}>Sí</button>
        <button className="chip" aria-pressed={value === false} onClick={() => set({ [key]: value === false ? null : false })}>No</button>
      </div>
    </div>
  )
  return (
    <section className="card flat stack-sm" aria-label="Cómo fue (opcional)">
      <h3>Cómo fue <span className="tiny muted">(opcional)</span></h3>
      <div className="stack-sm" role="group" aria-label="Dificultad" style={{ gap: 4 }}>
        <span className="small">Dificultad</span>
        <div className="row wrap" style={{ gap: 6 }}>
          {DIFF_OPTS.map((o) => <button key={o.v} className="chip" aria-pressed={t.difficulty === o.v} onClick={() => set({ difficulty: t.difficulty === o.v ? null : o.v })}>{o.label}</button>)}
        </div>
      </div>
      {yesNo('¿Alguna molestia te limitó?', t.limitingDiscomfort, 'limitingDiscomfort')}
      {yesNo('¿Tuviste tiempo suficiente?', t.enoughTime, 'enoughTime')}
      {t.limitingDiscomfort === true && <span className="small muted">Si sigue o va a peor, consulta a un profesional sanitario.</span>}
    </section>
  )
}
