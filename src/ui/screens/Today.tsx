import { countText } from '../../domain/util'
import { useAllSessions } from '../sessionsStore'
import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarDays, CalendarPlus, CalendarRange, Check, ChevronDown, ChevronRight, Clock, Dumbbell, Ellipsis, HardDriveDownload, HeartPulse, Info, Layers, ListChecks, MapPin, Minus, PersonStanding, Play, Plus, Repeat, Settings2, SkipForward, Sparkles, Wand2, Zap } from 'lucide-react'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { currentGym, listGyms, setCurrentGym } from '../../data/places'
import { buildSessionFromDay, familiarizationStatus, getMeta, getRoutineBundle, localDateTime, nextRoutineDay, openSession, plannedForWeek, resumeSession, setMeta, setPartialAction, startFreeSession, startSessionFromDay, startWith } from '../../data/repo'
import { getExercise } from '../../domain/catalog'
import { EQUIPMENT_LABEL } from '../../domain/catalog/exercises'
import { dayDuration, durationText } from '../../domain/engine/analysis'
import { applyFamiliarization, isTimePrescription } from '../../domain/engine/prescription'
import { sessionMinutes } from '../../domain/energy'
import { toughStreak } from '../../domain/streak'
import { usualPace, workSets } from '../../domain/pace'
import { personalTime, timeLine, timeWhy } from '../../domain/personal'
import { WEEK_EXTRAS_META, cleanExtras, extrasOf, pendingByPlan, weekItems, type WeekExtra } from '../../domain/weekPlan'
import { BASE_GYM } from '../../domain/places'
import { setsText } from '../../domain/records'
import { endClock, ownPace } from '../../domain/timeLeft'
import { priorityRegionsOf } from '../../domain/engine/forProfile'
import type { Gym, Prescription, Routine, RoutineDay, RoutineVersion, ScheduleOverride, Session } from '../../domain/types'
import { WEEKDAY_NAME, WEEKDAY_SHORT, addDays, daysBetween, formatDateLong, formatDateShort, minutesText, timeRangeLabel, toLocalDate, weekStart, weekdayMon0 } from '../../domain/util'
import { Brand, Discs, RowLink, Sec } from '../components/brasa'
import { DecimalInput } from '../components/inputs'
import { OfflineLine } from '../components/OfflineStatus'
import { Sheet, useToast } from '../components/overlay'
import { dayKind, hasCardio } from '../../domain/hybridWeek'
import { distanceText, isHard } from '../../domain/cardio'
import { Thumb } from '../components/Thumb'
import { useNow } from '../hooks'
import { later } from '../later'
import { usePersonal, useMetaValue } from '../personal'
import { usePrefs, type HomeModule } from '../prefs'
import { TodayExtras } from './TodayExtras'
import { spaceLeft } from '../../data/storage'
import { requestPersistence } from '../pwa'
import { go, href } from '../router'
import { useProgram } from '../useProgram'
import { ActiveHero, ActiveNext } from '../workout/ActiveHero'
import { TodayProgramCards } from './ProgramCards'
import { TodayTip } from './TodayTip'

const doseText = (p: Prescription, time: boolean): string => p.cardio?.distanceM ? distanceText(p.cardio.distanceM) : p.cardio ? timeRangeLabel(p.timeMinSec ?? 0, p.timeMaxSec ?? 0) : `${p.sets} × ${time ? timeRangeLabel(p.timeMinSec ?? 15, p.timeMaxSec ?? 30) : p.repMin === p.repMax ? p.repMin : `${p.repMin}–${p.repMax}`}`

// Lo que no hace falta para pintar Hoy se trae al usarlo o cuando la app está quieta.
const HomeModules = later(() => import('./HomeModules'), (m) => m.HomeModules)
const TodayReviews = later(() => import('./TodayReviews'), (m) => m.TodayReviews)
const SportSheet = later(() => import('../components/QuickSport'), (m) => m.SportSheet)
const RushSheet = later(() => import('../workout/RushSheet'), (m) => m.RushSheet)
const RepeatSheet = later(() => import('../workout/RepeatSheet'), (m) => m.RepeatSheet)

