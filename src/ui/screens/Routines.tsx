import { useLiveQuery } from 'dexie-react-hooks'
import {
  Archive, ArrowDown, ArrowLeft, ArrowUp, ChevronDown, ChevronRight, Columns2, Copy, Dumbbell, Ellipsis, FileInput, HeartPulse, History, Info, Layers, Link2, Pencil, PersonStanding, Plus, Repeat, Share2, ShieldCheck, Star, Trash2, TriangleAlert, Wand2, CalendarRange } from 'lucide-react'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { PLACE_LABEL, RECIPES, RETIRED_TEMPLATES, rankRecipes } from '../../domain/engine/recipes'
import { groupFromPrescription, groupsText, withGroups } from '../../domain/setGroups'
import { AdoptionCard } from './Adoption'
import { RecommendedTemplates } from './Catalog'
import { useApp } from '../../App'
import { db } from '../../data/db'
import {
  backToVersion, blankRoutineDraft, createRoutine, deleteRoutine, duplicateRoutine, getProgramState, updateProgramState, getRoutineBundle, moveSession, plannedForWeek, saveRoutineVersion, setCurrentRoutine, setRoutineStatus, startFreeSession,
} from '../../data/repo'
import { getExercise } from '../../domain/catalog'
import { analyzeRoutine, dayDuration, durationText } from '../../domain/engine/analysis'
import { noteDoseEdits } from '../../domain/explain'
import { REGION_LABEL } from '../../domain/engine/contribution'
import { swappedExercise } from '../../domain/engine/swap'
import { generateRoutine, maxSessionsFor, prescriptionFor, priorityRegionsOf, type GenerateOptions, type GenerateResult, type RoutineDraft } from '../../domain/engine/generator'
import { PRIORITY_CEILING, weeklyBudget } from '../../domain/engine/params'
import { plainNote, plainReasons } from '../../domain/engine/plainText'
import { isTimePrescription, shortDose } from '../../domain/engine/prescription'
import { checkScope } from '../../domain/engine/scope'
import { weekChange, weekChangeLines, weekChangeNotes } from '../../domain/volume'
import { pairExercises, setTechnique, supersetProposals, techniqueCandidates, techniqueGate } from '../../domain/program'
import { METHOD_LABEL, canUseMethod, pairKind, techniqueBeforeAfter } from '../../domain/techniques'
import type { Prescription, ProgramState, Region, SetGroup, Routine, RoutineDay, RoutineTechnique, RoutineVersion, ScheduleOverride, SetMethod } from '../../domain/types'
import { PrepareReturn } from './Phase'
import { useProgram, type ProgramData } from '../useProgram'
import { BasicsCard, PriorityCard } from '../components/Basics'
import { usualWeek } from '../../domain/engine/history'
import { RepPreference } from '../components/RepPreference'
import { experienceOf, wantsReturnAdaptation } from '../../domain/profile'
import { WEEKDAY_NAME, WEEKDAY_SHORT, addDays, formatDateShort, listText, minutesText, newId, toLocalDate, upperFirst, weekStart, weekdayMon0 } from '../../domain/util'
import { Chip, DecimalInput } from '../components/inputs'
import { Sheet, useConfirm, useSave, useToast } from '../components/overlay'
import { Discs, RowLink, Sec } from '../components/brasa'
import { ImportRoutineSheet, ShareRoutineSheet } from './RoutineFile'
import { PlanEditor } from '../workout/Sport'
import { cardioPrescription, doseGuide } from '../../domain/cardio'
import { SportSheet, type SportPick } from '../components/QuickSport'
import { addToWeek, hasCardio, shownConflicts } from '../../domain/hybridWeek'
import { DayOrder, WeekFixes } from '../components/WeekFixes'
import { usePlanProfile } from '../personal'
import { ExercisePicker } from '../components/ExerciseSearch'
import { FrequencyTable, RoutineDaysView, ScheduleEditor, VolumePanel } from '../components/RoutineParts'
import { useKept } from '../kept'
import { back, go, href } from '../router'

function Header({ title, onBack = () => back('rutinas') }: { title: string; onBack?: () => void }) {
  return (
    <header className="topbar">
      <button className="icon-btn" onClick={onBack} aria-label="Volver"><ArrowLeft /></button>
      <span className="title grow">{title}</span>
    </header>
  )
}

// ───────────────────────── Lista ─────────────────────────

const SPLIT_ICON: Record<string, ReactNode> = { full: <PersonStanding />, upper_lower: <Columns2 />, ppl: <Repeat /> }

export function RoutinesScreen() {
  const { profile: saved, currentRoutineId } = useApp()
  const profile = usePlanProfile(saved)
  const routines = useLiveQuery(() => db().routines.toArray(), [], null)
  const [file, setFile] = useState(false)
  // Tres que encajan con el perfil; si no se le proponen rutinas, las tres primeras del catálogo.
  const picks = useMemo(() => {
    const adult = !!profile && checkScope(profile).kind === 'adult'
    const list = adult ? rankRecipes(profile).map((f) => f.recipe) : []
    return (list.length >= 3 ? list : RECIPES).slice(0, 3)
  }, [profile])
  if (!routines) return null
  const active = routines.filter((r) => r.status === 'active').sort((a, b) => b.updatedAt - a.updatedAt)
  const current = active.find((r) => r.id === currentRoutineId)
  const rest = active.filter((r) => r.id !== currentRoutineId)
  const archived = routines.filter((r) => r.status === 'archived')
  return (
    <>
      <header className="topbar home">
        <h1 className="grow">Rutinas</h1>
        <button className="icon-btn round" aria-label="Traer una rutina de un archivo" onClick={() => setFile(true)}><FileInput /></button>
      </header>
      <main className="page">
        {current ? <CurrentRoutine r={current} /> : (
          <div className="empty">
            <Layers aria-hidden />
            <p>{rest.length ? 'Ahora no sigues ninguna. Abre una de las tuyas y pulsa «Hacer actual», o pide otra.' : 'Aún no tienes rutina. Pide una propuesta, elige una plantilla o empieza en blanco.'}</p>
          </div>
        )}
        <div className="row wrap">
          <a className="btn soft grow" href={href('rutinas/generar')}><Wand2 size={18} aria-hidden /> Proponerme una</a>
          <a className="btn soft grow" href={href('rutinas/nueva/editar')}><Plus size={18} aria-hidden /> Crear la mía</a>
          <a className="btn soft grow" href={href('rutinas/combinado')}><HeartPulse size={18} aria-hidden /> Pesas y cardio</a>
        </div>
        {rest.length > 0 && (
          <section aria-label="Mis otras rutinas">
            <div className="sec"><h2>Mis otras rutinas</h2></div>
            <div className="list">{rest.map((r) => <RoutineRow key={r.id} r={r} />)}</div>
          </section>
        )}
        <section aria-label="Plantillas">
          <Sec title="Plantillas" to={href('rutinas/plantillas')} link={`Ver las ${RECIPES.length}`} />
          <div className="card flat list set-list">
            {picks.map((r) => <RowLink key={r.id} icon={SPLIT_ICON[r.splits[0]] ?? <Dumbbell />} title={r.name} desc={`${r.sessions.length} días · ${PLACE_LABEL[r.place]}`} href={href(`rutinas/plantillas/${r.id}`)} />)}
          </div>
        </section>
        {archived.length > 0 && (
          <details className="more">
            <summary>Archivadas ({archived.length})</summary>
            <div className="list">{archived.map((r) => <RoutineRow key={r.id} r={r} />)}</div>
          </details>
        )}
      </main>
      <ImportRoutineSheet open={file} onClose={() => setFile(false)} />
    </>
  )
}

