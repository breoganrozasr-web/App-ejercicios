import { useLiveQuery } from 'dexie-react-hooks'
import {
  ArrowDown, ArrowUp, Check, ChevronDown, Circle, CircleHelp, Copy, CornerDownRight, Disc3, Ellipsis, HeartPulse, Link2, Pause, Pin, Play, Plus, Repeat, SlidersHorizontal, StickyNote, Target, Trash2, TriangleAlert, Undo2, Users, Hourglass, ArrowRight, Sparkles,
} from 'lucide-react'
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { justRead, backToVersion, closeOpenBlocks, deleteSession, finishSession, getRoutineBundle, makeSessionExercise, newSet, plannedSlot, replaceInSession, restoreSession, saveSession, sessionWorkSummary, swapAlways } from '../../data/repo'
import { afterPain, dropOnePending, painSince, pendingAgain, togglePain, undoEdit, unmarkSet } from '../../domain/sessionEdits'
import { getExercise, hasEquipment, isCardio, isPower } from '../../domain/catalog'
import { LOAD_LABEL } from '../../domain/catalog/exercises'
import { prescriptionFor } from '../../domain/engine/generator'
import { HowTo, WhatItWorks } from '../components/ExerciseGuide'
import { doLater } from '../../domain/sessions'
import { GROUP_LABEL, groupPrescription } from '../../domain/setGroups'
import { isTimePrescription, shortDose } from '../../domain/engine/prescription'
import { blockAdvice, easeText, historyFor, historyForGroup, referenceOf, sameScheme, suggestNext, type BlockAdvice, type HistoryItem, type Suggestion } from '../../domain/engine/progression'
import { lastSessions } from '../../domain/lastSessions'
import { nextUp } from '../../domain/nextSet'
import { bumpWeight, stepNote, weightStep } from '../../domain/weightStep'
import { progressionAllowed } from '../../domain/engine/scope'
import { DEFAULT_PLATES, describePlates, platesFor, warmupPlan } from '../../domain/plates'
import { KG_MAX, adoptLoad, completeSet, editSet, leaveLoad, loadField, looksWrong, missingField, needsWeight, warmupPlaceholder, withoutBlanks, workPlaceholder, type MissingField } from '../../domain/setEntry'
import { DEFAULT_INCREMENTS } from '../../domain/profile'
import { QUICK, READINESS_SCALES, quickReadiness, readinessLevel, readinessReasons } from '../../domain/readiness'
import { priorSets, setRecord, setsText } from '../../domain/records'
import { supersetPartner } from '../../domain/sessions'
import {
  HELP_TEXT, MAX_SEGMENTS, METHOD_LABEL, NEXT_NAME, RP_PAUSE_SEC, addExtraSegment, blockModified, blockText, blocksOf, canRegister, canUseMethod, contextKey, conventionalWork, dropSuggestion, endBlock, extendSet,
  isBlock, nextSide, pairKind, pendingConventional, registerSegment, reorganizePending, revertBlock, segmentLoad, setDraft, sideMark, startNextSegment, supersetStep, undoSegment,
} from '../../domain/techniques'
import type { ExerciseSetting, Increments, LoadType, Prescription, SetGroup, Readiness, Session, SessionExercise, SetEntry, SetMethod } from '../../domain/types'
import { formatDateShort, formatNumber, minutesText, newId, timeLabel, timeRangeLabel } from '../../domain/util'
import { DemoPlayer } from '../components/DemoPlayer'
import { DecimalInput, Toggle } from '../components/inputs'
import { Sheet, useConfirm, useToast } from '../components/overlay'
import { ExercisePicker } from '../components/ExerciseSearch'
import { Thumb, WhyDay } from '../components/RoutineParts'
import { withTodaySwaps } from '../../domain/explain'
import { loadOption, suggestionLine, type LoadOption } from '../../domain/suggestionLine'
import { TERMS } from '../../domain/content/learn'
import { go } from '../router'
import { getKeepAwake, unlockAudio } from '../sound'
import { useWakeLock } from '../wakelock'
import { fitId, listGyms, placeExercise, platesAt } from '../../data/places'
import { alternativesFor } from '../../domain/engine/substitution'
import { busyGear, forYou } from '../../domain/forYou'
import { toggleSessionPause } from '../../domain/effort'
import { BASE_GYM, changeMaterial, contextAt, fitText, moveSession, profileAt, stepFor, type MoveLine } from '../../domain/places'
import { materialState } from '../../domain/material'
import { restoreTrimmed } from '../../domain/rush'
import { ownPace } from '../../domain/timeLeft'
import { workSets } from '../../domain/pace'
import type { Gym, Machine } from '../../domain/types'
import { shareSession } from '../../domain/share'
import { useForYou } from '../personal'
import { usePrefs } from '../prefs'
import { syncGoals } from '../../data/goals'
import { goalTitle } from '../../domain/goals'
import { AdjustSheet, type AdjustTarget } from '../workout/AdjustSheet'
import { BusySheet } from '../workout/BusySheet'
import { HeadTitle, TimeLeftLine } from '../workout/Clock'
import { EffortPanel } from '../workout/Effort'
import { CardioSheet, EffortScale, IntervalPanel, PowerSheet, SportBar } from '../workout/Sport'
import { cardioDone, cardioPrescription, cardioText, isHard, powerText } from '../../domain/cardio'
import { GymMoveSheet, MaterialSheet } from '../workout/GymSheets'
import { MachineSheet } from '../workout/MachineSheet'
import { RestZone, type NextStep } from '../workout/Rest'
import { RushSheet } from '../workout/RushSheet'
import { SessionSheet, exerciseDone } from '../workout/SessionSheet'
import type { Upd } from '../workout/shared'
import { ReviewSheet, type FinishFix } from '../workout/ReviewSheet'
import { keepGoing, staleReview } from '../../domain/stale'

/** Explicaciones que se abren encima de la serie y se cierran sin perder el sitio. */
type Help = 'drop' | 'rest_pause' | 'superset' | 'rir'
const HELP_TITLE: Record<Help, string> = { drop: 'Serie descendente', rest_pause: 'Rest-pause', superset: 'Superserie', rir: 'RIR y 1RM' }
const HELP_ARTICLE: Record<Help, string> = { drop: 'descendentes', rest_pause: 'rest-pause', superset: 'superseries', rir: 'rir' }

export function WorkoutScreen({ sessionId }: { sessionId?: string }) {
  const loaded = useLiveQuery(async () => (sessionId ? ((await db().sessions.get(sessionId)) ?? undefined) : undefined), [sessionId], null as Session | undefined | null)
  // El historial y los saltos de cada ejercicio se leen antes de pintar: si no, durante un instante saldría «Primera vez» y
  // las casillas vacías, y después cambiarían bajo el dedo.
  const [early] = useState(justRead)
  const finished = useLiveQuery(() => db().sessions.where('status').anyOf('completed', 'partial').toArray(), []) ?? early
  const settings = useLiveQuery(() => db().exerciseSettings.toArray(), [])
  const gyms = useLiveQuery(() => listGyms(true), [])
  const machines = useLiveQuery(() => db().machines.toArray(), [])
  if (loaded === null || !finished || !settings || !gyms || !machines) return <div className="page" aria-busy="true" />
  if (!loaded) {
    return (
      <main className="page">
        <p>No se encontró la sesión.</p>
        <button className="btn" onClick={() => go('hoy', true)}>Ir a Hoy</button>
      </main>
    )
  }
  if (loaded.status !== 'active') {
    go(`progreso/sesion/${loaded.id}`, true)
    return null
  }
  return <ActiveWorkout key={loaded.id} initial={loaded} finished={finished} settings={settings} gyms={gyms} machines={machines} />
}

