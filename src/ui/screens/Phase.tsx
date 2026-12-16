import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Check, ChevronRight, Compass, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { getProgramState, getRoutineBundle, saveRoutineVersion, updateProgramState } from '../../data/repo'
import { getExercise } from '../../domain/catalog'
import { REGION_LABEL } from '../../domain/engine/contribution'
import {
  PHASE_LABEL, PHASE_RULES, acceptManualReturn, addOneSet, endReadaptation, computeProgram, decideReview, enterProgression, nextReviewText, reviewProposal, techniqueGate, type ProgramView, type ReviewAnswers,
} from '../../domain/program'
import { applyFamiliarization } from '../../domain/engine/prescription'
import { durationText } from '../../domain/engine/analysis'
import { nextRoutineDay } from '../../data/repo'
import type { ProgramState, Session } from '../../domain/types'
import { formatDateShort, toLocalDate } from '../../domain/util'
import { Toggle } from '../components/inputs'
import { useConfirm, useToast } from '../components/overlay'
import { back, href } from '../router'

/** Estado del programa calculado con los datos actuales (sin efectos: las decisiones se guardan con updateProgramState). */
export function useProgram(): { view: ProgramView | null; state: ProgramState; bundle: Awaited<ReturnType<typeof getRoutineBundle>> | undefined; sessions: Session[] } {
  const { profile, currentRoutineId } = useApp()
  const today = toLocalDate()
  const state = useLiveQuery(() => getProgramState(), [], {} as ProgramState)
  const bundle = useLiveQuery(async () => (currentRoutineId ? await getRoutineBundle(currentRoutineId) : null), [currentRoutineId])
  const sessions = useLiveQuery(() => db().sessions.toArray(), [], [] as Session[])
  const view = profile && bundle !== undefined ? computeProgram({ profile, routine: bundle?.routine ?? null, version: bundle?.version ?? null, sessions, state, today }) : null
  return { view, state, bundle, sessions }
}

const days = (n: number) => `${n} ${n === 1 ? 'día válido' : 'días válidos'}`

/** En qué punto está, en una frase. */
function phaseText(v: ProgramView): string {
  if (v.phase === 'learning' && v.learning) {
    if (v.learning.extended) return 'Sigues con la mitad de las series, como pediste.'
    if (v.learning.unit === 'weeks') return `Semana ${v.learning.completed + 1} de ${v.learning.total} con una serie menos por ejercicio.`
    return `${v.learning.completed} de ${days(v.learning.total)} con la mitad de las series, para ${v.learning.reason === 'returning' ? 'volver poco a poco' : 'aprender los movimientos'}.`
  }
  return `${days(v.validDays)}${v.firstValid ? ` desde el ${formatDateShort(v.firstValid)}` : ''}.`
}

/** Tarjeta discreta en Progreso: fase actual, datos que la sustentan y próximo punto de revisión. */
export function PhaseCard() {
  const { view } = useProgram()
  if (!view) return null
  return (
    <a className="card stack-sm" href={href('progreso/fase')} style={{ textDecoration: 'none', color: 'inherit' }} aria-label={`Tu programa: fase ${PHASE_LABEL[view.phase]}`}>
      <div className="row wrap between">
        <h3 className="row" style={{ gap: 6 }}><Compass size={18} aria-hidden /> Tu programa</h3>
        <span className="badge accent">{PHASE_LABEL[view.phase]}</span>
      </div>
      <span className="row between small"><span>{phaseText(view)}</span><ChevronRight size={16} className="faint" aria-hidden /></span>
    </a>
  )
}

