import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarPlus, Check, ChevronRight, Clock, Dumbbell, HardDriveDownload, Info, Minus, Play, Repeat, Settings, SkipForward, Wand2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { familiarizationStatus, getMeta, getRoutineBundle, localDateTime, nextRoutineDay, plannedForWeek, resumeSession, setMeta, setPartialAction, startFreeSession, startSessionFromDay } from '../../data/repo'
import { getExercise } from '../../domain/catalog'
import { durationText } from '../../domain/engine/analysis'
import { usualPace } from '../../domain/pace'
import type { RoutineDay, ScheduleOverride, Session } from '../../domain/types'
import { WEEKDAY_NAME, WEEKDAY_SHORT, addDays, daysBetween, formatDateLong, formatDateShort, toLocalDate, weekStart, weekdayMon0 } from '../../domain/util'
import { DecimalInput } from '../components/inputs'
import { OfflineLine } from '../components/OfflineStatus'
import { Sheet, useToast } from '../components/overlay'
import { useNow } from '../hooks'
import { requestPersistence } from '../pwa'
import { go, href } from '../router'
import { TodayProgramCards } from './Phase'
import { useProgram } from '../useProgram'
import { toughStreak } from '../../domain/explain'
import symbolUrl from '../../assets/brasa/simbolo.svg'
import discsUrl from '../../assets/brasa/discos.webp'
import { setsText } from '../../domain/records'
import { useAdoptionPending } from './Adoption'
import { applyFamiliarization } from '../../domain/engine/prescription'