function ActiveWorkout({ initial, finished, settings, gyms, machines }: { initial: Session; finished: Session[]; settings: ExerciseSetting[]; gyms: Gym[]; machines: Machine[] }) {
  const { profile } = useApp()
  const [s, setS] = useState<Session>(initial)
  /** Lo último de verdad: solo lo cambia `put`. Si se igualara al pintar, un repintado a destiempo podría pisar lo recién escrito. */
  const sRef = useRef(s)
  const toast = useToast()
  const confirm = useConfirm()
  const [demoFor, setDemoFor] = useState<string | null>(null)
  const [picker, setPicker] = useState<{ replaceUid?: string } | null>(null)
  const [rirFor, setRirFor] = useState<{ exUid: string; setId: string; block?: boolean } | null>(null)
  const [help, setHelp] = useState<Help | null>(null)
  const [blockMenu, setBlockMenu] = useState<{ exUid: string; setId: string } | null>(null)
  const [reorg, setReorg] = useState<string | null>(null)
  const [setMenu, setSetMenu] = useState<{ exUid: string; setId: string } | null>(null)
  const [exMenu, setExMenu] = useState<string | null>(null)
  const [noteFor, setNoteFor] = useState<string | null>(null)
  const [whyFor, setWhyFor] = useState<string | null>(null)
  /** La versión de la rutina con la que se empezó (no la actual, si ha cambiado). */
  const plan = useLiveQuery(async () => (s.routineVersionId ? await db().routineVersions.get(s.routineVersionId) : undefined), [s.routineVersionId])
  const planDay = plan?.days.find((d) => d.id === s.dayId)
  const mine = useForYou(finished)
  const [ctxFor, setCtxFor] = useState<string | null>(null)
  const [busyFor, setBusyFor] = useState<string | null>(null)
  const [overview, setOverview] = useState(false)
  const [rush, setRush] = useState(false)
  const [gymSheet, setGymSheet] = useState(false)
  const [gear, setGear] = useState(false)
  const [adjust, setAdjust] = useState<AdjustTarget & { exUid: string } | null>(null)
  /** Ejercicio al que ya se ha ido con «Ir a…»: la franja no lo vuelve a ofrecer. */
  const [gone, setGone] = useState<string | null>(null)
  const prefs = usePrefs()
  const [sportFor, setSportFor] = useState<{ exUid: string; setId: string } | null>(null)
  const [effortFor, setEffortFor] = useState<{ exUid: string; setId: string } | null>(null)
  const [view, setView] = useState<'list' | 'focus'>(() => { try { return localStorage.getItem('forja-workout-view') === 'focus' ? 'focus' : 'list' } catch { return 'list' } })
  /** «?ej=…»: el ejercicio que se ha tocado fuera. Manda sobre el ajuste automático a la serie que toca, una sola vez. */
  const [askedUid] = useState<string | null>(() => { const id = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('ej'); return id && initial.exercises.some((e) => e.uid === id) ? id : null })
  const asked = useRef(askedUid)
  const [focusUid, setFocusUid] = useState<string | null>(askedUid)
  const setViewPref = (v: 'list' | 'focus') => { setView(v); try { localStorage.setItem('forja-workout-view', v) } catch { /* nada */ } }
  const [platesFor_, setPlatesFor] = useState<{ exUid: string; kg: number | null } | null>(null)
  const [busy, setBusy] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  /** Línea de estado fija sobre el descanso: último registro con «Deshacer». Una sola, nunca flotando sobre la cabecera. */
  const [status, setStatus] = useState<{ id: number; text: string; exUid: string; setId: string; saved: boolean } | null>(null)
  const lock = useRef(0)
  const gym = gyms.find((g) => g.id === (s.gymId ?? BASE_GYM)) ?? gyms[0]
  const here = useMemo(() => (profile ? profileAt(profile, gym) : undefined), [profile, gym])
  const plates = useLiveQuery(() => platesAt(gym), [gym.id], DEFAULT_PLATES)
  const place = (e: SessionExercise): SessionExercise => placeExercise(e, gym, machines, finished)
  const machineOf = (e: SessionExercise) => machines.find((m) => m.id === e.machineId)
  /** Asiento, respaldo… de su máquina o, si no la hay, de ese ejercicio en este lugar. */
  const fitOf = (e: SessionExercise) => machineOf(e) ?? machines.find((m) => m.id === fitId(e.gymId ?? BASE_GYM, e.exerciseId))
  const backdated = !!s.backdated
  // ¿Se quedó abierta? Se mira cada medio minuto y al volver a la app; preguntar no cambia nada.
  const [stale, setStale] = useState(() => staleReview(initial, Date.now()))
  const isStale = !!stale
  useEffect(() => {
    if (backdated) return
    const look = () => setStale((p) => { const r = staleReview(sRef.current, Date.now()); return !r && !p ? p : r })
    const t = window.setInterval(look, 30_000)
    document.addEventListener('visibilitychange', look)
    window.addEventListener('focus', look)
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', look); window.removeEventListener('focus', look) }
  }, [backdated])
  /** Minutos sin actividad que se acaban de contar como pausa: se dice y se puede cambiar. */
  const [asPause, setAsPause] = useState(0)
  const [review, setReview] = useState(false)
  const wasStale = useRef(isStale)
  useEffect(() => { if (isStale) setReview(true) }, [isStale])
  useWakeLock(getKeepAwake() && !backdated && !s.pausedAt)

  /** Toda modificación pasa por aquí: estado local + guardado inmediato en IndexedDB (serializado). */
  const put = useCallback((next: Session) => {
    sRef.current = next
    setS(next)
    void saveSession(next).then(() => { setSaveFailed(false); setStatus((st) => (st && !st.saved ? { ...st, saved: true } : st)) }, () => { setSaveFailed(true); toast('No se pudo guardar en el móvil. Lo escrito sigue en pantalla: no cierres la app y libera espacio.') })
  }, [toast])
  // Si el móvil no dejó guardar, se reintenta solo, sin esperar a otro cambio.
  useEffect(() => {
    if (!saveFailed) return
    const t = window.setInterval(() => void saveSession(sRef.current).then(() => setSaveFailed(false), () => undefined), 4000)
    return () => window.clearInterval(t)
  }, [saveFailed])
  /** Mientras se ve un aviso con su «Deshacer», el de la última serie se aparta: dos botones iguales confunden. */
  const [quiet, setQuiet] = useState(false)
  const quietT = useRef(0)
  const hush = useCallback(() => { setStatus(null); setQuiet(true); window.clearTimeout(quietT.current); quietT.current = window.setTimeout(() => setQuiet(false), 8200) }, [])
  const update = useCallback<Upd>((f, undoLabel) => {
    const prev = sRef.current
    // Si se sigue entrenando tras un hueco largo, ese hueco pasa a pausa: si no, la sesión duraría horas de más.
    const was = staleReview(prev, Date.now())
    const from = was ? keepGoing(prev, Date.now()) : prev
    if (was) { setStale(null); setReview(false); setAsPause(from.pausedTotalMs - prev.pausedTotalMs) }
    const next = shareSession(prev, { ...f(structuredClone(from)), touchedAt: Date.now() })
    put(next)
    if (undoLabel) {
      hush()
      toast(undoLabel, {
        label: 'Deshacer',
        // Solo se deshace este cambio: lo anotado después se queda.
        run: () => {
          const undone = undoEdit(prev, next, sRef.current)
          if (undone) put(undone)
          else toast('Ya has anotado algo después. Cámbialo a mano.')
        },
      })
    }
  }, [toast, put, hush])

  // Cualquier toque durante el entrenamiento deja el audio listo (iOS solo lo permite tras un gesto), p. ej. tras recargar a mitad de un descanso.
  useEffect(() => {
    if (backdated) return
    const onTouch = () => unlockAudio()
    window.addEventListener('pointerdown', onTouch, { passive: true })
    return () => window.removeEventListener('pointerdown', onTouch)
  }, [backdated])

  // Guardado de seguridad al ocultar/cerrar la app.
  useEffect(() => {
    const flush = () => void saveSession(sRef.current)
    document.addEventListener('visibilitychange', flush)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', flush)
      window.removeEventListener('pagehide', flush)
    }
  }, [])

  const increments = here?.increments ?? DEFAULT_INCREMENTS
  const steady = useSteady()
  const steadyBlock = (x: ReactElement<BlockProps>) => <SteadyBlock key={x.key} {...steady(x.props)} />
  const allowProg = profile ? progressionAllowed(profile) : true
  /** Las sugerencias miran el día de ESTA sesión: no cambian si se pasa la medianoche, y un entreno pasado solo ve lo anterior. */
  const today = s.date
  const histories = useMemo(() => new Map<string, HistoryItem[]>(), [finished, today, s.id])
  const historyOf = (exerciseId: string) => { let h = histories.get(exerciseId); if (!h) histories.set(exerciseId, h = historyFor(exerciseId, finished, today, s.id)); return h }
  const pace = useMemo(() => ownPace(finished, s, workSets(s)), [finished, s.id, s.exercises.length])
  /** La serie que toca: se señala en su fila, sin mover la pantalla. */
  const up = backdated ? null : nextUp(s.exercises)
  const currentUid = up?.uid ?? s.exercises.find((e) => e.sets.some((x) => x.kind === 'work' && !x.completed))?.uid
  const focusIdx = Math.max(0, s.exercises.findIndex((e) => e.uid === (focusUid ?? currentUid ?? s.exercises[0]?.uid)))

  // El cronómetro sale abajo. Si tapa la serie recién marcada o la siguiente de ese ejercicio, la página sube despacio lo
  // justo para verlas; si no las tapa, no se mueve nada, y tampoco si se está mirando otra parte.
  const restSeen = useRef(s.rest?.startedAt)
  const restAt = s.rest?.startedAt
  useEffect(() => {
    if (!restAt || restSeen.current === restAt) return
    restSeen.current = restAt
    const row = document.querySelector(`[data-set="${CSS.escape(sRef.current.rest?.setId ?? '')}"]`)
    const bar = document.querySelector('.wk-zone')?.getBoundingClientRect()
    if (!row || !bar || row.getBoundingClientRect().top > window.innerHeight || row.getBoundingClientRect().bottom < 0) return
    const low = (row.closest('.wk-ex')?.querySelector('.set-line.next') ?? row).getBoundingClientRect().bottom
    const up = Math.max(low, row.getBoundingClientRect().bottom) + 8 - bar.top
    if (up <= 0 || up > 260) return
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    window.scrollBy({ top: up, behavior: calm ? 'auto' : 'smooth' })
  }, [restAt])

  // Al volver a la sesión (Continuar o recargar) se deja a la vista la serie que toca, una sola vez y moviendo lo mínimo.
  // Se cancela si la persona toca, escribe o desplaza antes. No abre el teclado ni da foco.
  useEffect(() => {
    if (backdated || view !== 'list') return
    if (asked.current) { const to = asked.current; asked.current = null; window.setTimeout(() => jumpTo(to, true), 60); return }
    if (wasStale.current) return
    const target = nextUp(sRef.current.exercises)
    if (!target) return
    let stop = false
    let tries = 0
    /** Dónde la dejamos nosotros. Si está en otro sitio, alguien ha deslizado (también sin tocar: la barra de estado, VoiceOver): se respeta. */
    let mine: number | null = null
    const cancel = () => { stop = true }
    const opts = { passive: true, once: true } as const
    window.addEventListener('pointerdown', cancel, opts)
    window.addEventListener('wheel', cancel, opts)
    window.addEventListener('keydown', cancel, { once: true })
    const run = () => {
      if (stop || (mine !== null && Math.abs(window.scrollY - mine) > 4)) return
      const q = (id: string) => document.querySelector(`[data-set="${CSS.escape(id)}"]`)
      const row = q(target.setId)
      const ex = sRef.current.exercises.find((x) => x.uid === target.uid)
      const first = ex?.sets.find((x) => x.id === target.setId)
      // Si toca un calentamiento, se intenta ver también la primera serie de trabajo de ese ejercicio.
      const work = first && first.kind !== 'work' ? q(ex?.sets.find((x) => x.kind === 'work' && !x.completed)?.id ?? '') : null
      const head = (document.querySelector('.wk-head')?.getBoundingClientRect().bottom ?? 0) + 8
      const vv = window.visualViewport?.height ?? window.innerHeight
      const low = Math.min(vv, document.querySelector('.wk-zone')?.getBoundingClientRect().top ?? vv) - 12
      if (row) {
        const r = row.getBoundingClientRect()
        const bottom = Math.max(r.bottom, work?.getBoundingClientRect().bottom ?? 0)
        if (bottom > low) window.scrollBy({ top: Math.min(bottom - low + 8, Math.max(0, r.top - head)), behavior: 'auto' })
        else if (r.top < head) window.scrollBy({ top: r.top - head, behavior: 'auto' })
        else return // ya está a la vista: no se vuelve a tocar el desplazamiento
      }
      mine = window.scrollY
      if (++tries < 4) window.setTimeout(run, 250)
    }
    const t = window.setTimeout(run, 60)
    return () => { stop = true; window.clearTimeout(t); window.removeEventListener('pointerdown', cancel); window.removeEventListener('wheel', cancel); window.removeEventListener('keydown', cancel) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.id, view])

  useEffect(() => {
    if (!status) return
    const t = window.setTimeout(() => setStatus((st) => (st?.id === status.id ? null : st)), 8000)
    return () => window.clearTimeout(t)
  }, [status?.id])
  // Si la serie ya no está hecha (se desmarcó por otra vía), la línea sobra.
  const statusLive = status && s.exercises.find((x) => x.uid === status.exUid)?.sets.some((x) => x.id === status.setId && x.completed) ? status : null
  const updEx = (uid: string, f: (e: SessionExercise) => SessionExercise, undo?: string) => update((x) => ({ ...x, exercises: x.exercises.map((e) => (e.uid === uid ? f(e) : e)) }), undo)
  const updSet = (exUid: string, setId: string, patch: Partial<SetEntry>) => updEx(exUid, (e) => ({ ...e, sets: e.sets.map((x) => (x.id === setId ? editSet(x, patch) : x)) }))

  const lastToggle = useRef(new Map<string, number>())
  /** Cuándo se pulsó el último ✓: al plegar el calentamiento, la fila que sube bajo el dedo no recibe un doble toque. */
  /** Si el peso parece una errata, se pregunta enseñando la cifra. Nunca se corrige solo. */
  const kgIsRight = async (e: SessionExercise, setId: string, kg: number): Promise<boolean> => {
    const own = needsWeight(e.loadTypeSnapshot)
    const sets = priorSets(finished, e.exerciseId, sRef.current, e.equipmentContext ?? null).concat(sRef.current.exercises.filter((x) => x.exerciseId === e.exerciseId && (x.equipmentContext ?? '') === (e.equipmentContext ?? '')).flatMap((x) => x.sets).filter((x) => x.id !== setId && x.kind === 'work' && x.completed))
    const best = sets.reduce<number | null>((m, x) => { const v = own ? x.weightKg : null; return v !== null && (m === null || v > m) ? v : m }, null)
    if (!looksWrong(kg, best)) return true
    return !!(await confirm({ title: `¿${formatNumber(kg)} kg?`, body: best ? `Lo máximo que has anotado en este ejercicio son ${formatNumber(best)} kg.` : 'Es un peso muy alto. Comprueba que no sobra un número.', confirm: 'Sí, es correcto', cancel: 'Corregir' }))
  }

  const toggleDone = async (eStale: SessionExercise, setStale: SetEntry, placeholder: Partial<SetEntry>) => {
    if (!backdated) unlockAudio()
    // Idempotente: un doble toque sobre la misma serie no la marca y desmarca (ni duplica nada).
    const nowT = Date.now()
    if (nowT - (lastToggle.current.get(setStale.id) ?? 0) < 600) return
    lastToggle.current.set(setStale.id, nowT)
    // Valores FRESCOS (lo recién escrito puede no haberse pintado todavía): evita pisarlo con los propuestos.
    const e = sRef.current.exercises.find((x) => x.uid === eStale.uid) ?? eStale
    const set = e.sets.find((x) => x.id === setStale.id) ?? setStale
    if (set.completed) {
      update((x) => unmarkSet(x, e.uid, set.id))
      return
    }
    // 1.6: un toque por serie. Pulsar ✓ confirma lo que se ve en la fila, esté escrito o propuesto en gris (hasta 1.5
    // hacían falta dos toques). Si falta un dato que no se puede proponer, se pide con el cursor puesto. Otro toque desmarca.
    const fill: Partial<SetEntry> = {}
    for (const k of ['weightKg', 'reps', 'durationSec', 'assistKg', 'addedKg'] as const) {
      if (set[k] === null && placeholder[k] !== undefined && placeholder[k] !== null) fill[k] = placeholder[k] as number
    }
    const lt = e.loadTypeSnapshot
    const next: SetEntry = { ...set, ...fill }
    const missing = missingField(next, lt)
    if (missing) {
      if (Object.keys(fill).length) updSet(e.uid, set.id, fill)
      focusField(set.id, missing)
      toast(MISSING_TEXT[missing])
      return
    }
    const kg = needsWeight(lt) ? next.weightKg : next.addedKg ?? next.assistKg ?? null
    if (kg !== null && !(await kgIsRight(e, set.id, kg))) {
      focusField(set.id, needsWeight(lt) ? 'weightKg' : 'assistKg')
      return
    }
    const restSec = settings.find((x) => x.exerciseId === e.exerciseId)?.restSec ?? (set.kind === 'warmup' ? 60 : e.prescription?.restSec ?? 90)
    // Superserie: A1 → transición → A2 → descanso de la ronda (el mayor de los dos descansos prescritos).
    const list = sRef.current.exercises
    const step = set.kind === 'work' ? supersetStep(list, e.uid, set.id, (i) => restFor(list[i])) : null
    const nowT2 = Date.now()
    const nextRest: Session['rest'] = backdated ? null
      : step?.kind === 'transition' ? { startedAt: nowT2, durationSec: step.durationSec, setId: set.id, kind: 'transition', label: `Ahora: ${list[step.partner].nameSnapshot}` }
      : step?.kind === 'round' ? { startedAt: nowT2, durationSec: step.durationSec, setId: set.id, kind: 'round', label: 'Descanso de la ronda' }
      : restSec > 0 ? { startedAt: nowT2, durationSec: restSec, setId: set.id } : null
    if (nextRest && sRef.current.rest) { const { prev: _p, ...cur } = sRef.current.rest; void _p; nextRest.prev = cur }
    // Récord en directo: se compara con las sesiones anteriores (y con lo ya hecho hoy, para no repetir el aviso).
    const merged: SetEntry = { ...next, completed: true }
    const prior = priorSets(finished, e.exerciseId, sRef.current, e.equipmentContext ?? null)
    const today_ = sRef.current.exercises.filter((ee) => ee.exerciseId === e.exerciseId && (ee.equipmentContext ?? '') === (e.equipmentContext ?? '')).flatMap((ee) => ee.sets).filter((x) => x.id !== set.id && x.kind === 'work' && x.completed)
    const rec = prior.length && getExercise(e.exerciseId)?.pattern !== 'mobility' ? setRecord(merged, e.loadTypeSnapshot, [...prior, ...today_], formatNumber) : null
    const recTxt = rec ? `Récord: ${rec.value} (${rec.detail})` : ''
    update((x) => ({
      ...x,
      exercises: x.exercises.map((ee) => (ee.uid === e.uid ? { ...ee, sets: ee.sets.map((ss) => (ss.id === set.id ? completeSet(ss, fill, Date.now()) : ss)) } : ee)),
      rest: nextRest,
    }))
    setStatus({ id: nowT2, text: recTxt, exUid: e.uid, setId: set.id, saved: false })
    // Viendo uno a uno, la pantalla no salta sola al acabar un ejercicio: se ofrece «Ir a…».
    if (view === 'focus' && step?.kind !== 'transition' && step?.kind !== 'round') setFocusUid(e.uid)
  }

  /** Peso corporal con ayuda: lo elegido hoy o, si no se ha tocado, como la última vez (la ayuda no se convierte en nada). */
  const assisted = (e: SessionExercise): boolean => e.loadTypeSnapshot === 'bodyweight' && (e.bwMode ? e.bwMode === 'assist' : conventionalWork(historyOf(e.exerciseId)[0]?.ex.sets ?? []).some((x) => x.completed && (x.assistKg ?? 0) > 0))
  const stepOf = (e: SessionExercise) => stepFor(machineOf(e), settings.find((x) => x.exerciseId === e.exerciseId)?.incrementKg)
  /** Una sugerencia no cambia mientras no cambien ese ejercicio, el historial ni los ajustes: se guarda con él. */
  const tips = useMemo(() => new WeakMap<SessionExercise, { key: string; one: Suggestion | null; groups: GroupTip[] | undefined }>(), [finished, settings, increments, machines, here, profile, allowProg, today, s.familiarization])
  const tipsOf = (e: SessionExercise) => {
    const key = `${contextKey(e, s.exercises)}|${level === 'low'}|${painSince(s.exercises, e.exerciseId) !== null}`
    const hit = tips.get(e)
    if (hit?.key === key) return hit
    const made = { key, one: e.prescription ? suggestFor(e, e.prescription, historyOf(e.exerciseId)) : null, groups: groupTips(e) }
    tips.set(e, made)
    return made
  }
  const suggestFor = (e: SessionExercise, prescription: Prescription, history: HistoryItem[]): Suggestion => suggestNext({
    exerciseId: e.exerciseId, prescription, history, latest: historyOf(e.exerciseId)[0], increments, incrementOverride: stepOf(e), today, progressionAllowed: allowProg,
    familiarization: s.familiarization ?? null, available: variantAvailable, context: contextKey(e, s.exercises), easyDay: level === 'low',
    painToday: painSince(s.exercises, e.exerciseId) !== null,
  })
  /** Objetivos por serie: cada grupo, con su sugerencia y con las series de SU última vez. */
  const groupTips = (e: SessionExercise): GroupTip[] | undefined => {
    const p = e.prescription
    if (!p?.setGroups?.length) return undefined
    return p.setGroups.map((g) => {
      const rx = groupPrescription(p, g)
      const history = historyForGroup(historyOf(e.exerciseId), g)
      const ref = referenceOf(history, rx, isTimePrescription(rx, getExercise(e.exerciseId)), contextKey(e, s.exercises), today)
      return { g, sug: suggestFor(e, rx, history), last: ref ? conventionalWork(ref.ex.sets).filter((x) => x.completed) : [] }
    })
  }
  const restFor = (e: SessionExercise) => settings.find((x) => x.exerciseId === e.exerciseId)?.restSec ?? e.prescription?.restSec ?? 90

  // ───── Bloques especiales: cada acción se guarda en el momento; los dobles toques no duplican nada ─────
  // Un toque por bloque cada 0,7 s: tras registrar un tramo aparecen otros botones en el mismo sitio («Continuar bajada»,
  // «Deshacer último tramo»…) y un doble toque no debe activarlos.
  const blockLock = useRef(new Map<string, number>())
  const once = (setId: string) => {
    const t = Date.now()
    if (t - (blockLock.current.get(setId) ?? 0) < 700) return false
    blockLock.current.set(setId, t)
    return true
  }
  const freshSet = (exUid: string, setId: string) => sRef.current.exercises.find((x) => x.uid === exUid)?.sets.find((x) => x.id === setId)
  const withSet = (x: Session, exUid: string, setId: string, next: SetEntry): Session => ({ ...x, exercises: x.exercises.map((ee) => (ee.uid === exUid ? { ...ee, sets: ee.sets.map((st) => (st.id === setId ? next : st)) } : ee)) })
  const blockDraft = (e: SessionExercise, setId: string, patch: Parameters<typeof setDraft>[1]) => {
    const cur = freshSet(e.uid, setId)
    if (cur) update((x) => withSet(x, e.uid, setId, setDraft(cur, patch)))
  }
  const blockRegister = async (e: SessionExercise, setId: string, suggestedKg: number | null) => {
    let cur = freshSet(e.uid, setId)
    if (!cur?.block || !canRegister(cur) || !once(setId)) return
    const typed = cur.block.draft?.weightKg ?? null
    if (typed !== null && (!(await kgIsRight(e, setId, typed)) || !(cur = freshSet(e.uid, setId))?.block || !canRegister(cur))) return
    if (!backdated) unlockAudio()
    const d = cur.block.draft ?? { weightKg: null, reps: null, rir: null }
    if (d.reps === null) return
    const lt = e.loadTypeSnapshot
    const usedSuggested = d.weightKg === null && suggestedKg !== null && lt !== 'band'
    const load = d.weightKg ?? (lt === 'band' ? null : suggestedKg)
    // Sin peso propuesto (un bloque de hace tiempo, una molestia…) se pide, igual que en una serie normal.
    if (load === null && (needsWeight(lt) || lt === 'assisted')) return void toast(MISSING_TEXT[lt === 'assisted' ? 'assistKg' : 'weightKg'])
    const values = { weightKg: lt === 'assisted' || lt === 'bodyweight' || lt === 'band' ? null : load, reps: d.reps, rir: d.rir, ...(lt === 'assisted' ? { assistKg: load } : {}), ...(lt === 'bodyweight' ? { addedKg: load } : {}), suggestedKg }
    const now = Date.now()
    const after = registerSegment(cur, values, now)
    if (after === cur) return
    const shortPause = !after.block?.ended && cur.method === 'rest_pause'
    update((x) => ({
      ...withSet(x, e.uid, setId, after),
      // El descanso habitual empieza al terminar el bloque; entre bajadas no hay descanso deliberado; en rest-pause, pausa breve.
      rest: backdated ? null
        : after.block?.ended ? { startedAt: now, durationSec: restFor(e), setId }
        : shortPause ? { startedAt: now, durationSec: cur.block?.target.pauseSec ?? RP_PAUSE_SEC, setId, kind: 'short', label: 'Pausa breve (rest-pause)' }
        : null,
    }), usedSuggested ? 'Anotado con el peso propuesto' : undefined)
  }
  const blockContinue = (e: SessionExercise, setId: string) => {
    const cur = freshSet(e.uid, setId)
    if (!cur?.block || !once(setId)) return
    const after = startNextSegment(cur, Date.now())
    if (after !== cur) update((x) => ({ ...withSet(x, e.uid, setId, after), rest: x.rest?.kind === 'short' ? null : x.rest }))
  }
  const blockEnd = (e: SessionExercise, setId: string) => {
    const cur = freshSet(e.uid, setId)
    if (!cur || !once(setId)) return
    const now = Date.now()
    const after = endBlock(cur, now)
    if (after !== cur) update((x) => ({ ...withSet(x, e.uid, setId, after), rest: backdated ? null : { startedAt: now, durationSec: restFor(e), setId } }), after.block?.ended === 'early' ? 'Bloque terminado antes' : undefined)
  }
  const blockExtra = (e: SessionExercise, setId: string) => {
    const cur = freshSet(e.uid, setId)
    if (!cur || !once(setId)) return
    const after = addExtraSegment(cur, Date.now())
    if (after !== cur) update((x) => ({ ...withSet(x, e.uid, setId, after), rest: null }))
  }
  const blockUndo = (e: SessionExercise, setId: string) => {
    const cur = freshSet(e.uid, setId)
    if (!cur || !once(setId)) return
    const after = undoSegment(cur)
    if (after !== cur) update((x) => ({ ...withSet(x, e.uid, setId, after), rest: x.rest?.setId === setId ? null : x.rest }), 'Último tramo quitado')
  }

  const removeOnePending = () => update((x) => ({ ...x, exercises: x.exercises.map((ee) => ({ ...ee, sets: dropOnePending(ee.sets) ?? ee.sets })) }), 'Quitada una serie pendiente por ejercicio')
  const canRemovePending = s.exercises.some((ee) => dropOnePending(ee.sets))
  const level = readinessLevel(s.readiness)
  const anyDone = s.exercises.some((ee) => ee.sets.some((st) => st.completed))
  // La pregunta de cómo llegas no se quita al marcar la primera serie: todo subiría de golpe bajo el dedo. Al volver a abrir, ya no sale.
  const [askReady] = useState(!anyDone)

  const addSet = (e: SessionExercise, kind: 'work' | 'warmup' = 'work') => {
    const t = Date.now()
    if (t - lock.current < 350) return // evita duplicados por doble toque
    lock.current = t
    const last = [...e.sets].reverse().find((x) => x.kind === kind) ?? e.sets[e.sets.length - 1]
    // Como la última, en el lado que toca. Si hoy molestó con ese peso, sin él.
    const from = last && { ...pendingAgain(last, painSince(sRef.current.exercises, e.exerciseId)), side: nextSide(e.sets) }
    updEx(e.uid, (ee) => ({ ...ee, sets: kind === 'warmup' ? [newSet('warmup', last), ...ee.sets] : [...ee.sets, newSet(kind, from)] }))
  }

  const finish = async () => {
    if (busy) return
    if (staleReview(sRef.current, Date.now())) { setReview(true); return }
    // Un bloque empezado y sin cerrar cuenta con lo hecho (se cierra «antes de tiempo»; no se inventa nada).
    const closed = closeOpenBlocks(sRef.current)
    const { planned, done } = sessionWorkSummary(closed)
    let status: 'completed' | 'partial' = 'completed'
    if (done === 0) {
      const r = await confirm({ title: 'No has marcado ninguna serie', body: 'Puedes descartarlo o seguir.', confirm: 'Descartar', danger: true, cancel: 'Seguir entrenando' })
      if (r) await discard(true)
      return
    }
    if (done < planned) {
      const r = await confirm({
        title: 'Faltan series',
        body: `Llevas ${setsText({ ...closed, status: 'partial' })}. Se guarda lo hecho y podrás seguirlo después.`,
        confirm: 'Guardar así',
        cancel: 'Seguir entrenando',
      })
      if (!r) return
      status = 'partial'
    } else {
      const r = await confirm({ title: 'Terminar entrenamiento', body: `Has hecho ${setsText({ ...closed, status: 'completed' })}.`, confirm: 'Terminar y guardar', cancel: 'Seguir' })
      if (!r) return
    }
    setBusy(true)
    try {
      const saved = await finishSession(sRef.current, status)
      const won = await syncGoals().catch(() => [])
      toast(won.length ? `Objetivo conseguido: ${goalTitle(won[0])}` : status === 'partial' ? 'Guardado a medias' : 'Entrenamiento guardado')
      go(`progreso/sesion/${saved.id}?fin=1`, true)
    } finally {
      setBusy(false)
    }
  }

  /** Cierre con la duración aceptada en «¿Sigues entrenando?». */
  const finishAt = async (fix: FinishFix, later: boolean) => {
    if (busy) return
    setBusy(true)
    try {
      const closed = closeOpenBlocks(sRef.current)
      const { planned, done } = sessionWorkSummary(closed)
      const saved = await finishSession(sRef.current, done < planned ? 'partial' : 'completed', { fix, ...(later ? {} : { after: 'next' as const }) })
      await syncGoals().catch(() => [])
      toast(later ? 'Guardado a medias' : 'Entrenamiento guardado')
      go(`progreso/sesion/${saved.id}?fin=1`, true)
    } finally { setBusy(false) }
  }

  const discard = async (skipConfirm = false) => {
    if (!skipConfirm && !(await confirm({ title: '¿Descartar el entrenamiento?', body: 'Se borra lo que hayas anotado en él.', confirm: 'Descartar', danger: true }))) return
    const removed = await deleteSession(sRef.current.id)
    go('hoy', true)
    if (removed) toast('Entrenamiento descartado', { label: 'Deshacer', run: () => void restoreSession(removed).then(() => go(`entreno/${removed.id}`)) }, 8000)
  }

  const togglePause = () => update((x) => toggleSessionPause(x, Date.now()))

  /** Variantes ofrecibles: con el material marcado y no excluidas (A05). */
  const variantAvailable = (id: string) => {
    const v = getExercise(id)
    return !!v && (!profile || (hasEquipment((here ?? profile).equipment, v) && !profile.excludedExercises.includes(id)))
  }

  /** Cambiar a una variante más fácil o difícil (con confirmación). Lo hecho se conserva; los kilos no se trasladan. */
  const switchVariant = async (uid: string, newExId: string) => {
    const cur = sRef.current.exercises.find((x) => x.uid === uid)
    const target = getExercise(newExId)
    if (!cur || !target) return
    const ok = await confirm({ title: `Cambiar a «${target.name}»`, body: 'Las series ya hechas se quedan como están.', confirm: 'Cambiar' })
    if (ok) replaceExercise(uid, newExId)
  }

  /** Tras elegir el sustituto: solo hoy o también en la rutina. Si el ejercicio no viene de la rutina, no hay nada que preguntar. */
  const chooseReplacement = async (uid: string, newExId: string) => {
    const cur = sRef.current.exercises.find((x) => x.uid === uid)
    const target = getExercise(newExId)
    if (!cur || !target || !profile) return
    const { routineId, dayId } = sRef.current
    const day = routineId && dayId ? (await getRoutineBundle(routineId))?.version.days.find((d) => d.id === dayId) : undefined
    if (plannedSlot(day, cur) < 0) return replaceExercise(uid, newExId)
    const r = await confirm({
      title: `Cambiar por «${target.name}»`,
      body: 'Las series que ya has hecho se quedan como están.',
      extra: [{ label: 'Solo hoy', value: 'today', primary: true }],
      confirm: 'Siempre, también en mi rutina',
      cancel: 'Cancelar',
    })
    if (!r) return
    if (r === 'today') return replaceExercise(uid, newExId)
    const before = sRef.current
    try {
      const done = await swapAlways(before, uid, newExId, here ?? profile, place)
      if (!done) return replaceExercise(uid, newExId)
      // Si mientras se guardaba se anotó algo más, se respeta y el cambio se aplica encima.
      const after = sRef.current === before ? done.session : replaceInSession(sRef.current, uid, newExId, here ?? profile, true, place)
      const base = sRef.current
      put(after)
      hush()
      toast(`Tu rutina lleva ahora ${target.name}`, {
        label: 'Deshacer',
        run: () => {
          const undone = undoEdit(base, after, sRef.current)
          if (!undone) return toast('Ya has anotado series con el nuevo. Cámbialo a mano si quieres volver.')
          put(undone)
          void backToVersion(routineId as string, done.before, done.after)
        },
      })
    } catch {
      toast('No se pudo guardar el cambio. Todo sigue como estaba.')
    }
  }

  const replaceExercise = (uid: string, newExId: string) => {
    if (profile) update((x) => replaceInSession(x, uid, newExId, here ?? profile, false, place), `Cambiado por ${getExercise(newExId)?.name ?? newExId}`)
  }

  /** Material que falta. Si es cosa de la configuración (sin elegir, o falla en casi todo), un solo aviso y no uno por ejercicio. */
  const pendingEx = here && !backdated ? s.exercises.filter((e) => !exerciseDone(e) && getExercise(e.exerciseId)) : []
  const noGear = new Set(pendingEx.filter((e) => !hasEquipment(here!.equipment, getExercise(e.exerciseId)!)).map((e) => e.uid))
  const gearIssue = !here || !noGear.size ? null : materialState(here) === 'unset' ? 'unset' : noGear.size >= 3 || (noGear.size === 2 && pendingEx.length <= 3) ? 'many' : null
  const curIdx = Math.max(0, s.exercises.findIndex((x) => x.uid === currentUid))
  /** Lleva la pantalla a un ejercicio, debajo de la cabecera. Ni da foco ni cambia el orden. */
  const jumpTo = (uid: string, now = false) => {
    setOverview(false)
    setGone(uid)
    if (view === 'focus') { setFocusUid(uid); window.scrollTo(0, 0); return }
    window.setTimeout(() => {
      const el = document.querySelector(`[data-ex="${CSS.escape(uid)}"]`)
      const head = document.querySelector('.wk-head')?.getBoundingClientRect().bottom ?? 0
      if (el) window.scrollBy({ top: el.getBoundingClientRect().top - head - 8, behavior: now || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }, 30)
  }
  const findSet = (setId: string | null | undefined) => { for (const e of s.exercises) { const x = e.sets.find((y) => y.id === setId); if (x) return { e, x } } return null }
  const nameOfSet = (e: SessionExercise, setId: string) => { const x = e.sets.find((y) => y.id === setId); const same = e.sets.filter((y) => y.kind === x?.kind); return `${x?.kind === 'warmup' ? 'Calentamiento' : 'Serie'} ${same.findIndex((y) => y.id === setId) + 1}` }
  /** La última serie registrada: la del aviso reciente o, si se recarga, la que puso en marcha el descanso. */
  const lastRef = backdated ? null : findSet(statusLive?.setId) ?? (quiet ? null : findSet(s.rest?.setId))
  const last = lastRef?.x.completed && !isBlock(lastRef.x) ? {
    text: `${nameOfSet(lastRef.e, lastRef.x.id)} ${statusLive && !statusLive.saved ? 'hecha' : 'guardada'}`,
    // La marca se señala cuando ya está guardada, y solo en el momento: al recargar no se repite.
    record: prefs.celebrate && statusLive?.saved && statusLive.text ? statusLive.text : undefined,
    saved: statusLive?.saved ?? true, failed: saveFailed,
    undo: () => { update((x) => unmarkSet(x, lastRef.e.uid, lastRef.x.id)); setStatus(null) },
    retry: () => void saveSession(sRef.current).then(() => setSaveFailed(false), () => undefined),
  } : null
  const lastDone = s.exercises.reduce<{ uid: string; at: number } | null>((m, e) => e.sets.reduce((k, x) => (x.completed && (x.completedAt ?? 0) >= (k?.at ?? 0) ? { uid: e.uid, at: x.completedAt ?? 0 } : k), m), null)
  const nextEx = up ? s.exercises.find((e) => e.uid === up.uid) : undefined
  // Al acabar un ejercicio se ofrece ir al siguiente; al acabar todo, revisar. Nunca se hace solo.
  const nextStep: NextStep = backdated || !lastDone || s.effort || s.intervalRun ? null
    : !up ? { kind: 'finish', run: () => void finish() }
      : nextEx && nextEx.uid !== lastDone.uid && nextEx.uid !== gone && s.rest?.kind !== 'transition' && s.rest?.kind !== 'round' && exerciseDone(s.exercises.find((e) => e.uid === lastDone.uid) as SessionExercise) && !nextEx.sets.some((x) => x.completed)
        ? { kind: 'go', name: nextEx.nameSnapshot, run: () => jumpTo(nextEx.uid) } : null
  const upSet = nextEx?.sets.find((x) => x.id === up?.setId)
  const after = !nextEx || !upSet ? null
    : upSet.kind === 'warmup' ? `${nameOfSet(nextEx, upSet.id).toLowerCase()}`
      : `serie ${nextEx.sets.filter((x) => x.kind === 'work').findIndex((x) => x.id === upSet.id) + 1} de ${nextEx.sets.filter((x) => x.kind === 'work').length}`
  const later = (uid: string) => update((x) => ({ ...x, exercises: doLater(x.exercises, uid) }), supersetPartner(sRef.current.exercises, uid) >= 0 ? 'Superserie movida al final (las dos juntas)' : 'Movido al final')
  const canLater = (e: SessionExercise) => e.sets.some((x) => x.kind === 'work' && !x.completed) && doLater(s.exercises, e.uid) !== s.exercises
  const busyEx = s.exercises.find((e) => e.uid === busyFor)
  const machineFavorites = machines.filter((m) => m.favorite && m.gymId === gym.id && !m.archivedAt).flatMap((m) => m.exerciseIds)
  const several = gyms.filter((g) => !g.archivedAt).length > 1
  return (
    <>
      <header className="wk-head">
        <div className="row" style={{ maxWidth: 600, margin: '0 auto', gap: 6 }}>
          <button className="icon-btn" onClick={() => go('hoy')} aria-label="Volver a Hoy (la sesión sigue abierta)"><ChevronDown /></button>
          {backdated ? (
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="cut" style={{ fontWeight: 700 }}>{s.title}</div>
              <div className="small muted num">Del {formatDateShort(s.date)} · {s.manualDurationMin ?? 60} min</div>
            </div>
          ) : (
            <HeadTitle s={s} index={curIdx} onOpen={() => setOverview(true)} note={s.familiarization ? (s.familiarization.reason === 'extended' ? '· mitad de series' : `· adaptación ${s.familiarization.index}/${s.familiarization.total}`) : s.rampApplied ? '· adaptación' : ''} />
          )}
          {!backdated && <button className="icon-btn" onClick={togglePause} aria-label={s.pausedAt ? 'Reanudar' : 'Pausar'}>{s.pausedAt ? <Play /> : <Pause />}</button>}
          <button className="btn end small" disabled={busy} onClick={() => void finish()}>Terminar</button>
        </div>
        {!backdated && s.exercises.length > 1 && <div className="wk-progress" aria-hidden>{s.exercises.map((x, i) => <span key={x.uid} className={exerciseDone(x) ? 'done' : i === curIdx ? 'cur' : ''} />)}</div>}
        {!backdated && s.exercises.length > 0 && (prefs.timeLeft || s.exercises.length > 1) && (
          <div className="wk-leftline">
            {prefs.timeLeft && <TimeLeftLine s={s} pace={pace} />}
            {view === 'list' && up && nextEx && upSet && s.exercises.length > 1 && <GoBack uid={nextEx.uid} text={upSet.kind === 'warmup' ? 'Calentamiento' : `Serie ${nextEx.sets.filter((x) => x.kind === 'work').findIndex((x) => x.id === upSet.id) + 1}`} label={`Volver a lo que toca: ${nextEx.nameSnapshot}, ${after}`} onGo={() => jumpTo(nextEx.uid)} />}
          </div>
        )}
      </header>
      <main className="page full wk-page">
        {stale && !review && <button className="note warn as-btn" onClick={() => setReview(true)}><Hourglass aria-hidden /><span className="small grow"><strong>¿Sigues entrenando?</strong> Lleva {minutesText(stale.totalMin)} abierta.</span><span className="btn small soft">Revisar la duración</span></button>}
        {asPause > 60000 && <div className="note info" role="status"><Pause aria-hidden /><span className="small grow">{minutesText(asPause / 60000)} sin actividad, contados como pausa.</span><button className="btn small ghost" onClick={() => { update((x) => ({ ...x, pausedTotalMs: Math.max(0, x.pausedTotalMs - asPause) })); setAsPause(0) }}>Eran entreno</button><button className="btn small soft" onClick={() => setAsPause(0)}>Vale</button></div>}
        {saveFailed && <div className="note danger" role="alert"><TriangleAlert aria-hidden /><span className="small"><strong>No se ha guardado el último cambio.</strong> No cierres la app: lo sigo intentando. Si el móvil está lleno, libera espacio.</span></div>}
        {s.pausedAt && (
          <div className="note info"><Pause aria-hidden /><span className="small">En pausa. Puedes cerrar la app y volver.</span></div>
        )}
        {backdated && (
          <div className="note info"><Pin aria-hidden /><span className="small">Entrenamiento pasado: aquí no hay reloj ni descansos.</span></div>
        )}
        {s.trimmed && <div className="note info"><Undo2 aria-hidden /><span className="small grow">Versión corta de hoy.</span><button className="btn small ghost" onClick={() => update(restoreTrimmed, 'Recuperado lo de hoy')}>Recuperar todo</button></div>}
        {!backdated && s.readiness === undefined && askReady && s.exercises.length > 0 && (
          <ReadinessCard onAnswer={(r) => update((x) => ({ ...x, readiness: r }))} onSkip={() => update((x) => ({ ...x, readiness: null }))} />
        )}
        {level === 'low' && s.readiness && (
          <div className="note warn stack-sm" role="status">
            <span className="small"><strong>Hoy vas con menos margen</strong> ({readinessReasons(s.readiness).join(', ')}). Deja una repetición más sin hacer y no busques récords.</span>
            {s.exercises.some((e) => isHard(e.prescription?.cardio) && !e.sets.some((x) => x.completed)) && !s.intervalRun && <button className="btn soft small" style={{ alignSelf: 'flex-start' }} onClick={() => update((x) => ({ ...x, exercises: x.exercises.map((e) => (isHard(e.prescription?.cardio) && !e.sets.some((y) => y.completed) ? { ...e, prescription: cardioPrescription('easy', [20, 30]) } : e)) }), 'Cardio suave solo hoy')}>Hacer el cardio suave, solo hoy</button>}
            {canRemovePending && <button className="btn soft small" style={{ alignSelf: 'flex-start' }} onClick={removeOnePending}>Quitar una serie pendiente de cada ejercicio</button>}
          </div>
        )}
        {gearIssue && (
          <div className="note warn" data-testid="material-note" role="note">
            <TriangleAlert aria-hidden />
            <div className="stack-sm grow">
              <span className="small">{gearIssue === 'unset' ? <><strong>Falta decir qué material hay en {gym.name}.</strong> Sin eso no sé qué ejercicios puedes hacer.</> : <><strong>{noGear.size} ejercicios de hoy no tienen aquí su material</strong>, según lo que marcaste en {gym.name}.</>}</span>
              <button className="btn small soft" style={{ alignSelf: 'flex-start' }} onClick={() => setGear(true)}>{gearIssue === 'unset' ? 'Elegir material' : 'Revisar el material'}</button>
            </div>
          </div>
        )}
        {s.exercises.length === 0 && (
          <div className="card empty">
            <p>{backdated ? 'Añade los ejercicios que hiciste.' : 'Sesión libre: añade el primer ejercicio.'}</p>
          </div>
        )}
        {view === 'focus' && focusIdx >= 0 && (
          <div className="row between small">
            <button className="btn ghost small" disabled={focusIdx === 0} onClick={() => setFocusUid(s.exercises[focusIdx - 1]?.uid ?? null)}>‹ Anterior</button>
            <span className="muted">Ejercicio {focusIdx + 1} de {s.exercises.length}</span>
            <button className="btn ghost small" disabled={focusIdx >= s.exercises.length - 1} onClick={() => setFocusUid(s.exercises[focusIdx + 1]?.uid ?? null)}>Siguiente ›</button>
          </div>
        )}
        {s.exercises.map((e, i) => (view === 'focus' && i !== focusIdx ? null :
          steadyBlock(<ExerciseBlock
            focus={view === 'focus'}
            roleLabel={e.prescription?.reference ? 'Fuerza' : undefined}
            key={e.uid}
            e={e}
            index={i}
            current={e.uid === currentUid}
            nextId={up?.uid === e.uid ? up.setId : undefined}
            history={historyOf(e.exerciseId)}
            context={contextKey(e, s.exercises)}
            today={today}
            useAssist={assisted(e)}
            painAt={painSince(s.exercises, e.exerciseId)}
            increments={increments}
            pinned={settings.find((x) => x.exerciseId === e.exerciseId)?.note}
            machine={machineOf(e)?.name ?? (e.equipmentContext || undefined)}
            fit={fitText(fitOf(e))}
            fitNote={fitOf(e)?.note}
            onFit={() => setCtxFor(e.uid)}
            missing={noGear.has(e.uid) ? (gearIssue ? 'badge' : 'note') : null}
            onReplace={() => setPicker({ replaceUid: e.uid })}
            onLater={canLater(e) ? () => later(e.uid) : undefined}
            onAdjust={(a) => setAdjust({ ...a, exUid: e.uid })}
            effort={s.effort?.exUid === e.uid ? s.effort.setId : null}
            effortPanel={(setId, setName, target) => backdated ? null : <EffortPanel s={s} exUid={e.uid} setId={setId} setName={setName} target={target} update={update} />}
            onPlates={(kg) => setPlatesFor({ exUid: e.uid, kg })}
            groups={tipsOf(e).groups}
            suggestion={tipsOf(e).one}
            pair={(() => { const p = supersetPartner(s.exercises, e.uid); return p < 0 ? null : { first: p > i, partnerName: s.exercises[p].nameSnapshot, kind: pairKind(e.exerciseId, s.exercises[p].exerciseId) } })()}
            stepOverride={stepOf(e)}
            onHelp={setHelp}
            block={{
              draft: (setId, patch) => blockDraft(e, setId, patch),
              register: (setId, suggestedKg) => blockRegister(e, setId, suggestedKg),
              next: (setId) => blockContinue(e, setId),
              end: (setId) => blockEnd(e, setId),
              extra: (setId) => blockExtra(e, setId),
              undo: (setId) => blockUndo(e, setId),
              menu: (setId) => setBlockMenu({ exUid: e.uid, setId }),
              rir: (setId) => setRirFor({ exUid: e.uid, setId, block: true }),
            }}
            onEffort={(setId) => setEffortFor({ exUid: e.uid, setId })}
            onSport={(setId) => setSportFor({ exUid: e.uid, setId })}
            intervals={(setId) => backdated ? null : <IntervalPanel s={s} exUid={e.uid} setId={setId} prescription={e.prescription} update={update} />}
            runningIntervals={s.intervalRun?.exUid === e.uid}
            onSwitchVariant={(id) => void switchVariant(e.uid, id)}
            onDemo={() => setDemoFor(e.exerciseId)}
            onWhySets={planDay && plannedSlot(planDay, e) >= 0 ? () => setWhyFor(e.uid) : undefined}
            onMenu={() => setExMenu(e.uid)}
            onToggle={toggleDone}
            onSet={(setId, patch) => updSet(e.uid, setId, patch)}
            onAddSet={() => addSet(e)}
            onRir={(setId) => setRirFor({ exUid: e.uid, setId })}
            onSetMenu={(setId) => setSetMenu({ exUid: e.uid, setId })}
            onFill={(fill) => updEx(e.uid, (ee) => ({ ...ee, sets: ee.sets.map((st) => {
              const v = st.kind === 'work' && !st.completed && !isBlock(st) ? fill(st) : null
              if (!v) return st
              const { blank: _b, ...rest } = st
              void _b
              return { ...rest, ...v }
            }) }), 'Valores puestos, sin marcar')}
            onOption={(o, ids, groupId) => {
              // Un doble toque no la pone y la quita. Solo cambia filas sin hacer: aquí no se marca ninguna serie.
              if (!once(`opt-${e.uid}-${groupId ?? ''}`)) return
              updEx(e.uid, (ee) => (o.on ? leaveLoad(ee, o.field, o.from, o.to, ids) : adoptLoad(ee, o.field, o.from, o.to, ids)))
            }}
            onNotes={(notes) => updEx(e.uid, (ee) => ({ ...ee, notes }))}
            live={e.loadTypeSnapshot === 'time' || isCardio(e.exerciseId) || s.effort?.exUid === e.uid || s.intervalRun?.exUid === e.uid ? s : null}
          />)
        ))}
        <button className="btn soft block" onClick={() => setPicker({})}><Plus size={18} /> Añadir ejercicio</button>
        <div className="field">
          <label htmlFor="snotes">Notas de hoy</label>
          <textarea id="snotes" className="input" maxLength={2000} value={s.notes} onChange={(ev) => update((x) => ({ ...x, notes: ev.target.value }))} placeholder="Cómo te has sentido, sueño, molestias…" />
        </div>
        <button className="btn ghost danger block" onClick={() => void discard()}><Trash2 size={18} /> Descartar entrenamiento</button>
      </main>

      {!backdated && <RestZone s={s} update={update} last={last} next={nextStep} after={after} />}

      <Sheet open={!!demoFor} onClose={() => setDemoFor(null)} title={demoFor ? getExercise(demoFor)?.name : ''}>
        {demoFor && <DemoSheetBody exerciseId={demoFor} />}
      </Sheet>

      <Sheet open={!!rirFor} onClose={() => setRirFor(null)} title="Repeticiones en reserva (RIR)">
        <div className="stack">
          <p className="small">{TERMS.rir}</p>
          <div className="row wrap">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <button key={n} className="chip" style={{ minWidth: 56, justifyContent: 'center' }} onClick={() => { if (rirFor?.block) { const e = s.exercises.find((x) => x.uid === rirFor.exUid); if (e) blockDraft(e, rirFor.setId, { rir: n }) } else if (rirFor) updSet(rirFor.exUid, rirFor.setId, { rir: n }); setRirFor(null) }}>
                {n === 5 ? '5+' : n}
              </button>
            ))}
          </div>
          <button className="btn soft" onClick={() => { if (rirFor?.block) { const e = s.exercises.find((x) => x.uid === rirFor.exUid); if (e) blockDraft(e, rirFor.setId, { rir: null }) } else if (rirFor) updSet(rirFor.exUid, rirFor.setId, { rir: null }); setRirFor(null) }}>No lo sé</button>
        </div>
      </Sheet>

      <Sheet open={!!effortFor} onClose={() => setEffortFor(null)} title="Esfuerzo (0–10)">
        <div className="stack">
          <p className="small">¿Cuánto te ha costado aguantar? 0 es nada y 10, lo máximo.</p>
          {effortFor && isCardio(s.exercises.find((x) => x.uid === effortFor.exUid)?.exerciseId ?? '') ? (
            <EffortScale value={s.exercises.find((x) => x.uid === effortFor.exUid)?.sets.find((x) => x.id === effortFor.setId)?.effort} onChange={(n) => { updSet(effortFor.exUid, effortFor.setId, { effort: n }); setEffortFor(null) }} />
          ) : <div className="row wrap">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <button key={n} className="chip" style={{ minWidth: 48, justifyContent: 'center' }} onClick={() => { if (effortFor) updSet(effortFor.exUid, effortFor.setId, { effort: n }); setEffortFor(null) }}>{n}</button>
            ))}
          </div>}
          <button className="btn soft" onClick={() => { if (effortFor) updSet(effortFor.exUid, effortFor.setId, { effort: null }); setEffortFor(null) }}>No anotar</button>
        </div>
      </Sheet>

      {(() => {
        const e = s.exercises.find((x) => x.uid === sportFor?.exUid)
        const set = e?.sets.find((x) => x.id === sportFor?.setId) ?? null
        if (!e || !set) return null
        const n = e.sets.filter((x) => x.kind === set.kind).indexOf(set) + 1
        const props = { open: true, onClose: () => setSportFor(null), exerciseId: e.exerciseId, set, setName: `serie ${n}`, onSet: (p: Partial<SetEntry>) => updSet(e.uid, set.id, p) }
        return isCardio(e.exerciseId) ? <CardioSheet {...props} done={cardioDone(finished)} today={today} /> : <PowerSheet {...props} />
      })()}
      <SetMenu target={setMenu} session={s} onClose={() => setSetMenu(null)} update={update} onHelp={setHelp} />
      <ExerciseMenu uid={exMenu} session={s} assisted={assisted} onClose={() => setExMenu(null)} update={update} onReplace={(uid) => { setExMenu(null); setPicker({ replaceUid: uid }) }} onNote={(id) => { setExMenu(null); setNoteFor(id) }} onVariant={(uid, id) => { setExMenu(null); void switchVariant(uid, id) }} available={variantAvailable} onReorganize={(uid) => { setExMenu(null); setReorg(uid) }} onHelp={setHelp} onContext={(uid) => { setExMenu(null); setCtxFor(uid) }} onBusy={(uid) => { setExMenu(null); setBusyFor(uid) }} canLater={canLater} onLater={later} />
      <MachineSheet
        open={!!ctxFor} onClose={() => setCtxFor(null)} gym={gym}
        exerciseId={s.exercises.find((e) => e.uid === ctxFor)?.exerciseId ?? null}
        current={s.exercises.find((e) => e.uid === ctxFor)?.machineId}
        context={s.exercises.find((e) => e.uid === ctxFor)?.equipmentContext}
        onPick={(m) => {
          const e = sRef.current.exercises.find((x) => x.uid === ctxFor)
          if (!e) return
          const to = { context: contextAt(e.exerciseId, gym, m), machineId: m?.id, gymId: gym.id === BASE_GYM ? undefined : gym.id }
          const list = changeMaterial(e, to)
          update((x) => ({ ...x, exercises: x.exercises.flatMap((ee) => (ee.uid === e.uid ? list : [ee])) }), m ? `Máquina: ${m.name}` : 'Sin máquina apuntada')
          if (list.length > 1) setCtxFor(list[1].uid)
        }}
      />
      <ReviewSheet open={review} r={stale} s={s} onClose={() => setReview(false)} onKeep={() => update((x) => x)} onFinish={(f, later) => void finishAt(f, later)} onDiscard={() => void discard()} />
      <SessionSheet open={overview} onClose={() => setOverview(false)} s={s} currentUid={currentUid} view={view} onView={(v) => { setViewPref(v); setOverview(false); if (v === 'focus') window.scrollTo(0, 0) }} onJump={jumpTo} update={update} pace={pace} onRush={() => { setOverview(false); setRush(true) }} onRestore={() => { setOverview(false); update(restoreTrimmed, 'Recuperado lo de hoy') }} gymName={several ? gym.name : null} onGym={() => { setOverview(false); setGymSheet(true) }} />
      <RushSheet s={rush ? s : null} factor={pace ? pace.minutes / pace.planned : 1} onClose={() => setRush(false)} onAccept={(next) => { setRush(false); update(() => next, 'Versión corta de hoy') }} />
      <MaterialSheet open={gear} onClose={() => setGear(false)} gym={gym} profile={profile} />
      <GymMoveSheet open={gymSheet} onClose={() => setGymSheet(false)} gyms={gyms.filter((g) => !g.archivedAt)} currentId={gym.id} preview={(g): MoveLine[] => moveSession(s, g, profile ? profileAt(profile, g).equipment : []).lines} onMove={(g) => { setGymSheet(false); update((x) => moveSession(x, g, profile ? profileAt(profile, g).equipment : []).session, `Ahora en ${g.name}`) }} />
      <BusySheet
        e={busyEx} next={busyEx && (() => { const l = doLater(s.exercises, busyEx.uid); return l.find((e) => e.uid !== busyEx.uid && !exerciseDone(e)) })()} canLater={!!busyEx && canLater(busyEx)}
        alternatives={busyEx ? forYou(alternativesFor(busyEx.exerciseId, here?.equipment ?? null, profile?.level ?? 'beginner', [...(profile?.excludedExercises ?? []), ...s.exercises.map((e) => e.exerciseId)]), { ...mine, busy: busyGear(busyEx.exerciseId) }).slice(0, 4) : []}
        onClose={() => setBusyFor(null)}
        onLater={() => { if (busyFor) later(busyFor); setBusyFor(null) }}
        onReplace={() => { setPicker({ replaceUid: busyFor ?? undefined }); setBusyFor(null) }}
        onPick={(id) => { const u = busyFor; setBusyFor(null); if (u) void chooseReplacement(u, id) }}
      />
      <AdjustSheet t={adjust} plates={plates} onClose={() => setAdjust(null)} onUse={(ids, patch) => { if (adjust) updEx(adjust.exUid, (ee) => ({ ...ee, sets: ee.sets.map((x) => (ids.includes(x.id) && !x.completed ? editSet(x, patch) : x)) })) }} />
      <BlockMenu target={blockMenu} session={s} onClose={() => setBlockMenu(null)} update={update} onHelp={setHelp} onExtra={(exUid, setId) => { const e = s.exercises.find((x) => x.uid === exUid); if (e) blockExtra(e, setId) }} />
      <ReorganizeSheet uid={reorg} session={s} onClose={() => setReorg(null)} update={update} />
      <Sheet open={!!help} onClose={() => setHelp(null)} title={help ? HELP_TITLE[help] : ''}>
        {help && (
          <div className="stack">
            {help === 'rir' ? <><p><strong>RIR.</strong> {TERMS.rir}</p><p><strong>1RM.</strong> {TERMS.rm}</p></> : <p>{HELP_TEXT[help]}</p>}
            <a className="btn ghost small" style={{ alignSelf: 'flex-start' }} href={`#/aprender/${HELP_ARTICLE[help]}`}>Más en Aprender</a>
          </div>
        )}
      </Sheet>
      <Sheet open={!!whyFor && !!plan && !!planDay} onClose={() => setWhyFor(null)} title="Por qué estas series">
        {whyFor && plan && planDay && (() => {
          const e = s.exercises.find((x) => x.uid === whyFor)
          const version = withTodaySwaps(plan, planDay.id, s.exercises)
          const re = e && version.days.find((d) => d.id === planDay.id)?.exercises[plannedSlot(planDay, e)]
          return re ? <WhyDay items={[re]} dayId={planDay.id} version={version} training today={() => (s.rampApplied ? e.prescription?.sets ?? null : null)} /> : null
        })()}
      </Sheet>
      <PinnedNoteSheet exerciseId={noteFor} onClose={() => setNoteFor(null)} />
      <Sheet open={!!platesFor_} onClose={() => setPlatesFor(null)} title="Discos y calentamiento">
        {platesFor_ && (() => {
          const ex = s.exercises.find((x) => x.uid === platesFor_.exUid)
          return ex ? <PlatesBody e={ex} initialKg={platesFor_.kg} increments={increments} plates={plates} /> : null
        })()}
      </Sheet>

      <ExercisePicker
        open={!!picker}
        onClose={() => setPicker(null)}
        replacing={picker?.replaceUid ? s.exercises.find((e) => e.uid === picker.replaceUid)?.exerciseId : undefined}
        equipment={here?.equipment}
        excluded={profile?.excludedExercises}
        favorites={machineFavorites}
        level={profile?.level ?? 'beginner'}
        onPick={(list) => {
          if (picker?.replaceUid) void chooseReplacement(picker.replaceUid, list[0].id)
          else {
            const added = list.map((ex) => place(makeSessionExercise(ex.id, profile ? prescriptionFor(ex.id, ex.category === 'compound' ? 'secondary' : 'accessory', profile) : null)))
            update((x) => ({ ...x, exercises: [...x.exercises, ...added] }))
          }
          setPicker(null)
        }}
      />
    </>
  )
}