const daysText = (v: RoutineVersion) => `${v.days.length} ${v.days.length === 1 ? 'día' : 'días'} · ${v.schedule.length ? v.schedule.map((s) => WEEKDAY_SHORT[s.weekday]).join(' ') : 'sin días fijos'}`

function CurrentRoutine({ r }: { r: Routine }) {
  const v = useLiveQuery(() => db().routineVersions.get(r.currentVersionId), [r.currentVersionId])
  const long = r.name.length > 24 || r.name.split(/[ ·/]+/).some((w) => w.length > 11)
  return (
    <section className={`brasa-hero on-dark routine${long ? ' long' : ''}`} aria-label="Tu rutina">
      <Discs />
      <span className="badge accent">En uso</span>
      <h2 className="hero-title">{r.name}</h2>
      {v && (
        <>
          <span className="small muted">{v.days.length} {v.days.length === 1 ? 'día' : 'días'}{r.isDemo ? ' · ejemplo' : ''}</span>
          <div className="day-pills" role="img" aria-label={v.schedule.length ? `Días: ${v.schedule.map((s) => WEEKDAY_NAME[s.weekday]).join(', ')}` : 'Sin días fijos'}>
            {WEEKDAY_SHORT.map((d, i) => <span key={d} className={v.schedule.some((s) => s.weekday === i) ? 'on' : ''}>{d}</span>)}
          </div>
        </>
      )}
      <div className="row wrap">
        <a className="btn soft grow" href={href(`rutinas/${r.id}/editar`)}><Pencil size={18} aria-hidden /> Editar</a>
        <a className="btn go grow" href={href(`rutinas/${r.id}`)}>Ver rutina <ChevronRight size={18} aria-hidden style={{ fill: 'none' }} /></a>
      </div>
    </section>
  )
}

function RoutineRow({ r }: { r: Routine }) {
  const v = useLiveQuery(() => db().routineVersions.get(r.currentVersionId), [r.currentVersionId])
  return (
    <a className="list-item" href={href(`rutinas/${r.id}`)}>
      <span className="grow stack-sm" style={{ gap: 2 }}><strong>{r.name}</strong>{v && <span className="small muted">{daysText(v)}</span>}</span>
      {r.status === 'archived' && <span className="badge">Archivada</span>}
      {r.isDemo && <span className="badge demo">Ejemplo</span>}
      <ChevronRight size={18} className="faint" aria-hidden />
    </a>
  )
}

// ───────────────────────── Propuesta del generador ─────────────────────────

