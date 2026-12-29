import { useAllSessions } from '../sessionsStore'
import { useLiveQuery } from 'dexie-react-hooks'
import { Archive, ArrowLeft, Check, ChevronRight, Pause, Pencil, Play, Plus, Target, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { db } from '../../data/db'
import { listGoals, saveGoal, syncGoals } from '../../data/goals'
import { getExercise } from '../../domain/catalog'
import { BODY_GOALS_META, cleanBodyGoals, type BodyGoal } from '../../domain/bodyGoals'
import { relativeOf } from '../../domain/performance'
import { goalBest, goalPeriod, goalState, goalView } from '../../domain/goals'
import { loadLabel, materialsOf } from '../../domain/repRecords'
import type { BodyWeightEntry, PersonalGoal, Session } from '../../domain/types'
import { formatDateShort, timeLabel, toLocalDate } from '../../domain/util'
import { ExercisePicker } from '../components/ExerciseSearch'
import { DecimalInput, Segmented } from '../components/inputs'
import { Sheet, useConfirm, useToast } from '../components/overlay'
import { Thumb } from '../components/RoutineParts'
import { useMetaValue } from '../personal'
import { back, href, useRoute } from '../router'
import { BodyGoalsSection, MilestonesSection } from './BodyGoals'

const matName = (c: string | null | undefined) => (c === undefined || c === null ? '' : ` · ${c}`)

const useWeights = () => useLiveQuery(() => db().bodyweight.toArray(), [], [] as BodyWeightEntry[])

export function GoalLine({ g, sessions, onOpen }: { g: PersonalGoal; sessions: Session[]; onOpen?: () => void }) {
  const weights = useWeights()
  const v = goalView(g, sessions, toLocalDate(), weights)
  const body = (
    <>
      {g.exerciseId ? <Thumb exerciseId={g.exerciseId} /> : <span className="tile" aria-hidden><Target /></span>}
      <span className="grow stack-sm" style={{ gap: 3 }}>
        <strong>{v.title}</strong>
        <span className="small muted">{v.now ? (g.kind === 'sessions' ? `Llevas ${v.now}` : `Lo mejor hasta ahora: ${v.now}`) : g.kind === 'relative' ? 'Falta una serie o tu peso corporal de esos días' : 'Aún sin una serie con la que compararlo'}{matName(g.context)}</span>
        {v.ratio !== null && g.status === 'active' && <progress className="thin" max={1} value={v.ratio} aria-hidden />}
        <span className={`tiny ${g.status === 'done' ? 'ok-text' : 'muted'}`}>{goalState(g, v)}</span>
      </span>
      {onOpen ? <ChevronRight size={18} className="faint" aria-hidden /> : null}
    </>
  )
  return onOpen ? <button className="list-item" onClick={onOpen}>{body}</button> : <a className="list-item" href={href('progreso/objetivos')}>{body}<ChevronRight size={18} className="faint" aria-hidden /></a>
}

/** De qué es cada objetivo, para poder llevar varios a la vez sin mezclarlos. */
type GoalGroup = 'strength' | 'pullup' | 'endurance' | 'habit'
const KIND_NAME: Record<GoalGroup, string> = { strength: 'Fuerza', pullup: 'Dominadas y tu propio peso', endurance: 'Carrera y resistencia', habit: 'Constancia' }
const KIND_ORDER: GoalGroup[] = ['strength', 'pullup', 'endurance', 'habit']
const goalGroup = (g: PersonalGoal): GoalGroup => {
  if (g.kind === 'sessions') return 'habit'
  const ex = g.exerciseId ? getExercise(g.exerciseId) : undefined
  return ex?.pattern === 'cardio' ? 'endurance' : ex?.loadType === 'bodyweight' ? 'pullup' : 'strength'
}
const NO_BODY: BodyGoal[] = []

/** Objetivos personales (M09). Se cumplen con series de verdad; no cambian los pesos ni prometen fechas. */
export function GoalsScreen() {
  const route = useRoute()
  const goals = useLiveQuery(() => listGoals(), [], null)
  const sessions = useAllSessions() ?? null
  const weights = useWeights()
  const [edit, setEdit] = useState<PersonalGoal | 'new' | null>(route.query.get('ejercicio') ? 'new' : null)
  const [open, setOpen] = useState<string | null>(null)
  const toast = useToast()
  const confirm = useConfirm()
  const body = useMetaValue(BODY_GOALS_META, cleanBodyGoals, NO_BODY)
  useEffect(() => { void syncGoals() }, [])
  if (!goals || !sessions) return null
  const by = (...st: PersonalGoal['status'][]) => goals.filter((g) => st.includes(g.status)).sort((a, b) => b.updatedAt - a.updatedAt)
  const live = by('active')
  const groups: [string, PersonalGoal[]][] = [['En pausa', by('paused')], ['Conseguidos', by('done')], ['Archivados', by('archived')]]
  const sel = goals.find((g) => g.id === open)
  const put = async (patch: Partial<PersonalGoal>, text: string) => { if (!sel) return; await saveGoal({ ...sel, ...patch }); setOpen(null); toast(text) }
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('progreso')} aria-label="Volver"><ArrowLeft /></button>
        <h1 className="title grow">Objetivos</h1>
        <button className="icon-btn round soft" aria-label="Nuevo objetivo" onClick={() => setEdit('new')}><Plus /></button>
      </header>
      <main className="page">
        {!goals.length && !body.length && (
          <div className="empty">
            <Target aria-hidden />
            <p>Ponte una marca o un número de entrenamientos. La app te dirá si lo has hecho, sin cambiarte los pesos.</p>
            <button className="btn primary" onClick={() => setEdit('new')}><Plus size={18} aria-hidden /> Nuevo objetivo</button>
          </div>
        )}
        {live.length > 0 && (
          <section aria-label="En marcha">
            <div className="sec"><h2>En marcha</h2></div>
            {KIND_ORDER.map((k) => [k, live.filter((g) => goalGroup(g) === k)] as const).filter(([, l]) => l.length).map(([k, l]) => (
              <div key={k} role="group" aria-label={KIND_NAME[k]}>
                <h3 className="label goal-kind">{KIND_NAME[k]}</h3>
                <div className="list">{l.map((g) => <GoalLine key={g.id} g={g} sessions={sessions} onOpen={() => setOpen(g.id)} />)}</div>
              </div>
            ))}
          </section>
        )}
        {groups.filter(([, l]) => l.length).map(([t, l]) => (
          <section key={t} aria-label={t}>
            <div className="sec"><h2>{t}</h2></div>
            <div className="list">{l.map((g) => <GoalLine key={g.id} g={g} sessions={sessions} onOpen={() => setOpen(g.id)} />)}</div>
          </section>
        ))}
        <BodyGoalsSection />
        <MilestonesSection sessions={sessions} />
      </main>
      <Sheet open={!!sel} onClose={() => setOpen(null)} title="Objetivo">
        {sel && (() => {
          const v = goalView(sel, sessions, toLocalDate(), weights)
          return (
            <div className="stack">
              <div className="stack-sm"><h3>{v.title}</h3><span className="small muted">{goalState(sel, v)}</span></div>
              <dl className="kv">
                {sel.kind !== 'sessions' && <><dt>Al ponerlo</dt><dd>{sel.start ? `${sel.start.value}, ${formatDateShort(sel.start.date)}` : 'Sin referencia todavía'}</dd></>}
                <dt>Ahora</dt><dd>{v.now ? `${v.now}${v.nowDate && sel.kind !== 'sessions' ? `, ${formatDateShort(v.nowDate)}` : ''}` : 'Sin datos'}</dd>
                <dt>Desde</dt><dd>{formatDateShort(sel.from)}</dd>
                {sel.kind === 'sessions' && <><dt>Hasta</dt><dd>{formatDateShort(goalPeriod(sel).end)}</dd></>}
                {sel.exerciseId && <><dt>Material</dt><dd>{sel.context ?? 'El de siempre'}</dd></>}
              </dl>
              {sel.doneSessionId && <a className="btn soft block" href={href(`progreso/sesion/${sel.doneSessionId}${sel.exerciseId ? `?ej=${sel.exerciseId}` : ''}`)}>Ver la sesión en la que lo hiciste</a>}
              <div className="list">
                {sel.status !== 'done' && <button className="list-item" onClick={() => { setEdit(sel); setOpen(null) }}><Pencil size={20} aria-hidden /> Editar</button>}
                {sel.status === 'active' && <button className="list-item" onClick={() => void put({ status: 'paused' }, 'En pausa')}><Pause size={20} aria-hidden /> Pausar</button>}
                {(sel.status === 'paused' || sel.status === 'archived') && <button className="list-item" onClick={() => void put({ status: 'active', doneAt: null, doneSessionId: null }, 'En marcha otra vez').then(() => syncGoals())}><Play size={20} aria-hidden /> Reanudar</button>}
                {(sel.status === 'active' || sel.status === 'paused') && <button className="list-item" onClick={() => void put({ status: 'done', doneAt: toLocalDate(), doneSessionId: null }, 'Marcado como conseguido')}><Check size={20} aria-hidden /> Darlo por conseguido</button>}
                {sel.status !== 'archived' && <button className="list-item" onClick={() => void put({ status: 'archived' }, 'Archivado')}><Archive size={20} aria-hidden /> Archivar</button>}
                <button className="list-item danger-text" onClick={async () => {
                  if (!(await confirm({ title: '¿Borrar este objetivo?', body: 'Tus entrenamientos no se tocan.', confirm: 'Borrar', danger: true }))) return
                  await db().goals.delete(sel.id)
                  setOpen(null)
                  toast('Objetivo borrado', { label: 'Deshacer', run: () => void db().goals.put(sel) })
                }}><Trash2 size={20} aria-hidden /> Borrar</button>
              </div>
            </div>
          )
        })()}
      </Sheet>
      <GoalForm key={edit === 'new' ? 'new' : edit?.id ?? 'none'} goal={edit} exerciseId={route.query.get('ejercicio')} sessions={sessions} onClose={() => setEdit(null)} />
    </>
  )
}