/** Tarjetas en Hoy: revisión de fase (una sola, no intrusiva), readaptación tras pausa y paso a Consolidación. */
export function TodayProgramCards({ hasActive }: { hasActive: boolean }) {
  const { view, state, bundle } = useProgram()
  const toast = useToast()
  const today = toLocalDate()
  if (!view || hasActive) return null
  const seenKey = bundle ? `consolidation:${bundle.version.id}` : ''
  const showDone = !!view.learningDoneOn && view.phase === 'consolidation' && !!bundle && !(state.seen ?? []).includes(seenKey) && view.learningDoneOn >= addDaysSafe(today, -21)
  return (
    <>
      {view.reviewDue && (
        <section className="card stack-sm" aria-label="Revisión del programa">
          <strong>Ya puedes revisar tu programa</strong>
          <span className="small muted">Llevas {days(view.validDays)} en {Math.max(1, Math.round(view.spanDays / 7))} semanas. Son tres preguntas.</span>
          <a className="btn primary small" href={href('progreso/fase')}>Revisar</a>
          <div className="row">
            <button className="btn soft small grow" onClick={async () => { await updateProgramState((s) => decideReview(s, 'declined', today, view.validDays)); toast('Sigues como estás') }}>Seguir como estoy</button>
            <button className="btn soft small grow" onClick={async () => { await updateProgramState((s) => decideReview(s, 'postponed', today, view.validDays)); toast('Te lo preguntaré más adelante') }}>Más adelante</button>
          </div>
        </section>
      )}
      {view.readaptation.offer && (
        <section className="card stack-sm" aria-label="Vuelta tras una pausa">
          <strong>No hay entrenamientos apuntados desde el {formatDateShort(view.lastValid as string)} ({view.readaptation.gapDays} días). ¿Has entrenado sin la app?</strong>
          <span className="small muted">Si has parado, puedes hacer {PHASE_RULES.readaptationSessions} días con la mitad de las series.</span>
          <div className="stack-sm">
            <button className="btn primary small" onClick={async () => { await updateProgramState((s) => ({ ...s, readaptation: { lastValidBefore: view.lastValid as string, decision: 'accepted', on: today, sessions: PHASE_RULES.readaptationSessions } }), 'Vuelta poco a poco aceptada'); toast('Los próximos días llevan la mitad de las series') }}>He parado: volver poco a poco</button>
            <button className="btn soft small" onClick={async () => { await updateProgramState((s) => ({ ...s, readaptation: { lastValidBefore: view.lastValid as string, decision: 'trained_outside', on: today, sessions: PHASE_RULES.readaptationSessions } }), 'Entrenó sin la app'); toast('Apuntado: no lo cuento como parón') }}>Sí, he entrenado sin la app</button>
            <button className="btn ghost small" onClick={async () => { await updateProgramState((s) => ({ ...s, readaptation: { lastValidBefore: view.lastValid as string, decision: 'declined', on: today, sessions: PHASE_RULES.readaptationSessions } }), 'Vuelta poco a poco rechazada'); toast('Sigues con todas las series') }}>He parado, pero sigo como antes</button>
          </div>
        </section>
      )}
      {view.readaptation.ended && (
        <section className="card stack-sm" aria-label="Fin de la vuelta poco a poco">
          <strong>Ya has hecho los {days(view.readaptation.ended.total)} de vuelta. ¿Qué tal?</strong>
          <div className="row">
            <button className="btn primary small grow" onClick={async () => { await updateProgramState((s) => endReadaptation(s, 'continue'), 'Fin de la vuelta poco a poco'); toast('Vuelves a todas las series') }}>Bien: todas las series</button>
            <button className="btn soft small grow" onClick={async () => { await updateProgramState((s) => endReadaptation(s, 'extend'), 'Dos días más de vuelta poco a poco'); toast('Dos días más con la mitad') }}>Costó: 2 días más</button>
          </div>
        </section>
      )}
      {showDone && (
        <section className="card stack-sm" aria-label="Fin del aprendizaje">
          <strong>Terminaste los días de aprendizaje: ahora, todas las series</strong>
          <div className="row">
            <button className="btn primary small grow" onClick={() => void updateProgramState((s) => ({ ...s, seen: [...(s.seen ?? []), seenKey] }))}>Vale</button>
            <button className="btn soft small grow" onClick={async () => { await updateProgramState((s) => ({ ...s, extendLearning: true, seen: [...(s.seen ?? []), seenKey] }), 'Aprendizaje alargado'); toast('Seguirás con la mitad hasta que lo quites en «Tu programa»') }}>Seguir con la mitad</button>
          </div>
        </section>
      )}
    </>
  )
}