/** ¿Hay una propuesta más nueva para esta rutina? Mira el catálogo de plantillas, que es grande: se hace después de pintar. */
function useAdoptionPending(routine: Routine | undefined, version: RoutineVersion | undefined): boolean {
  const dismissed = useLiveQuery(async () => ((await db().meta.get('adoptionDismissed'))?.value as Record<string, number> | undefined) ?? {}, [])
  const { profile } = useApp()
  const [yes, setYes] = useState(false)
  useEffect(() => {
    if (!routine || !version || !dismissed) return setYes(false)
    if (routine.kind !== 'template' && routine.kind !== 'generated') return setYes(false)
    let on = true
    void import('./Adoption').then((m) => { if (on) setYes(m.pending(routine, version, dismissed, profile ? priorityRegionsOf(profile) : undefined)) }, () => undefined)
    return () => { on = false }
  }, [routine, version, dismissed, profile])
  return yes
}

const NO_SESSIONS: Session[] = []
const NO_EXTRAS: WeekExtra[] = []

export function TodayScreen() {
  const { currentRoutineId, activeSession } = useApp()
  const today = toLocalDate()
  const bundle = useLiveQuery(async () => (currentRoutineId ? await getRoutineBundle(currentRoutineId) : null), [currentRoutineId])
  const sessions = useAllSessions() ?? NO_SESSIONS
  const overrides = useLiveQuery(async () => (currentRoutineId ? await db().overrides.where('routineId').equals(currentRoutineId).toArray() : []), [currentRoutineId], [] as ScheduleOverride[])
  const backupInfo = useLiveQuery(async () => ({ last: await getMeta<number | null>('lastBackupAt', null), since: await getMeta<number>('sessionsSinceBackup', 0), snooze: await getMeta<number>('backupSnoozeUntil', 0) }), [])
  const [busy, setBusy] = useState(false)
  const [more, setMore] = useState(false)
  const [sport, setSport] = useState<'cardio' | 'mobility' | null>(null)
  const [all, setAll] = useState(false)
  const [rush, setRush] = useState<Session | null>(null)
  /** '' = eligiendo cuál; con id, la vista previa. */
  const [repeat, setRepeat] = useState<string | null>(null)
  const [gymPick, setGymPick] = useState(false)
  // Una hoja se monta la primera vez que se pide y ya se queda: así se cierra con su animación.
  const [used, setUsed] = useState({ sport: false, rush: false, repeat: false })
  if ((sport && !used.sport) || (rush && !used.rush) || (repeat !== null && !used.repeat)) setUsed({ sport: used.sport || !!sport, rush: used.rush || !!rush, repeat: used.repeat || repeat !== null })
  const gyms = useLiveQuery(() => listGyms(), [], [] as Gym[])
  const gymId = useLiveQuery(async () => (await currentGym()).id, [], BASE_GYM)
  const prefs = usePrefs()
  const personal = usePersonal()
  const allExtras = useMetaValue(WEEK_EXTRAS_META, cleanExtras, NO_EXTRAS)
  const [whyTime, setWhyTime] = useState(false)
  const [pickDay, setPickDay] = useState(false)
  const [past, setPast] = useState<{ date: string; hhmm: string; dur: number | null; what: string } | null>(null)
  const toast = useToast()
  const now = useNow(30000)

  const kept = sessions.some((x) => !x.isDemo && (x.status === 'completed' || x.status === 'partial'))
  const [lowSpace, setLowSpace] = useState(false)
  useEffect(() => {
    // El almacenamiento persistente se pide una vez y cuando ya hay algo que perder. No garantiza que nunca se borre.
    if (!kept) return
    void (async () => {
      setLowSpace(!!(await spaceLeft())?.low)
      if (await getMeta('persistRequested', false)) return
      await setMeta('persistRequested', true)
      await requestPersistence()
    })()
  }, [kept])

  // El reloj repinta esta pantalla: con años de historial, filtrar y ordenar cada vez se nota.
  const done = useMemo(() => sessions.filter((s) => s.status === 'completed' || s.status === 'partial'), [sessions])
  const wk = weekStart(today)
  // Con la semana cambiada a mano manda lo que la persona ha puesto; si no, el orden de siempre. Repetir un día a medias va antes.
  const weekList = useMemo(() => (bundle ? weekItems(bundle.version, wk, overrides, done, bundle.routine.id) : []), [bundle, wk, overrides, sessions])
  const byPlan = pendingByPlan(weekList, today)
  const rotation = useMemo(() => (bundle ? nextRoutineDay(bundle.version, done, bundle.routine.id, today) : null), [bundle, done, today])
  const repeating = useMemo(() => { const l = bundle && done.filter((s) => s.routineId === bundle.routine.id && s.dayId).sort((a, b) => b.startedAt - a.startedAt)[0]; return !!l && l.status === 'partial' && l.partialAction === 'repeat' }, [bundle, done])
  const next = (byPlan && !repeating ? bundle?.version.days.find((d) => d.id === byPlan) : null) ?? rotation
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
      const s = await startSessionFromDay(bundle.routine.id, dayId, today, undefined, sessions)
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
  const lastFinished = useMemo(() => done.reduce<Session | undefined>((m, s) => (!s.isDemo && (!m || s.startedAt > m.startedAt) ? s : m), undefined), [done])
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
  const nextKind0 = next ? dayKind(next) : null
  const fewer = next && light && nextKind0 !== 'cardio' ? `Hoy, ${countText(countSets(lightDay(next)), 'serie', 'series')} en lugar de ${countSets(next)}` : ''
  const softer = !!next && light && next.exercises.some((e) => isHard(e.prescription.cardio))
  const adaptation = nextKind0 === 'cardio' ? (softer ? 'Hoy, suave: los cambios de ritmo llegan cuando acabes de adaptarte.' : null) : !fewer
    ? bundle && !bundle.version.familiarization && inRamp && !inProgression ? 'Esta semana, una serie menos por ejercicio.' : null
    : extended ? `${fewer}, como pediste.`
      : `${fewer}, para ${famShown && bundle?.version.familiarization?.reason !== 'returning' ? 'aprender los movimientos' : 'volver poco a poco'}. ${left === 1 ? 'Te queda 1 día válido' : `Te quedan ${left} días válidos`}.`

  const nextSets = next ? countSets(light ? lightDay(next) : next) : 0
  // Con años de historial, repasarlo en cada repintado se nota al abrir: solo cuando cambia algo.
  const mineTime = useMemo(() => (bundle && next && !light ? personalTime(sessions, personal, bundle.routine.id, next, gymId) : null), [sessions, personal, bundle?.routine.id, next?.id, nextSets, gymId, light])
  const pace = useMemo(() => (bundle && next && personal.on ? usualPace(sessions.filter((s) => s.status === 'completed'), bundle.routine.id, next.id, nextSets) : null), [sessions, bundle?.routine.id, next?.id, nextSets, personal.on])

  const activePace = useMemo(() => (activeSession && !activeSession.backdated ? ownPace(done, activeSession, workSets(activeSession)) : null), [sessions, activeSession?.id, activeSession?.exercises.length])
  const own = rush && bundle && next ? ownPace(done, { id: '', routineId: bundle.routine.id, dayId: next.id }, nextSets) : null
  const ratio = own ? own.minutes / own.planned : 1

  const showBackup = backupInfo && now > backupInfo.snooze && sessions.some((s) => !s.isDemo && s.status !== 'active') && (backupInfo.since >= 4 || (backupInfo.last !== null && now - backupInfo.last > 14 * 86400000 && backupInfo.since > 0) || (backupInfo.last === null && backupInfo.since >= 2))

  // Una sola acción principal: seguir lo abierto, retomar lo que quedó a medias, empezar o, si hoy ya está hecho, ver el resumen.
  const doneToday = !activeSession && !openPartial ? done.filter((s) => s.date === today && s.status === 'completed' && !s.isDemo).sort((a, b) => b.startedAt - a.startedAt)[0] : undefined
  const weekDone = planned.length > 0 && planned.every((p) => p.date <= today && done.some((s) => s.date === p.date && s.status === 'completed'))
  const long = (name: string) => (name.length > 24 || name.split(/[ ·/]+/).some((w) => w.length > 11) ? ' long' : '')
  const nextList = next?.exercises ?? []
  const nextKind = next ? dayKind(next) : null
  const away = lastFinished ? daysBetween(lastFinished.date, today) : 0
  /** Primer día previsto de la semana que viene: con la de ahora ya hecha, lo de abajo es un adelanto y se dice. */
  const nextWeekDate = bundle && weekDone ? plannedForWeek(bundle.version, addDays(wk, 7), overrides)[0]?.date : undefined
  const kicker = isFirst ? 'Primer día de la rutina'
    : away > 21 ? 'De vuelta'
      : weekDone ? `Semana completa${nextWeekDate ? ` · toca el ${WEEKDAY_NAME[weekdayMon0(nextWeekDate)]}` : ''}`
        : todayPlanned ? 'Hoy toca'
          : nextPlannedDate ? `Hoy descansas · toca el ${WEEKDAY_NAME[weekdayMon0(nextPlannedDate)]}` : 'Siguiente'
  const minutes = mineTime?.mid ?? pace?.minutes ?? (next ? dayDuration(light ? lightDay(next) : next).rounded : 0)
  const has = (m: HomeModule) => prefs.home.includes(m)
  /** La que viene después de la que se propone ahora. */
  const after = (() => { if (!bundle || !next || bundle.version.days.length < 2) return null; const d = weekList.filter((i) => i.date && i.date >= today && !i.done && i.dayId !== next.id).sort((a, b) => (a.date as string).localeCompare(b.date as string))[0]; const days = bundle.version.days, day = d ? days.find((x) => x.id === d.dayId) : days[(days.indexOf(next) + 1) % days.length]; return day ? { day, date: d?.date ?? null } : null })()
  const free = async () => { if (busy) return; setBusy(true); try { const s = await startFreeSession(); go(`entreno/${s.id}`) } finally { setBusy(false) } }
  const startShort = async () => { if (!bundle || !next) return; setMore(false); setRush(await buildSessionFromDay(bundle.routine.id, next.id, today)) }
  return (
    <>
      <header className="topbar home">
        <span className="grow"><Brand /></span>
        <a className="icon-btn round" href={href('ajustes')} aria-label="Ajustes"><Settings2 /></a>
      </header>
      <main className="page">
        <div className="row between title-row"><h1>Hoy</h1><span className="muted">{formatDateLong(today)}</span></div>
        {has('week') && <section aria-label="Semana">
          <div className="week-strip">
            {WEEKDAY_SHORT.map((d, i) => {
              const date = addDays(wk, i)
              const doneHere = done.filter((s) => s.date === date)
              const isPlanned = planned.some((p) => p.date === date)
              const status = doneHere.some((s) => s.status === 'completed') ? 'done' : doneHere.length ? 'partial' : isPlanned ? (date < today ? 'missed' : 'planned') : 'none'
              const label = `${WEEKDAY_NAME[i]} ${Number(date.slice(8))}${date === today ? ', hoy' : ''}: ${status === 'done' ? 'entrenado' : status === 'partial' ? 'sesión parcial' : status === 'none' ? 'descanso' : 'planificado'}`
              const body = <><span className="l">{d}</span><span className="n num">{Number(date.slice(8))}</span><span className={`m ${status}`}>{status === 'done' ? <Check aria-hidden /> : status === 'partial' ? <Minus aria-hidden /> : null}</span></>
              return doneHere.length
                ? <a key={d} className={`d ${date === today ? 'today' : ''}`} aria-label={label} href={href(`progreso/sesion/${doneHere[doneHere.length - 1].id}`)}>{body}</a>
                : <div key={d} className={`d ${date === today ? 'today' : ''}`} aria-label={label} role="img">{body}</div>
            })}
          </div>
        </section>}
        <TodayProgramCards hasActive={!!activeSession} />
        {!activeSession && !program?.reviewDue && !program?.readaptation.offer && !program?.readaptation.ended && !readapt && (weekdayMon0(today) <= 2 || !!bundle?.version.days.some(hasCardio)) && <Suspense fallback={null}><TodayReviews /></Suspense>}
        {!activeSession && toughStreak(done) && bundle && (
          <section className="note info" aria-label="Sesiones muy duras">
            <Info aria-hidden />
            <span className="small">Tus últimos entrenamientos fueron muy duros o con molestias. Prueba con algo menos de peso o de series (<a href={href(`rutinas/${bundle.routine.id}/editar`)}>editar</a>). Si la molestia sigue, consulta a un profesional.</span>
          </section>
        )}
        {gyms.length > 1 && !activeSession && <button className="btn soft small gym-pick" onClick={() => setGymPick(true)}><MapPin size={16} aria-hidden /> {gyms.find((g) => g.id === gymId)?.name ?? gyms[0].name}<ChevronDown size={16} aria-hidden /></button>}

        {activeSession ? <ActiveHero s={activeSession} pace={prefs.timeLeft ? activePace : undefined} /> : openPartial ? (
          <section className={`brasa-hero on-dark${long(openPartial.title)}`} aria-label="Entrenamiento a medias">
            <Discs />
            <span className="kicker">A medias · {formatDateShort(openPartial.date)}</span>
            <div className="hero-title">{openPartial.title}</div>
            <div className="meta"><span><ListChecks aria-hidden /> Hiciste {setsText(openPartial)}. Están guardadas.</span></div>
            <button className="btn go big block" disabled={busy} onClick={async () => { try { const s = await resumeSession(openPartial.id); go(`entreno/${s.id}`) } catch (e) { toast((e as Error).message) } }}><Play size={20} aria-hidden /> Seguir donde lo dejé</button>
            <div className="row">
              <button className="btn soft small grow" onClick={() => void setPartialAction(openPartial.id, 'next')}><SkipForward size={16} aria-hidden /> Pasar a la siguiente</button>
              <button className="btn soft small grow" onClick={() => void setPartialAction(openPartial.id, 'repeat')}><Repeat size={16} aria-hidden /> Repetirla otro día</button>
            </div>
          </section>
        ) : doneToday ? (
          <section className={`brasa-hero on-dark${long(doneToday.title)}`} aria-label="Entrenamiento de hoy hecho">
            <Discs />
            <span className="kicker">{weekDone ? 'Semana completa' : 'Hecho hoy'}</span>
            <div className="hero-title">{doneToday.title}</div>
            <div className="meta"><span><Clock aria-hidden /> {minutesText(Math.max(1, sessionMinutes(doneToday)))}</span><span><ListChecks aria-hidden /> {setsText(doneToday)}</span></div>
            <a className="btn go big block" href={href(`progreso/sesion/${doneToday.id}`)}>Ver el resumen</a>
          </section>
        ) : bundle && next ? (
          <section className={`brasa-hero on-dark${long(next.name)}`} aria-label="Entrenamiento de hoy">
            <Discs />
            <span className="kicker">{kicker}</span>
            <div className="hero-title">{next.name}</div>
            <div className="meta">
              {nextKind === 'cardio' ? <span><HeartPulse aria-hidden /> Cardio</span> : <span><Dumbbell aria-hidden /> {nextList.length} {nextList.length === 1 ? 'ejercicio' : 'ejercicios'}</span>}
              {nextKind === 'mixed' && <span><HeartPulse aria-hidden /> Con cardio</span>}
              <span><Clock aria-hidden /> {mineTime ? <button className="why-time" onClick={() => setWhyTime(true)}>{timeLine(mineTime)}</button> : pace ? `sueles tardar ${pace.minutes} min` : durationText(light ? lightDay(next) : next)}</span>
            </div>
            {adaptation && <span className="small" data-testid="adaptation-line">{adaptation}</span>}
            {weekDone && !isFirst && <span className="small" data-testid="ahead-line">Ya has hecho {planned.length === 1 ? 'el día' : `los ${planned.length} días`} de esta semana. Si entrenas hoy, adelantas el siguiente.</span>}
            <button className="btn go big block" disabled={busy || nextList.length === 0} onClick={() => void start(next.id)}><Play size={20} aria-hidden /> Empezar</button>
            {nextList.length === 0 ? <span className="small muted">Este día no tiene ejercicios. Edita la rutina para añadirlos.</span>
              : prefs.timeLeft && <span className="small muted">Si empiezas ahora, acabas sobre las {endClock(now + minutes * 60000)}.</span>}
            <OfflineLine exerciseIds={[...new Set(bundle.version.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))]} />
          </section>
        ) : (
          <section className="brasa-hero on-dark" aria-label="Elegir rutina">
            <Discs />
            <span className="kicker">Sin rutina</span>
            <div className="hero-title">Elige cómo empezar</div>
            <a className="btn go big block" href={href('rutinas/generar')}><Wand2 size={20} aria-hidden /> Proponme una rutina</a>
            <div className="row">
              <a className="btn soft grow" href={href('rutinas/plantillas')}>Plantillas</a>
              <button className="btn soft grow" disabled={busy} onClick={() => void free()}>Sesión libre</button>
            </div>
          </section>
        )}

        {bundle && next && !activeSession && (
          <>
            {(openPartial || doneToday) && (
              <div className="card tight row">
                <span className="grow stack-sm" style={{ gap: 2 }}><span className="small muted">{openPartial ? 'O empieza el siguiente' : nextPlannedDate ?? nextWeekDate ? `Siguiente, el ${WEEKDAY_NAME[weekdayMon0((nextPlannedDate ?? nextWeekDate) as string)]}` : 'Siguiente'}</span><strong>{next.name}</strong>{adaptation && <span className="small muted" data-testid="adaptation-line">{adaptation}</span>}</span>
                <button className="btn soft small" disabled={busy || nextList.length === 0} onClick={() => void start(next.id)}>Empezar</button>
              </div>
            )}
            <div className="row">
              <button className="btn soft grow" onClick={() => setPickDay(true)}><CalendarDays size={18} aria-hidden /> Cambiar día</button>
              <button className="btn soft grow" disabled={busy} onClick={() => void free()}><Plus size={18} aria-hidden /> Sesión libre</button>
            </div>
            {/* Con algo a medias o ya hecho, la tarjeta grande es otra: el estado sin conexión sigue a la vista. */}
            {(openPartial || doneToday) && <OfflineLine exerciseIds={[...new Set(bundle.version.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))]} />}
            {adoptPending && (
              <a className="card tight row plain-link" href={href(`rutinas/${bundle.routine.id}`)}>
                <Sparkles className="accent-ic" size={20} aria-hidden /><span className="grow"><strong>Hay una propuesta más nueva</strong><br /><span className="small muted">Para {bundle.routine.name}</span></span><ChevronRight size={18} className="faint" aria-hidden />
              </a>
            )}
            {has('exercises') && nextList.length > 0 && (
              <section aria-label="Ejercicios">
                <Sec title="Ejercicios" link={nextList.length > 2 ? (all ? 'Ver menos' : `Ver los ${nextList.length}`) : undefined} onLink={nextList.length > 2 ? () => setAll(!all) : undefined} />
                <div className="list">
                  {(all ? nextList : nextList.slice(0, 2)).map((e) => {
                    const ex = getExercise(e.exerciseId)
                    const rx = light ? applyFamiliarization(e.prescription, ex) : e.prescription
                    return (
                      <a key={e.uid} className="list-item" href={href(`ejercicios/${e.exerciseId}`)}>
                        <Thumb exerciseId={e.exerciseId} />
                        <span className="grow stack-sm" style={{ gap: 2 }}><strong>{ex?.name ?? e.exerciseId}</strong><span className="small muted">{ex?.equipment.length ? EQUIPMENT_LABEL[ex.equipment[0]] : 'Sin material'}{!light && e.technique ? ` · con bloque ${e.technique.method === 'drop' ? 'descendente' : 'rest-pause'}` : ''}</span></span>
                        <span className="small num dose">{doseText(rx, isTimePrescription(rx, ex))}</span>
                        <ChevronRight size={18} className="faint" aria-hidden />
                      </a>
                    )
                  })}
                </div>
              </section>
            )}
          </>
        )}
        {activeSession && <ActiveNext s={activeSession} />}
        {!activeSession && <TodayExtras list={extrasOf(allExtras, currentRoutineId, today, today)} sessions={sessions} busy={busy} onStart={(x) => { setBusy(true); void startWith(x.title, x.items).then((s) => go(`entreno/${s.id}`), (e: Error) => toast(`No se pudo empezar: ${e.message}`)).finally(() => setBusy(false)) }} />}
        {!activeSession && prefs.home.some((m) => m !== 'week' && m !== 'exercises') && <Suspense fallback={null}><HomeModules list={prefs.home} sessions={sessions} after={after} /></Suspense>}

        {/* El consejo cede el sitio a cualquier aviso: seguridad, algo a medias, una pregunta del programa o una copia pendiente. */}
        {prefs.tips && !activeSession && !openPartial && !toughStreak(done) && !showBackup && !program?.reviewDue && !program?.readaptation.offer && !program?.readaptation.ended && !programState.readaptation?.on?.startsWith(today) && away <= 21 && (
          <TodayTip sessions={sessions} day={doneToday ? null : next} routineId={bundle?.routine.id ?? null} pace={pace} today={today} />
        )}
        {!activeSession && (
          <div className="row between wrap">
          {bundle && <a className="btn ghost small cut-btn" href={href(`rutinas/${bundle.routine.id}`)}><Layers size={18} aria-hidden /> <span className="cut">{bundle.routine.name}</span></a>}
          <button className="btn ghost small more-ways" onClick={() => setMore(true)}><Ellipsis size={18} aria-hidden /> Más formas de entrenar</button>
          </div>
        )}

        {lowSpace && (
          <section className="note warn" role="alert" aria-label="Poco espacio">
            <HardDriveDownload aria-hidden />
            <span className="small grow">Queda poco sitio en el móvil para guardar tus entrenamientos. Haz una copia y libera espacio.</span>
            <a className="btn soft small" href={href('ajustes/copias')}>Hacerla</a>
          </section>
        )}
        {showBackup && !lowSpace && (
          <section className="card tight row" aria-label="Recordatorio de copia">
            <HardDriveDownload className="faint" aria-hidden />
            <span className="grow small">{backupInfo?.last ? <>Última copia: {formatDateShort(toLocalDate(new Date(backupInfo.last)))}. Desde entonces, {backupInfo.since} {backupInfo.since === 1 ? 'entrenamiento' : 'entrenamientos'}.</> : <>Llevas {backupInfo?.since} entrenamientos sin copia.</>}</span>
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
      <Sheet open={more} onClose={() => setMore(false)} title="Más formas de entrenar">
        <div className="list">
          {bundle && next && nextList.length > 0 && <RowLink icon={<Zap />} title="Tengo prisa" desc="Una versión corta de lo que toca, solo hoy" onClick={() => void startShort()} />}
          {done.some((s) => !s.isDemo) && <RowLink icon={<Repeat />} title="Repetir una sesión" desc="La misma estructura, con las series por hacer" onClick={() => { setMore(false); setRepeat('') }} />}
          <RowLink icon={<HeartPulse />} title="Solo cardio" desc="Correr, bici, remo, caminar…" onClick={() => { setMore(false); setSport('cardio') }} />
          <RowLink icon={<PersonStanding />} title="Movilidad" desc="5, 10 o 15 minutos" onClick={() => { setMore(false); setSport('mobility') }} />
          <RowLink icon={<CalendarPlus />} title="Registrar una sesión pasada" onClick={() => { setMore(false); setPast({ date: addDays(today, -1), hhmm: '18:00', dur: 60, what: next?.id ?? 'free' }) }} />
        </div>
      </Sheet>
      <Suspense fallback={null}>
      {used.sport && <SportSheet what={sport} onClose={() => setSport(null)} action="Empezar" busy={busy} onPick={async (p) => { if (busy) return; setBusy(true); try { const s = await startWith(p.title, p.items); setSport(null); go(`entreno/${s.id}`) } catch (e) { toast(`No se pudo empezar: ${(e as Error).message}`) } finally { setBusy(false) } }} />}
      {used.rush && <RushSheet s={rush} factor={ratio} onClose={() => setRush(null)} title="Versión corta de hoy" onAccept={(s) => { setRush(null); void openSession({ ...s, startedAt: Date.now(), updatedAt: Date.now() }).then((x) => go(`entreno/${x.id}`)) }} />}
      {used.repeat && <RepeatSheet id={repeat} sessions={done} onClose={() => setRepeat(null)} onPick={setRepeat} />}
      </Suspense>
      <Sheet open={gymPick} onClose={() => setGymPick(false)} title="Dónde entrenas">
        <div className="list">{gyms.map((g) => <button key={g.id} className="list-item" aria-pressed={g.id === gymId} onClick={() => { void setCurrentGym(g.id); setGymPick(false) }}><span className="grow"><strong>{g.name}</strong></span>{g.id === gymId && <Check className="accent-ic" aria-hidden />}</button>)}</div>
      </Sheet>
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
      <Sheet open={whyTime && !!mineTime} onClose={() => setWhyTime(false)} title={mineTime ? timeLine(mineTime) : ''}>
        {mineTime && <div className="stack"><ul className="small" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>{timeWhy(mineTime).map((t) => <li key={t}>{t}</li>)}</ul><p className="small muted">Es lo tuyo hasta ahora, no una meta. Se puede apagar o empezar de cero en <a href={href('ajustes/adaptacion')}>Ajustes</a>.</p></div>}
      </Sheet>
      <Sheet open={pickDay} onClose={() => setPickDay(false)} title="Elegir día de la rutina">
        <div className="list">
          <RowLink icon={<CalendarRange />} title="Organizar la semana" desc="Mover, cambiar o descansar, solo esta semana" href={href('rutinas/semana')} />
          {bundle?.version.days.map((d) => (
            <button key={d.id} className="list-item" onClick={() => { setPickDay(false); void start(d.id) }}>
              <span className="grow"><strong>{d.name}</strong><br /><span className="small muted">{countText(d.exercises.length, 'ejercicio', 'ejercicios')} · {durationText(d)}</span></span>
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