function DemoSheetBody({ exerciseId }: { exerciseId: string }) {
  const ex = getExercise(exerciseId)
  if (!ex) return null
  return (
    <div className="stack">
      <DemoPlayer exerciseId={exerciseId} />
      <HowTo ex={ex} links={false} />
      <WhatItWorks ex={ex} />
    </div>
  )
}

/** Si el ejercicio que toca no se ve, un acceso para volver a él. La pantalla no se mueve sola. */
function GoBack({ uid, text, label, onGo }: { uid: string; text: string; label: string; onGo: () => void }) {
  const [side, setSide] = useState<'up' | 'down' | null>(null)
  useEffect(() => {
    const el = document.querySelector(`[data-ex="${CSS.escape(uid)}"]`)
    if (!el || typeof IntersectionObserver === 'undefined') return
    const o = new IntersectionObserver(([x]) => setSide(x.isIntersecting ? null : x.boundingClientRect.top < 0 ? 'up' : 'down'), { rootMargin: '-90px 0px -60px 0px' })
    o.observe(el)
    return () => o.disconnect()
  }, [uid])
  if (!side) return null
  return <button className="go-back" onClick={onGo} aria-label={label}>{side === 'up' ? <ArrowUp size={15} aria-hidden /> : <ArrowDown size={15} aria-hidden />} {text}</button>
}

