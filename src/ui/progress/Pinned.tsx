import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDown, ArrowDownRight, ArrowUp, ArrowUpRight, Equal, Pin, Plus, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { listGoals } from '../../data/goals'
import { setMeta } from '../../data/repo'
import { INDICATORS_META, MAX_INDICATORS, cleanIndicators, indicatorIdeas, indicatorKey, indicatorName, indicatorView, type Indicator, type IndicatorView } from '../../domain/indicators'
import type { BodyWeightEntry, MeasurementEntry, PersonalGoal, Session } from '../../domain/types'
import { formatDateShort } from '../../domain/util'
import { ExercisePicker } from '../components/ExerciseSearch'
import { Sheet } from '../components/overlay'
import { GoalRing, Spark } from '../components/Spark'
import { useMetaValue } from '../personal'
import { href } from '../router'

export const NO_IND: Indicator[] = []
const NO_GOALS: PersonalGoal[] = []
export const WAY = { up: ['Mejora', <ArrowUpRight key="u" size={15} aria-hidden />], down: ['Baja', <ArrowDownRight key="d" size={15} aria-hidden />], same: ['Igual', <Equal key="s" size={15} aria-hidden />] } as const

export function useIndicatorViews(list: Indicator[], c: { sessions: Session[]; weights: BodyWeightEntry[]; measures: MeasurementEntry[]; today: string }): IndicatorView[] {
  const goals = useLiveQuery(() => listGoals(), [], NO_GOALS)
  return useMemo(() => list.map((i) => indicatorView(i, { ...c, goals })), [list, goals, c.sessions, c.weights, c.measures, c.today])
}

/** Los indicadores que la persona ha fijado, cada uno con su unidad. Sin nota que los junte. */
export function PinnedIndicators(c: { sessions: Session[]; weights: BodyWeightEntry[]; measures: MeasurementEntry[]; today: string }) {
  const chosen = useMetaValue(INDICATORS_META, cleanIndicators, NO_IND)
  const views = useIndicatorViews(chosen, c)
  const [edit, setEdit] = useState(false)
  const [pick, setPick] = useState(false)
  const save = (l: Indicator[]) => void setMeta(INDICATORS_META, l)
  const ideas = useMemo(() => (edit ? indicatorIdeas({ ...c, goals: [] }, chosen) : []), [edit, chosen, c.sessions, c.weights, c.measures])
  const add = (i: Indicator) => { if (chosen.length < MAX_INDICATORS && !chosen.some((x) => indicatorKey(x) === indicatorKey(i))) save([...chosen, i]) }
  const move = (n: number, d: number) => { const l = [...chosen], [x] = l.splice(n, 1); l.splice(n + d, 0, x); save(l) }
  return (
    <section aria-label="Tus indicadores" className="stack-sm">
      <div className="sec"><h2>Tus indicadores</h2><button className="btn ghost small" onClick={() => setEdit(true)}><Pin size={16} aria-hidden /> {chosen.length ? 'Cambiar' : 'Elegir'}</button></div>
      {!chosen.length && <p className="small muted">Fija hasta {MAX_INDICATORS} para tenerlos a mano: press banca, dominadas, 5 km, tu peso… Tú eliges.</p>}
      <div className="ind-grid">{views.map((v) => <IndicatorCard key={v.key} v={v} />)}</div>
      <Sheet open={edit && !pick} onClose={() => setEdit(false)} title="Tus indicadores">
        <div className="stack">
          {chosen.length > 0 && (
            <div className="list" aria-label="Fijados">
              {chosen.map((i, n) => (
                <div key={indicatorKey(i)} className="list-item">
                  <strong className="grow">{indicatorName(i)}</strong>
                  <button className="icon-btn" disabled={n === 0} aria-label={`Subir ${indicatorName(i)}`} onClick={() => move(n, -1)}><ArrowUp size={18} /></button>
                  <button className="icon-btn" disabled={n === chosen.length - 1} aria-label={`Bajar ${indicatorName(i)}`} onClick={() => move(n, 1)}><ArrowDown size={18} /></button>
                  <button className="icon-btn" aria-label={`Quitar ${indicatorName(i)}`} onClick={() => save(chosen.filter((_, k) => k !== n))}><X size={18} /></button>
                </div>
              ))}
            </div>
          )}
          {chosen.length < MAX_INDICATORS ? (
            <>
              {ideas.length > 0 && <><span className="label">De lo que ya apuntas</span><div className="row wrap" role="group" aria-label="Ideas">{ideas.map((i) => <button key={indicatorKey(i)} className="chip" onClick={() => add(i)}><Plus size={15} aria-hidden /> {indicatorName(i)}</button>)}</div></>}
              <button className="btn soft" onClick={() => setPick(true)}><Plus size={18} aria-hidden /> Otro ejercicio</button>
            </>
          ) : <p className="small muted">Ya hay {MAX_INDICATORS}. Quita uno para poner otro.</p>}
          <button className="btn primary big block" onClick={() => setEdit(false)}>Listo</button>
        </div>
      </Sheet>
      <ExercisePicker open={pick} single title="Elegir ejercicio" level="intermediate" onClose={() => setPick(false)} onPick={([e]) => { setPick(false); if (e) add(e.pattern === 'cardio' ? { kind: 'distance', id: e.id } : e.pattern === 'power' ? { kind: 'jump', id: e.id } : { kind: 'exercise', id: e.id }) }} />
    </section>
  )
}

export function IndicatorCard({ v }: { v: IndicatorView }) {
  const pts = v.points.slice(-14).map((p) => p.v)
  return (
    <article className="card ind" aria-label={v.name}>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <span className="grow stack-sm" style={{ gap: 2 }}>
          <a className="plain-link small muted" href={href(v.to)}>{v.name}</a>
          <strong className="ind-now num">{v.last?.text ?? 'Sin registros'}</strong>
          {v.last && <span className="tiny muted">{formatDateShort(v.last.date)}</span>}
        </span>
        {v.goal?.ratio != null ? <GoalRing ratio={v.goal.ratio} label={`Objetivo ${v.goal.title}: ${v.goal.ratio >= 1 ? 'conseguido' : `${Math.round(v.goal.ratio * 100)} por ciento del camino desde donde partiste`}`} /> : <Spark values={pts} />}
      </div>
      {v.diff && v.first && <span className={`small${v.way ? ` tr t-${v.way}` : ''}`}>{v.way && <>{WAY[v.way][1]} {WAY[v.way][0]} · </>}{v.diff} desde el {formatDateShort(v.first.date)}</span>}
      {v.goal && <span className="small">{v.goal.done ? `Objetivo de ${v.goal.title}, conseguido el ${formatDateShort(v.goal.done)}` : `Objetivo: ${v.goal.title}`}</span>}
      {v.points.length > 0 && (
        <details className="more">
          <summary>Primero, anterior y mejor</summary>
          <dl className="kv small">
            {v.first && <><dt>Primero</dt><dd className="num">{v.first.text}<br /><span className="tiny muted">{formatDateShort(v.first.date)}</span></dd></>}
            {v.previous && <><dt>Anterior</dt><dd className="num">{v.previous.text}<br /><span className="tiny muted">{formatDateShort(v.previous.date)}</span></dd></>}
            {v.best && <><dt>Mejor</dt><dd className="num">{v.best.text}<br /><span className="tiny muted">{formatDateShort(v.best.date)}</span></dd></>}
          </dl>
          <p className="tiny muted">{v.how}.</p>
        </details>
      )}
    </article>
  )
}