export function GenerateScreen() {
  const { profile: saved, activeSession, currentRoutineId } = useApp()
  const profile = usePlanProfile(saved)
  const [options0, setOptions] = useState<GenerateOptions>({})
  const [youthOk, setYouthOk] = useState(false)
  const toast = useToast()
  const store = useSave()
  const { view: program, sessions } = useProgram()
  // Fuera de Aprendizaje no se impone otra familiarización de rutina (la fase no retrocede al pedir otra propuesta).
  const learningDone = !!program && program.phase !== 'learning' && (program.validDays > 0 || program.phase === 'progression')
  // Solo el nivel avanzado parte de lo que ya hace; al resto no le cambia nada.
  const history = useMemo(() => (profile && experienceOf(profile) === 'advanced' ? usualWeek(sessions, toLocalDate()) : undefined), [profile, sessions])
  const options = useMemo(() => ({ ...options0, ...(learningDone ? { learningDone: true } : {}), ...(history ? { history } : {}) }), [options0, learningDone, history])
  const result = useMemo(() => (profile ? generateRoutine(profile, options) : null), [profile, options])
  // Para «pedir más trabajo»: la propuesta sin las series extra, para comparar antes/después.
  const baseResult = useMemo<GenerateResult | null>(() => (profile && options.extraSets ? generateRoutine(profile, { ...options, extraSets: undefined }) : null), [profile, options])
  if (!profile || !result) return null
  const priorities = priorityRegionsOf(profile)
  const adult = result.status !== 'out_of_scope' && !(result.status === 'ok' && result.draft.youth)
  const most = maxSessionsFor(profile, !adult)
  const accept = async (draft: RoutineDraft) => {
    const before = currentRoutineId
    if (!(await store(() => createRoutine(draft, { makeCurrent: true, changeNote: 'Propuesta de la app' })))) return
    toast(`Tu rutina ahora es «${draft.name}»`, before ? { label: 'Deshacer', run: () => void setCurrentRoutine(before) } : undefined)
    go('hoy')
  }
  return (
    <>
      <Header title="Propuesta" onBack={() => back('rutinas')} />
      <main className="page">
        {adult && <RecommendedTemplates />}
        {adult && <h2 className="section-title">O una a tu medida</h2>}
        {result.status === 'out_of_scope' && (
          <section className="card stack">
            <h2>Aquí no te propongo una rutina</h2>
            <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{result.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            <p>{result.message}</p>
            <div className="stack-sm">
              <button className="btn primary block" onClick={() => go('rutinas/nueva/editar')}>Crear mi rutina a mano</button>
              <button className="btn soft block" onClick={async () => { const s = await startFreeSession(); go(`entreno/${s.id}`) }}>Registrar una sesión libre</button>
              <a className="btn ghost block" href={href('perfil')}>Revisar mi perfil</a>
            </div>
          </section>
        )}
        {result.status === 'conflict' && (
          <section className="card stack">
            <p>{result.message}</p>
            <div className="stack-sm">
              {result.alternatives.map((a) => (
                <div key={a.label} className="stack-sm">
                  <button className="choice" onClick={() => { if (a.profileAction) go('perfil'); else if (a.options) setOptions(a.options) }}>
                    <strong>{a.label}</strong>
                    <span>{a.explanation}{a.maxMinutes ? ` Sesión más larga: ≈${Math.round(a.maxMinutes / 5) * 5} min.` : ''}</span>
                  </button>
                  {a.table && <FrequencyTable rows={a.table} />}
                </div>
              ))}
            </div>
          </section>
        )}
        {result.status === 'ok' && (
          <>
            <h2>{result.draft.name}</h2>
            {most > 1 && (
              <div className="row wrap" role="group" aria-label="Días por semana" style={{ gap: 6 }}>
                <span className="small">Días</span>
                {Array.from({ length: most }, (_, i) => i + 1).map((k) => <Chip key={k} on={result.draft.days.length === k} onClick={() => setOptions({ ...options0, sessionsOverride: k })}>{k}</Chip>)}
              </div>
            )}
            {(result.notices.some((n) => !result.basics?.missing.some((m) => m.text === n)) || result.draft.warnings.length > 0) && (
              <section className="card flat stack-sm" aria-label="Avisos de la propuesta">
                {result.draft.warnings.map((w) => <span key={w} className="small"><TriangleAlert size={15} aria-hidden className="faint" /> {w}</span>)}
                {result.notices.filter((n) => !result.basics?.missing.some((m) => m.text === n)).map((n) => <span key={n} className="small">{n}</span>)}
              </section>
            )}
            {result.basics && <BasicsCard report={result.basics} onPick={(a) => { if (a.profileAction) go('perfil'); else if (a.options) setOptions(a.options) }} />}
            {result.timeAdjustments.length > 0 && (
              <section className="card stack">
                <h3>Si no cabe en {profile.minutesPerSession} min</h3>
                {result.timeAdjustments.map((t) => (
                  <button key={t.id} className="choice" onClick={() => setOptions(t.options)}>
                    <strong>{t.label} → sesión más larga ≈{Math.round(t.maxMinutesAfter / 5) * 5} min</strong>
                    <span>{t.explanation}</span>
                  </button>
                ))}
              </section>
            )}
            {wantsReturnAdaptation({ ...profile, returningAdaptation: true }) && !result.draft.youth && (
              <label className="row" style={{ minHeight: 48 }}>
                <span className="grow">Empezar con 4 días suaves</span>
                <input type="checkbox" className="check" aria-label="Empezar con sesiones de adaptación" checked={!options.skipAdaptation && profile.returningAdaptation !== false} onChange={(e) => setOptions({ ...options0, skipAdaptation: !e.target.checked })} />
              </label>
            )}
            <RoutineDaysView version={result.draft} onOpenExercise={(id) => go(`ejercicios/${id}`)} />
            <VolumePanel version={result.draft} targets={result.draft.plan.targetRegions} wanted={options.frequencyOverride ?? (profile.frequency === 'auto' ? null : profile.frequency)} />
            {result.priority && <PriorityCard list={result.priority} />}
            {!result.draft.youth && priorities.some((r) => weeklyBudget(r, profile.level, profile.goal, true)) && (
              <details className="more card flat">
                <summary><Plus size={18} aria-hidden /> Más trabajo para una prioridad</summary>
                <div className="stack-sm" style={{ paddingTop: 8 }}>
                  <div className="row wrap">
                    {priorities.filter((r) => weeklyBudget(r, profile.level, profile.goal, true)).map((r) => {
                      const cur = result.frequency.find((x) => x.region === r)?.direct ?? 0
                      return (
                        <button key={r} className="btn soft small" disabled={cur >= PRIORITY_CEILING} onClick={() => setOptions({ ...options0, extraSets: { ...(options0.extraSets ?? {}), [r]: (options0.extraSets?.[r] ?? 0) + 1 } })}>
                          +1 serie de {REGION_LABEL[r].toLowerCase()}
                        </button>
                      )
                    })}
                  </div>
                  {priorities.some((r) => (result.frequency.find((x) => x.region === r)?.direct ?? 0) >= PRIORITY_CEILING) && <p className="small muted">La propuesta se queda en {PRIORITY_CEILING}. Si quieres más, úsala y súbelas en «Editar».</p>}
                  {baseResult?.status === 'ok' && (
                    <p className="small" role="status">
                      {upperFirst(listText(priorities.flatMap((r) => {
                        const a = baseResult.frequency.find((x) => x.region === r)?.direct ?? 0
                        const b = result.frequency.find((x) => x.region === r)?.direct ?? 0
                        return a !== b ? [`${REGION_LABEL[r].toLowerCase()} pasa de ${a} a ${b} series por semana`] : []
                      })))}. Sesión más larga: de {maxMin(baseResult.draft.days)} a {maxMin(result.draft.days)} min.
                    </p>
                  )}
                </div>
              </details>
            )}
            {Object.keys(options0).length > 0 && <button className="btn ghost small" onClick={() => setOptions({})}>Volver a la propuesta original</button>}
            <details className="more card flat">
              <summary><Info size={18} aria-hidden /> Por qué esta rutina</summary>
              <ul className="small stack-sm" style={{ paddingLeft: 18 }}>
                {result.draft.rationale.map((r) => <li key={r}>{r}</li>)}
                {experienceOf(profile) === 'unconfirmed' && !result.draft.youth && <li>Tu experiencia está sin confirmar: se propone algo prudente. <a href={href('perfil')}>Confirmarla</a>.</li>}
              </ul>
            </details>
            {result.draft.youth && (
              <label className="note warn" style={{ alignItems: 'center' }}>
                <ShieldCheck aria-hidden />
                <span className="grow small">Entrenaré con supervisión de un adulto cualificado (entrenador, profesorado o club).</span>
                <input type="checkbox" className="check" checked={youthOk} onChange={(e) => setYouthOk(e.target.checked)} />
              </label>
            )}
            <button className="btn primary big block" disabled={(result.draft.youth && !youthOk) || !!activeSession} onClick={() => void accept(result.draft)}>Usar esta rutina</button>
            {activeSession && <p className="small muted">Termina o descarta el entrenamiento que tienes abierto para cambiar de rutina.</p>}
          </>
        )}
      </main>
    </>
  )
}

// ───────────────────────── Detalle ─────────────────────────

export function RoutineDetailScreen({ routineId }: { routineId: string }) {
  const { currentRoutineId, profile } = useApp()
  const bundle = useLiveQuery(() => getRoutineBundle(routineId), [routineId])
  const overrides = useLiveQuery(() => db().overrides.where('routineId').equals(routineId).toArray(), [routineId], [])
  const program = useProgram()
  const confirm = useConfirm()
  const toast = useToast()
  const [moving, setMoving] = useState<{ date: string; dayId: string } | null>(null)
  const [menu, setMenu] = useState(false)
  const [share, setShare] = useState(false)
  if (bundle === undefined || !program.ready) return null
  if (!bundle) return <><Header title="Rutina" /><main className="page"><p>Esta rutina ya no existe.</p></main></>
  const { routine, version, versions } = bundle
  const isCurrent = routine.id === currentRoutineId
  const wk = weekStart(toLocalDate())
  const planned = plannedForWeek(version, wk, overrides)
  const weekCheck = weekWithMoves(version, planned, overrides)
  const applyWeek = (v: Pick<RoutineVersion, 'days' | 'schedule'>, text: string) => { void (async () => { await saveRoutineVersion(routine.id, { days: v.days, schedule: v.schedule }, text); toast('Semana cambiada', { label: 'Deshacer', run: () => void backToVersion(routine.id, version.id) }) })() }
  return (
    <>
      <Header title="Rutina" />
      <main className="page">
        <div className="stack-sm">
          {(isCurrent || routine.status === 'archived') && <div className="row wrap">{isCurrent ? <span className="badge accent">Tu rutina</span> : <span className="badge">Archivada</span>}</div>}
          <h1>{routine.name}</h1>
          <span className="small muted">{daysText(version)}</span>
          {routine.templateId && RETIRED_TEMPLATES[routine.templateId] && <span className="tiny muted">Su plantilla ya no está en el catálogo; la rutina sigue igual.</span>}
        </div>
        <div className="row">
          {!isCurrent && (routine.status === 'active'
            ? <button className="btn primary grow" onClick={async () => { await setCurrentRoutine(routine.id); toast('Ahora es tu rutina actual') }}><Star size={18} aria-hidden /> Hacer actual</button>
            : <button className="btn primary grow" onClick={async () => { await setRoutineStatus(routine.id, 'active'); toast('Rutina restaurada') }}><Repeat size={18} aria-hidden /> Restaurar</button>)}
          <a className="btn soft grow" href={href(`rutinas/${routine.id}/editar`)}><Pencil size={18} aria-hidden /> Editar</a>
          <button className="btn soft" aria-label="Más opciones de la rutina" onClick={() => setMenu(true)}><Ellipsis size={20} aria-hidden /></button>
        </div>
        <Sheet open={menu} onClose={() => setMenu(false)} title="Rutina">
          <div className="list">
            <RowLink icon={<Share2 />} title="Compartir la estructura" desc="Ejercicios, series y descansos. Sin tus kilos ni tus notas" onClick={() => { setMenu(false); setShare(true) }} />
            <RowLink icon={<Copy />} title="Duplicar" onClick={async () => { setMenu(false); const r = await duplicateRoutine(routine.id); if (r) { toast('Rutina duplicada'); go(`rutinas/${r.id}`) } }} />
            {routine.status === 'active' && <RowLink icon={<Archive />} title="Archivar" desc="Deja de salir en Hoy. Se puede recuperar" onClick={async () => { setMenu(false); if (await confirm({ title: 'Archivar rutina', body: 'Deja de salir en Hoy. Puedes recuperarla cuando quieras.', confirm: 'Archivar' })) { await setRoutineStatus(routine.id, 'archived'); toast('Rutina archivada', { label: 'Deshacer', run: () => void setRoutineStatus(routine.id, 'active') }) } }} />}
            <RowLink icon={<Trash2 />} danger title="Eliminar" desc="Lo que ya entrenaste sigue en tu historial" onClick={async () => { setMenu(false); if (await confirm({ title: '¿Eliminar la rutina?', body: 'Se borra la rutina. Lo que ya entrenaste sigue en tu historial.', confirm: 'Eliminar', danger: true })) { await deleteRoutine(routine.id); toast('Rutina eliminada'); go('rutinas', true) } }} />
          </div>
        </Sheet>
        <ShareRoutineSheet open={share} onClose={() => setShare(false)} name={routine.name} version={version} />

        {version.schedule.length > 0 && (
          <section className="card stack-sm">
            <h3>Esta semana</h3>
            {planned.map((p) => (
              <div key={p.originalDate + p.dayId} className="row between" style={{ minHeight: 48 }}>
                <span className="grow">
                  <strong>{WEEKDAY_NAME[weekdayMon0(p.date)]}</strong> {formatDateShort(p.date)} · {p.dayName}
                  {p.moved && <span className="badge" style={{ marginLeft: 6 }}>Movida</span>}
                </span>
                <button className="btn ghost small" style={{ flex: 'none' }} onClick={() => setMoving({ date: p.originalDate, dayId: p.dayId })}>Mover</button>
              </div>
            ))}
            {isCurrent && <a className="btn soft small" style={{ alignSelf: 'flex-start' }} href={href('rutinas/semana')}><CalendarRange size={16} aria-hidden /> Organizar la semana</a>}
            {weekCheck && (
              <p className="small muted" role="status">{weekCheck.warnings.length ? weekCheck.warnings.join(' ') : `Así, esta semana: ${weekCheck.freq}.`}</p>
            )}
            {moving && (
              <div className="stack-sm">
                <span className="small muted">Moverla, solo esta semana, al:</span>
                <div className="weekdays">
                  {WEEKDAY_SHORT.map((d, i) => (
                    <button key={d} className="chip" style={{ justifyContent: 'center', padding: 0 }} onClick={async () => { await moveSession(routine.id, moving.date, moving.dayId, addDays(wk, i)); setMoving(null); toast('Sesión movida') }} aria-label={WEEKDAY_NAME[i]}>{d}</button>
                  ))}
                </div>
                <div className="row">
                  <button className="btn ghost small" onClick={async () => { await moveSession(routine.id, moving.date, moving.dayId, null); setMoving(null); toast('Esta semana te la saltas') }}>Saltar esta semana</button>
                  <button className="btn ghost small" onClick={() => setMoving(null)}>Cancelar</button>
                </div>
              </div>
            )}
          </section>
        )}

        {isCurrent && !(program.state.seen ?? []).includes(`week:${version.id}`) && <WeekFixes version={version} keep={() => void updateProgramState((s) => ({ ...s, seen: [...(s.seen ?? []), `week:${version.id}`] }))} onApply={applyWeek} />}
        {isCurrent && profile?.modality && <DayOrder version={version} focus={profile.sport?.focus} onApply={applyWeek} />}
        {plainReasons(version.warnings).filter((w) => /menores/i.test(w)).map((w) => <div key={w} className="note warn"><ShieldCheck aria-hidden /><span className="small">{w}</span></div>)}
        <AdoptionCard routine={routine} version={version} />
        {isCurrent && <PrepareReturn compact program={program} />}
        <RoutineDaysView version={version} onOpenExercise={(id) => go(`ejercicios/${id}`)} />
        {routine.status === 'active' && <AddSport routine={routine} version={version} />}
        {isCurrent && (
          <div className="card flat list set-list">
            <RowLink icon={<HeartPulse />} title="Programas de cardio" desc="Por etapas, sin tocar las pesas" href={href('rutinas/programas')} />
            {version.days.some(hasCardio) && <RowLink icon={<Repeat />} title="Revisar el cardio" desc="Qué toca según lo que has hecho" href={href('rutinas/revision')} />}
          </div>
        )}
        <VolumePanel version={version} targets={version.plan?.targetRegions} linkTo={isCurrent ? (r) => href(`progreso/musculo/${r}`) : undefined} />
        {profile && routine.status === 'active' && <RepPreference routine={routine} version={version} program={program} />}
        {profile && <TechniquesSection routine={routine} version={version} program={program} />}
        <details className="more card flat">
          <summary><Info size={18} aria-hidden /> Por qué está así</summary>
          <ul className="small stack-sm" style={{ paddingLeft: 18 }}>
            {plainReasons([...version.warnings, ...version.rationale]).map((r) => <li key={r}>{r}</li>)}
            {!version.familiarization && version.rampWeeks > 0 && <li>Las primeras {version.rampWeeks} semanas desde el {formatDateShort(routine.startedOn)} llevan una serie menos por ejercicio.</li>}
          </ul>
        </details>
        <details className="more card flat">
          <summary><History size={18} aria-hidden /> Versiones guardadas ({versions.length})</summary>
          <div className="list">
            {versions.map((v) => (
              <div key={v.id} className="list-item small">
                <span className="grow stack-sm" style={{ gap: 2 }}>
                  <strong>{new Date(v.createdAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>
                  <span className="muted">{plainNote(v.changeNote)}</span>
                </span>
                {v.id === version.id
                  ? <span className="badge accent">En uso</span>
                  : <button className="btn ghost small" onClick={async () => { if (await backToVersion(routine.id, v.id)) toast('Has vuelto a esa versión', { label: 'Deshacer', run: () => void backToVersion(routine.id, version.id) }) }}>Volver a esta</button>}
              </div>
            ))}
          </div>
          <p className="tiny muted">Tus entrenamientos ya registrados no cambian.</p>
        </details>
      </main>
    </>
  )
}

/** Cardio o movilidad para cualquier rutina: se suma en una versión nueva y se puede deshacer. */
function AddSport({ routine, version }: { routine: Routine; version: RoutineVersion }) {
  const [what, setWhat] = useState<'cardio' | 'mobility' | null>(null)
  const free = version.schedule.length ? [0, 1, 2, 3, 4, 5, 6].filter((w) => !version.schedule.some((s) => s.weekday === w)) : []
  const [at, setAt] = useState<string | null>(null)
  const toast = useToast()
  const save = useSave()
  const value = at ?? (what === 'cardio' && free.length > 1 ? `w${free[0]}` : `d${version.days[0]?.id}`)
  const where = value.startsWith('w') ? { weekday: Number(value.slice(1)) } : { dayId: value.slice(1) }
  const before = shownConflicts(version).map((c) => c.text)
  const add = async (p: SportPick) => {
    const next = addToWeek({ days: version.days, schedule: version.schedule }, p, where)
    if (!(await save(() => saveRoutineVersion(routine.id, next, `Añadido: ${p.title.toLowerCase()}`)))) return
    setWhat(null)
    toast(`Añadido: ${p.title}`, { label: 'Deshacer', run: () => void backToVersion(routine.id, version.id) })
  }
  if (!version.days.length) return null
  return (
    <section aria-label="Sumar cardio o movilidad" className="row wrap">
      <button className="btn soft grow" onClick={() => { setAt(null); setWhat('cardio') }}><HeartPulse size={18} aria-hidden /> Sumar cardio</button>
      <button className="btn soft grow" onClick={() => { setAt(null); setWhat('mobility') }}><PersonStanding size={18} aria-hidden /> Movilidad</button>
      <SportSheet what={what} onClose={() => setWhat(null)} action="Añadir a la rutina" onPick={(p) => void add(p)}>
        {(p) => {
          const next = addToWeek({ days: version.days, schedule: version.schedule }, p, where)
          const news = shownConflicts(next).map((c) => c.text).filter((t) => !before.includes(t))
          const d = 'dayId' in where ? next.days.find((x) => x.id === where.dayId) : null
          return (
            <>
              <label className="field"><span>Cuándo</span>
                <select className="input" value={value} onChange={(e) => setAt(e.target.value)}>
                  {free.map((w) => <option key={w} value={`w${w}`}>{upperFirst(WEEKDAY_NAME[w])}, en un día propio</option>)}
                  {version.days.map((x) => { const w = version.schedule.find((s) => s.dayId === x.id)?.weekday; return <option key={x.id} value={`d${x.id}`}>Al final de {x.name}{w === undefined ? '' : ` (${WEEKDAY_NAME[w]})`}</option> })}
                </select>
              </label>
              {d && <p className="small muted">Ese día pasa a durar {durationText(d)}.</p>}
              {news.map((t) => <p key={t} className="note warn small"><TriangleAlert aria-hidden /><span>{t}</span></p>)}
            </>
          )
        }}
      </SportSheet>
    </section>
  )
}

// ───────────────────────── Editor ─────────────────────────

/** Ruta del editor para una rutina que aún no existe: se guarda al pulsar «Guardar», no al abrir la pantalla. */
const NEW_ROUTINE = 'nueva'

interface EditDraft { vid: string; name: string | null; days: RoutineDay[] | null; schedule: RoutineVersion['schedule'] | null }

export function RoutineEditScreen({ routineId }: { routineId: string }) {
  const { profile, currentRoutineId } = useApp()
  const isNew = routineId === NEW_ROUTINE
  const blank = useMemo(() => (isNew ? blankRoutineDraft() : null), [isNew])
  const saved = useLiveQuery(() => (isNew ? null : getRoutineBundle(routineId)), [routineId, isNew])
  const current = useLiveQuery(() => (currentRoutineId ? db().routines.get(currentRoutineId) : undefined), [currentRoutineId])
  const bundle = blank ? { routine: { name: blank.name }, version: blank } : saved
  // Lo que se está editando sigue ahí si se sale sin querer (el gesto de volver no pregunta). Solo vale para la versión que se editaba.
  const [draft, setDraft] = useKept<EditDraft | null>(`editor.${routineId}`, null)
  const vid = isNew ? NEW_ROUTINE : saved?.version.id
  const mine = draft && draft.vid === vid ? draft : null
  const [resumed] = useState(!!draft)
  const put = (patch: Partial<EditDraft>) => setDraft((x) => ({ name: null, days: blank?.days ?? null, schedule: blank?.schedule ?? null, ...(x && x.vid === vid ? x : {}), ...patch, vid: vid ?? '' }))
  const name = mine?.name ?? null
  const days = mine?.days ?? null
  const schedule = mine?.schedule ?? null
  const setName = (v: string) => put({ name: v })
  const setDays = (v: RoutineDay[]) => put({ days: v })
  const setSchedule = (v: RoutineVersion['schedule']) => put({ schedule: v })
  const [picker, setPicker] = useState<{ dayId: string; replaceUid?: string } | null>(null)
  /** Solo un ejercicio abierto a la vez: los demás se leen en una línea. */
  const [openEx, setOpenEx] = useState<string | null>(null)
  const program = useLiveQuery(() => getProgramState(), [], {} as ProgramState)
  const saving = useRef(false)
  const toast = useToast()
  const confirm = useConfirm()
  if (!bundle || !profile) return null
  const d = days ?? bundle.version.days
  const sched = schedule ?? bundle.version.schedule
  const adultScope = checkScope(profile).kind === 'adult'
  const nm = name ?? bundle.routine.name
  const dirty = days !== null || schedule !== null || name !== null
  const updDay = (id: string, f: (day: RoutineDay) => RoutineDay) => setDays(d.map((x) => (x.id === id ? f(structuredClone(x)) : x)))

  const saveNew = async () => {
    if (!blank) return
    let makeCurrent = true
    if (current) {
      const r = await confirm({ title: '¿Entrenar con esta rutina?', body: `Ahora sigues «${current.name}». Puedes cambiar de rutina cuando quieras.`, extra: [{ label: 'Sí, usar esta', value: 'use', primary: true }], confirm: 'Solo guardarla', cancel: 'Seguir editando' })
      if (!r) return
      makeCurrent = r === 'use'
    }
    const r = await createRoutine({ ...blank, name: nm.trim() || 'Mi rutina', days: d, schedule: sched.filter((s) => d.some((x) => x.id === s.dayId)) }, { makeCurrent, changeNote: 'Creada a mano' })
    setDraft(null)
    toast(makeCurrent ? 'Rutina guardada como actual' : 'Rutina guardada')
    go(`rutinas/${r.id}`, true)
  }
  const saveEdited = async () => {
    // Antes de guardar se ve cómo queda la semana. Pasar de lo que la app propone sola se dice, pero no se impide.
    const c = weekChange(bundle.version, { ...bundle.version, days: d, schedule: sched }, adultScope ? profile : null)
    const lines = weekChangeLines(c)
    const body = lines.length ? (
      <div className="stack-sm">
        <ul className="small" aria-label="Cómo queda la semana" style={{ margin: 0, paddingLeft: 18 }}>{lines.map((l) => <li key={l}>{l}</li>)}</ul>
        {weekChangeNotes(c).map((x) => <p key={x} className="small" style={{ margin: 0 }}>{x}</p>)}
        <span className="small muted">Lo que ya has entrenado no cambia.</span>
      </div>
    ) : 'Lo que ya has entrenado no cambia.'
    if (!(await confirm({ title: 'Guardar cambios', body, confirm: 'Guardar' }))) return
    await saveRoutineVersion(routineId, { days: noteDoseEdits(bundle.version.days, d, Date.now()), schedule: sched.filter((s) => d.some((x) => x.id === s.dayId)) }, 'Edición manual', nm !== bundle.routine.name ? nm : undefined)
    setDraft(null)
    toast('Cambios guardados')
    go(`rutinas/${routineId}`, true)
  }
  /** Un doble toque en «Guardar» no crea dos rutinas ni dos versiones. */
  const save = async () => {
    if (saving.current) return
    saving.current = true
    try {
      await (isNew ? saveNew() : saveEdited())
    } catch {
      toast('No se pudo guardar. Prueba otra vez.')
    } finally {
      saving.current = false
    }
  }
  return (
    <>
      <Header title={isNew ? 'Nueva rutina' : 'Editar rutina'} onBack={async () => { if (!dirty || (await confirm({ title: 'Descartar cambios', body: 'Hay cambios sin guardar.', confirm: 'Descartar', danger: true }))) { setDraft(null); back('rutinas') } }} />
      <main className="page full">
        {resumed && dirty && <div className="note info" role="status"><span className="small grow">Sigues con los cambios que dejaste sin guardar.</span><button className="btn small ghost" onClick={() => setDraft(null)}>Descartarlos</button></div>}
        <div className="field">
          <label htmlFor="rname">Nombre</label>
          <input id="rname" className="input" value={nm} maxLength={80} onChange={(e) => setName(e.target.value)} />
        </div>
        {d.map((day) => (
          <section key={day.id} className="card stack">
            <div className="row">
              <input className="input grow" aria-label="Nombre del día" value={day.name} maxLength={60} onChange={(e) => updDay(day.id, (x) => ({ ...x, name: e.target.value }))} />
              <button className="icon-btn" aria-label="Eliminar día" onClick={async () => { if (await confirm({ title: `Eliminar «${day.name}»`, confirm: 'Eliminar', danger: true })) setDays(d.filter((x) => x.id !== day.id)) }}><Trash2 /></button>
            </div>
            <span className="small muted">{durationText(day)}</span>
            {day.exercises.map((re, i) => {
              const ex = getExercise(re.exerciseId)
              const setP = (patch: Partial<Prescription>) => updDay(day.id, (x) => ({ ...x, exercises: x.exercises.map((e) => (e.uid === re.uid ? { ...e, prescription: { ...e.prescription, ...patch } } : e)) }))
              return (
                <div key={re.uid} className="card flat tight stack-sm" style={{ background: 'var(--surface-2)' }}>
                  <div className="row" style={{ gap: 0 }}>
                    <button className="list-item grow" style={{ padding: 0 }} aria-expanded={openEx === re.uid} onClick={() => setOpenEx(openEx === re.uid ? null : re.uid)}>
                      <span className="grow stack-sm" style={{ gap: 2 }}>
                        <strong>{i + 1}. {ex?.name ?? re.exerciseId}</strong>
                        <span className="small muted">{shortDose(re.prescription, ex)}{re.superset && day.exercises.filter((x) => x.superset === re.superset).length === 2 ? ' · superserie' : ''}{re.technique ? ` · ${METHOD_LABEL[re.technique.method].toLowerCase()}` : ''}</span>
                      </span>
                      <ChevronDown size={18} className="faint" aria-hidden style={{ transform: openEx === re.uid ? 'rotate(180deg)' : undefined }} />
                    </button>
                    <button className="icon-btn" aria-label="Subir" disabled={i === 0} onClick={() => updDay(day.id, (x) => { const e = x.exercises; [e[i - 1], e[i]] = [e[i], e[i - 1]]; return x })}><ArrowUp /></button>
                    <button className="icon-btn" aria-label="Bajar" disabled={i === day.exercises.length - 1} onClick={() => updDay(day.id, (x) => { const e = x.exercises; [e[i + 1], e[i]] = [e[i], e[i + 1]]; return x })}><ArrowDown /></button>
                  </div>
                  {openEx === re.uid && <>
                  <div className="row wrap" style={{ gap: 6 }}>
                    {!re.prescription.setGroups?.length && !re.prescription.cardio && <Num label="Series" v={re.prescription.sets} on={(v) => setP({ sets: Math.max(1, v ?? 1) })} />}
                    {re.prescription.cardio?.intervals ? <span className="small">{minutesText((re.prescription.timeMaxSec ?? 0) / 60)} en total</span> : ex?.pattern === 'cardio' ? (
                      <Num label="Minutos" v={Math.round((re.prescription.timeMaxSec ?? 1200) / 60)} on={(v) => { const s = Math.min(180, Math.max(5, v ?? 20)) * 60; setP({ timeMinSec: s, timeMaxSec: s, ...(re.prescription.cardio ? { cardio: { ...re.prescription.cardio, distanceM: undefined, program: undefined } } : {}) }) }} />
                    ) : ex?.loadType === 'time' ? (
                      <>
                        <Num label="Seg. mín." v={re.prescription.timeMinSec ?? 20} on={(v) => setP({ timeMinSec: v ?? 20 })} />
                        <Num label="Seg. máx." v={re.prescription.timeMaxSec ?? 40} on={(v) => setP({ timeMaxSec: v ?? 40 })} />
                      </>
                    ) : re.prescription.setGroups?.length ? null : (
                      <>
                        <Num label="Rep. mín." v={re.prescription.repMin} on={(v) => setP({ repMin: Math.max(1, v ?? 1) })} />
                        <Num label="Rep. máx." v={re.prescription.repMax} on={(v) => setP({ repMax: Math.max(re.prescription.repMin, v ?? re.prescription.repMin) })} />
                      </>
                    )}
                    {!isTimePrescription(re.prescription, ex) && ex?.pattern !== 'power' && !re.prescription.setGroups?.length && (
                      <>
                        <Num label="RIR mín." v={re.prescription.rirMin} on={(v) => setP({ rirMin: v ?? 0 })} />
                        <Num label="RIR máx." v={re.prescription.rirMax} on={(v) => setP({ rirMax: Math.max(re.prescription.rirMin, v ?? 0) })} />
                      </>
                    )}
                    {!re.prescription.setGroups?.length && ex?.pattern !== 'cardio' && <Num label="Desc. (s)" v={re.prescription.restSec} on={(v) => setP({ restSec: Math.max(0, v ?? 90) })} />}
                    {!['cardio', 'mobility', 'power'].includes(ex?.pattern ?? '') && <Num label="Calent." v={re.prescription.warmupSets} on={(v) => setP({ warmupSets: Math.max(0, v ?? 0) })} />}
                  </div>
                  {re.prescription.cardio && (re.prescription.cardio.intervals
                    ? <><PlanEditor plan={re.prescription.cardio.intervals} onChange={(iv) => setP(cardioPrescription(re.prescription.cardio!.kind, [0, 0], iv))} /><button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setP(cardioPrescription('easy', [25, 30]))}>Hacerla suave y seguida</button></>
                    : <span className="small muted">{doseGuide(re.prescription.cardio)}</span>)}
                  {re.prescription.restSec < 60 && !['cardio', 'mobility', 'power'].includes(ex?.pattern ?? '') && <span className="tiny" style={{ color: 'var(--warn)' }}>Con menos de 60 s, la siguiente serie suele salir peor.</span>}
                  {ex && !isTimePrescription(re.prescription, ex) && ex.pattern !== 'power' && (
                    <GroupsEditor p={re.prescription} name={ex.name} onChange={(groups) => updDay(day.id, (x) => ({ ...x, exercises: x.exercises.map((e) => (e.uid === re.uid ? { ...e, prescription: withGroups(e.prescription, groups) } : e)) }))} />
                  )}
                  {adultScope && (program.techniquesConsent || re.technique) && ex && ex.loadType !== 'time' && (() => {
                    const inPair = !!re.superset && day.exercises.filter((x) => x.superset === re.superset).length === 2
                    const methods = (['drop', 'rest_pause'] as SetMethod[]).filter((m) => canUseMethod(m, ex.loadType))
                    if (!methods.length) return null
                    const cur = re.technique
                    const setT = (t: RoutineTechnique | undefined) => updDay(day.id, (x) => ({ ...x, exercises: x.exercises.map((e) => { if (e.uid !== re.uid) return e; const n2 = { ...e }; if (t) n2.technique = t; else delete n2.technique; return n2 }) }))
                    return (
                      <div className="stack-sm" style={{ gap: 4 }}>
                        <div className="seg" role="group" aria-label={`Técnica de ${ex.name}`}>
                          <button aria-pressed={!cur} onClick={() => setT(undefined)}>Normal</button>
                          {methods.map((m) => <button key={m} aria-pressed={cur?.method === m} disabled={inPair} onClick={() => setT({ method: m, mode: cur?.mode ?? (re.prescription.sets >= 2 ? 'reorganize' : 'extend'), extra: cur?.extra ?? 1 })}>{METHOD_LABEL[m]}</button>)}
                        </div>
                        {inPair && <span className="tiny muted">En una superserie no caben bloques.</span>}
                        {cur && (
                          <>
                            <div className="seg" role="group" aria-label="Uso del bloque">
                              <button aria-pressed={cur.mode === 'reorganize'} disabled={re.prescription.sets < 2} onClick={() => setT({ ...cur, mode: 'reorganize' })}>En lugar de 2 series</button>
                              <button aria-pressed={cur.mode === 'extend'} onClick={() => setT({ ...cur, mode: 'extend' })}>Alargar la última</button>
                            </div>
                            <div className="seg" role="group" aria-label="Bajadas o miniseries">
                              <button aria-pressed={cur.extra === 1} onClick={() => setT({ ...cur, extra: 1 })}>1 {cur.method === 'drop' ? 'bajada' : 'miniserie'}</button>
                              <button aria-pressed={cur.extra === 2} onClick={() => setT({ ...cur, extra: 2 })}>2 {cur.method === 'drop' ? 'bajadas' : 'miniseries'}</button>
                            </div>
                            <span className="tiny muted">{techniqueBeforeAfter(re.prescription, cur).after}.</span>
                          </>
                        )}
                      </div>
                    )
                  })()}
                  <div className="row wrap">
                    <button className="btn small soft" onClick={() => setPicker({ dayId: day.id, replaceUid: re.uid })}><Repeat size={16} /> Sustituir</button>
                    {i < day.exercises.length - 1 && !re.technique && !day.exercises[i + 1].technique && (
                      <button className="btn small soft" onClick={() => updDay(day.id, (x) => {
                        const a = x.exercises[i]
                        const b = x.exercises[i + 1]
                        const tag = a.superset && a.superset === b.superset ? undefined : `ss-${newId().slice(0, 6)}`
                        a.superset = tag
                        b.superset = tag
                        return x
                      })}><Link2 size={16} /> {re.superset && re.superset === day.exercises[i + 1]?.superset ? 'Quitar superserie' : `Superserie con el siguiente${pairKind(re.exerciseId, day.exercises[i + 1].exerciseId) === 'same' ? ' (mismo músculo)' : ''}`}</button>
                    )}
                    <button className="btn small soft danger" onClick={() => updDay(day.id, (x) => ({ ...x, exercises: x.exercises.filter((e) => e.uid !== re.uid) }))}><Trash2 size={16} /> Quitar</button>
                  </div>
                  </>}
                </div>
              )
            })}
            <button className="btn soft" onClick={() => setPicker({ dayId: day.id })}><Plus size={18} /> Añadir ejercicio</button>
          </section>
        ))}
        <button className="btn soft block" onClick={() => setDays([...d, { id: newId('d').slice(0, 10), name: `Día ${String.fromCharCode(65 + d.length)}`, focus: 'custom', exercises: [] }])}><Plus size={18} /> Añadir día</button>
        <ScheduleEditor days={d} schedule={sched} onChange={setSchedule} />
        <VolumePanel version={{ days: d, schedule: sched }} targets={bundle.version.plan?.targetRegions} />
      </main>
      <div className="wk-foot">
        <div className="inner">
          <button className="btn primary big grow" disabled={isNew ? !d.some((x) => x.exercises.length) : !dirty} onClick={() => void save()}>{isNew ? 'Guardar rutina' : 'Guardar cambios'}</button>
        </div>
      </div>
      <ExercisePicker
        open={!!picker}
        onClose={() => setPicker(null)}
        replacing={picker?.replaceUid ? d.find((x) => x.id === picker.dayId)?.exercises.find((e) => e.uid === picker.replaceUid)?.exerciseId : undefined}
        equipment={profile.equipment}
        level={profile.level}
        onPick={(list) => {
          if (!picker) return
          const ex = list[0]
          updDay(picker.dayId, (x) => {
            if (picker.replaceUid) {
              x.exercises = x.exercises.map((e) => (e.uid === picker.replaceUid ? swappedExercise(e, ex.id, profile, x.id) : e))
            } else {
              for (const e of list) {
                const p = prescriptionFor(e.id, e.category === 'compound' ? 'secondary' : 'accessory', profile)
                if (p) x.exercises.push({ uid: `${x.id}-${newId().slice(0, 6)}-${e.id}`, exerciseId: e.id, prescription: p })
              }
            }
            return x
          })
          setPicker(null)
        }}
      />
    </>
  )
}

// ───────────────────────── Técnicas opcionales ─────────────────────────

/**
 * Técnicas para ahorrar tiempo o variar: solo con consentimiento y en las condiciones del encargo (Progresión o intermedio
 * declarado, adulto, sin familiarización ni readaptación…). Siempre visible: las técnicas ya puestas y la vuelta a series
 * normales. Cada cambio crea una versión nueva; nunca durante un entrenamiento de esta rutina.
 */
function TechniquesSection({ routine, version, program: { view, state, sessions } }: { routine: Routine; version: RoutineVersion; program: ProgramData }) {
  const { activeSession } = useApp()
  const toast = useToast()
  const store = useSave()
  const [choice, setChoice] = useState<Record<string, { method: SetMethod; mode: 'reorganize' | 'extend' }>>({})
  if (!view) return null
  const busy = !!activeSession && activeSession.routineId === routine.id
  const existing = version.days.flatMap((d) => d.exercises.filter((e) => e.technique).map((e) => ({ day: d, re: e })))
  const gate = techniqueGate(view, state)
  const cands = gate.allowed ? techniqueCandidates(version, sessions, state) : { candidates: [], notes: [] }
  const supers = gate.allowed ? supersetProposals(version) : []
  const apply = async (days: RoutineDay[], note: string) => {
    if (busy) {
      toast('Termina antes el entrenamiento que tienes abierto')
      return
    }
    if (await store(() => saveRoutineVersion(routine.id, { days }, note))) toast('Rutina actualizada')
  }
  // Se activan en Ajustes: sin eso, aquí no se dice nada.
  if (!existing.length && !state.techniquesConsent) return null
  return (
    <section className="card stack-sm" aria-label="Técnicas opcionales">
      <h3>Para ahorrar tiempo</h3>
      {busy && <p className="small" role="status">Podrás cambiarlo cuando termines el entrenamiento abierto.</p>}
      {existing.map(({ day, re }) => {
        const t = techniqueBeforeAfter(re.prescription, re.technique as RoutineTechnique)
        return (
          <div key={re.uid} className="card flat tight stack-sm" style={{ background: 'var(--surface-2)' }}>
            <span className="small"><strong>{getExercise(re.exerciseId)?.name}</strong> · {day.name}: {t.after}.</span>
            <button className="btn soft small" style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={() => void apply(setTechnique(version.days, re.uid, null), `Vuelta a series normales en ${getExercise(re.exerciseId)?.name}`)}>Volver a series normales</button>
          </div>
        )
      })}
      {state.techniquesConsent && !gate.allowed && (
        <p className="small muted">{gate.reasons[0]}</p>
      )}
      {gate.allowed && (
        <>
          <p className="small muted">Como mucho, dos bloques por semana.</p>
          {cands.candidates.map((c) => {
            const ch = choice[c.uid] ?? { method: c.methods[0], mode: c.canReorganize ? 'reorganize' : 'extend' }
            const re = version.days.find((d) => d.id === c.dayId)?.exercises.find((e) => e.uid === c.uid)
            if (!re) return null
            const tech: RoutineTechnique = { method: ch.method, mode: ch.mode, extra: 1 }
            const t = techniqueBeforeAfter(re.prescription, tech)
            const before = dayDuration(version.days.find((d) => d.id === c.dayId) as RoutineDay).minutes
            const after = dayDuration(setTechnique(version.days, c.uid, tech).find((d) => d.id === c.dayId) as RoutineDay).minutes
            return (
              <div key={c.uid} className="card flat tight stack-sm" style={{ background: 'var(--surface-2)' }} aria-label={`Propuesta para ${getExercise(c.exerciseId)?.name}`}>
                <span className="small"><strong>{getExercise(c.exerciseId)?.name}</strong> · {c.dayName}</span>
                {c.methods.length > 1 && (
                  <div className="seg" role="group" aria-label="Método">
                    {c.methods.map((m) => <button key={m} aria-pressed={ch.method === m} onClick={() => setChoice({ ...choice, [c.uid]: { ...ch, method: m } })}>{METHOD_LABEL[m]}</button>)}
                  </div>
                )}
                <div className="seg" role="group" aria-label="Para qué">
                  {c.canReorganize && <button aria-pressed={ch.mode === 'reorganize'} onClick={() => setChoice({ ...choice, [c.uid]: { ...ch, mode: 'reorganize' } })}>Ahorrar tiempo</button>}
                  <button aria-pressed={ch.mode === 'extend'} onClick={() => setChoice({ ...choice, [c.uid]: { ...ch, mode: 'extend' } })}>Añadir trabajo</button>
                </div>
                <span className="small">{t.before} → {t.after}. De {before} a {after} min.</span>
                <span className="tiny muted">{t.note}</span>
                <button className="btn primary small" style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={() => void apply(setTechnique(version.days, c.uid, tech), `${METHOD_LABEL[ch.method]} en ${getExercise(c.exerciseId)?.name} (${ch.mode === 'reorganize' ? 'reorganiza 2 series' : 'prolonga la última serie'})`)}>Añadir a la rutina</button>
              </div>
            )
          })}
          {!cands.candidates.length && <p className="small muted">Ahora no hay ningún ejercicio en el que encaje un bloque.</p>}
          {cands.notes.length > 0 && <ul className="tiny muted" style={{ margin: 0, paddingLeft: 18 }}>{cands.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
          {supers.map((p) => {
            const day = version.days.find((d) => d.id === p.dayId)
            const a = day?.exercises.find((e) => e.uid === p.a)
            const b = day?.exercises.find((e) => e.uid === p.b)
            if (!a || !b) return null
            return (
              <div key={p.dayId} className="card flat tight stack-sm" style={{ background: 'var(--surface-2)' }}>
                <span className="small"><strong>Superserie</strong> · {p.dayName}: {getExercise(a.exerciseId)?.name} + {getExercise(b.exerciseId)?.name}. De {p.minutesBefore} a {p.minutesAfter} min.</span>
                <button className="btn soft small" style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={() => void apply(pairExercises(version.days, p.dayId, p.a, p.b), `Superserie: ${getExercise(a.exerciseId)?.name} + ${getExercise(b.exerciseId)?.name}`)}>Agrupar en superserie</button>
              </div>
            )
          })}
        </>
      )}
    </section>
  )
}

function maxMin(days: RoutineDay[]): number {
  return Math.round(Math.max(0, ...days.map((d) => dayDuration(d).minutes)) / 5) * 5
}

/** Semana actual con las sesiones movidas: frecuencia directa y días seguidos recalculados (sin tocar el historial). */
function weekWithMoves(version: RoutineVersion, planned: { date: string; dayId: string; moved: boolean }[], overrides: ScheduleOverride[]): { freq: string; warnings: string[] } | null {
  if (!planned.some((p) => p.moved) && !overrides.length) return null
  if (!planned.some((p) => p.moved)) return null
  const schedule = planned.map((p) => ({ weekday: weekdayMon0(p.date), dayId: p.dayId }))
  const targets = version.plan?.targetRegions ?? (['chest', 'back', 'quads', 'hamstrings', 'glutes'] as Region[])
  const a = analyzeRoutine({ days: version.days, schedule }, targets)
  const freq = targets.map((r) => `${REGION_LABEL[r].toLowerCase()} ${a.volume.find((v) => v.region === r)?.directDays ?? 0}×`).join(', ')
  return { freq, warnings: a.recoveryWarnings }
}

function Num({ label, v, on }: { label: string; v: number; on: (v: number | null) => void }) {
  return (
    <label className="stack-sm" style={{ width: 74, gap: 2 }}>
      <span className="tiny muted">{label}</span>
      <DecimalInput label={label} value={v} onChange={on} integer className="num-input" />
    </label>
  )
}

/**
 * «Personalizar series» (1.5): objetivos por serie de trabajo con identificador estable por grupo. Son series
 * convencionales con descanso normal: no es un drop set ni impone reducir la carga. Es una opción manual de
 * organización, no una recomendación nueva; disponible para cualquier nivel.
 */
function GroupsEditor({ p, name, onChange }: { p: Prescription; name: string; onChange: (g: SetGroup[] | undefined) => void }) {
  const groups = p.setGroups
  const upd = (id: string, patch: Partial<SetGroup>) => onChange(groups?.map((g) => (g.id === id ? { ...g, ...patch } : g)))
  return (
    <details className="more" open={!!groups?.length}>
      <summary>Series distintas entre sí{groups?.length ? ` · ${groupsText(p)}` : ''}</summary>
      <div className="stack-sm" style={{ paddingTop: 6 }}>
        {!groups?.length ? (
          <>
            <p className="small muted">Por ejemplo, en «{name}», una de 4–6 y dos de 6–8.</p>
            <button className="btn soft small" style={{ alignSelf: 'flex-start' }} onClick={() => onChange([groupFromPrescription(p, newId('grp'))])}>Separar las series</button>
          </>
        ) : (
          <>
            {groups.map((g, gi) => (
              <div key={g.id} className="card flat tight stack-sm" aria-label={`Grupo ${gi + 1}`}>
                <div className="row wrap" style={{ gap: 6 }}>
                  <select className="input" style={{ width: 150, minHeight: 44 }} aria-label={`Etiqueta del grupo ${gi + 1}`} value={g.label ?? ''} onChange={(e) => upd(g.id, { label: (e.target.value || null) as SetGroup['label'] })}>
                    <option value="">Sin nombre</option>
                    <option value="principal">Principal</option>
                    <option value="complementaria">Complementaria</option>
                  </select>
                  <Num label="Series" v={g.count} on={(v) => upd(g.id, { count: Math.max(1, v ?? 1) })} />
                  <Num label="Rep. mín." v={g.repMin} on={(v) => upd(g.id, { repMin: Math.max(1, v ?? 1) })} />
                  <Num label="Rep. máx." v={g.repMax} on={(v) => upd(g.id, { repMax: Math.max(g.repMin, v ?? g.repMin) })} />
                  <Num label="RIR mín." v={g.rirMin} on={(v) => upd(g.id, { rirMin: v ?? 0 })} />
                  <Num label="RIR máx." v={g.rirMax} on={(v) => upd(g.id, { rirMax: Math.max(g.rirMin, v ?? 0) })} />
                  <Num label="Desc. (s)" v={g.restSec} on={(v) => upd(g.id, { restSec: Math.max(0, v ?? 90) })} />
                </div>
                <div className="row wrap">
                  <button className="btn ghost small" onClick={() => onChange([...groups.slice(0, gi + 1), { ...g, id: newId('grp') }, ...groups.slice(gi + 1)])}>Duplicar</button>
                  {groups.length > 1 && <button className="btn ghost small" onClick={() => onChange(groups.filter((x) => x.id !== g.id))}>Quitar</button>}
                </div>
              </div>
            ))}
            <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => onChange(undefined)}>Volver a series iguales</button>
          </>
        )}
      </div>
    </details>
  )
}
