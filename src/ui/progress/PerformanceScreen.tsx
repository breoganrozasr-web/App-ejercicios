import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Dumbbell, Equal, HeartPulse, PersonStanding, Ruler, Scale, Zap } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { checkScope } from '../../domain/engine/scope'
import { CAPACITY, performance, type Capacity } from '../../domain/performance'
import type { BodyWeightEntry, MeasurementEntry } from '../../domain/types'
import { formatDateShort, toLocalDate } from '../../domain/util'
import { back, href } from '../router'
import { useAllSessions } from '../sessionsStore'

const ICON: Record<Capacity, ReactNode> = { strength: <Dumbbell />, muscle: <Ruler />, endurance: <HeartPulse />, relative: <Scale />, power: <Zap />, mobility: <PersonStanding /> }
const TREND = { up: ['Sube', <ArrowUpRight key="u" size={15} aria-hidden />], down: ['Baja', <ArrowDownRight key="d" size={15} aria-hidden />], same: ['Igual', <Equal key="s" size={15} aria-hidden />] } as const

/** «Rendimiento»: seis capacidades con lo que hay apuntado. Sin nota global. */
export function PerformanceScreen() {
  const { profile } = useApp()
  const sessions = useAllSessions()
  const weights = useLiveQuery(() => db().bodyweight.toArray(), [], undefined as BodyWeightEntry[] | undefined)
  const measures = useLiveQuery(() => db().measurements.toArray(), [], undefined as MeasurementEntry[] | undefined)
  const today = toLocalDate()
  const adult = !profile || checkScope(profile).kind === 'adult'
  const cards = useMemo(() => (sessions && weights && measures ? performance(sessions, weights, measures, today, adult) : null), [sessions, weights, measures, today, adult])
  if (!cards) return null
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('progreso')} aria-label="Volver"><ArrowLeft /></button>
        <h1 className="title grow">Rendimiento</h1>
      </header>
      <main className="page">
        <p className="small muted">Las últimas 8 semanas y, al lado, las 8 anteriores. Solo con lo que has apuntado. Las seis van por separado: no hay una nota que las junte.</p>
        {cards.map((c) => (
          <section key={c.id} className="card stack-sm perf" aria-label={CAPACITY[c.id].name}>
            <h2><span aria-hidden>{ICON[c.id]}</span> {CAPACITY[c.id].name}</h2>
            {c.lines.length ? (
              <>
                <ul>
                  {c.lines.map((l, i) => {
                    const body = (
                      <>
                        <span className="small muted">{l.label}{l.date ? ` · ${formatDateShort(l.date)}` : ''}</span>
                        <strong className="num">{l.value}</strong>
                        {(l.before || l.trend) && <span className="small muted">{l.trend ? <span className={`tr t-${l.trend}`}>{TREND[l.trend][1]} {TREND[l.trend][0]}</span> : null}{l.before ? <> antes, {l.before}</> : null}</span>}
                      </>
                    )
                    return <li key={i}>{l.exerciseId ? <a className="plain-link" href={href(`ejercicios/${l.exerciseId}?vista=historial`)}>{body}</a> : body}</li>
                  })}
                </ul>
                <details className="more"><summary>Cómo se calcula</summary><p className="small">{CAPACITY[c.id].how}</p></details>
              </>
            ) : <p className="small"><strong>Sin registros.</strong> <span className="muted">{c.empty}</span></p>}
          </section>
        ))}
      </main>
    </>
  )
}