export function TodayScreen() {
  const { currentRoutineId, activeSession } = useApp()
  const today = toLocalDate()
  const bundle = useLiveQuery(async () => (currentRoutineId ? await getRoutineBundle(currentRoutineId) : null), [currentRoutineId])
  const sessions = useLiveQuery(() => db().sessions.toArray(), [], [] as Session[])
  const overrides = useLiveQuery(async () => (currentRoutineId ? await db().overrides.where('routineId').equals(currentRoutineId).toArray() : []), [currentRoutineId], [] as ScheduleOverride[])
  const backupInfo = useLiveQuery(async () => ({ last: await getMeta<number | null>('lastBackupAt', null), since: await getMeta<number>('sessionsSinceBackup', 0), snooze: await getMeta<number>('backupSnoozeUntil', 0) }), [])
  const [busy, setBusy] = useState(false)
  const [pickDay, setPickDay] = useState(false)
  const [past, setPast] = useState<{ date: string; hhmm: string; dur: number | null; what: string } | null>(null)
  const toast = useToast()
  const now = useNow(30000)

  useEffect(() => {
    // Pedir almacenamiento persistente una vez (no garantiza que nunca se borre).
    void (async () => {
      if (await getMeta('persistRequested', false)) return
      await setMeta('persistRequested', true)
      await requestPersistence()
    })()
  }, [])

  const done = sessions.filter((s) => s.status === 'completed' || s.status === 'partial')
  const next = bundle ? nextRoutineDay(bundle.version, done, bundle.routine.id, today) : null
  const wk = weekStart(today)
  const planned = bundle ? plannedForWeek(bundle.version, wk, overrides) : []
  const todayPlanned = planned.find((p) => p.date === today)
  const nextPlannedDate = planned.find((p) => p.date > today)?.date
  const inRamp = bundle && bundle.version.rampWeeks > 0 && Math.floor(daysBetween(bundle.routine.startedOn, today) / 7) < bundle.version.rampWeeks
  const hasDemo = sessions.some((s) => s.isDemo)
  const isFirst = !!bundle && !done.some((s) => s.routineId === bundle.routine.id)

  const start = async (dayId: string) => {
    if (!bundle || busy) return
    setBusy(true)
    try {
      const s = await startSessionFromDay(bundle.routine.id, dayId, today)
      go(`entreno/${s.id}`)
    } catch (e) {
      toast(`No se pudo empezar: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  const startPast = async () => {
    if (!past || busy || !past.date || past.date > today) return
    setBusy(true)
    try {
      const dur = Math.max(5, Math.min(600, past.dur ?? 60))
      const opts = { startedAt: localDateTime(past.date, past.hhmm), durationMin: dur }
      const s = past.what === 'free' || !bundle ? await startFreeSession(past.date, opts) : await startSessionFromDay(bundle.routine.id, past.what, past.date, opts)
      setPast(null)
      go(`entreno/${s.id}`)
    } catch (e) {
      toast(`No se pudo crear: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }
  // Sesión parcial más reciente de la rutina actual sin decisión tomada: se muestra PRIMERO (5.4).
  const lastFinished = done.filter((s) => !s.isDemo).sort((a, b) => b.startedAt - a.startedAt)[0]
  const openPartial = !activeSession && lastFinished?.status === 'partial' && !lastFinished.partialAction ? lastFinished : null
  const fam = bundle ? familiarizationStatus(bundle.version, sessions, bundle.routine.id) : null
  const { view: program, state: programState } = useProgram()
  const adoptPending = useAdoptionPending(bundle?.routine, bundle?.version)
  const inProgression = !!programState.progressionSince
  const famShown = inProgression ? null : fam
  const extended = !famShown && !inProgression && !!programState.extendLearning && !!bundle?.version.familiarization
  const readapt = !famShown && !extended ? program?.readaptation.active ?? null : null

  const light = !!(famShown || extended || readapt)
  const left = famShown ? famShown.total - famShown.completed : readapt ? readapt.total - readapt.index + 1 : 0
  const fewer = next && light ? `Hoy, ${countSets(lightDay(next))} series en lugar de ${countSets(next)}` : ''
  const adaptation = !fewer
    ? bundle && !bundle.version.familiarization && inRamp && !inProgression ? 'Esta semana, una serie menos por ejercicio.' : null
    : extended ? `${fewer}, como pediste.`
      : `${fewer}, para ${famShown && bundle?.version.familiarization?.reason !== 'returning' ? 'aprender los movimientos' : 'volver poco a poco'}. ${left === 1 ? 'Te queda 1 día válido' : `Te quedan ${left} días válidos`}.`

  const pace = bundle && next ? usualPace(done, bundle.routine.id, next.id, countSets(light ? lightDay(next) : next)) : null

  const showBackup = backupInfo && now > backupInfo.snooze && sessions.some((s) => !s.isDemo && s.status !== 'active') && (backupInfo.since >= 4 || (backupInfo.last !== null && now - backupInfo.last > 14 * 86400000 && backupInfo.since > 0) || (backupInfo.last === null && backupInfo.since >= 2))

  return (
    <>
      <header className="topbar">
        <div className="grow">
          <div className="brand"><img src={symbolUrl} alt="" width={30} height={28} /><span>FORJA</span></div>
          <div className="row between" style={{ alignItems: 'baseline', marginTop: 4 }}>
            <h1>Hoy</h1>
            <div className="small muted">{formatDateLong(today)}</div>
          </div>
        </div>
        <a className="icon-btn" href={href('ajustes')} aria-label="Ajustes"><Settings /></a>
      </header>
      <main className="page">
        <TodayProgramCards hasActive={!!activeSession} />
        {!activeSession && toughStreak(done) && bundle && (
          <section className="note info" aria-label="Sesiones muy duras">
            <Info aria-hidden />
            <span className="small">Tus últimos entrenamientos fueron muy duros o con molestias. Prueba con algo menos de peso o de series (<a href={href(`rutinas/${bundle.routine.id}/editar`)}>editar</a>). Si la molestia sigue, consulta a un profesional.</span>
          </section>
        )}
        {openPartial && (
          <section className="card stack" aria-label="Entrenamiento a medias">
            <span className="small muted">A medias · {formatDateShort(openPartial.date)}</span>
            <div className="hero-day" style={{ fontSize: '1.3rem' }}>{openPartial.title}</div>
            <span className="small">Hiciste {setsText(openPartial)}. Están guardadas.</span>
            <button className="btn primary block" disabled={busy} onClick={async () => { try { const s = await resumeSession(openPartial.id); go(`entreno/${s.id}`) } catch (e) { toast((e as Error).message) } }}><Play size={18} /> Seguir donde lo dejé</button>
            <div className="row">
              <button className="btn soft small grow" onClick={() => void setPartialAction(openPartial.id, 'next')}><SkipForward size={16} /> Pasar a la siguiente</button>
              <button className="btn soft small grow" onClick={() => void setPartialAction(openPartial.id, 'repeat')}><Repeat size={16} /> Repetirla otro día</button>
            </div>
          </section>
        )}
        {activeSession ? (
          <section className="card accent stack">
            <span className="small muted">Entrenamiento en curso</span>
            <div className="hero-day">{activeSession.title}</div>
            <span className="small muted"><Clock size={14} aria-hidden /> {activeSession.backdated ? `Del ${formatDateShort(activeSession.date)}` : `Empezado hace ${Math.max(1, Math.round((now - activeSession.startedAt - activeSession.pausedTotalMs) / 60000))} min${activeSession.pausedAt ? ' · en pausa' : ''}`}</span>
            <a className="btn big block" style={{ background: 'var(--accent-ink)', color: 'var(--accent)', border: 0 }} href={href(`entreno/${activeSession.id}`)}>
              <Play size={20} /> Continuar
            </a>
          </section>
        ) : bundle && next ? (
          <section className="brasa-hero" aria-label="Entrenamiento de hoy">
            <img className="discs" src={discsUrl} alt="" width={720} height={720} decoding="async" />
            <span className="kicker">{isFirst ? 'Primer día de la rutina' : todayPlanned ? 'Hoy toca' : 'Siguiente'}</span>
            <div className="hero-title">{next.name}</div>
<a className="small tap" href={href(`rutinas/${bundle.routine.id}`)} style={{ alignSelf: 'flex-start' }}>{bundle.routine.name}</a>
            {adoptPending && <a className="btn soft small" href={href(`rutinas/${bundle.routine.id}`)} style={{ alignSelf: 'flex-start' }}>Hay una propuesta más nueva</a>}
            <span className="small muted">
              {next.exercises.length} ejercicios · {pace ? `sueles tardar ${pace.minutes} min` : durationText(light ? lightDay(next) : next)}
              {!todayPlanned && nextPlannedDate ? ` · tocaba el ${WEEKDAY_NAME[weekdayMon0(nextPlannedDate)]}` : ''}
            </span>
            {adaptation && <span className="small" data-testid="adaptation-line">{adaptation}</span>}
            <ul className="small muted" style={{ margin: 0, paddingLeft: 18 }}>
              {next.exercises.slice(0, 2).map((e) => <li key={e.uid}>{getExercise(e.exerciseId)?.name ?? e.exerciseId}{!light && e.technique ? ` · con bloque ${e.technique.method === 'drop' ? 'descendente' : 'rest-pause'}` : ''}</li>)}
              {next.exercises.length > 2 && <li>y {next.exercises.length - 2} más</li>}
            </ul>
            <button className="btn go big block" disabled={busy || next.exercises.length === 0} onClick={() => void start(next.id)}>
              <Play size={20} /> Empezar
            </button>
            {next.exercises.length === 0 && <span className="small muted">Este día no tiene ejercicios. Edita la rutina para añadirlos.</span>}
            <OfflineLine exerciseIds={[...new Set(bundle.version.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))]} />
            <div className="row">
              <button className="btn ghost small grow" onClick={() => setPickDay(true)}>Otro día de la rutina</button>
              <button className="btn ghost small grow" disabled={busy} onClick={async () => { const s = await startFreeSession(); go(`entreno/${s.id}`) }}>Sesión libre</button>
            </div>
          </section>
        ) : (
          <section className="card stack">
            <Dumbbell className="faint" aria-hidden />
            <h2>Elige cómo empezar</h2>
            <a className="btn primary big block" href={href('rutinas/generar')}><Wand2 size={20} /> Proponme una rutina</a>
            <div className="row">
              <a className="btn soft grow" href={href('rutinas/plantillas')}>Plantillas</a>
              <button className="btn soft grow" onClick={async () => { const s = await startFreeSession(); go(`entreno/${s.id}`) }}>Sesión libre</button>
            </div>
          </section>
        )}

        <section className="stack-sm" aria-label="Semana">
          <h2 className="section-title">Esta semana</h2>
          <div className="week">
            {WEEKDAY_SHORT.map((d, i) => {
              const date = addDays(wk, i)
              const doneHere = done.filter((s) => s.date === date)
              const isPlanned = planned.some((p) => p.date === date)
              const status = doneHere.some((s) => s.status === 'completed') ? 'done' : doneHere.length ? 'partial' : isPlanned ? 'planned' : 'none'
              const label = `${WEEKDAY_NAME[i]}: ${status === 'done' ? 'entrenado' : status === 'partial' ? 'sesión parcial' : status === 'planned' ? 'planificado' : 'libre'}`
              return (
                <div key={d} className={`d ${date === today ? 'today' : ''}`} aria-label={label} role="img">
                  <span>{d}</span>
                  <span className={`dot ${status}`}>{status === 'done' ? <Check aria-hidden /> : status === 'partial' ? <Minus aria-hidden /> : null}</span>
                </div>
              )
            })}
          </div>
        </section>

        {!activeSession && (
          <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setPast({ date: addDays(today, -1), hhmm: '18:00', dur: 60, what: next?.id ?? 'free' })}>
            <CalendarPlus size={16} /> Registrar una sesión pasada
          </button>
        )}

        {showBackup && (
          <section className="card tight row" aria-label="Recordatorio de copia">
            <HardDriveDownload className="faint" aria-hidden />
            <span className="grow small">Llevas {backupInfo?.since} entrenamientos sin copia.</span>
            <button className="btn ghost small" onClick={() => void setMeta('backupSnoozeUntil', Date.now() + 14 * 86400000)}>Ahora no</button>
            <a className="btn soft small" href={href('ajustes/copias')}>Hacerla</a>
          </section>
        )}
        {hasDemo && (
          <a className="card tight row" href={href('ajustes/demo')} style={{ textDecoration: 'none', color: 'inherit' }}>
            <span className="badge demo">Ejemplo</span>
            <span className="grow small">Hay datos de ejemplo puestos. Quitarlos</span>
            <ChevronRight size={18} aria-hidden />
          </a>
        )}
      </main>
      <Sheet open={!!past} onClose={() => setPast(null)} title="Registrar una sesión pasada">
        {past && (
          <div className="stack">
            <div className="row wrap">
              <label className="stack-sm grow" style={{ gap: 2 }}><span className="small">Fecha</span><input type="date" className="input" value={past.date} max={today} onChange={(ev) => setPast({ ...past, date: ev.target.value })} /></label>
              <label className="stack-sm" style={{ gap: 2, width: 140 }}><span className="small">Hora de inicio</span><input type="time" className="input" value={past.hhmm} onChange={(ev) => setPast({ ...past, hhmm: ev.target.value })} /></label>
              <label className="stack-sm" style={{ gap: 2, width: 110 }}><span className="small">Duración (min)</span><DecimalInput className="input" integer label="Duración en minutos" value={past.dur} onChange={(v) => setPast({ ...past, dur: v })} max={600} /></label>
            </div>
            <div className="field">
              <label htmlFor="pastwhat">Qué hiciste</label>
              <select id="pastwhat" className="input" value={past.what} onChange={(ev) => setPast({ ...past, what: ev.target.value })}>
                {bundle?.version.days.map((d) => <option key={d.id} value={d.id}>{d.name} ({bundle.routine.name})</option>)}
                <option value="free">Sesión libre (eliges los ejercicios)</option>
              </select>
            </div>
            {past.date > today && <p className="small" role="alert">La fecha no puede ser futura.</p>}
            <button className="btn primary big block" disabled={busy || !past.date || past.date > today} onClick={() => void startPast()}>Empezar a anotar</button>
          </div>
        )}
      </Sheet>
      <Sheet open={pickDay} onClose={() => setPickDay(false)} title="Elegir día de la rutina">
        <div className="list">
          {bundle?.version.days.map((d) => (
            <button key={d.id} className="list-item" onClick={() => { setPickDay(false); void start(d.id) }}>
              <span className="grow"><strong>{d.name}</strong><br /><span className="small muted">{d.exercises.length} ejercicios · {durationText(d)}</span></span>
              <Play size={18} aria-hidden />
            </button>
          ))}
        </div>
      </Sheet>
    </>
  )
}

/** El día con la dosis de adaptación: la mitad de las series y más margen. */
function lightDay(d: RoutineDay): RoutineDay {
  return { ...d, exercises: d.exercises.map((e) => ({ ...e, technique: undefined, prescription: applyFamiliarization(e.prescription, getExercise(e.exerciseId)) })) }
}
const countSets = (d: RoutineDay): number => d.exercises.reduce((a, e) => a + e.prescription.sets, 0)