/** Ideas para empezar. Al tocar una se rellena el formulario y se puede cambiar todo. */
const IDEAS: { t: string; id: string; reps?: number; kg?: number; way?: 'distance' | 'race'; km?: number; min?: number }[] = [
  { t: 'Primera dominada', id: 'dominadas', reps: 1 }, { t: '10 dominadas', id: 'dominadas', reps: 10 }, { t: 'Dominada con +10 kg', id: 'dominadas', reps: 1, kg: 10 }, { t: '20 flexiones', id: 'flexiones', reps: 20 }, { t: '10 fondos', id: 'fondos_paralelas', reps: 10 },
  { t: '5 km sin parar', id: 'carrera_exterior', way: 'distance', km: 5 }, { t: '5 km en 25 min', id: 'carrera_exterior', way: 'race', km: 5, min: 25 }, { t: '10 km', id: 'carrera_exterior', way: 'distance', km: 10 }, { t: '2 km de remo', id: 'remo_ergometro', way: 'distance', km: 2 }, { t: 'Salto de 2 m', id: 'salto_horizontal' },
]

function GoalForm({ goal, exerciseId, sessions, onClose }: { goal: PersonalGoal | 'new' | null; exerciseId: string | null; sessions: Session[]; onClose: () => void }) {
  const old = goal && goal !== 'new' ? goal : null
  const today = toLocalDate()
  const [what, setWhat] = useState<'mark' | 'sessions'>(old?.kind === 'sessions' ? 'sessions' : 'mark')
  const [exId, setExId] = useState<string | null>(old?.exerciseId ?? exerciseId)
  const [pick, setPick] = useState(false)
  const [kg, setKg] = useState<number | null>(old?.kg ?? null)
  const [reps, setReps] = useState<number | null>(old?.reps ?? 5)
  const [sec, setSec] = useState<number | null>(old?.sec ?? 60)
  const [count, setCount] = useState<number | null>(old?.count ?? 12)
  const [period, setPeriod] = useState<'week' | 'month'>(old?.period ?? 'month')
  const [due, setDue] = useState(old?.due ?? '')
  const [km, setKm] = useState<number | null>(old?.meters ? old.meters / 1000 : 5)
  const [mins, setMins] = useState<number | null>(old?.sec ? Math.round(old.sec / 6) / 10 : 25)
  const [ratio, setRatio] = useState<number | null>(old?.ratio ?? 1.25)
  const [cm, setCm] = useState<number | null>(old?.cm ?? 200)
  /** Cómo se mide: lo normal del ejercicio o una de las formas de la 1.17. */
  const [way, setWay] = useState<'usual' | 'distance' | 'race' | 'relative'>(old?.kind === 'distance' || old?.kind === 'race' || old?.kind === 'relative' ? old.kind : 'usual')
  const weights = useWeights()
  const ex = exId ? getExercise(exId) : undefined
  const mats = exId ? materialsOf(sessions, exId) : []
  const [ctx, setCtx] = useState<string | null | undefined>(old ? old.context : undefined)
  const context = ctx === undefined ? mats[0]?.context ?? null : ctx
  const toast = useToast()
  const lt = ex?.loadType
  const run = ex?.pattern === 'cardio'
  const jump = !!ex && ['salto_vertical', 'salto_horizontal', 'salto_cajon'].includes(ex.id)
  const canRelative = !!ex && relativeOf(ex.id, { weightKg: 1, addedKg: 0, assistKg: 0, reps: 1 }, 1) !== null
  const kind: PersonalGoal['kind'] = what === 'sessions' ? 'sessions' : jump ? 'jump' : run && way !== 'usual' && way !== 'relative' ? way : way === 'relative' && canRelative ? 'relative' : lt === 'time' ? 'time' : lt === 'band' || (lt === 'bodyweight' && !kg) ? 'reps' : 'load'
  const draft = { kind, exerciseId: exId ?? undefined, reps: reps ?? undefined, kg: kg ?? undefined, context: ['distance', 'race', 'relative', 'jump'].includes(kind) ? undefined : context, meters: km ? Math.round(km * 1000) : undefined, sec: kind === 'race' ? Math.round((mins ?? 0) * 60) : sec ?? undefined, ratio: ratio ?? undefined, cm: cm ?? undefined }
  const best = ex && what === 'mark' && (kind === 'time' || kind === 'distance' || kind === 'race' || kind === 'jump' || reps) ? goalBest(draft, sessions, weights) : null
  const missing = what === 'sessions' ? !count : !ex || (kind === 'distance' ? !km : kind === 'race' ? !km || !mins : kind === 'relative' ? !ratio || !reps : kind === 'jump' ? !cm : kind === 'time' ? !sec : !reps || (kind === 'load' && !kg))
  // Lo que ya se hizo no es un objetivo: se dice antes de guardarlo.
  const already = what === 'mark' && ex && !missing && goalView({ ...draft, id: '', from: '0000-01-01', status: 'active', createdAt: 0, updatedAt: 0 } as PersonalGoal, sessions, today, weights).met
  const save = async () => {
    const from = old?.from ?? today
    await saveGoal({
      ...(old ? { id: old.id, createdAt: old.createdAt, status: old.status } : {}), from,
      ...(what === 'sessions' ? { kind: 'sessions' as const, count: count ?? 1, period }
        : { kind, exerciseId: exId as string, context: draft.context, ...(kind === 'distance' ? { meters: draft.meters } : kind === 'race' ? { meters: draft.meters, sec: draft.sec } : kind === 'relative' ? { ratio: ratio ?? 1, reps: reps ?? 1 } : kind === 'jump' ? { cm: cm ?? 0 } : kind === 'time' ? { sec: sec ?? 0 } : { reps: reps ?? 1, ...(kg ? { kg } : {}) }), start: old?.start !== undefined && old.exerciseId === exId ? old.start : best ? { value: best.value, date: best.date } : null }),
      due: what === 'mark' && due ? due : null,
    })
    toast(old ? 'Objetivo cambiado' : 'Objetivo guardado')
    onClose()
    void syncGoals()
  }
  return (
    <>
      <Sheet open={!!goal && !pick} onClose={onClose} title={old ? 'Editar objetivo' : 'Nuevo objetivo'}>
        <div className="stack">
          {!old && <Segmented label="Tipo de objetivo" value={what} onChange={setWhat} options={[{ value: 'mark', label: 'Una marca' }, { value: 'sessions', label: 'Entrenamientos' }]} />}
          {what === 'sessions' ? (
            <>
              <label className="field"><span>Cuántos</span><DecimalInput className="input" integer label="Número de entrenamientos" value={count} onChange={setCount} min={1} max={period === 'week' ? 14 : 60} /></label>
              <Segmented label="Periodo del objetivo" value={period} onChange={setPeriod} options={[{ value: 'week', label: 'Esta semana' }, { value: 'month', label: 'Este mes' }]} />
              <p className="small muted">Cuenta los entrenamientos guardados, también los que se quedan a medias.</p>
            </>
          ) : (
            <>
              <button className="list-item card tight" onClick={() => setPick(true)}>{ex ? <Thumb exerciseId={ex.id} /> : <span className="tile" aria-hidden><Plus /></span>}<strong className="grow">{ex?.name ?? 'Elegir ejercicio'}</strong><ChevronRight size={18} className="faint" aria-hidden /></button>
              {!ex && !old && (
                <div className="row wrap" role="group" aria-label="Ideas">
                  {IDEAS.map((i) => <button key={i.t} type="button" className="chip" onClick={() => { setExId(i.id); setCtx(undefined); setWay(i.way ?? 'usual'); if (i.reps) setReps(i.reps); setKg(i.kg ?? null); if (i.km) setKm(i.km); if (i.min) setMins(i.min) }}>{i.t}</button>)}
                </div>
              )}
              {run && <Segmented label="Cómo medirlo" value={way === 'relative' ? 'usual' : way} onChange={(v) => setWay(v as typeof way)} options={[{ value: 'usual', label: 'Tiempo' }, { value: 'distance', label: 'Distancia' }, { value: 'race', label: 'Distancia en…' }]} />}
              {canRelative && <Segmented label="Cómo medirlo" value={way === 'relative' ? 'relative' : 'usual'} onChange={(v) => setWay(v as typeof way)} options={[{ value: 'usual', label: 'Peso y repeticiones' }, { value: 'relative', label: 'Según tu peso' }]} />}
              {(kind === 'distance' || kind === 'race') && (
                <div className="row">
                  <label className="field grow"><span>Kilómetros</span><DecimalInput className="input" label="Kilómetros del objetivo" value={km} onChange={setKm} min={0.1} max={500} /></label>
                  {kind === 'race' && <label className="field grow"><span>Minutos</span><DecimalInput className="input" label="Minutos del objetivo" value={mins} onChange={setMins} min={1} max={1440} /></label>}
                </div>
              )}
              {kind === 'jump' && <label className="field"><span>Centímetros</span><DecimalInput className="input" label="Centímetros del objetivo" value={cm} onChange={setCm} min={1} max={500} /></label>}
              {kind === 'relative' && (
                <div className="row">
                  <label className="field grow"><span>Veces tu peso</span><DecimalInput className="input" label="Veces tu peso corporal" value={ratio} onChange={setRatio} min={0.1} max={5} /></label>
                  <label className="field grow"><span>Repeticiones</span><DecimalInput className="input" integer label="Repeticiones del objetivo" value={reps} onChange={setReps} min={1} max={100} /></label>
                </div>
              )}
              {ex && kind === 'time' && run && <label className="field"><span>Minutos seguidos</span><DecimalInput className="input" label="Minutos seguidos" value={sec === null ? null : Math.round(sec / 6) / 10} onChange={(v) => setSec(v === null ? null : Math.round(v * 60))} min={1} max={1440} /></label>}
              {ex && kind === 'time' && !run && <label className="field"><span>Segundos</span><DecimalInput className="input" integer label="Segundos" value={sec} onChange={setSec} min={1} max={7200} /></label>}
              {ex && (kind === 'load' || kind === 'reps') && (
                <div className="row">
                  {lt !== 'band' && <label className="field grow"><span>{lt === 'assisted' ? 'Ayuda (kg)' : lt === 'bodyweight' ? 'Lastre (kg, opcional)' : lt === 'dumbbell_each' ? 'Kilos por mancuerna' : 'Kilos'}</span><DecimalInput className="input" label="Kilos del objetivo" value={kg} onChange={setKg} max={1000} /></label>}
                  <label className="field grow"><span>Repeticiones</span><DecimalInput className="input" integer label="Repeticiones del objetivo" value={reps} onChange={setReps} min={1} max={100} /></label>
                </div>
              )}
              {ex && draft.context !== undefined && mats.length > 1 && <label className="field"><span>Con qué material</span><select className="input" value={context ?? ''} onChange={(e) => setCtx(e.target.value || null)}>{mats.map((m) => <option key={m.context ?? ''} value={m.context ?? ''}>{m.context ?? 'Sin máquina apuntada'}</option>)}</select></label>}
              {ex && <label className="field"><span>Fecha (opcional)</span><input className="input" type="date" min={today} value={due} onChange={(e) => setDue(e.target.value)} /></label>}
              {ex && !missing && (already ? <p className="small" role="status">Esto ya lo hiciste el {formatDateShort(already.date)}. Prueba con algo más.</p>
                : <p className="small muted">{best ? `Partes de ${best.value}, del ${formatDateShort(best.date)}.` : 'Todavía no hay una serie con la que compararlo.'} {kind === 'load' ? `Vale cualquier serie de ${lt === 'assisted' ? `${loadLabel(kg ?? 0, 'assisted')} o menos` : `${loadLabel(kg ?? 0, lt ?? 'machine')} o más`} con al menos ${reps} repeticiones.` : kind === 'time' ? `Vale una serie de ${timeLabel(sec ?? 0)} o más.` : kind === 'race' ? 'Vale una salida de esa distancia o más, entera por debajo del tiempo.' : kind === 'distance' ? 'Vale cualquier salida de esa distancia o más.' : kind === 'relative' ? 'En dominadas y fondos cuenta tu peso más el lastre, o menos la ayuda. Necesita tu peso corporal apuntado.' : ''}</p>)}
            </>
          )}
          <div className="sheet-foot"><button className="btn primary big block" disabled={missing || !!already} onClick={() => void save()}>Guardar objetivo</button></div>
        </div>
      </Sheet>
      <ExercisePicker open={pick} single title="Elegir ejercicio" level="intermediate" onClose={() => setPick(false)} onPick={([e]) => { setExId(e.id); setCtx(undefined); setPick(false) }} />
    </>
  )
}