/** Campo de una serie: el mismo id en la fila y al pedir el dato que falta. */
const fieldId = (setId: string, field: MissingField) => `set-${setId}-${field}`
function focusField(setId: string, field: MissingField): void {
  const el = document.getElementById(fieldId(setId, field)) as HTMLInputElement | null
  el?.focus()
  el?.select?.()
}
const MISSING_TEXT: Record<MissingField, string> = {
  weightKg: 'Faltan los kilos (pon 0 si no llevas peso)',
  assistKg: 'Falta la ayuda en kg',
  reps: 'Faltan las repeticiones',
  durationSec: 'Faltan los segundos',
}

interface GroupTip { g: SetGroup; sug: Suggestion; last: SetEntry[] }
/** La opción tal como está ahora: `on` si las filas que faltan ya llevan ese peso. */
type ShownOption = LoadOption & { on: boolean }
const sameKg = (a: number | null | undefined, b: number | null) => typeof a === 'number' && b !== null && Math.abs(a - b) < 0.005

/** La ayuda de hoy: una línea, el «por qué» plegado y, aparte, la opción que solo puede decidir la persona. */
function Tip({ sug, lt, prefix = '', proposal, label, opt, onOption, onRepeat, onSwitchVariant, onHelp, onWhySets, sets }: { sug: Suggestion; lt: LoadType; prefix?: string; /** Lo que se anotará al tocar el ✓ de la serie que toca. */ proposal?: { kind: 'Propuesta' | 'Editado' | 'Hoy'; text: string; carried?: boolean } | null; label?: string; opt: ShownOption | null; onOption: (o: ShownOption) => void; onRepeat: (() => void) | null; onSwitchVariant?: (exerciseId: string) => void; onHelp: (k: Help) => void; onWhySets?: () => void; sets?: number }) {
  const variant = sug.harderExerciseId ?? sug.easierExerciseId
  return (
    <div>
      <details className="wk-tip" aria-label={label}>
        <summary>
          <Target aria-hidden />
          <span className="grow">
            {proposal && <span className="prop">{proposal.kind} <strong className="num">{proposal.text}</strong></span>}
            <span className={proposal ? 'line' : 'prop'}>{prefix}{opt?.on ? opt.line : proposal?.carried ? 'Como tu última serie de hoy' : suggestionLine(sug, lt)}</span>
          </span>
          <span className="why">Por qué <ChevronDown size={15} aria-hidden /></span>
        </summary>
        <div className="stack-sm">
          <p className="small">{sug.detail}</p>
          {sug.options && <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{sug.options.map((o) => <li key={o}>{o}</li>)}</ul>}
          {variant && onSwitchVariant && (
            <button className="btn small soft" style={{ alignSelf: 'flex-start' }} onClick={() => onSwitchVariant(variant)}>Cambiar a {getExercise(variant)?.name.toLowerCase()}…</button>
          )}
          {onRepeat && <button className="btn small soft" style={{ alignSelf: 'flex-start' }} onClick={onRepeat}><Copy size={16} /> Repetir lo de la última vez</button>}
          {(/RIR/.test(sug.detail) || onWhySets) && (
            <div className="row wrap" style={{ gap: '0 12px', marginTop: -4 }}>
              {/RIR/.test(sug.detail) && <button className="btn small ghost" style={{ paddingInline: 0 }} onClick={() => onHelp('rir')}><CircleHelp size={16} aria-hidden /> Qué es el RIR</button>}
              {onWhySets && <button className="btn small ghost" style={{ paddingInline: 0 }} onClick={onWhySets}><CircleHelp size={16} aria-hidden /> Por qué {sets === 1 ? '1 serie' : `${sets} series`}</button>}
            </div>
          )}
        </div>
      </details>
      {opt && <button className={`btn small soft wk-opt${opt.on ? ' on' : ''}`} onClick={() => onOption(opt)}>{opt.on ? opt.back : opt.label}</button>}
    </div>
  )
}

