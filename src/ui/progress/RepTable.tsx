import { countText } from '../../domain/util'
import { ChevronRight } from 'lucide-react'
import { getExercise } from '../../domain/catalog'
import { REP_ROWS, loadLabel, repRecords, type RepRecord } from '../../domain/repRecords'
import type { Session } from '../../domain/types'
import { formatDateShort } from '../../domain/util'
import { href } from '../router'

/** Tu mejor peso con cada número exacto de repeticiones (M08). Sin dato, un guion: no se calcula ninguno. */
export function RepTable({ exerciseId, sessions, context }: { exerciseId: string; sessions: Session[]; context: string | null }) {
  const ex = getExercise(exerciseId)
  const recs = ex ? repRecords(sessions, exerciseId, ex.loadType, context) : null
  if (!ex || !recs?.length) return null
  const by = new Map(recs.map((r) => [r.reps, r]))
  const others = recs.filter((r) => !REP_ROWS.includes(r.reps))
  const row = (n: number, r?: RepRecord) => (
    <li key={n}>
      <span>{n} {n === 1 ? 'repetición' : 'repeticiones'}</span>
      {r ? <a className="num" href={href(`progreso/sesion/${r.sessionId}?serie=${r.setId}`)} aria-label={`${countText(n, 'repetición', 'repeticiones')}: ${loadLabel(r.kg, ex.loadType)}, ${formatDateShort(r.date)}. Ver la serie`}><strong>{loadLabel(r.kg, ex.loadType)}</strong> <span className="small muted">{formatDateShort(r.date)}</span><ChevronRight size={16} className="faint" aria-hidden /></a> : <span className="faint" aria-label="Sin dato">—</span>}
    </li>
  )
  return (
    <section className="card stack-sm" aria-label="Récords por repeticiones">
      <h3>Récords por repeticiones</h3>
      <ul className="plain-list rep-list">{REP_ROWS.map((n) => row(n, by.get(n)))}</ul>
      {others.length > 0 && <details className="more"><summary>Otras repeticiones ({others.length})</summary><ul className="plain-list rep-list">{others.map((r) => row(r.reps, r))}</ul></details>}
      <p className="tiny muted">{ex.loadType === 'assisted' ? 'Con ayuda, menos kilos es mejor. ' : ''}Series de trabajo con justo esas repeticiones{context ? `, en «${context}»` : ''}. No entran calentamientos ni bloques.</p>
    </section>
  )
}
