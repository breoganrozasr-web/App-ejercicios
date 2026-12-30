import { ArrowLeft, ArrowRight, ChevronRight, HeartPulse, Info, Minus, Plus, TriangleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { backToVersion, createRoutine, saveRoutineVersion, setCurrentRoutine, updateProgramState } from '../../data/repo'
import { cardioDone, distanceText, planText } from '../../domain/cardio'
import { ACTION_LABEL, CARDIO_RULES, applyCardio, doseLine, reviewCardio, tweak, type CardioItem } from '../../domain/cardioReview'
import { getExercise } from '../../domain/catalog'
import { ENGINE_VERSION } from '../../domain/engine/params'
import { hasCardio, resolve } from '../../domain/hybrid'
import { PROGRAMS, placeCardio, planPace, programActivities, programFit, programOf, slotMinutes, stageItems, type CardioProgram, type Slot } from '../../domain/runPrograms'
import type { Prescription, RoutineVersion } from '../../domain/types'
import { WEEKDAY_NAME, addDays, formatDateShort, listText, toLocalDate, upperFirst } from '../../domain/util'
import { RowLink } from '../components/brasa'
import { Chip, Segmented } from '../components/inputs'
import { useSave, useToast } from '../components/overlay'
import { back, go, href } from '../router'
import { usePlanProfile } from '../personal'
import { useProgram } from '../useProgram'
import { WeekFixes } from '../components/WeekFixes'

function Top({ title, to }: { title: string; to: string }) {
  return (
    <header className="topbar">
      <button className="icon-btn" onClick={() => back(to)} aria-label="Volver"><ArrowLeft /></button>
      <span className="title grow">{title}</span>
    </header>
  )
}

const slotText = (s: Slot): string => (s.plan ? `${s.kind === 'run_walk' ? 'Correr y andar' : 'Cambios de ritmo'}: ${planText(s.plan)}` : s.meters ? `${distanceText(s.meters)}, suave` : `${s.min![0] === s.min![1] ? s.min![0] : `${s.min![0]}–${s.min![1]}`} min, ${s.kind === 'long' ? 'la más larga' : 'suave'}`)

/** Programas de cardio por etapas: la lista y, con un id, el detalle. */
export function ProgramsScreen({ id }: { id?: string }) {
  const p = programOf(id)
  if (p) return <ProgramDetail p={p} />
  return (
    <>
      <Top title="Programas de cardio" to="rutinas" />
      <main className="page">
        <p className="muted">Van por etapas, no por semanas: pasas a la siguiente cuando la de ahora te sale bien. Se suman a tu rutina sin tocar las pesas.</p>
        <div className="list">
          {PROGRAMS.map((x) => (
            <a key={x.id} className="list-item" href={href(`rutinas/programas/${x.id}`)}>
              <span className="grow stack-sm" style={{ gap: 2 }}><strong>{x.name}</strong><span className="small muted">{x.forWhom}{x.stages.length > 1 ? ` · ${x.stages.length} etapas` : ''}</span></span>
              <ChevronRight size={18} className="faint" aria-hidden />
            </a>
          ))}
        </div>
        <p className="small muted">No hay plazos ni marcas prometidas. Cuánto tarda cada persona cambia mucho.</p>
      </main>
    </>
  )
}

function ProgramDetail({ p }: { p: CardioProgram }) {
  const { profile: saved, activeSession, currentRoutineId } = useApp()
  const profile = usePlanProfile(saved)
  const { bundle, sessions } = useProgram()
  const today = toLocalDate()
  const toast = useToast()
  const save = useSave()
  const [n, setN] = useState(p.flat ? 2 : 3)
  const [stage, setStage] = useState<number | null>(null)
  const [act, setAct] = useState<string | null>(null)
  const [replace, setReplace] = useState(true)
  const [alone, setAlone] = useState(false)
  const [fixed, setFixed] = useState<{ key: string; v: Pick<RoutineVersion, 'days' | 'schedule'> } | null>(null)
  const fit = useMemo(() => (profile ? programFit(p, profile, sessions, today) : null), [p, profile, sessions, today])
  const acts = useMemo(() => (profile ? programActivities(p, profile) : []), [p, profile])
  if (!profile || !fit) return null
  const main = act ?? acts[0]
  const at = stage ?? fit.start
  const pace = planPace(cardioDone(sessions), main ?? 'carrera_exterior', today)
  const base = bundle && !alone ? bundle.version : null
  const has = !!base && base.days.some(hasCardio)
  const focus = profile.sport?.focus
  const key = JSON.stringify([n, at, main, replace, alone, base?.id])
  const placed = main ? placeCardio({ days: base?.days ?? [], schedule: base?.schedule ?? [] }, stageItems(p, at, n, main, pace.secPerKm), profile, { replace, cardioFirst: focus === 'endurance' }) : null
  const week = fixed?.key === key ? fixed.v : placed?.version ?? null
  const mins = Math.max(...p.stages[at].slots.slice(0, n).map((_, i) => slotMinutes(p, at, i, pace.secPerKm)))
  const adapting = resolve(profile).adapting
  const use = async () => {
    if (!week) return
    const before = currentRoutineId, prev = base
    const ok = await save(async () => {
      if (prev && bundle) await saveRoutineVersion(bundle.routine.id, { days: week.days, schedule: week.schedule }, `Programa de cardio: ${p.name}`)
      else await createRoutine({ name: p.name, kind: 'generated', days: week.days, schedule: week.schedule, rampWeeks: 0, familiarization: null, rationale: [`Programa por etapas: ${p.desc}`, 'Se avanza cuando las sesiones salen bien, no por semanas.'], warnings: [], engineVersion: ENGINE_VERSION }, { makeCurrent: true, changeNote: 'Programa de cardio' })
    })
    if (!ok) return
    toast(prev ? 'Añadido a tu rutina. Las pesas no cambian' : `Tu rutina ahora es «${p.name}»`, { label: 'Deshacer', run: () => void (prev && bundle ? backToVersion(bundle.routine.id, prev.id) : before ? setCurrentRoutine(before) : undefined) })
    go(prev && bundle ? `rutinas/${bundle.routine.id}` : 'hoy')
  }
  const why = !fit.ok ? fit.why : !main ? 'No tienes marcado material para hacerlo. Puedes añadirlo en tu perfil.' : activeSession ? 'Termina o descarta el entrenamiento abierto para cambiar de rutina.' : null
  return (
    <>
      <Top title="Programa de cardio" to="rutinas/programas" />
      <main className="page with-bar">
        <section className="stack-sm"><h1>{p.name}</h1><p>{p.desc}</p><span className="small muted">Para {p.forWhom.charAt(0).toLowerCase() + p.forWhom.slice(1)}.</span></section>
        {fit.ok && fit.why && <p className="note info small"><Info aria-hidden /><span>{fit.why}</span></p>}
        {!fit.ok && <p className="note warn small"><TriangleAlert aria-hidden /><span>{fit.why}</span></p>}
        {fit.ok && adapting && !p.flat && <p className="note info small"><Info aria-hidden /><span>Estás volviendo: empieza por la primera etapa y repítela lo que haga falta.</span></p>}

        <section className="card stack" aria-label="A tu medida">
          <span className="label">Días a la semana</span>
          <Segmented label="Días a la semana" value={n} onChange={setN} options={(p.flat ? [1, 2] : [1, 2, 3, 4]).map((x) => ({ value: x, label: String(x) }))} />
          {acts.length > 1 && <><span className="label" id="prog-act">Haciendo</span><div className="row wrap" role="group" aria-labelledby="prog-act">{acts.slice(0, 8).map((a) => <Chip key={a} on={main === a} onClick={() => setAct(a)}>{getExercise(a)?.name}</Chip>)}</div></>}
          {p.stages.length > 1 && (
            <label className="field"><span className="label">Empezar en</span>
              <select className="input" aria-label="Etapa" value={at} onChange={(e) => setStage(Number(e.target.value))}>{p.stages.map((s, i) => <option key={s.name} value={i}>Etapa {i + 1}: {s.name}</option>)}</select>
              <span className="small muted">{at === fit.start ? fit.startWhy : at > fit.start ? 'Más adelante de lo que consta en tus registros. Si ya lo haces, adelante.' : 'Más suave de lo que consta. También vale.'}</span>
            </label>
          )}
          {bundle && <div className="row wrap" role="group" aria-label="Dónde va"><Chip on={!alone} onClick={() => setAlone(false)}>Con mi rutina de ahora</Chip><Chip on={alone} onClick={() => setAlone(true)}>Rutina aparte, solo cardio</Chip></div>}
          {has && <div className="row wrap" role="group" aria-label="El cardio que ya tienes"><Chip on={replace} onClick={() => setReplace(true)}>Sustituye al cardio de ahora</Chip><Chip on={!replace} onClick={() => setReplace(false)}>Se suma</Chip></div>}
        </section>

        <section className="card stack-sm" aria-label="Etapa elegida">
          <h3>Etapa {at + 1} de {p.stages.length}: {p.stages[at].name}</h3>
          <ul className="small stack-sm" style={{ paddingLeft: 18, margin: 0 }}>{Array.from({ length: n }, (_, i) => p.stages[at].slots[Math.min(i, p.stages[at].slots.length - 1)]).map((s, i) => <li key={i}>{slotText(s)}</li>)}</ul>
          <span className="small muted">Hasta {mins} min, con todo.{p.stages[at].slots.some((s) => s.meters) ? ` ${pace.own ? 'Calculado con tu ritmo suave.' : 'Es una estimación: aún no consta tu ritmo.'}` : ''} A un ritmo en el que puedas hablar{p.stages[at].slots.some((s) => s.kind === 'intervals') ? ', salvo en los cambios de ritmo' : ''}.</span>
          {p.stages.length > 1 && <details className="more"><summary>Todas las etapas</summary><ol className="small stack-sm" style={{ paddingLeft: 22 }}>{p.stages.map((s) => <li key={s.name}>{s.name}: {[...new Set(s.slots.map(slotText))].join(' · ').toLowerCase()}</li>)}</ol>{fit.lastFits < p.stages.length - 1 && <p className="small muted">Con {profile.minutesPerSession} minutos por sesión {fit.lastFits < 0 ? 'no cabe ninguna etapa entera' : `caben hasta la etapa ${fit.lastFits + 1}`}. Más adelante haría falta más tiempo.</p>}</details>}
        </section>

        {week && fit.ok && (
          <section className="card stack-sm" aria-label="Cómo queda tu semana">
            <h3>Cómo queda tu semana</h3>
            <ul className="wk-lines small">{[0, 1, 2, 3, 4, 5, 6].map((w) => { const d = week.days.find((x) => x.id === week.schedule.find((s) => s.weekday === w)?.dayId); return <li key={w}><span className="muted">{upperFirst(WEEKDAY_NAME[w])}</span><span className="grow">{d ? d.name : 'Descanso'}</span></li> })}</ul>
            {placed?.notes.map((t) => <span key={t} className="small">{t}</span>)}
            {base && <WeekFixes version={week} onApply={(v) => setFixed({ key, v })} />}
          </section>
        )}
      </main>
      <div className="use-bar">
        {why && <p className="small" role="status">{why}</p>}
        <button className="btn primary big block" disabled={!!why || !week?.schedule.length} onClick={() => void use()}>{base ? 'Añadir a mi rutina' : 'Usar este programa'}</button>
      </div>
    </>
  )
}

/** Revisión del cardio: qué se ha mirado, qué se propone, por qué y qué se queda igual. No cambia nada hasta aceptarlo. */
export function CardioReviewScreen() {
  const { profile, activeSession } = useApp()
  const { bundle, sessions, state } = useProgram()
  const today = toLocalDate()
  const toast = useToast()
  const save = useSave()
  const [edits, setEdits] = useState<Record<string, Prescription>>({})
  const [editing, setEditing] = useState(false)
  const r = useMemo(() => (profile && bundle ? reviewCardio({ version: bundle.version, routineId: bundle.routine.id, sessions, profile, today }) : null), [profile, bundle, sessions, today])
  if (!profile) return null
  const items = (r?.items ?? []).map((i): CardioItem => (edits[i.uid] ? { ...i, after: edits[i.uid] } : i))
  const changes = items.filter((i) => i.after)
  const answer = async (decision: 'keep' | 'later') => {
    if (!bundle) return
    await updateProgramState((s) => ({ ...s, cardioReview: { decision, on: today, versionId: bundle.version.id, until: addDays(today, decision === 'keep' ? CARDIO_RULES.keepDays : CARDIO_RULES.laterDays) } }), decision === 'keep' ? 'Cardio: mantener el plan' : 'Cardio: revisar más adelante')
    toast(decision === 'keep' ? 'Sigues con el mismo cardio' : 'Te lo preguntaré dentro de una semana')
    back('hoy')
  }
  const accept = async () => {
    if (!bundle || !changes.length) return
    const prev = bundle.version.id
    const note = `Cardio revisado: ${listText(changes.map((c) => ACTION_LABEL[c.action].toLowerCase()))}`
    if (!(await save(() => saveRoutineVersion(bundle.routine.id, { days: applyCardio(bundle.version.days, items) }, note)))) return
    toast('Guardado como versión nueva. Lo ya hecho no cambia', { label: 'Deshacer', run: () => void backToVersion(bundle.routine.id, prev) })
    go(`rutinas/${bundle.routine.id}`)
  }
  return (
    <>
      <Top title="Revisar el cardio" to="hoy" />
      <main className={`page${changes.length ? ' with-bar' : ''}`}>
        {(!r || r.status === 'none') && <div className="empty"><HeartPulse aria-hidden /><p>Tu rutina no lleva cardio.</p><a className="btn soft" href={href('rutinas/programas')}>Ver programas de cardio</a></div>}
        {r?.status === 'waiting' && <section className="card stack-sm"><h2>Aún es pronto</h2><p>{r.waiting}</p><p className="small muted">Se comparan sesiones iguales: la misma actividad y la misma dosis. Apunta el esfuerzo de 1 a 10 al terminar: sin él no se propone subir.</p></section>}
        {r?.status === 'ready' && (
          <>
            <p className="muted">Nada cambia hasta que lo aceptes. Tus pesas se quedan como están.</p>
            {items.map((i) => (
              <section key={i.uid} className="card stack-sm" aria-label={`${getExercise(i.exerciseId)?.name}: ${ACTION_LABEL[i.action]}`}>
                <span className="small muted">{getExercise(i.exerciseId)?.name} · {i.dayName}</span>
                <h2>{ACTION_LABEL[i.action]}</h2>
                {i.after && (
                  <div className="ba-dose"><span><span className="tiny muted">Ahora</span><strong className="num">{doseLine(i.before)}</strong></span><ArrowRight size={18} aria-hidden className="faint" /><span><span className="tiny muted">Propuesta</span><strong className="num">{doseLine(i.after)}</strong></span></div>
                )}
                {(i.stage?.length ?? 0) > 1 && (
                  <ul className="basics small" aria-label="Cómo queda cada sesión">
                    {i.stage!.map((c) => { const mine = c.uid === i.uid && c.dayId === i.dayId; return <li key={`${c.dayId}${c.uid}`}><strong>{c.dayName}</strong><span className="muted num">{doseLine(mine ? i.after! : c.after)}</span></li> })}
                  </ul>
                )}
                {i.heads?.map((h) => <span key={h} className="small muted">{h}</span>)}
                {editing && i.after && (
                  <div className="row" role="group" aria-label="Ajustar la propuesta">
                    <button className="btn soft small grow" onClick={() => setEdits({ ...edits, [i.uid]: tweak(i.after!, -1) })}><Minus size={16} aria-hidden /> Menos</button>
                    <button className="btn soft small grow" onClick={() => setEdits({ ...edits, [i.uid]: tweak(i.after!, 1) })}><Plus size={16} aria-hidden /> Más</button>
                  </div>
                )}
                {editing && edits[i.uid] && i.before.cardio?.program && <span className="small muted">Al cambiarla a mano, esta sesión deja de seguir las etapas del programa. Las demás sí pasan.</span>}
                <p className="small">{i.why}</p>
                {i.action === 'reorganize' && bundle && <a className="btn soft small" style={{ alignSelf: 'flex-start' }} href={href(`rutinas/${bundle.routine.id}`)}>Ver mi semana</a>}
                <details className="more"><summary>En qué se basa</summary>
                  <div className="stack-sm small">
                    <ul style={{ margin: 0, paddingLeft: 18 }}>{i.used.map((u) => <li key={u}>{u}</li>)}</ul>
                    <span><strong>Se mantiene:</strong> {i.keeps.charAt(0).toLowerCase() + i.keeps.slice(1)}</span>
                    <span><strong>Lo que no se sabe:</strong> {i.unsure.charAt(0).toLowerCase() + i.unsure.slice(1)}</span>
                  </div>
                </details>
              </section>
            ))}
            <div className="row">
              <button className="btn soft grow" onClick={() => void answer('keep')}>Mantener mi plan</button>
              <button className="btn soft grow" onClick={() => void answer('later')}>Revisar más adelante</button>
            </div>
            {changes.length > 0 && !editing && <button className="btn ghost block" onClick={() => setEditing(true)}>Modificar</button>}
            {state.cardioReview && <p className="tiny muted">Última respuesta: {formatDateShort(state.cardioReview.on)}.</p>}
          </>
        )}
        {r && r.status !== 'none' && <RowLink icon={<HeartPulse />} title="Programas de cardio" desc="Correr 20 minutos, los primeros 5 km, resistencia general…" href={href('rutinas/programas')} />}
      </main>
      {changes.length > 0 && (
        <div className="use-bar">
          {activeSession && <p className="small" role="status">Termina antes el entrenamiento abierto. Este no se toca.</p>}
          <button className="btn primary big block" disabled={!!activeSession} onClick={() => void accept()}>Aceptar propuesta</button>
        </div>
      )}
    </>
  )
}