function addDaysSafe(d: string, n: number): string {
  const [y, m, dd] = d.split('-').map(Number)
  const t = new Date(y, m - 1, dd + n)
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}

function YesNo({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <div className="stack-sm" style={{ gap: 4 }}>
      <span className="small">{label}</span>
      <div className="seg" role="group" aria-label={label}>
        <button aria-pressed={value === true} onClick={() => onChange(true)}>Sí</button>
        <button aria-pressed={value === false} onClick={() => onChange(false)}>No del todo</button>
      </div>
    </div>
  )
}

/** Detalle de la fase, revisión breve (autorregistro) y propuesta comparada. */
export function PhaseScreen() {
  const { profile, activeSession } = useApp()
  const { view, state, bundle } = useProgram()
  const toast = useToast()
  const confirm = useConfirm()
  const today = toLocalDate()
  const [answers, setAnswers] = useState<ReviewAnswers>({ control: null, tolerance: null, time: null })
  const [extra, setExtra] = useState(false)
  if (!view || !profile) return null
  const answered = answers.control !== null && answers.tolerance !== null && answers.time !== null
  const proposal = bundle && answered ? reviewProposal(bundle.version, profile, answers) : null
  const gate = techniqueGate(view, state)
  const steps: ('learning' | 'consolidation' | 'progression')[] = ['learning', 'consolidation', 'progression']

  const accept = async () => {
    if (activeSession) {
      toast('Termina antes el entrenamiento que tienes abierto')
      return
    }
    const change = extra && proposal?.extra && bundle ? proposal.extra : null
    const ok = await confirm({
      title: 'Pasar a Progresión',
      body: change ? `Tu rutina tendrá una serie más de ${getExercise(change.exerciseId)?.name}. Lo que ya has hecho no cambia.` : 'Tu rutina se queda igual.',
      confirm: 'Aceptar',
    })
    if (!ok) return
    if (change && bundle) await saveRoutineVersion(bundle.routine.id, { days: addOneSet(bundle.version.days, change.uid) }, `Una serie más de ${REGION_LABEL[change.region].toLowerCase()}`)
    await updateProgramState((s) => enterProgression(s, today, change ? `+1 serie de ${REGION_LABEL[change.region].toLowerCase()}` : 'rutina sin cambios'))
    toast('Ya estás en Progresión')
  }

  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('progreso')} aria-label="Volver"><ArrowLeft /></button>
        <span className="title grow">Tu programa</span>
      </header>
      <main className="page">
        <section className="card stack-sm">
          <div className="phase-steps" role="list" aria-label="Fases">
            {steps.map((p) => <div key={p} role="listitem" className={view.phase === p ? 'on' : ''} aria-current={view.phase === p ? 'step' : undefined}>{PHASE_LABEL[p]}</div>)}
          </div>
          <p className="small">{phaseText(view)}</p>
          <p className="small muted">{nextReviewText(view)}</p>
          {view.readaptation.active && <p className="small"><RotateCcw size={14} aria-hidden /> Vuelta poco a poco: día {view.readaptation.active.index} de {view.readaptation.active.total}.</p>}
          {view.phase === 'learning' && view.learning?.extended && (
            <button className="btn soft small" style={{ alignSelf: 'flex-start' }} onClick={async () => { await updateProgramState((s) => ({ ...s, extendLearning: false }), 'Fin del aprendizaje alargado'); toast('Ahora, todas las series') }}>Hacer ya todas las series</button>
          )}
          {view.phase === 'learning' && view.learning && !view.learning.extended && view.learning.unit === 'days' && (
            <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={async () => { await updateProgramState((s) => ({ ...s, extendLearning: true }), 'Aprendizaje alargado'); toast('Seguirás con la mitad hasta que lo quites aquí') }}>Necesito más días con la mitad</button>
          )}
          {!view.readaptation.active && !view.youth && <PrepareReturn />}
          <details className="more">
            <summary>Lo que llevas</summary>
            <ul className="milestones small" aria-label="Lo que llevas">
              <li><span className={view.milestones.validDays ? 'ok' : 'no'}>{view.milestones.validDays ? '✓' : '·'}</span><span>{days(view.validDays)} (de {PHASE_RULES.reviewValidDays})</span></li>
              <li><span className={view.milestones.span ? 'ok' : 'no'}>{view.milestones.span ? '✓' : '·'}</span><span>{view.firstValid ? `${view.spanDays} días desde el primero (de ${PHASE_RULES.reviewSpanDays})` : 'Aún no has empezado'}</span></li>
              <li><span className={view.milestones.refs ? 'ok' : 'no'}>{view.milestones.refs ? '✓' : '·'}</span><span>Veces que has hecho tus ejercicios principales: {view.refs.length ? view.refs.slice(0, 4).map((r) => `${getExercise(r.exerciseId)?.name ?? r.exerciseId}, ${r.exposures}`).join(' · ') : 'no tienes rutina'} ({PHASE_RULES.reviewRefExposures} en al menos {view.refsRequired})</span></li>
              <li><span className={view.milestones.health ? 'ok' : 'no'}>{view.milestones.health ? '✓' : '·'}</span><span>{view.milestones.health ? 'Sin avisos de salud en tu perfil' : 'Hay un aviso de salud en tu perfil'}</span></li>
            </ul>
            <p className="tiny muted">Un día válido es uno con al menos el 70 % de las series. Estos números solo deciden cuándo te pregunto si quieres cambiar algo: no miden tu nivel ni lo que has ganado.</p>
          </details>
        </section>

        {view.reviewReady && (
          <section className="card stack" aria-label="Revisión breve">
            <h3>Tres preguntas</h3>
            <YesNo label="¿Haces los ejercicios con control?" value={answers.control} onChange={(v) => setAnswers({ ...answers, control: v })} />
            <YesNo label="¿Te recuperas bien y sin molestias?" value={answers.tolerance} onChange={(v) => setAnswers({ ...answers, tolerance: v })} />
            <YesNo label="¿Sigues teniendo el mismo tiempo?" value={answers.time} onChange={(v) => setAnswers({ ...answers, time: v })} />
            {proposal && bundle && (
              <div className="stack-sm" aria-label="Propuesta comparada">
                <p className="small">{extra && proposal.extra ? <>Tu rutina, con una serie más de <strong>{getExercise(proposal.extra.exerciseId)?.name}</strong> ({proposal.extra.dayName}): {REGION_LABEL[proposal.extra.region].toLowerCase()} pasa de {proposal.extra.directBefore} a {proposal.extra.directAfter} series por semana y el día, de {proposal.extra.minutesBefore} a {proposal.extra.minutesAfter} min.</> : <>Tu rutina <strong>se queda igual</strong>.</>}</p>
                {proposal.extra && (
                  <label className="row small" style={{ gap: 8, minHeight: 44 }}>
                    <input type="checkbox" className="check" checked={extra} onChange={(e) => setExtra(e.target.checked)} aria-label={`Añadir una serie semanal de ${REGION_LABEL[proposal.extra.region].toLowerCase()}`} />
                    <span className="grow">Añadir una serie de {REGION_LABEL[proposal.extra.region].toLowerCase()}, tu prioridad</span>
                  </label>
                )}
                {proposal.notes.map((n) => <p key={n} className="small muted">{n}</p>)}
                <button className="btn primary" onClick={() => void accept()}><Check size={18} /> Aceptar y pasar a Progresión</button>
              </div>
            )}
            <div className="row">
              <button className="btn soft small grow" onClick={async () => { await updateProgramState((s) => decideReview(s, 'declined', today, view.validDays)); toast('Sigues como estás'); back('progreso') }}>Seguir como estoy</button>
              <button className="btn soft small grow" onClick={async () => { await updateProgramState((s) => decideReview(s, 'postponed', today, view.validDays)); toast('Te lo preguntaré más adelante'); back('progreso') }}>Más adelante</button>
            </div>
          </section>
        )}

        <section className="card stack-sm" aria-label="Técnicas opcionales">
          <Toggle checked={!!state.techniquesConsent} onChange={(v) => void updateProgramState((s) => ({ ...s, techniquesConsent: v }), v ? 'Técnicas opcionales activadas' : 'Técnicas opcionales desactivadas')} label="Proponerme técnicas para ahorrar tiempo" desc="Superseries, descendentes y rest-pause. No hacen falta para progresar." />
          {state.techniquesConsent && !gate.allowed && <p className="small muted">{gate.reasons[0]}</p>}
          {state.techniquesConsent && gate.allowed && bundle && <a className="btn soft small" style={{ alignSelf: 'flex-start' }} href={href(`rutinas/${bundle.routine.id}`)}>Verlas en mi rutina</a>}
        </section>

        {(state.log ?? []).length > 0 && (
          <details className="more card flat">
            <summary>Tus decisiones ({state.log?.length})</summary>
            <ul className="small" style={{ paddingLeft: 18 }}>{[...(state.log ?? [])].reverse().map((l) => <li key={`${l.at}-${l.text}`}>{new Date(l.at).toLocaleDateString('es-ES')}: {l.text}</li>)}</ul>
          </details>
        )}
        <a className="btn ghost small" style={{ alignSelf: 'flex-start' }} href={href('aprender/fases')}>Qué son estas fases</a>
      </main>
    </>
  )
}

