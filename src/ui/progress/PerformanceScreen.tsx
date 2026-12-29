import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Dumbbell, Equal, HeartPulse, PersonStanding, Ruler, Scale, Zap } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { checkScope } from '../../domain/engine/scope'
import { CAPACITY, MOBILITY_TESTS, performance, type Capacity } from '../../domain/performance'
import type { BodyWeightEntry, MeasurementEntry, MobilityTest } from '../../domain/types'
import { formatDateShort, newId, toLocalDate } from '../../domain/util'
import { Choice, DecimalInput } from '../components/inputs'
import { Sheet, useToast } from '../components/overlay'
import { PinnedIndicators } from './Pinned'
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
  const [test, setTest] = useState(false)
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
        <PinnedIndicators sessions={sessions!} weights={weights!} measures={measures!} today={today} />
        <h2 className="section-title">Por capacidades</h2>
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
            {c.id === 'mobility' && <button className="btn soft small" style={{ justifySelf: 'start' }} onClick={() => setTest(true)}>Apuntar una prueba</button>}
          </section>
        ))}
      </main>
      <TestSheet open={test} onClose={() => setTest(false)} today={today} />
    </>
  )
}

/** Una prueba de movilidad: cuál, cómo se hace y los centímetros. Se deshace desde el aviso. */
function TestSheet({ open, onClose, today }: { open: boolean; onClose: () => void; today: string }) {
  const toast = useToast()
  const [id, setId] = useState<MobilityTest>('test_ankle')
  const [cm, setCm] = useState<number | null>(null)
  const t = MOBILITY_TESTS.find((x) => x.id === id)!
  const save = async () => {
    if (!cm) return
    const row = { id: newId('ms'), date: today, site: id, cm }
    await db().measurements.put(row)
    setCm(null)
    onClose()
    toast('Prueba apuntada', { label: 'Deshacer', run: () => void db().measurements.delete(row.id) })
  }
  return (
    <Sheet open={open} onClose={onClose} title="Prueba de movilidad">
      <div className="stack">
        <div className="stack-sm">{MOBILITY_TESTS.map((x) => <Choice key={x.id} selected={id === x.id} onClick={() => setId(x.id)} title={x.name} />)}</div>
        <p className="small">{t.how}</p>
        <DecimalInput className="input" label={`${t.name} en centímetros`} value={cm} onChange={setCm} placeholder="cm hoy" max={80} />
        <button className="btn primary big block" disabled={!cm} onClick={() => void save()}>Guardar</button>
        <p className="tiny muted center-text">Sin forzar y sin dolor. Sirve para compararte contigo, no para diagnosticar nada.</p>
      </div>
    </Sheet>
  )
}
