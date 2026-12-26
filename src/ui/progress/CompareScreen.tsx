import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Columns2, TrendingDown, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useApp } from '../../App'
import { db } from '../../data/db'
import { compareRoutines, sideSessions, type Evolution, type RoutineSide, type SideFacts } from '../../domain/compareRoutines'
import type { Routine, RoutineVersion, Session } from '../../domain/types'
import { formatDateShort, formatNumber } from '../../domain/util'
import { back, href } from '../router'

/** Dos rutinas con lo apuntado en cada una (M11). Enseña datos y su denominador; no dice cuál es mejor. */
export function CompareScreen() {
  const { currentRoutineId } = useApp()
  const data = useLiveQuery(async () => ({ sessions: await db().sessions.toArray(), routines: await db().routines.toArray(), versions: await db().routineVersions.toArray() }), [], null)
  const [a, setA] = useState<RoutineSide | null>(null)
  const [b, setB] = useState<RoutineSide | null>(null)
  const used = useMemo(() => {
    if (!data) return []
    const last = new Map<string, number>()
    for (const s of data.sessions) if (s.routineId && !s.isDemo && (s.status === 'completed' || s.status === 'partial')) last.set(s.routineId, Math.max(last.get(s.routineId) ?? 0, s.startedAt))
    return data.routines.filter((r) => last.has(r.id) && !r.isDemo).sort((x, y) => (y.id === currentRoutineId ? 1 : 0) - (x.id === currentRoutineId ? 1 : 0) || (last.get(y.id) ?? 0) - (last.get(x.id) ?? 0))
  }, [data, currentRoutineId])
  if (!data) return null
  const versionsOf = (id: string) => data.versions.filter((v) => v.routineId === id && data.sessions.some((s) => s.routineVersionId === v.id)).sort((x, y) => y.version - x.version)
  // Con una sola rutina se comparan sus dos últimas versiones, si las hay.
  const split = used.length === 1 && versionsOf(used[0].id).length > 1
  const sa = a ?? (used[0] ? { routineId: used[0].id, versionId: split ? versionsOf(used[0].id)[0].id : null } : null)
  const sb = b ?? (split ? { routineId: used[0].id, versionId: versionsOf(used[0].id)[1].id } : used[1] ? { routineId: used[1].id, versionId: null } : null)
  const c = sa && sb ? compareRoutines(data.sessions, sa, sb, data.versions) : null
  const name = (s: RoutineSide | null) => { const r = used.find((x) => x.id === s?.routineId); const v = data.versions.find((x) => x.id === s?.versionId); return r ? `${r.name}${v ? ` · v${v.version}` : ''}` : '' }
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" onClick={() => back('progreso')} aria-label="Volver"><ArrowLeft /></button>
        <h1 className="title grow">Comparar rutinas</h1>
      </header>
      <main className="page">
        {!sa || !sb || !c ? (
          <div className="empty"><Columns2 aria-hidden /><p>Hace falta haber entrenado con dos rutinas, o con dos versiones de la misma.</p></div>
        ) : (
          <>
            <section className="card stack" aria-label="Qué se compara">
              <Side label="A" side={sa} set={setA} used={used} versionsOf={versionsOf} sessions={data.sessions} />
              <Side label="B" side={sb} set={setB} used={used} versionsOf={versionsOf} sessions={data.sessions} />
            </section>
            {c.few && <p className="note info small">Hay pocas sesiones en alguna de las dos: tómalo como una foto, no como una conclusión.</p>}
            <section className="card stack" aria-label="Datos de las dos">
              <table className="cmp-table">
                <thead><tr><th scope="col"><span className="sr-only">Dato</span></th><th scope="col">A<span className="sr-only"> {name(sa)}</span></th><th scope="col">B<span className="sr-only"> {name(sb)}</span></th></tr></thead>
                <tbody>
                  <Line t="Sesiones" a={c.a} b={c.b} f={(x) => `${x.sessions}${x.partial ? ` (${x.partial} a medias)` : ''}`} />
                  <Line t="Semanas" a={c.a} b={c.b} f={(x) => `${formatNumber(x.weeks)}`} sub={(x) => `${x.activeWeeks} con entreno`} />
                  <Line t="Por semana" a={c.a} b={c.b} f={(x) => formatNumber(x.perWeek)} sub={(x) => (x.plannedPerWeek ? `previstas ${x.plannedPerWeek}` : `${x.sessions} entre ${formatNumber(x.weeks)}`)} />
                  <Line t="Minutos" a={c.a} b={c.b} f={(x) => (x.minutes === null ? '—' : `${x.minutes}`)} sub={(x) => (x.minutesFrom ? `de media en ${x.minutesFrom}` : 'sin datos')} />
                  <Line t="Series por sesión" a={c.a} b={c.b} f={(x) => (x.setsPerSession === null ? '—' : formatNumber(x.setsPerSession))} />
                </tbody>
              </table>
            </section>
            <section className="stack-sm" aria-label="Ejercicios en las dos">
              <h2 className="section-title">En las dos</h2>
              {!c.common.length ? <p className="small muted">No comparten ningún ejercicio: no hay kilos que comparar.</p> : (
                <div className="list">
                  {c.common.map((x) => (
                    <a key={x.exerciseId} className="list-item stack-sm" style={{ alignItems: 'stretch', flexDirection: 'column', gap: 6 }} href={href(`ejercicios/${x.exerciseId}?vista=historial`)}>
                      <strong>{x.name}</strong>
                      <Evo l="A" e={x.a} />
                      <Evo l="B" e={x.b} />
                    </a>
                  ))}
                </div>
              )}
            </section>
            {(c.onlyA.length > 0 || c.onlyB.length > 0) && (
              <details className="more"><summary>Ejercicios que no coinciden</summary>
                {c.onlyA.length > 0 && <p className="small"><strong>Solo en A:</strong> {c.onlyA.join(', ')}.</p>}
                {c.onlyB.length > 0 && <p className="small"><strong>Solo en B:</strong> {c.onlyB.join(', ')}.</p>}
              </details>
            )}
            <p className="tiny muted">Son dos épocas distintas: el descanso, la comida o el punto de partida también cambian. Estos datos no dicen qué rutina te va mejor.</p>
          </>
        )}
      </main>
    </>
  )
}