interface BlockProps {
  e: SessionExercise
  index: number
  current: boolean
  /** Fila que toca ahora en este ejercicio (si es la siguiente de todo el entrenamiento). */
  nextId?: string
  history: ReturnType<typeof historyFor>
  suggestion: Suggestion | null
  increments: Increments
  pinned?: string
  /** Máquina apuntada, cómo se coloca en ella y si aquí falta el material. */
  machine?: string
  fit: string
  fitNote?: string
  onFit: () => void
  /** Aquí falta su material: con aviso propio o, si es un problema general, solo una etiqueta. */
  missing: 'note' | 'badge' | null
  onReplace: () => void
  onLater?: () => void
  onAdjust: (a: AdjustTarget) => void
  /** Serie con el cronómetro en marcha y su panel. */
  effort: string | null
  effortPanel: (setId: string, setName: string, target: number | null) => React.ReactNode
  /** Hasta cuándo no cuenta un toque en ✓ (las filas se acaban de mover). */
  /** Cómo se hace hoy (máquina, superserie, bloques): de ahí sale con qué vez se compara. */
  context: string
  /** Día de esta sesión. */
  today: string
  /** Peso corporal con ayuda: la casilla es la de la asistencia, no la del lastre. */
  useAssist: boolean
  /** Cuándo se marcó hoy una molestia en este ejercicio: lo hecho antes ya no propone su peso. */
  painAt: number | null
  onPlates: (kg: number | null) => void
  /** Primer ejercicio nuevo de la sesión: solo en él se enseña abierta la explicación de cómo elegir el peso. */
  onDemo: () => void
  /** De dónde salen sus series. Solo si el ejercicio está en la rutina. */
  onWhySets?: () => void
  onMenu: () => void
  onToggle: (e: SessionExercise, set: SetEntry, placeholder: Partial<SetEntry>) => void
  onSet: (setId: string, patch: Partial<SetEntry>) => void
  onAddSet: () => void
  onRir: (setId: string) => void
  onSetMenu: (setId: string) => void
  onFill: (f: (st: SetEntry) => Partial<SetEntry> | null) => void
  /** Elegir (o dejar) una opción de carga. Nunca marca una serie. */
  onOption: (o: ShownOption, ids: string[], groupId?: string) => void
  onNotes: (n: string) => void
  onEffort: (setId: string) => void
  onSport: (setId: string) => void
  intervals: (setId: string) => React.ReactNode
  runningIntervals: boolean
  onSwitchVariant: (exerciseId: string) => void
  focus?: boolean
  /** Objetivos por serie: una sugerencia por grupo (cada uno con su referencia). */
  groups?: GroupTip[]
  /** «Fuerza»: ejercicio de referencia. */
  roleLabel?: string
  pair: { first: boolean; partnerName: string; kind: 'distinct' | 'same' } | null
  stepOverride?: number
  onHelp: (k: Help) => void
  block: BlockHandlers
  /** La sesión entera, solo en los ejercicios con reloj (tiempo, cardio): su panel cuenta con ella. En los demás, null. */
  live: Session | null
}

/** Todo lo que se llama al tocar algo. Va por referencia: siempre se ejecuta lo último, aunque el bloque no se haya vuelto a pintar. */
const CALLS = ['onFit', 'onReplace', 'onLater', 'onAdjust', 'effortPanel', 'onPlates', 'onDemo', 'onWhySets', 'onMenu', 'onToggle', 'onSet', 'onAddSet', 'onRir', 'onSetMenu', 'onFill', 'onOption', 'onNotes', 'onEffort', 'onSport', 'intervals', 'onSwitchVariant', 'onHelp'] as const satisfies readonly (keyof BlockProps)[]
const BLOCK_CALLS = ['draft', 'register', 'next', 'end', 'extra', 'undo', 'menu', 'rir'] as const satisfies readonly (keyof BlockHandlers)[]
type Call = (...a: unknown[]) => unknown
function useSteady() {
  const latest = useRef(new Map<string, BlockProps>())
  const made = useRef(new Map<string, Record<string, unknown>>())
  return (p: BlockProps): BlockProps => {
    const uid = p.e.uid
    latest.current.set(uid, p)
    let f = made.current.get(uid)
    if (!f) {
      const now = () => latest.current.get(uid) as BlockProps
      f = Object.fromEntries(CALLS.map((k) => [k, (...a: unknown[]) => (now()[k] as Call | undefined)?.(...a)]))
      f.block = Object.fromEntries(BLOCK_CALLS.map((k) => [k, (...a: unknown[]) => (now().block[k] as Call)(...a)]))
      made.current.set(uid, f)
    }
    return { ...p, ...f, onLater: p.onLater && f.onLater, onWhySets: p.onWhySets && f.onWhySets } as BlockProps
  }
}
const samePair = (a: BlockProps['pair'], b: BlockProps['pair']) => a === b || (!!a && !!b && a.first === b.first && a.partnerName === b.partnerName && a.kind === b.kind)
/** Marcar una serie cambia un ejercicio, no los ocho: los demás no se repintan. */
const SteadyBlock = memo(ExerciseBlock, (a, b) => (Object.keys({ ...a, ...b }) as (keyof BlockProps)[]).every((k) => (k === 'pair' ? samePair(a.pair, b.pair) : Object.is(a[k], b[k]))))

