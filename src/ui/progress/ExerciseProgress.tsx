import { ChevronRight, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { beforeAfter } from '../../domain/beforeAfter'
import { getExercise } from '../../domain/catalog'
import { EQUIPMENT_LABEL } from '../../domain/catalog/exercises'
import { EVOLUTION_LABEL, evolutionOf, type EvolutionKind } from '../../domain/evolution'
import { historyFor } from '../../domain/engine/progression'
import { materialsOf } from '../../domain/repRecords'
import { exerciseTrend } from '../../domain/records'
import { conventionalWork } from '../../domain/techniques'
import type { LoadType, Session, SetEntry } from '../../domain/types'
import { addDays, formatDateShort, formatNumber, timeLabel, toLocalDate } from '../../domain/util'
import { Sec } from '../components/brasa'
import { LineChart } from '../components/Charts'
import { Thumb } from '../components/RoutineParts'
import { href } from '../router'
import { RepTable } from './RepTable'

type RangeId = '4' | '8' | '13' | '26' | '52' | 'all'
const RANGES: { id: RangeId; label: string }[] = [{ id: '4', label: '4 semanas' }, { id: '8', label: '8 semanas' }, { id: '13', label: '3 meses' }, { id: '26', label: '6 meses' }, { id: '52', label: '1 año' }, { id: 'all', label: 'Todo' }]
const UNIT = (lt?: LoadType) => (lt === 'time' ? 's' : lt === 'bodyweight' || lt === 'band' ? 'rep.' : 'kg')

function bestSet(sets: SetEntry[], lt: LoadType): string {
  const v = (x: SetEntry) => (lt === 'time' ? x.durationSec ?? 0 : lt === 'assisted' ? -(x.assistKg ?? 999) : lt === 'bodyweight' || lt === 'band' ? x.reps ?? 0 : (x.weightKg ?? 0) + (x.reps ?? 0) / 1000)
  const b = [...sets].sort((p, q) => v(q) - v(p))[0]
  if (!b) return '—'
  if (lt === 'time') return timeLabel(b.durationSec)
  if (lt === 'bodyweight' || lt === 'band') return `${b.addedKg ? `+${formatNumber(b.addedKg)} kg × ` : ''}${b.reps ?? '?'}${b.addedKg ? '' : ' rep.'}`
  return `${formatNumber(lt === 'assisted' ? b.assistKg : b.weightKg)} kg × ${b.reps ?? '?'}`
}

/** Cómo va un ejercicio: su mejor serie de cada día, con el mismo material. */
export function ExerciseProgress({ sessions, ids, sel, onSel, allowE1rm }: { sessions: Session[]; ids: string[]; sel: string; onSel: (id: string) => void; allowE1rm: boolean }) {
  const ex = getExercise(sel)
  const lt = ex?.loadType ?? 'machine'
  const today = toLocalDate()
  const [range, setRange] = useState<RangeId>('8')
  const mats = useMemo(() => materialsOf(sessions, sel), [sessions, sel])
  const [ctx, setCtx] = useState<{ id: string; c: string | null } | null>(null)
  const context = ctx?.id === sel ? ctx.c : mats[0]?.context ?? null
  const every = useMemo(() => exerciseTrend(sessions, sel, allowE1rm, context), [sessions, sel, allowE1rm, context])
  const from = range === 'all' ? '' : addDays(today, -7 * Number(range))
  const cmp = useMemo(() => beforeAfter(historyFor(sel, sessions).filter((h) => (h.ex.equipmentContext ?? null) === context), from, lt === 'time'), [sessions, sel, context, from, lt])
  const trend = every.filter((t) => t.date >= from)
  const val = (t: (typeof every)[number]) => (lt === 'time' ? t.sec : lt === 'bodyweight' || lt === 'band' ? t.reps : t.topKg)
  const nums = trend.map(val).filter((v): v is number => v !== null)
  const lastV = nums[nums.length - 1]
  const diff = nums.length > 1 ? Math.round((lastV - nums[0]) * 100) / 100 : 0
  const good = lt === 'assisted' ? diff < 0 : diff > 0
  const items = historyFor(sel, sessions).filter((h) => (h.ex.equipmentContext ?? null) === context)
  return (
    <>
      <label className="ex-pick">
        <Thumb exerciseId={sel} />
        <span className="grow stack-sm" style={{ gap: 2 }}><strong>{ex?.name ?? sel}</strong><span className="small muted">{[ex?.equipment[0] ? EQUIPMENT_LABEL[ex.equipment[0]] : '', context].filter(Boolean).join(' · ')}</span></span>
        <ChevronRight size={20} style={{ transform: 'rotate(90deg)' }} aria-hidden />
        <select aria-label="Evolución de un ejercicio" value={sel} onChange={(e) => onSel(e.target.value)}>{ids.map((id) => <option key={id} value={id}>{getExercise(id)?.name ?? id}</option>)}</select>
      </label>
      {mats.length > 1 && <label className="field"><span className="small muted">Con qué material</span><select className="input" value={context ?? ''} onChange={(e) => setCtx({ id: sel, c: e.target.value || null })}>{mats.map((m) => <option key={m.context ?? ''} value={m.context ?? ''}>{m.context ?? 'Sin máquina apuntada'} ({m.days})</option>)}</select></label>}
      <section className="card stack" aria-label={`Evolución de ${ex?.name ?? ''}`}>
        <div className="row between">
          <h3 className="plain-h">{lt === 'time' ? 'Mejor tiempo' : lt === 'assisted' ? 'Ayuda' : lt === 'bodyweight' || lt === 'band' ? 'Más repeticiones' : 'Peso más alto'}</h3>
<select className="mini-select" aria-label="Periodo de la gráfica" value={range} onChange={(e) => setRange(e.target.value as RangeId)}>{RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
        </div>
        {nums.length > 0 && (
          <div className="row between">
            <span className="big-stat"><strong className="num">{formatNumber(lastV)}</strong> {UNIT(lt)}</span>
            {diff !== 0 && !cmp && <span className={`trend-chip num${good ? '' : ' flat'}`}>{good && <TrendingUp size={17} aria-hidden />}{diff > 0 ? '+' : '−'}{formatNumber(Math.abs(diff))} {UNIT(lt)}</span>}
          </div>
        )}
        {cmp && (
          <div className="ba" data-testid="before-after">
            <div><span className="tiny muted">Antes · {formatDateShort(cmp.beforeDate)}</span><strong className="num">{cmp.before}</strong></div>
            <div><span className="tiny muted">Ahora · {formatDateShort(cmp.nowDate)}</span><strong className="num">{cmp.now}</strong></div>
            <div className={cmp.better ? 'gain' : ''}><span className="tiny muted">Diferencia</span><strong className="num">{cmp.better && <TrendingUp size={16} aria-hidden />} {cmp.diff ?? 'cambian peso y repeticiones'}</strong></div>
          </div>
        )}
        {nums.length >= 2 ? (
          <LineChart
            points={trend.map((t) => ({ x: t.date, y: val(t) }))}
            second={allowE1rm && trend.some((t) => t.e1rm) ? trend.map((t) => ({ x: t.date, y: t.e1rm })) : undefined}
            yLabel={UNIT(lt)} label={`Evolución de ${ex?.name ?? ''}`}
            read={(x) => { const t = trend.find((y) => y.date === x); return t && lt !== 'time' && lt !== 'bodyweight' && lt !== 'band' && t.topReps ? `× ${t.topReps}` : '' }}
          />
        ) : <p className="small muted">{every.length >= 2 ? 'En este periodo hay menos de dos días. Prueba con uno más largo.' : 'Con dos días de este ejercicio verás aquí la gráfica.'}</p>}
      </section>
      <EvolutionCard exerciseId={sel} sessions={sessions} />
      {items.length > 0 && (
        <section aria-label="Últimas sesiones">
          <Sec title="Últimas sesiones" to={href(`ejercicios/${sel}?vista=historial`)} link="Ver todas" />
          <div className="card flat list" style={{ padding: '0 14px' }}>
            {items.slice(0, 5).map((h) => (
              <a key={`${h.session.id}${h.ex.uid}`} className="list-item" href={href(`progreso/sesion/${h.session.id}?ej=${sel}`)}>
                <span className="grow muted">{formatDateShort(h.date)}</span>
                <strong className="num">{bestSet(conventionalWork(h.ex.sets).filter((x) => x.completed), lt)}</strong>
                <ChevronRight size={18} className="faint" aria-hidden />
              </a>
            ))}
          </div>
        </section>
      )}
      <RepTable exerciseId={sel} sessions={sessions} context={context} />
    </>
  )
}

const WAY_CLASS: Record<EvolutionKind, string> = { load: 'ok', reps: 'ok', effort: 'ok', technique: 'ok', steady: '', down: 'warn', context: '', nodata: '' }

/**
 * Cómo va este ejercicio (1.20): qué ha mejorado —peso, repeticiones, esfuerzo o técnica— o por qué no se puede decir. Con las mismas
 * comparaciones que el entrenamiento. Invita a mirar; no cambia pesos, series ni ejercicios.
 */
export function EvolutionCard({ exerciseId, sessions }: { exerciseId: string; sessions: Session[] }) {
  const today = toLocalDate()
  const e = useMemo(() => evolutionOf(exerciseId, sessions, today), [exerciseId, sessions, today])
  if (!e || (e.kind === 'nodata' && e.days < 1)) return null
  const three = e.kind === 'steady' && e.options.length > 0
  const extra = e.options.length > 0
  const body = <span className="grow stack-sm" style={{ gap: 3 }}><span className="row wrap" style={{ gap: 8 }}><strong>{e.title}</strong><span className={`badge ${WAY_CLASS[e.kind]}`}>{EVOLUTION_LABEL[e.kind]}</span></span><span className="small muted">{e.text}</span></span>
  if (!extra) return <div className="note-card" role="group" aria-label="Cómo va este ejercicio">{body}{e.unsure && <span className="tiny muted">{e.unsure}</span>}</div>
  return (
    <details className="note-card more" aria-label="Cómo va este ejercicio" data-testid={three ? 'stall' : 'evolution'}>
      <summary>{body}</summary>
      <div className="stack-sm">
        <span className="small">Lo que puedes hacer. Elige una cosa, no todas:</span>
        <ul className="plain-list">{e.options.map((o) => <li key={o.id + o.text}><span><strong className="small">{o.text}</strong><br /><span className="small muted">{o.why}</span></span></li>)}</ul>
        {e.unsure && <p className="tiny muted">{e.unsure}</p>}
        <p className="tiny muted">Añadir series no es lo primero que hay que probar, y la app no lo hace sola.</p>
        <div className="row wrap"><a className="btn soft small" href={href(`ejercicios/${exerciseId}`)}>Repasar cómo se hace</a><a className="btn soft small" href={href(`ejercicios/${exerciseId}?vista=historial`)}>Ver esos días</a></div>
      </div>
    </details>
  )
}