function Side({ label, side, set, used, versionsOf, sessions }: { label: string; side: RoutineSide; set: (s: RoutineSide) => void; used: Routine[]; versionsOf: (id: string) => RoutineVersion[]; sessions: Session[] }) {
  const vs = versionsOf(side.routineId)
  const all = sideSessions(sessions, { routineId: side.routineId, versionId: side.versionId })
  const [lo, hi] = [all[0]?.date, all[all.length - 1]?.date]
  const dates = !!side.from || !!side.to
  return (
    <div className="stack-sm">
      <div className="row" style={{ gap: 10 }}>
        <span className="side-tag" aria-hidden>{label}</span>
        <select className="input grow" aria-label={`Rutina ${label}`} value={side.routineId} onChange={(e) => set({ routineId: e.target.value, versionId: null })}>{used.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
      </div>
      <details className="more" style={{ paddingLeft: 38 }}>
        <summary className="small">{vs.length > 1 ? `${side.versionId ? `Versión ${vs.find((v) => v.id === side.versionId)?.version ?? ''}` : 'Todas las versiones'} · ` : ''}{lo ? `${formatDateShort(side.from ?? lo)} – ${formatDateShort(side.to ?? hi)}` : 'Sin sesiones'}</summary>
        <div className="stack-sm">
          {vs.length > 1 && <select className="input" aria-label={`Versión de ${label}`} value={side.versionId ?? ''} onChange={(e) => set({ routineId: side.routineId, versionId: e.target.value || null })}><option value="">Todas las versiones</option>{vs.map((v) => <option key={v.id} value={v.id}>Versión {v.version}</option>)}</select>}
          <div className="row">
            <label className="field grow"><span className="small">Desde</span><input className="input" type="date" value={side.from ?? lo ?? ''} onChange={(e) => set({ ...side, from: e.target.value || undefined, to: side.to ?? hi })} /></label>
            <label className="field grow"><span className="small">Hasta</span><input className="input" type="date" value={side.to ?? hi ?? ''} onChange={(e) => set({ ...side, to: e.target.value || undefined, from: side.from ?? lo })} /></label>
          </div>
          {dates && <button className="btn ghost small" onClick={() => set({ routineId: side.routineId, versionId: side.versionId })}>Todo el periodo</button>}
        </div>
      </details>
    </div>
  )
}
function Line({ t, a, b, f, sub }: { t: string; a: SideFacts; b: SideFacts; f: (x: SideFacts) => string; sub?: (x: SideFacts) => string }) {
  return <tr><th scope="row">{t}</th>{[a, b].map((x, i) => <td key={i} className="num"><strong>{f(x)}</strong>{sub && <span className="tiny muted">{sub(x)}</span>}</td>)}</tr>
}
function Evo({ l, e }: { l: string; e: Evolution | null }) {
  return (
    <span className="row small" style={{ gap: 10 }}>
      <span className="side-tag small" aria-label={`En ${l}`}>{l}</span>
      {e ? <span className="grow num">{e.from} → <strong>{e.to}</strong><span className="muted"> · {e.days} días</span></span> : <span className="grow muted">Menos de dos días comparables</span>}
      {e?.way === 'up' && <TrendingUp size={17} className="ok-ic" aria-label="A más" />}
      {e?.way === 'down' && <TrendingDown size={17} className="faint" aria-label="A menos" />}
    </span>
  )
}