/**
 * «Volver poco a poco»: vuelta gradual pedida a mano, también sin historial local. Antes de aceptar se compara la
 * sesión siguiente con el plan base (series, esfuerzo y duración). Se conserva la plantilla elegida.
 */
export function PrepareReturn({ compact = false }: { compact?: boolean }) {
  const { view, bundle, sessions } = useProgram()
  const { activeSession } = useApp()
  const [open, setOpen] = useState(false)
  const toast = useToast()
  if (!view || view.youth || view.readaptation.active) return null
  const next = bundle ? nextRoutineDay(bundle.version, sessions, bundle.routine.id) : null
  const famDay = next ? { ...next, exercises: next.exercises.map((e) => ({ ...e, technique: undefined, prescription: applyFamiliarization(e.prescription, getExercise(e.exerciseId)) })) } : null
  const sets = (d: NonNullable<typeof next>) => d.exercises.reduce((a, e) => a + e.prescription.sets, 0)
  return (
    <div className="stack-sm">
      <button className={`btn ${compact ? 'soft' : 'ghost'} small`} style={{ alignSelf: 'flex-start' }} aria-expanded={open} onClick={() => setOpen(!open)}><RotateCcw size={16} /> Volver poco a poco</button>
      {open && (
        <div className="note info small stack-sm" style={{ display: 'block' }}>
          <p style={{ margin: 0 }}>{next && famDay ? `Los próximos ${PHASE_RULES.readaptationSessions} días válidos llevan menos series. El primero, «${next.name}»: ${sets(famDay)} series en lugar de ${sets(next)} (${durationText(famDay)}).` : `Los próximos ${PHASE_RULES.readaptationSessions} días válidos llevarán la mitad de las series.`}</p>
          {activeSession && <p style={{ margin: '6px 0 0' }}>Empieza en el siguiente entrenamiento, no en el que tienes abierto.</p>}
          <button className="btn primary small" style={{ marginTop: 8 }} onClick={async () => { await updateProgramState((s) => acceptManualReturn(s, toLocalDate(), view.lastValid), 'Vuelta poco a poco'); toast('Listo: menos series los próximos días'); setOpen(false) }}>Empezar así</button>
        </div>
      )}
    </div>
  )
}