function ExerciseBlock(props: BlockProps) {
  const { e, suggestion: sug, history } = props
  const ex = getExercise(e.exerciseId)
  const lt = e.loadTypeSnapshot
  const p = e.prescription
  // Última vez COMPARABLE: la misma que usa la sugerencia (mismo rango y hecho igual: banca 4–6 no mira la de 8–10). Lo
  // demás se ve aparte, etiquetado.
  const sameRx = (h: (typeof history)[number]) => !!p && !!h.ex.prescription && sameScheme(h.ex.prescription, p, isTimePrescription(p, ex))
  const lastH = referenceOf(history, p, !!p && isTimePrescription(p, ex), props.context, props.today)
  const ctxNote = lastH && e.equipmentContext && lastH.ex.equipmentContext !== e.equipmentContext ? (lastH.ex.equipmentContext ? `con «${lastH.ex.equipmentContext}»` : 'sin máquina apuntada') : null
  const otherH = p ? history.find((h) => h !== lastH && h.ex.prescription && !sameScheme(h.ex.prescription, p, isTimePrescription(p, ex))) : undefined
  const lastWork = lastH ? conventionalWork(lastH.ex.sets).filter((x) => x.completed) : []
  const lastBlocks = lastH ? blocksOf(lastH.ex.sets).filter((x) => x.completed) : []
  const hasBlocks = blocksOf(e.sets).length > 0
  const allDone = e.sets.filter((x) => x.kind === 'work').every((x) => x.completed)
  const showNotes = useState(!!e.notes)
  // Calentamiento: a la vista mientras hace falta; con la primera serie de trabajo hecha se resume en una línea.
  const warmAll = e.sets.filter((x) => x.kind === 'warmup')
  const warmDone = warmAll.filter((x) => x.completed).length
  const started = e.sets.some((x) => x.kind === 'work' && (x.completed || (x.block?.segments.length ?? 0) > 0))
  const [warmPick, setWarmPick] = useState<boolean | null>(null)
  const wantFold = warmAll.length > 0 && (warmPick ?? started)
  const [folded, setFolded] = useState(wantFold)
  const grid = useRef<HTMLDivElement>(null)
  const anchor = useRef<number | null>(null)
  useEffect(() => {
    if (!wantFold) { setFolded(false); return }
    if (folded) return
    // Se espera a que pase el posible doble toque y, al plegar, la página se mueve lo mismo: la fila sigue bajo la vista. Si
    // la página está tan arriba que no se puede mover, se pliega más tarde, cuando se baje.
    let t = 0
    const fold = () => {
      const rows = [...(grid.current?.querySelectorAll('.set-line.warm') ?? [])]
      const height = rows.length ? rows[rows.length - 1].getBoundingClientRect().bottom - rows[0].getBoundingClientRect().top + 12 : 0
      if (warmPick === null && window.scrollY < height) return
      // Mientras se escribe no se mueve nada: el teclado ya está colocando la casilla.
      if (warmPick === null && document.activeElement instanceof HTMLInputElement) return
      anchor.current = grid.current?.querySelector('.set-line:not(.warm), .block-row')?.getBoundingClientRect().top ?? null
      setFolded(true)
    }
    const later = () => { window.clearTimeout(t); t = window.setTimeout(fold, 350) }
    t = window.setTimeout(fold, warmPick === null ? 900 : 0)
    window.addEventListener('scroll', later, { passive: true })
    document.addEventListener('focusout', later)
    return () => { window.clearTimeout(t); window.removeEventListener('scroll', later); document.removeEventListener('focusout', later) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantFold, folded])
  useLayoutEffect(() => {
    if (!folded || anchor.current === null) return
    const now = grid.current?.querySelector('.set-line:not(.warm), .block-row')?.getBoundingClientRect().top
    if (now !== undefined && window.scrollY > 0) window.scrollBy({ top: now - anchor.current, behavior: 'auto' })
    anchor.current = null
  }, [folded])
  const isBw = lt === 'bodyweight'
  const { useAssist } = props
  const cardio = isCardio(e.exerciseId)
  const power = isPower(e.exerciseId)
  const cols = lt === 'time' || power ? 'three' : ''
  const kgLabel = lt === 'assisted' ? 'Asist.' : lt === 'band' ? 'Banda' : isBw ? (useAssist ? 'Asist.' : 'Lastre') : 'kg'
  const lastSummary = [...lastWork.map((x) => describeSet(x, lt, e.exerciseId)), ...lastBlocks.map((x) => `${METHOD_LABEL[x.method as SetMethod].toLowerCase()}: ${blockText(x, lt, formatNumber)}`)].join(' · ')
  const past = lastSessions(history, { p, time: !!p && isTimePrescription(p, ex), lt, context: e.equipmentContext })
  const lastLine = lastH && (
    <span className="grow">
      <span className="muted">Última vez{lastH.ex.prescription && p && sameRx(lastH) && otherH ? ` con ${rangeText(p)}` : ''}: </span>
      <strong className="num">{lastSummary || '—'}</strong>
      <span className="muted" style={{ whiteSpace: 'nowrap' }}> · {formatDateShort(lastH.date)}</span>
      {ctxNote && <span className="tiny muted"> · {ctxNote}</span>}
    </span>
  )
  /** Salto real de este ejercicio, para los botones − y +. */
  const step = weightStep(lt, props.increments, props.stepOverride)
  /**
   * Lo que propone cada serie de trabajo: con su sugerencia y con la serie que ocupaba ese puesto la última vez (las de su
   * grupo, si el plan las separa). De aquí salen también el calentamiento, los discos y la opción de probar otro peso.
   */
  const rows = new Map<string, { ph: Partial<SetEntry>; last?: SetEntry; groupId?: string; before?: string }>()
  const seen = new Map<string, SetEntry[]>()
  for (const set of conventionalWork(e.sets)) {
    const g = set.groupId ? props.groups?.find((x) => x.g.id === set.groupId) : undefined
    const above = seen.get(g?.g.id ?? '') ?? []
    seen.set(g?.g.id ?? '', [...above, set])
    const ref = g ? g.last : lastWork
    const done = above.filter((x) => x.completed && afterPain(props.painAt, x.completedAt))
    const prevWork = done[done.length - 1]
    const last = ref[above.length]
    const tip = g ? g.sug : sug
    const ph = workPlaceholder({ lt, sug: tip, last, lastBefore: prevWork && ref[above.indexOf(prevWork)], prevWork, own: set, assistMode: useAssist, repMin: g ? g.g.repMin : p?.repMin, timeMin: p?.timeMinSec })
    // Lo de otro rango o de otra máquina no se pone al lado: ahí despista.
    const before = last && (!tip?.fresh || tip.kind === 'return_after_break' || tip.kind === 'range_idle') ? describeSet(last, lt, e.exerciseId) : undefined
    rows.set(set.id, { ph: withoutBlanks(ph, set), last, groupId: g?.g.id, before })
  }
  const pendingRows = conventionalWork(e.sets).filter((x) => !x.completed)
  /** Los kilos que lleva una serie: los escritos o los que propone en gris. */
  const kgOf = (x: SetEntry | undefined, field: LoadOption['field'] = 'weightKg'): number | null => (x ? x[field] ?? rows.get(x.id)?.ph[field] ?? null : null)
  const weighted = needsWeight(lt)
  const workTarget = weighted ? kgOf(conventionalWork(e.sets)[0]) : null
  /** Para un bloque especial: el peso de la última serie normal hecha o, si no hay, el de la que toca. */
  const convDone = conventionalWork(e.sets).filter((x) => x.completed)
  const blockStartLoad = kgOf(convDone.filter((x) => afterPain(props.painAt, x.completedAt)).pop()) ?? kgOf(pendingRows[pendingRows.length - 1]) ?? sug?.targetWeightKg ?? null
  /** Tras una molestia, o con un aviso de salud si hoy no hay de qué partir: tampoco un bloque propone los kilos de entonces. */
  const tip0 = props.groups?.[0]?.sug ?? sug
  const noLoad = tip0?.kind === 'paused_pain' || (tip0?.kind === 'paused_scope' && !!tip0.fresh)
  const warmSets = e.sets.filter((x) => x.kind === 'warmup')
  /** Un escalón por cada calentamiento de la ficha: lo que propone cada fila y lo que rellena el botón. */
  const warmSteps = workTarget ? warmupPlan(workTarget, warmSets.length, lt, props.increments) : []
  /**
   * La opción solo sale si la serie que toca lleva el peso propuesto (o ninguno, si hoy no se propone) o el de la opción: otro
   * peso escrito a mano manda. «Usar último peso» se va en cuanto hay una serie hecha: desde ahí vale el de hoy.
   */
  const optionFor = (x: Suggestion | null, groupId?: string): ShownOption | null => {
    const o = loadOption(x)
    const row = pendingRows.find((r) => rows.get(r.id)?.groupId === groupId)
    if (!o || !row || (o.from === null && convDone.some((r) => rows.get(r.id)?.groupId === groupId))) return null
    const kg = kgOf(row, o.field)
    return sameKg(kg, o.to) ? { ...o, on: true } : kg === o.from || sameKg(kg, o.from) ? { ...o, on: false } : null
  }
  /** Las series que la opción cambia: las que faltan y enseñan ahora el peso propuesto (o, para dejarla, el suyo). */
  const takers = (o: ShownOption, groupId?: string) => {
    const now = o.on ? o.to : o.from
    return pendingRows.filter((r) => rows.get(r.id)?.groupId === groupId && (kgOf(r, o.field) === now || sameKg(kgOf(r, o.field), now))).map((r) => r.id)
  }
  /** «Repetir lo de la última vez»: solo cuando lo que se propone no es eso. */
  const repeatFor = (x: Suggestion | null, groupId?: string): (() => void) | null => {
    const ref = groupId ? props.groups?.find((g) => g.g.id === groupId)?.last ?? [] : lastWork
    const other = x && (x.kind === 'increase' || (x.kind === 'return_after_break' && x.fresh && !x.altReason) || (x.kind === 'range_idle' && !x.altReason) || (x.kind === 'reduce_assistance' && !x.altReason))
    if (!other || !ref.length || !pendingRows.some((r) => rows.get(r.id)?.groupId === groupId)) return null
    return () => props.onFill((st) => {
      const row = rows.get(st.id)
      if (!row || row.groupId !== groupId) return null
      const src = row.last ?? ref[ref.length - 1]
      return { weightKg: src.weightKg, reps: src.reps, assistKg: src.assistKg, addedKg: src.addedKg, bandLabel: src.bandLabel, durationSec: src.durationSec }
    })
  }
  const nextRow = (groupId?: string) => pendingRows.find((x) => x.id === props.nextId && rows.get(x.id)?.groupId === groupId) ?? pendingRows.find((x) => rows.get(x.id)?.groupId === groupId)
  /** Lo mismo que se guardará al tocar ✓. Si falta un dato que la app no propone, no se inventa. */
  const proposalFor = (groupId?: string, from: Suggestion | null = sug): { kind: 'Propuesta' | 'Editado' | 'Hoy'; text: string; carried?: boolean } | null => {
    const row = nextRow(groupId)
    if (!row) return null
    const ph = rows.get(row.id)?.ph ?? {}
    const f = loadField(lt, useAssist)
    const kg = f ? row[f] ?? ph[f] ?? null : null
    const reps = row.reps ?? ph.reps ?? null
    const sec = row.durationSec ?? ph.durationSec ?? null
    if (lt === 'time' ? sec === null : reps === null || (kg === null && (weighted || lt === 'assisted'))) return null
    const edited = (['weightKg', 'assistKg', 'addedKg', 'reps', 'durationSec'] as const).some((k) => row[k] !== null && row[k] !== (ph[k] ?? null))
    const fresh = f && ph[f] == null && weighted
    const text = lt === 'time' ? timeLabel(sec)
      : f === 'assistKg' && kg ? `${formatNumber(kg)} kg de ayuda × ${reps}`
        : f === 'addedKg' ? (kg ? `+${formatNumber(kg)} kg × ${reps}` : `${reps} rep`)
          : lt === 'band' || kg === null ? `${reps} rep` : `${formatNumber(kg)}\u00a0kg${lt === 'dumbbell_each' ? '\u00a0c/u' : ''} × ${reps}`
    // Si hoy se ha hecho una serie con otro peso, las siguientes lo siguen: la sugerencia de antes ya no describe lo que se anotará.
    const target = f === 'weightKg' ? from?.targetWeightKg : f === 'assistKg' ? from?.targetAssistKg : f === 'addedKg' ? from?.targetAddedKg : undefined
    const opt = from ? optionFor(from, groupId) : null
    const carried = !edited && !opt?.on && f !== null && typeof target === 'number' && ph[f] != null && Math.abs((ph[f] as number) - target) > 0.005 && e.sets.some((x) => x.kind === 'work' && x.completed && x[f] === ph[f])
    return { kind: fresh || carried ? 'Hoy' : edited ? 'Editado' : 'Propuesta', text, carried }
  }
  const badges = [
    props.pair && (
      <button key="ss" className="badge accent" style={{ border: 0, cursor: 'pointer' }} onClick={() => props.onHelp('superset')} aria-label={`Superserie ${props.pair.first ? 'A1' : 'A2'} con ${props.pair.partnerName}: ${props.pair.kind === 'same' ? 'mismo músculo' : 'grupos distintos'}. Qué es`}>
        <Link2 size={12} aria-hidden /> Superserie {props.pair.first ? 'A1' : 'A2'}{props.pair.kind === 'same' ? ' · mismo músculo' : ''}
      </button>
    ),
    hasBlocks && <span key="bl" className="badge">Normal + {[...new Set(blocksOf(e.sets).map((x) => METHOD_LABEL[x.method as SetMethod]))].join(' + ')}</span>,
    e.unilateralSnapshot && <span key="un" className="badge">Por lado</span>,
    props.missing === 'badge' && <span key="ma" className="badge">Sin material aquí</span>,
 e.form === 'better' && <span key="fo" className="badge ok">Mejor técnica</span>,
    e.painFlag && <span key="pa" className="badge danger"><HeartPulse size={12} aria-hidden /> Molestia</span>,
    e.replacedFrom && <span key="su" className="badge">Sustituto</span>,
    props.roleLabel && <span key="ro" className="badge accent">{props.roleLabel}</span>,
  ].filter(Boolean)
  let workN = 0
  return (
    <section data-ex={e.uid} className={`card wk-ex ${props.current ? 'current' : ''} ${allDone ? 'done' : ''}`} aria-label={`${props.index + 1}. ${e.nameSnapshot}`}>
      <div className="wk-top">
        {!props.focus && (
          <button className="wk-photo" onClick={props.onDemo} aria-label="Ver cómo se hace"><Thumb exerciseId={e.exerciseId} /><span className="play" aria-hidden><Play size={12} /></span></button>
        )}
        <div className="grow stack-sm" style={{ gap: 2, minWidth: 0 }}>
          <h3>{props.index + 1}. {e.nameSnapshot}</h3>
          {p && <span className="small muted">{shortDose(p, ex)}</span>}
          {badges.length > 0 && <div className="row wrap" style={{ gap: 6 }}>{badges}</div>}
        </div>
        <button className="icon-btn" onClick={props.onMenu} aria-label={`Opciones de ${e.nameSnapshot}`}><Ellipsis /></button>
      </div>
      {props.focus && (
        <div className="wk-focus-demo">
          <DemoPlayer exerciseId={e.exerciseId} compact />
          <button className="btn ghost small" onClick={props.onDemo}>Ver cómo se hace</button>
        </div>
      )}
      {props.pinned && <span className="small pinned"><Pin size={14} aria-hidden /> {props.pinned}</span>}
      {(props.machine || props.fit || props.fitNote) && (
        <button className="wk-fit" onClick={props.onFit} aria-label={`Máquina y ajustes: ${[props.machine, props.fit, props.fitNote].filter(Boolean).join(', ')}`}><SlidersHorizontal size={14} aria-hidden /><span className="cut">{[props.machine, props.fit || props.fitNote].filter(Boolean).join(' · ')}</span></button>
      )}
      {props.missing === 'note' && <div className="note warn" style={{ marginTop: 8 }}><span className="small grow">Aquí no tienes el material de este ejercicio.</span><button className="btn small soft" onClick={props.onReplace}>Cambiar</button></div>}

      <div className="stack-sm" style={{ marginTop: 8, gap: 2 }}>
        {lastH && (past.same.length + past.other.length > 1 ? (
          <details className="wk-last">
            <summary>{lastLine}</summary>
            <ul className="small" aria-label="Últimas veces">
              {past.same.map((h) => <PastSets key={h.session.id + h.ex.uid} h={h} />)}
              {past.other.map(({ item, why }) => <PastSets key={item.session.id + item.ex.uid} h={item} why={why} />)}
            </ul>
          </details>
        ) : <span className="small">{lastLine}</span>)}
        {props.groups?.map(({ g, sug: gs }) => {
          const name = `${g.label ? GROUP_LABEL[g.label] : 'Grupo'} ${g.count}×${g.repMin}–${g.repMax}`
          return <Tip key={g.id} sug={gs} lt={lt} prefix={`${name}: `} proposal={proposalFor(g.id, gs)} label={`Sugerencia del grupo ${name}`} opt={optionFor(gs, g.id)} onOption={(o) => props.onOption(o, takers(o, g.id), g.id)} onRepeat={repeatFor(gs, g.id)} onHelp={props.onHelp} {...(g === props.groups?.[0].g ? { onWhySets: props.onWhySets, sets: p?.sets } : {})} />
        })}
        {sug && !props.groups && (
          <Tip sug={sug} lt={lt} proposal={proposalFor()} opt={optionFor(sug)} onOption={(o) => props.onOption(o, takers(o))} onRepeat={repeatFor(sug)} onSwitchVariant={props.onSwitchVariant} onHelp={props.onHelp} onWhySets={props.onWhySets} sets={p?.sets} />
        )}
      </div>

      {warmAll.length > 0 && (
        <button className="warm-head" aria-expanded={!folded} onClick={() => setWarmPick(!folded)}>
          <span>Calentamiento <strong className={warmDone === warmAll.length ? 'ok' : ''}>{warmDone} de {warmAll.length}</strong></span>
          <ChevronDown size={18} aria-hidden />
        </button>
      )}
      <div className={`set-grid ${cols}`} ref={grid}>
        <span className="hdr">Serie</span>
        {lt !== 'time' && !power && <span className="hdr" title={LOAD_LABEL[lt].help}>{kgLabel}{lt === 'dumbbell_each' && <small>cada una</small>}</span>}
        <span className="hdr">{cardio ? 'Min.' : lt === 'time' ? 'Seg.' : e.unilateralSnapshot ? 'Rep./lado' : 'Rep.'}</span>
        {power ? <span className="hdr">Datos</span> : lt !== 'time' ? <span className="hdr">RIR</span> : <span className="hdr" title="Esfuerzo percibido 0–10 (opcional)">Esf.</span>}
        <span className="hdr">Hecha</span>
        {e.sets.map((set, si) => {
          if (set.kind === 'work') workN++
          if (set.kind === 'warmup' && folded) return null
          if (isBlock(set)) {
            return (
              <BlockRow
                key={set.id}
                next={set.id === props.nextId}
                set={set}
                n={workN}
                lt={lt}
                exName={e.nameSnapshot}
                advice={blockAdvice(set, lt, history, formatNumber, { today: props.today, hold: noLoad })}
                startLoad={blockStartLoad}
                painAt={props.painAt}
                increments={props.increments}
                stepOverride={props.stepOverride}
                h={props.block}
                onHelp={() => props.onHelp(set.method as SetMethod)}
              />
            )
          }
          const tag = set.kind === 'warmup' ? 'C' : String(workN)
          const warmN = e.sets.slice(0, si + 1).filter((x) => x.kind === 'warmup').length
          const setName = set.kind === 'warmup' ? `calentamiento ${warmN}` : `serie ${workN}`
          const row = rows.get(set.id)
          const ph = set.kind === 'warmup' ? withoutBlanks(warmupPlaceholder(warmSteps, warmN - 1), set) : row?.ph ?? {}
          return (
            <SetRow
              key={set.id}
              setName={setName}
              set={set}
              lt={lt}
              cardio={cardio}
              power={power}
              onSport={() => props.onSport(set.id)}
              tag={tag}
              ph={ph}
              useAssist={useAssist}
              next={set.id === props.nextId}
              before={row?.before}
              prev={shortPrev(row?.before)}
              step={step}
              barKg={ex?.equipment.includes('ez_bar') ? 0 : props.increments.barKg}
              onSet={(patch) => props.onSet(set.id, patch)}
              onToggle={() => props.onToggle(e, set, ph)}
              onRir={() => props.onRir(set.id)}
              onEffort={() => props.onEffort(set.id)}
              onMenu={() => props.onSetMenu(set.id)}
            />
          )
        })}
      </div>
      {(() => {
        // E02: una sola fila bajo la tabla; solo toca la serie que toca y está pendiente. No marca ni abre el teclado.
        const aset = e.sets.find((x) => x.id === props.nextId && !x.completed && !isBlock(x))
        if (!aset || cardio || power) return null
        const aph = aset.kind === 'warmup' ? withoutBlanks(warmupPlaceholder(warmSteps, e.sets.filter((x) => x.kind === 'warmup').findIndex((x) => x.id === aset.id)), aset) : rows.get(aset.id)?.ph ?? {}
        const f = lt === 'assisted' || (lt === 'bodyweight' && useAssist) ? 'assistKg' : lt === 'bodyweight' ? 'addedKg' : 'weightKg'
        const kgShown = lt === 'time' || lt === 'band' ? null : aset[f] ?? aph[f] ?? (f === 'addedKg' ? 0 : null)
        const repShown = lt === 'time' ? null : aset.reps ?? aph.reps ?? null
        const bar = ex?.equipment.includes('ez_bar') ? 0 : props.increments.barKg
        const canKg = step !== null && kgShown !== null
        if (!canKg && repShown === null) return null
        const openAdjust = () => step !== null && props.onAdjust({
          name: e.nameSnapshot, setName: sn, setId: aset.id, smith: !!ex?.equipment.includes('smith'), side: e.unilateralSnapshot, field: f, kg: kgShown, step, lt, barKg: bar,
          // Solo las que hoy llevan lo propuesto: ni las escritas a mano ni las que ya iban con otro peso.
          others: aset.kind === 'warmup' ? [] : pendingRows.filter((x) => x.id !== aset.id && x[f] === null && x.side === aset.side && rows.get(x.id)?.groupId === rows.get(aset.id)?.groupId && (rows.get(x.id)?.ph[f] ?? null) === (aph[f] ?? null)).map((x) => ({ id: x.id, n: e.sets.filter((y) => y.kind === 'work').findIndex((y) => y.id === x.id) + 1 })),
        })
        const sn = aset.kind === 'warmup' ? `calentamiento ${e.sets.filter((x) => x.kind === 'warmup').findIndex((x) => x.id === aset.id) + 1}` : `serie ${e.sets.filter((x) => x.kind === 'work').findIndex((x) => x.id === aset.id) + 1}`
        return (
          <div className="wk-adjust" role="group" aria-label={`Ajuste rápido, ${sn}`}>
            {canKg && step !== null && kgShown !== null ? (
              <div className="grp">
                <button className="btn" disabled={bumpWeight(kgShown, -1, step, lt, bar) === kgShown} onClick={() => props.onSet(aset.id, { [f]: bumpWeight(kgShown, -1, step, lt, bar) })} aria-label={`Ajuste: −${formatNumber(step)} kg, ${sn}`}>−</button>
                <button className="mid num" onClick={openAdjust} aria-label={`Ajustar el peso con detalle, ${sn}`}>{formatNumber(step)} kg</button>
                <button className="btn" onClick={() => props.onSet(aset.id, { [f]: bumpWeight(kgShown, 1, step, lt, bar) })} aria-label={`Ajuste: +${formatNumber(step)} kg, ${sn}`}>+</button>
              </div>
            ) : <span />}
            {repShown !== null ? (
              <div className="grp">
                <button className="btn" disabled={repShown <= 0} onClick={() => props.onSet(aset.id, { reps: repShown - 1 })} aria-label={`Ajuste: −1 repetición, ${sn}`}>−</button>
                <span className="mid num">1 rep</span>
                <button className="btn" onClick={() => props.onSet(aset.id, { reps: repShown + 1 })} aria-label={`Ajuste: +1 repetición, ${sn}`}>+</button>
              </div>
            ) : <span />}
          </div>
        )
      })()}
      {(cardio || (e.exerciseId === 'paseo_granjero')) && (() => {
        const work = e.sets.filter((x) => x.kind === 'work')
        const row = work.find((x) => x.id === props.nextId && !x.completed) ?? work.find((x) => !x.completed) ?? work[work.length - 1]
        return row ? <SportBar set={row} setName={`serie ${work.indexOf(row) + 1}`} exerciseId={e.exerciseId} kind={cardio ? 'cardio' : 'power'} onOpen={() => props.onSport(row.id)} /> : null
      })()}
      {lt === 'time' && (() => {
        const row = e.sets.find((x) => x.id === props.effort) ?? e.sets.find((x) => x.id === props.nextId && !x.completed) ?? e.sets.find((x) => x.kind === 'work' && !x.completed)
        if (!row) return null
        const same = e.sets.filter((x) => x.kind === row.kind)
        // Con intervalos previstos, el cronómetro que toca es el suyo; en el resto del cardio están los dos.
        if (props.runningIntervals || (cardio && p?.cardio?.intervals)) return props.intervals(row.id)
        const panel = props.effortPanel(row.id, `${row.kind === 'warmup' ? 'calentamiento' : 'serie'} ${same.indexOf(row) + 1}`, rows.get(row.id)?.ph.durationSec ?? p?.timeMaxSec ?? null)
        return cardio && !props.effort ? <>{panel}{props.intervals(row.id)}</> : panel
      })()}
      <div className="row wk-actions">
        <button className="btn ghost small" onClick={props.onAddSet}><Plus size={17} /> Serie</button>
        {lt === 'barbell_total' && <button className="btn ghost small" onClick={() => props.onPlates(kgOf(nextRow()) ?? workTarget ?? null)}><Disc3 size={17} /> Discos</button>}
        {props.onLater && <button className="btn ghost small" onClick={props.onLater}><CornerDownRight size={17} /> Más tarde</button>}
        <button className="icon-btn" onClick={() => showNotes[1](!showNotes[0])} aria-label="Nota de hoy"><StickyNote size={18} /></button>
      </div>
      {(showNotes[0] || e.notes) && (
        <textarea className="input" aria-label={`Nota de esta sesión: ${e.nameSnapshot}`} maxLength={1000} value={e.notes} onChange={(ev) => props.onNotes(ev.target.value)} placeholder="Solo para hoy. Para verla siempre: ⋯ → Nota fija" />
      )}
    </section>
  )
}

/** Lo de la última vez en esa misma serie, solo si cabe en la columna: «65×6», «40 s». */
const shortPrev = (before?: string): string | undefined => (before && before.length <= 8 && !before.includes('(') ? before.replace('×', '\u200a×\u200a') : undefined)

interface BlockHandlers {
  draft: (setId: string, patch: { weightKg?: number | null; reps?: number | null; rir?: number | null }) => void
  register: (setId: string, suggestedKg: number | null) => void
  next: (setId: string) => void
  end: (setId: string) => void
  extra: (setId: string) => void
  undo: (setId: string) => void
  menu: (setId: string) => void
  rir: (setId: string) => void
}

/**
 * Bloque especial tramo a tramo: tramo actual, carga SUGERIDA para el siguiente, repeticiones reales y RIR opcional.
 * «Registrar tramo» guarda en el momento; «Continuar bajada»/«Empezar miniserie» marca el inicio del siguiente (la pausa
 * real se calcula con esas marcas); «Terminar bloque» cierra sin inventar lo pendiente. El descanso habitual llega al final.
 */
function BlockRow({ set, next, n, lt, exName, advice, startLoad, painAt, increments, stepOverride, h, onHelp }: { set: SetEntry; next?: boolean; n: number; lt: LoadType; exName: string; advice: BlockAdvice; startLoad: number | null; painAt: number | null; increments: Increments; stepOverride?: number; h: BlockHandlers; onHelp: () => void }) {
  const b = set.block
  if (!b || !set.method) return null
  const method = set.method
  const segs = b.segments
  const [one] = NEXT_NAME[method]
  const label = (i: number) => (i === 0 ? 'Tramo inicial' : `${method === 'drop' ? 'Bajada' : 'Miniserie'} ${i}`)
  const prev = segs[segs.length - 1]
  const prevLoad = prev ? segmentLoad(prev, lt) : null
  /** Molestó después del último tramo: el siguiente tampoco lleva peso puesto. */
  const held = !!prev && !afterPain(painAt, prev.completedAt)
  const drop = method === 'drop' && prev && !held ? dropSuggestion(prevLoad, lt, increments, stepOverride, b.target.dropPct) : null
  const suggested = lt === 'band' || held ? null : segs.length === 0 ? advice.firstLoad ?? startLoad : method === 'drop' ? drop?.kg ?? null : prevLoad
  const range = segs.length === 0 ? [b.target.firstRepMin, b.target.firstRepMax] : [b.target.nextRepMin, b.target.nextRepMax]
  const draft = b.draft ?? { weightKg: null, reps: null, rir: null }
  const registering = canRegister(set)
  const waiting = !b.ended && segs.length > 0 && segs.length < b.plannedSegments && b.nextStartedAt === null
  const modified = blockModified(set, lt)
  const typedLoad = draft.weightKg ?? suggested
  const notLower = method === 'drop' && segs.length > 0 && prevLoad !== null && typedLoad !== null && (lt === 'assisted' ? typedLoad <= prevLoad : typedLoad >= prevLoad)
  const loadField = lt === 'assisted' ? 'Asistencia en kg' : lt === 'bodyweight' ? 'Lastre en kg (opcional)' : LOAD_LABEL[lt].field
  const fmt = (v: number | null | undefined) => (v === null || v === undefined ? '' : formatNumber(v))
  const segText = (i: number) => {
    const sg = segs[i]
    const load = segmentLoad(sg, lt)
    const loadTxt = lt === 'band' ? '' : lt === 'bodyweight' ? (load ? `+${formatNumber(load)} kg · ` : '') : lt === 'assisted' ? `asist. ${formatNumber(load)} kg · ` : `${formatNumber(load)} kg${lt === 'dumbbell_each' ? '\u00a0c/u' : ''} × `
    return `${loadTxt}${sg.reps ?? '—'}${lt === 'band' || lt === 'bodyweight' || lt === 'assisted' ? ' rep' : ''}${sg.rir !== null ? ` · RIR ${sg.rir}` : ''}${sg.pauseSec !== null ? ` · ${method === 'drop' ? 'cambio' : 'pausa'} ${sg.pauseSec} s` : ''}`
  }
  return (
    <div className={`block-row stack-sm${next ? ' next' : ''}`} role="group" aria-label={`${METHOD_LABEL[method]}, bloque ${n} de ${exName}`}>
      <div className="row" style={{ gap: 8 }}>
        <button className="set-tag block" onClick={() => h.menu(set.id)} aria-label={`Opciones del bloque ${n}`}>{method === 'drop' ? 'D' : 'RP'}</button>
        <strong className="grow small">{METHOD_LABEL[method]} · {b.plannedSegments} tramos{b.ended === 'early' ? ' · terminado antes' : b.ended ? ' · hecho' : ''}</strong>
        <button className="icon-btn" onClick={onHelp} aria-label={`Qué es: ${METHOD_LABEL[method]}`}><CircleHelp size={18} /></button>
      </div>
      {advice.last && segs.length === 0 && (
        <span className="tiny muted">Última vez ({formatDateShort(advice.last.date)}): {advice.last.text}.{advice.diff ? ` ${advice.diff}` : ''}</span>
      )}
      {segs.length > 0 && (
        <ol className="segs small" aria-label="Tramos registrados">
          {segs.map((sg, i) => <li key={sg.id}><span className="muted">{label(i)}:</span> <span className="num">{segText(i)}</span></li>)}
        </ol>
      )}
      {registering && (
        <div className="stack-sm">
          <span className="small">
            <strong>{label(segs.length)}</strong> · {range[0]}–{range[1]} rep, RIR {b.target.rirMin}–{b.target.rirMax}
            {method === 'drop' && segs.length > 0 && (drop ? ` · baja a ${formatNumber(drop.kg)} kg (−${drop.pct} %)` : ' · escribe tú el peso')}
            {method === 'rest_pause' && segs.length > 0 && (held ? ' · más suave que antes' : ' · con el mismo peso')}
          </span>
          <div className="row" style={{ gap: 6 }}>
            {lt !== 'band' && <DecimalInput label={`${loadField}, ${label(segs.length).toLowerCase()} del bloque ${n}`} value={draft.weightKg} onChange={(v) => h.draft(set.id, { weightKg: v })} placeholder={fmt(suggested)} max={KG_MAX} />}
            <DecimalInput label={`Repeticiones, ${label(segs.length).toLowerCase()} del bloque ${n}`} integer value={draft.reps} onChange={(v) => h.draft(set.id, { reps: v })} placeholder={`${range[0]}–${range[1]}`} max={200} />
            <button className={`rir-btn ${draft.rir !== null ? 'set' : ''}`} style={{ width: 64, flex: 'none' }} onClick={() => h.rir(set.id)} aria-label={`RIR, ${label(segs.length).toLowerCase()} del bloque ${n}: ${draft.rir ?? 'sin anotar'}`}>{draft.rir === null ? 'RIR' : draft.rir >= 5 ? '5+' : draft.rir}</button>
          </div>
          {notLower && <span className="tiny" style={{ color: 'var(--warn)' }}>No baja respecto al tramo anterior: se guarda, pero no se comparará con otros días.</span>}
          <div className="row" style={{ gap: 6 }}>
            <button className="btn primary small grow" disabled={draft.reps === null} onClick={() => h.register(set.id, suggested)}>Registrar tramo</button>
            {segs.length > 0 && <button className="btn soft small" onClick={() => h.end(set.id)}>Terminar bloque</button>}
          </div>
        </div>
      )}
      {waiting && (
        <div className="stack-sm">
          <span className="small">{method === 'drop' ? (drop ? `Baja a ${formatNumber(drop.kg)} kg (−${drop.pct} %) y sigue.` : 'Baja el peso y sigue.') : held ? 'Te ha molestado: si sigues, más suave.' : `Descansa ${b.target.pauseSec ?? RP_PAUSE_SEC} s y sigue con el mismo peso.`}</span>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn primary small grow" onClick={() => h.next(set.id)}>{method === 'drop' ? 'Continuar bajada' : 'Empezar miniserie'}</button>
            <button className="btn soft small grow" onClick={() => h.end(set.id)}>Terminar bloque</button>
          </div>
        </div>
      )}
      {b.ended && (
        <span className="small">{b.ended === 'complete' ? 'Bloque completo.' : 'Terminado antes: queda guardado lo que hiciste.'}{modified ? ' Lo cambiaste, así que no se compara con otros días.' : ''}</span>
      )}
      {(segs.length > 0 || (b.ended === 'complete' && b.plannedSegments < MAX_SEGMENTS)) && (
        <div className="row wrap" style={{ gap: 6 }}>
          {segs.length > 0 && <button className="btn ghost small" onClick={() => h.undo(set.id)}>Deshacer último tramo</button>}
          {b.ended === 'complete' && b.plannedSegments < MAX_SEGMENTS && <button className="btn ghost small" onClick={() => h.extra(set.id)}>Otra {one} (opcional)</button>}
        </div>
      )}
    </div>
  )
}

/** Opciones de un bloque: ayuda, volver a series normales (si no ha empezado), otra bajada/miniserie, lado, quitar. */
function BlockMenu({ target, session, onClose, update, onHelp, onExtra }: { target: { exUid: string; setId: string } | null; session: Session; onClose: () => void; update: Upd; onHelp: (k: SetMethod) => void; onExtra: (exUid: string, setId: string) => void }) {
  const e = session.exercises.find((x) => x.uid === target?.exUid)
  const set = e?.sets.find((x) => x.id === target?.setId)
  const b = set?.block
  const open = !!target && !!b && !!set?.method
  return (
    <Sheet open={open} onClose={onClose} title={set?.method ? `Bloque ${METHOD_LABEL[set.method].toLowerCase()}` : 'Bloque'}>
      {e && set && b && set.method && (
        <div className="list">
          <button className="list-item" onClick={() => { onClose(); onHelp(set.method as SetMethod) }}><CircleHelp size={20} /> Qué es y cómo se registra</button>
          {!b.segments.length && (
            <button className="list-item" onClick={() => { update((x) => ({ ...x, exercises: x.exercises.map((ee) => (ee.uid === e.uid ? revertBlock(ee, set.id) ?? ee : ee)) }), 'Vuelta a series normales'); onClose() }}>
              <Repeat size={20} /> Hacer series normales ({b.replaces ?? 1} {(b.replaces ?? 1) === 1 ? 'serie' : 'series'})
            </button>
          )}
          {!b.ended && b.plannedSegments < MAX_SEGMENTS && (
            <button className="list-item" onClick={() => { onExtra(e.uid, set.id); onClose() }}><Plus size={20} /> Añadir otra {NEXT_NAME[set.method][0]} (máximo {MAX_SEGMENTS} tramos)</button>
          )}
          {e.unilateralSnapshot && (
            <div className="seg" style={{ margin: '8px 0' }}>
              {(['both', 'left', 'right'] as const).map((sd) => (
                <button key={sd} aria-pressed={set.side === sd} onClick={() => update((x) => ({ ...x, exercises: x.exercises.map((ee) => (ee.uid === e.uid ? { ...ee, sets: ee.sets.map((st) => (st.id === set.id ? { ...st, side: sd } : st)) } : ee)) }))}>{sd === 'both' ? 'Ambos' : sd === 'left' ? 'Izquierdo' : 'Derecho'}</button>
              ))}
            </div>
          )}
          {!b.segments.length && (
            <button className="list-item" style={{ color: 'var(--danger)' }} onClick={() => { update((x) => ({ ...x, exercises: x.exercises.map((ee) => (ee.uid === e.uid ? { ...ee, sets: ee.sets.filter((st) => st.id !== set.id) } : ee)) }), 'Bloque quitado'); onClose() }}><Trash2 size={20} /> Quitar este bloque</button>
          )}
          {b.segments.length > 0 && <p className="tiny muted" style={{ padding: '8px 4px' }}>Si te equivocaste, usa «Deshacer último tramo».</p>}
        </div>
      )}
    </Sheet>
  )
}

/** «Reorganizar trabajo pendiente»: dos series normales aún no hechas pasan a ser un bloque. Antes/después y sin prometer equivalencias. */
function ReorganizeSheet({ uid, session, onClose, update }: { uid: string | null; session: Session; onClose: () => void; update: Upd }) {
  const e = session.exercises.find((x) => x.uid === uid)
  const [method, setMethod] = useState<SetMethod>('drop')
  if (!e) return <Sheet open={false} onClose={onClose} title="" >{null}</Sheet>
  const pend = pendingConventional(e)
  const methods = (['drop', 'rest_pause'] as SetMethod[]).filter((m) => canUseMethod(m, e.loadTypeSnapshot))
  const m = methods.includes(method) ? method : methods[0]
  const inPair = supersetPartner(session.exercises, e.uid) >= 0
  const reason = inPair ? 'En una superserie no se añaden bloques: sepárala primero.' : !methods.length ? 'Este ejercicio va por tiempo: no admite bloques.' : pend.length < 2 ? 'Hacen falta dos series sin hacer.' : null
  return (
    <Sheet open={!!uid} onClose={onClose} title="Juntar dos series en un bloque">
      <div className="stack">
        {methods.length > 1 && (
          <div className="seg" role="group" aria-label="Método">
            {methods.map((x) => <button key={x} aria-pressed={m === x} onClick={() => setMethod(x)}>{METHOD_LABEL[x]}</button>)}
          </div>
        )}
        <div className="card flat tight small" style={{ background: 'var(--surface-2)' }}>
          <div>Ahora: {pend.length} {pend.length === 1 ? 'serie pendiente' : 'series pendientes'}.</div>
          <div>Quedaría: {Math.max(0, pend.length - 2) ? `${pend.length - 2} ${pend.length - 2 === 1 ? 'serie normal' : 'series normales'} + ` : ''}1 bloque {m ? METHOD_LABEL[m].toLowerCase() : ''}.</div>
        </div>
        <p className="small muted">Ahorra tiempo, pero no es exactamente lo mismo.</p>
        {reason ? <p className="small" role="alert">{reason}</p> : (
          <button className="btn primary" onClick={() => { update((x) => ({ ...x, exercises: x.exercises.map((ee) => (ee.uid === e.uid ? reorganizePending(ee, m) ?? ee : ee)) }), 'Dos series juntadas en un bloque'); onClose() }}>Juntarlas en un bloque {METHOD_LABEL[m].toLowerCase()}</button>
        )}
      </div>
    </Sheet>
  )
}

/** «40×10»; si se apuntó por lados, con la misma letra que su fila: «40×10 I». */
function describeSet(x: SetEntry, lt: LoadType, exerciseId = ''): string {
  if (isCardio(exerciseId)) return cardioText(x, exerciseId)
  if (isPower(exerciseId) || x.power) { const extra = powerText(x.power); return [lt === 'time' ? timeLabel(x.durationSec) : `${x.reps ?? '—'} rep`, extra].filter(Boolean).join(' · ') }
  const reps = x.reps ?? '?'
  const what = lt === 'time' ? timeLabel(x.durationSec)
    : lt === 'assisted' ? `${reps} (asist. ${formatNumber(x.assistKg ?? x.weightKg)} kg)`
    : lt === 'bodyweight' ? (x.assistKg ? `${reps} (asist. ${formatNumber(x.assistKg)})` : x.addedKg ? `${reps} (+${formatNumber(x.addedKg)} kg)` : `${reps}`)
    : lt === 'band' ? `${reps}${x.bandLabel ? ` (${x.bandLabel})` : ''}`
    : `${formatNumber(x.weightKg)}×${reps}`
  return `${what}${sideMark(x)}`
}

/** Una serie de los últimos días, tal como se apuntó: fecha, peso × repeticiones y RIR si lo hay. */
function PastSets({ h, why }: { h: HistoryItem; why?: string }) {
  const lt = h.ex.loadTypeSnapshot
  const done = conventionalWork(h.ex.sets).filter((x) => x.completed)
  const sets = done.map((x) => describeSet(x, lt, h.ex.exerciseId))
  // Igual en todas: una cifra. Distinto: en el mismo orden que las series, con «–» donde no se apuntó.
  const rirs = lt === 'time' || done.every((x) => x.rir === null) ? [] : done.map((x) => (x.rir === null ? '–' : x.rir >= 5 ? '5+' : String(x.rir)))
  const rir = !rirs.length ? '' : `RIR ${new Set(rirs).size === 1 ? rirs[0] : rirs.join('/')}`
  const blocks = blocksOf(h.ex.sets).filter((x) => x.completed).map((x) => `${METHOD_LABEL[x.method as SetMethod].toLowerCase()}: ${blockText(x, lt, formatNumber)}`)
  return (
    <li>
      <span className="muted">{why ? `También ${why} · ` : ''}{formatDateShort(h.date)}: </span>
      <span className="num">{[...sets, ...blocks].join(' · ') || '—'}</span>{rir && <span className="muted" style={{ whiteSpace: 'nowrap' }}> · {rir}</span>}
    </li>
  )
}

function SetRow({ set, setName, lt, cardio, power, onSport, tag, ph, useAssist, next, before, prev, step, barKg, onSet, onToggle, onRir, onEffort, onMenu }: { set: SetEntry; setName: string; lt: LoadType; cardio: boolean; power: boolean; onSport: () => void; tag: string; ph: Partial<SetEntry>; useAssist: boolean; next: boolean; /** Lo que se hizo en esta misma serie la última vez. */ before?: string; /** Lo mismo, en corto, bajo el número de la serie. */ prev?: string; step: number | null; barKg: number; onSet: (p: Partial<SetEntry>) => void; onToggle: () => void; onRir: () => void; onEffort: () => void; onMenu: () => void }) {
  const fmt = (n: number | null | undefined) => (n === null || n === undefined ? '' : formatNumber(n))
  const sideTxt = sideMark(set)
  const cls = `num-input${set.completed ? ' done' : ''}`
  const assist = lt === 'assisted' || (lt === 'bodyweight' && useAssist)
  const field = assist ? 'assistKg' : lt === 'bodyweight' ? 'addedKg' : 'weightKg'
  // Los botones − y + salen al tocar el peso o las repeticiones y trabajan sobre lo que se ve: lo escrito o lo propuesto.
  const [editing, setEditing] = useState<'load' | 'reps' | null>(null)
  const hide = useRef(0)
  useEffect(() => () => window.clearTimeout(hide.current), [])
  const onEditing = (what: 'load' | 'reps') => (on: boolean) => {
    window.clearTimeout(hide.current)
    if (on) setEditing(what)
    else hide.current = window.setTimeout(() => setEditing(null), 250)
  }
  const shown = set[field] ?? ph[field] ?? (field === 'addedKg' ? 0 : null)
  const reps = set.reps ?? ph.reps ?? null
  const toReps = () => document.getElementById(fieldId(set.id, 'reps'))?.focus()
  const bump = (dir: 1 | -1) => { if (step && shown !== null) onSet({ [field]: bumpWeight(shown, dir, step, lt, barKg) }) }
  return (
    <div className={`set-line${next ? ' next' : ''}${set.completed ? ' done' : ''}${set.kind === 'warmup' ? ' warm' : ''}`} data-set={set.id}>
      <button className={`set-tag ${set.kind === 'warmup' ? 'warm' : ''}`} onClick={onMenu} aria-label={`Opciones de ${setName}${prev ? `. La última vez, ${prev}` : ''}`}><span>{tag}{sideTxt}</span>{prev && <span className="prev" aria-hidden>{prev}</span>}</button>
      {lt === 'time' ? (
        <>
          {cardio
            ? <DecimalInput className={cls} id={fieldId(set.id, 'durationSec')} label={`Minutos, ${setName}`} value={set.durationSec === null ? null : Math.round(set.durationSec / 6) / 10} onChange={(v) => onSet({ durationSec: v === null ? null : Math.round(v * 60) })} placeholder={fmt(ph.durationSec ? Math.round(ph.durationSec / 6) / 10 : null)} max={300} />
            : <DecimalInput className={cls} id={fieldId(set.id, 'durationSec')} label={`Segundos, ${setName}`} integer value={set.durationSec} onChange={(v) => onSet({ durationSec: v })} placeholder={fmt(ph.durationSec)} max={3600} />}
          {power ? <DataBtn set={set} setName={setName} onClick={onSport} /> : <button className={`rir-btn ${set.effort !== null && set.effort !== undefined ? 'set' : ''}`} onClick={onEffort} aria-label={`Esfuerzo percibido ${setName}: ${set.effort ?? 'sin anotar'}`}>{set.effort === null || set.effort === undefined ? '—' : set.effort}</button>}
        </>
      ) : power ? (
        <>
          <DecimalInput className={cls} id={fieldId(set.id, 'reps')} label={`Repeticiones, ${setName}`} integer value={set.reps} onChange={(v) => onSet({ reps: v })} placeholder={fmt(ph.reps)} max={100} />
          <DataBtn set={set} setName={setName} onClick={onSport} />
        </>
      ) : (
        <>
          {lt === 'band' ? (
            <input className="num-input" style={{ fontSize: '0.95rem' }} aria-label={`Banda (color o nivel), ${setName}`} maxLength={20} value={set.bandLabel ?? ''} onChange={(e) => onSet({ bandLabel: e.target.value || null })} placeholder="color" />
          ) : lt === 'assisted' || (lt === 'bodyweight' && useAssist) ? (
            <DecimalInput className={cls} id={fieldId(set.id, 'assistKg')} label={`Asistencia en kg, ${setName}`} value={set.assistKg} onChange={(v) => onSet({ assistKg: v })} placeholder={fmt(ph.assistKg)} max={KG_MAX} onEditing={onEditing('load')} onNext={toReps} />
          ) : lt === 'bodyweight' ? (
            <DecimalInput className={cls} label={`Lastre en kg (opcional), ${setName}`} value={set.addedKg} onChange={(v) => onSet({ addedKg: v })} placeholder={ph.addedKg ? fmt(ph.addedKg) : '0'} max={KG_MAX} onEditing={onEditing('load')} onNext={toReps} />
          ) : (
            <DecimalInput className={cls} id={fieldId(set.id, 'weightKg')} label={`${LOAD_LABEL[lt].field}, ${setName}`} value={set.weightKg} onChange={(v) => onSet({ weightKg: v })} placeholder={fmt(ph.weightKg)} max={KG_MAX} onEditing={onEditing('load')} onNext={toReps} />
          )}
          <DecimalInput className={cls} id={fieldId(set.id, 'reps')} label={`Repeticiones, ${setName}`} integer value={set.reps} onChange={(v) => onSet({ reps: v })} placeholder={fmt(ph.reps)} max={500} onEditing={onEditing('reps')} />
          <button className={`rir-btn ${set.rir !== null ? 'set' : ''}`} onClick={onRir} aria-label={`RIR ${setName}: ${set.rir ?? 'sin anotar'}`}>{set.rir === null ? '—' : set.rir >= 5 ? '5+' : set.rir}</button>
        </>
      )}
      <button className="set-done" aria-pressed={set.completed} aria-current={next ? 'step' : undefined} onClick={onToggle} aria-label={set.completed ? `Desmarcar ${setName}` : `Marcar ${setName} como hecha`}>
        {set.completed || next ? <Check aria-hidden /> : <Circle aria-hidden />}
      </button>
      {editing === 'reps' && reps !== null && (
        <div className="kg-steps" onMouseDown={(ev) => ev.preventDefault()}>
          <button className="btn soft small" disabled={reps <= 0} onClick={() => onSet({ reps: reps - 1 })} aria-label={`Una repetición menos, ${setName}`}>− 1</button>
          <button className="btn soft small" onClick={() => onSet({ reps: reps + 1 })} aria-label={`Una repetición más, ${setName}`}>+ 1</button>
          {before && <span className="tiny muted">la última vez, {before}</span>}
        </div>
      )}
      {editing === 'load' && step !== null && shown !== null && (
        // Al pulsarlos no se pierde el cursor: el teclado se queda como estaba.
        <div className="kg-steps" onMouseDown={(ev) => ev.preventDefault()}>
          <button className="btn soft small" disabled={bumpWeight(shown, -1, step, lt, barKg) === shown} onClick={() => bump(-1)} aria-label={`Bajar ${formatNumber(step)} kg, ${setName}`}>− {formatNumber(step)}</button>
          <button className="btn soft small" onClick={() => bump(1)} aria-label={`Subir ${formatNumber(step)} kg, ${setName}`}>+ {formatNumber(step)}</button>
          <span className="tiny muted grow">{stepNote(lt, step, assist)}</span>
          <button className="btn ghost small" onClick={toReps} aria-label={`Pasar a las repeticiones, ${setName}`}>Rep. <ArrowRight size={16} aria-hidden /></button>
        </div>
      )}
    </div>
  )
}

/** «Datos» de un salto o un lanzamiento: enseña la altura o los metros si se han apuntado. */
function DataBtn({ set, setName, onClick }: { set: SetEntry; setName: string; onClick: () => void }) {
  const p = set.power
  const text = p?.heightCm ? `${formatNumber(p.heightCm)} cm` : p?.distanceM ? `${formatNumber(p.distanceM)} m` : p?.loadKg ? `${formatNumber(p.loadKg)} kg` : p?.quality ? ['', 'Floja', 'Normal', 'Buena'][p.quality] : null
  return <button className={`rir-btn data ${text ? 'set' : ''}`} onClick={onClick} aria-label={`Datos de ${setName}: ${text ?? 'sin anotar'}`}>{text ?? '+'}</button>
}

function SetMenu({ target, session, onClose, update, onHelp }: { target: { exUid: string; setId: string } | null; session: Session; onClose: () => void; update: Upd; onHelp: (k: SetMethod) => void }) {
  const e = session.exercises.find((x) => x.uid === target?.exUid)
  const set = e?.sets.find((x) => x.id === target?.setId)
  const upd = (patch: Partial<SetEntry>) => target && update((x) => ({ ...x, exercises: x.exercises.map((ee) => (ee.uid === target.exUid ? { ...ee, sets: ee.sets.map((st) => (st.id === target.setId ? { ...st, ...patch } : st)) } : ee)) }))
  return (
    <Sheet open={!!target && !!set} onClose={onClose} title="Serie">
      {e && set && (
        <div className="stack">
          <span className="label">Tipo de serie</span>
          <div className="seg">
            <button aria-pressed={set.kind === 'warmup'} onClick={() => upd({ kind: 'warmup' })}>Calentamiento</button>
            <button aria-pressed={set.kind === 'work'} onClick={() => upd({ kind: 'work' })}>Trabajo</button>
          </div>
          {set.kind === 'work' && !set.completed && (() => {
            const inPair = supersetPartner(session.exercises, e.uid) >= 0
            const methods = (['drop', 'rest_pause'] as SetMethod[]).filter((m) => canUseMethod(m, e.loadTypeSnapshot))
            if (!methods.length) return null
            return (
              <div className="stack-sm">
                <span className="label">Alargar esta serie</span>
                {inPair ? <p className="tiny muted">Primero separa la superserie, en las opciones del ejercicio.</p> : methods.map((m) => (
                  <button key={m} className="btn soft small" style={{ justifyContent: 'flex-start' }} onClick={() => { update((x) => ({ ...x, exercises: x.exercises.map((ee) => (ee.uid === e.uid ? extendSet(ee, set.id, m) ?? ee : ee)) }), `Serie convertida en bloque ${METHOD_LABEL[m].toLowerCase()}`); onClose() }}>
                    {m === 'drop' ? 'Bajar el peso y seguir (descendente)' : 'Parar unos segundos y seguir (rest-pause)'}
                  </button>
                ))}
                <p className="tiny muted">Es trabajo de más. <button className="link" style={{ padding: 0, border: 0, background: 'none', color: 'var(--accent-strong)', textDecoration: 'underline', cursor: 'pointer' }} onClick={() => { onClose(); onHelp(methods[0]) }}>¿Qué es?</button></p>
              </div>
            )
          })()}
          {e.unilateralSnapshot && (
            <>
              <span className="label">Lado</span>
              <div className="seg">
                <button aria-pressed={set.side === 'both'} onClick={() => upd({ side: 'both' })}>Ambos / alterno</button>
                <button aria-pressed={set.side === 'left'} onClick={() => upd({ side: 'left' })}>Izquierdo</button>
                <button aria-pressed={set.side === 'right'} onClick={() => upd({ side: 'right' })}>Derecho</button>
              </div>
            </>
          )}
          <details className="more">
            <summary>Más campos (tiempo, distancia)</summary>
            <div className="row" style={{ paddingTop: 8 }}>
              <label className="stack-sm grow"><span className="tiny muted">Tiempo (s)</span><DecimalInput label="Tiempo en segundos" integer value={set.durationSec} onChange={(v) => upd({ durationSec: v })} max={36000} /></label>
              <label className="stack-sm grow"><span className="tiny muted">Distancia (m)</span><DecimalInput label="Distancia en metros" value={set.distanceM} onChange={(v) => upd({ distanceM: v })} max={100000} /></label>
            </div>
          </details>
          <div className="row">
            <button className="btn soft grow" onClick={() => { update((x) => ({ ...x, exercises: x.exercises.map((ee) => { if (ee.uid !== e.uid) return ee; const i = ee.sets.findIndex((st) => st.id === set.id); const copy = { ...pendingAgain(set, painSince(x.exercises, e.exerciseId)), id: newId('set') }; const sets = [...ee.sets]; sets.splice(i + 1, 0, copy); return { ...ee, sets } }) })); onClose() }}><Copy size={16} /> Duplicar</button>
            <button className="btn soft danger grow" onClick={() => { update((x) => ({ ...x, exercises: x.exercises.map((ee) => (ee.uid === e.uid ? { ...ee, sets: ee.sets.filter((st) => st.id !== set.id) } : ee)) }), 'Serie eliminada'); onClose() }}><Trash2 size={16} /> Eliminar</button>
          </div>
        </div>
      )}
    </Sheet>
  )
}

function ExerciseMenu({ uid, session, assisted, onClose, update, onReplace, onNote, onVariant, available, onReorganize, onHelp, onContext, onBusy, canLater, onLater }: { uid: string | null; session: Session; assisted: (e: SessionExercise) => boolean; onClose: () => void; update: Upd; onReplace: (uid: string) => void; onNote: (exerciseId: string) => void; onVariant: (uid: string, exerciseId: string) => void; available: (id: string) => boolean; onReorganize: (uid: string) => void; onHelp: (k: Help) => void; onContext: (uid: string) => void; onBusy: (uid: string) => void; canLater: (e: SessionExercise) => boolean; onLater: (uid: string) => void }) {
  const idx = session.exercises.findIndex((x) => x.uid === uid)
  const e = session.exercises[idx]
  const isBw = e?.loadTypeSnapshot === 'bodyweight'
  const move = (d: number) => update((x) => { const l = [...x.exercises]; const [it] = l.splice(idx, 1); l.splice(idx + d, 0, it); return { ...x, exercises: l } })
  const usingAssist = !!e && assisted(e)
  return (
    <Sheet open={!!e} onClose={onClose} title={e?.nameSnapshot}>
      {e && (
        <div className="list">
          <button className="list-item" onClick={() => onReplace(e.uid)}><Repeat size={20} /> Cambiar por otro ejercicio</button>
          {e.sets.some((x) => x.kind === 'work' && !x.completed) && <button className="list-item" onClick={() => onBusy(e.uid)}><Users size={20} /> Equipo ocupado…</button>}
          {canLater(e) && <button className="list-item" onClick={() => { onLater(e.uid); onClose() }}><CornerDownRight size={20} /> Hacer después (máquina ocupada)</button>}
          <button className="list-item" onClick={() => onContext(e.uid)}><SlidersHorizontal size={20} /> <span className="grow">Qué máquina uso y mis ajustes{e.equipmentContext ? `: ${e.equipmentContext}` : ''}</span></button>
          <button className="list-item" onClick={() => onNote(e.exerciseId)}><Pin size={20} /> Nota fija (asiento, agarre…)</button>
          <button className="list-item" onClick={() => { update((x) => ({ ...x, exercises: x.exercises.map((ee) => (ee.uid === e.uid ? togglePain(ee, Date.now()) : ee)) }), e.painFlag ? undefined : 'Molestia apuntada'); onClose() }}>
            <HeartPulse size={20} /> {e.painFlag ? 'Quitar marca de molestia' : 'Marcar molestia o dolor'}
          </button>
          {!e.painFlag && e.sets.some((x) => x.kind === 'work' && x.completed) && !['cardio', 'mobility'].includes(getExercise(e.exerciseId)?.pattern ?? '') && (
            <button className="list-item" aria-pressed={e.form === 'better'} onClick={() => { update((x) => ({ ...x, exercises: x.exercises.map((ee) => (ee.uid === e.uid ? { ...ee, form: ee.form === 'better' ? undefined : 'better' as const } : ee)) }), e.form === 'better' ? undefined : 'Mejor técnica apuntada'); onClose() }}>
              <Sparkles size={20} /> {e.form === 'better' ? 'Quitar «mejor técnica»' : 'Hoy, mejor técnica'}
            </button>
          )}
          {e.painFlag && <div className="note warn small"><TriangleAlert aria-hidden /><span>{easeText(e.loadTypeSnapshot, { cardio: isCardio(e.exerciseId), loaded: e.sets.some((x) => (x.addedKg ?? 0) > 0), helped: usingAssist })} Si el dolor sigue, consulta a un profesional.</span></div>}
          <button className="list-item" style={{ color: 'var(--danger)' }} onClick={() => { update((x) => ({ ...x, exercises: x.exercises.filter((ee) => ee.uid !== e.uid) }), 'Ejercicio quitado de hoy'); onClose() }}><Trash2 size={20} /> Quitar de hoy</button>
          <details className="more">
            <summary>Más opciones</summary>
            <div className="list">
              {(() => {
                const def = getExercise(e.exerciseId)
                const easier = def?.easier && available(def.easier) ? getExercise(def.easier) : undefined
                const harder = def?.harder && available(def.harder) ? getExercise(def.harder) : undefined
                return (
                  <>
                    {easier && <button className="list-item" onClick={() => onVariant(e.uid, easier.id)}><ArrowDown size={20} /> Variante más fácil: {easier.name}</button>}
                    {harder && <button className="list-item" onClick={() => onVariant(e.uid, harder.id)}><ArrowUp size={20} /> Variante más difícil: {harder.name}</button>}
                  </>
                )
              })()}
              {isBw && (
                <button className="list-item" onClick={() => { update((x) => ({ ...x, exercises: x.exercises.map((ee) => (ee.uid === e.uid ? { ...ee, bwMode: usingAssist ? 'added' : 'assist', sets: ee.sets.map((st) => (st.completed ? st : usingAssist ? { ...st, assistKg: null } : { ...st, addedKg: null })) } : ee)) })); onClose() }}>
                  <ArrowDown size={20} /> {usingAssist ? 'Anotar lastre' : 'Anotar ayuda (banda o máquina)'}
                </button>
              )}
              <button className="list-item" disabled={idx === 0} onClick={() => { move(-1); onClose() }}><ArrowUp size={20} /> Subir</button>
              <button className="list-item" disabled={idx === session.exercises.length - 1} onClick={() => { move(1); onClose() }}><ArrowDown size={20} /> Bajar</button>
              {(() => {
                const p = supersetPartner(session.exercises, e.uid)
                if (p >= 0) {
                  return (
                    <button className="list-item" onClick={() => { update((x) => ({ ...x, exercises: x.exercises.map((ee, i) => (i === idx || i === p ? { ...ee, superset: undefined } : ee)) }), 'Superserie separada'); onClose() }}>
                      <Link2 size={20} /> Separar la superserie
                    </button>
                  )
                }
                const next = session.exercises[idx + 1]
                if (!next || supersetPartner(session.exercises, next.uid) >= 0) return null
                const hasBlocks = blocksOf(e.sets).length > 0 || blocksOf(next.sets).length > 0
                return (
                  <>
                    <button className="list-item" disabled={hasBlocks} onClick={() => { update((x) => { const l = [...x.exercises]; const tag = `ss-${newId().slice(0, 6)}`; l[idx] = { ...l[idx], superset: tag }; l[idx + 1] = { ...l[idx + 1], superset: tag }; return { ...x, exercises: l } }); onClose() }}>
                      <Link2 size={20} /> Superserie con el siguiente{pairKind(e.exerciseId, next.exerciseId) === 'same' ? ' (mismo músculo)' : ''}
                    </button>
                    {hasBlocks && <p className="tiny muted" style={{ padding: '0 4px' }}>No se combinan superseries y bloques especiales.</p>}
                  </>
                )
              })()}
              <button className="list-item" onClick={() => { onClose(); onHelp('superset') }}><CircleHelp size={20} /> Qué es una superserie</button>
              {e.loadTypeSnapshot !== 'time' && pendingConventional(e).length >= 2 && supersetPartner(session.exercises, e.uid) < 0 && (
                <button className="list-item" onClick={() => onReorganize(e.uid)}><Repeat size={20} /> Juntar 2 series en un bloque…</button>
              )}
            </div>
          </details>
        </div>
      )}
    </Sheet>
  )
}

/** «¿Cómo llegas hoy?» ocupa una línea: quien quiera la abre; quien no, la ignora y desaparece con la primera serie. */
function ReadinessCard({ onAnswer, onSkip }: { onAnswer: (r: Readiness) => void; onSkip: () => void }) {
  const [v, setV] = useState<{ sleep: number | null; energy: number | null; soreness: number | null }>({ sleep: null, energy: null, soreness: null })
  const [more, setMore] = useState<{ sleepHours: number | null; fatigue: number | null; motivation: number | null; lastHard: NonNullable<Readiness['lastHard']> | null; discomfort: boolean }>({ sleepHours: null, fatigue: null, motivation: null, lastHard: null, discomfort: false })
  const complete = v.sleep !== null && v.energy !== null && v.soreness !== null
  const scale = (label: string, lo: string, hi: string, now: number | null, set: (n: number | null) => void) => (
    <div key={label} className="stack-sm" style={{ gap: 4 }}>
      <span className="small"><strong>{label}</strong> <span className="muted">(1 {lo} · 5 {hi})</span></span>
      <div className="seg" role="group" aria-label={label}>{[1, 2, 3, 4, 5].map((n) => <button key={n} aria-pressed={now === n} aria-label={`${label} ${n}`} onClick={() => set(now === n ? null : n)}>{n}</button>)}</div>
    </div>
  )
  return (
    <details className="more wk-ready" aria-label="Cómo llegas hoy">
      <summary><h3>¿Cómo llegas hoy?</h3><span className="tiny muted">opcional</span></summary>
      <div className="stack-sm" style={{ paddingBottom: 12 }}>
        <div className="seg" role="group" aria-label="Con un toque">{QUICK.map((q) => <button key={q.id} onClick={() => onAnswer(quickReadiness(q.id, Date.now()))}>{q.label}</button>)}</div>
        <span className="tiny muted">Con un toque basta. Si quieres afinar:</span>
        {(Object.keys(READINESS_SCALES) as (keyof typeof READINESS_SCALES)[]).map((k) => scale(READINESS_SCALES[k].label, READINESS_SCALES[k].lo.toLowerCase(), READINESS_SCALES[k].hi.toLowerCase(), v[k], (n) => setV({ ...v, [k]: n })))}
        <details className="more">
          <summary>Más: cansancio, horas de sueño y molestias</summary>
          <div className="stack-sm" style={{ paddingTop: 6 }}>
            {scale('Cansancio general', 'nada', 'mucho', more.fatigue, (n) => setMore({ ...more, fatigue: n }))}
            {scale('Ganas de entrenar', 'ninguna', 'muchas', more.motivation, (n) => setMore({ ...more, motivation: n }))}
            <div className="stack-sm" style={{ gap: 4 }}>
              <span className="small"><strong>El entrenamiento anterior fue</strong></span>
              <div className="seg" role="group" aria-label="El entrenamiento anterior">{([['easy', 'Fácil'], ['ok', 'Bien'], ['hard', 'Duro']] as const).map(([id, t]) => <button key={id} aria-pressed={more.lastHard === id} onClick={() => setMore({ ...more, lastHard: more.lastHard === id ? null : id })}>{t}</button>)}</div>
            </div>
            <label className="field"><span className="small">Horas de sueño</span><DecimalInput className="input" label="Horas de sueño" value={more.sleepHours} onChange={(x) => setMore({ ...more, sleepHours: x })} max={16} /></label>
            <Toggle checked={more.discomfort} onChange={(x) => setMore({ ...more, discomfort: x })} label="Algo me molesta hoy" />
          </div>
        </details>
        <div className="row">
          <button className="btn ghost small grow" onClick={onSkip}>Omitir</button>
          <button className="btn primary small grow" disabled={!complete} onClick={() => complete && onAnswer({ sleep: v.sleep as number, energy: v.energy as number, soreness: v.soreness as number, at: Date.now(), ...(more.sleepHours !== null ? { sleepHours: more.sleepHours } : {}), ...(more.fatigue !== null ? { fatigue: more.fatigue } : {}), ...(more.motivation !== null ? { motivation: more.motivation } : {}), ...(more.lastHard ? { lastHard: more.lastHard } : {}), ...(more.discomfort ? { discomfort: true } : {}) })}>Guardar</button>
        </div>
      </div>
    </details>
  )
}

function PinnedNoteSheet({ exerciseId, onClose }: { exerciseId: string | null; onClose: () => void }) {
  const setting = useLiveQuery(async () => (exerciseId ? (await db().exerciseSettings.get(exerciseId)) ?? null : null), [exerciseId], null)
  const [text, setText] = useState<string | null>(null)
  const toast = useToast()
  const value = text ?? setting?.note ?? ''
  const close = () => { setText(null); onClose() }
  return (
    <Sheet open={!!exerciseId} onClose={close} title="Nota fija">
      {exerciseId && (
        <div className="stack">
          <p className="small muted">La verás cada vez que hagas {getExercise(exerciseId)?.name ?? 'este ejercicio'}.</p>
          <textarea className="input" aria-label="Nota fija" maxLength={300} value={value} onChange={(ev) => setText(ev.target.value)} placeholder="Ej.: asiento en 4, respaldo en 2, agarre ancho" />
          <button className="btn primary" onClick={async () => { const cur = (await db().exerciseSettings.get(exerciseId)) ?? { exerciseId }; await db().exerciseSettings.put({ ...cur, exerciseId, note: value.trim() || undefined }); toast(value.trim() ? 'Nota fija guardada' : 'Nota fija borrada'); close() }}>Guardar</button>
        </div>
      )}
    </Sheet>
  )
}

function PlatesBody({ e, initialKg, increments, plates }: { e: SessionExercise; initialKg: number | null; increments: Increments; plates: number[] }) {
  const [kg, setKg] = useState<number | null>(initialKg)
  const bar = increments.barKg
  const warmCount = Math.max(2, e.sets.filter((x) => x.kind === 'warmup').length)
  const plan = kg ? warmupPlan(kg, warmCount, 'barbell_total', increments) : []
  const line = (target: number) => {
    const r = platesFor(target, bar, plates)
    if (r.belowBar) return `menos que la barra (${formatNumber(bar)} kg)`
    return `${describePlates(r.perSide, formatNumber)} por lado${r.exact ? '' : ` → ${formatNumber(r.totalKg)} kg (lo más cercano por debajo)`}`
  }
  return (
    <div className="stack">
      <label className="stack-sm" style={{ gap: 4 }}>
        <span className="small">Peso total, con la barra (kg)</span>
        <DecimalInput className="input" label="Peso total en kg" value={kg} onChange={setKg} max={500} placeholder="kg" />
      </label>
      {kg ? (
        <div className="card flat stack-sm" style={{ background: 'var(--surface-2)' }}>
          <span className="small muted">Barra de {formatNumber(bar)} kg +</span>
          <strong className="num" style={{ fontSize: '1.15rem' }}>{line(kg)}</strong>
        </div>
      ) : <p className="small muted">Escribe el peso total para ver los discos.</p>}
      {plan.length > 0 && (
        <div className="stack-sm">
          <h3>Calentamiento sugerido</h3>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
            {plan.map((w, i) => <li key={i} className="num">{formatNumber(w.kg)} kg × {w.reps} — {w.kg <= bar ? 'barra sola' : line(w.kg)}</li>)}
          </ul>
        </div>
      )}
      <p className="tiny muted">Tus discos: {plates.map(formatNumber).join(', ')} kg. <a href="#/ajustes/incrementos">Cambiarlos</a></p>
    </div>
  )
}

function rangeText(p: Prescription): string {
  return p.unit === 'time' ? timeRangeLabel(p.timeMinSec ?? 15, p.timeMaxSec ?? 30) : `${p.repMin}–${p.repMax}`
}
