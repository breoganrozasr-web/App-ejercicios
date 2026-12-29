import { Play } from 'lucide-react'
import type { Session } from '../../domain/types'
import { extraDone, type WeekExtra } from '../../domain/weekPlan'

/** Lo añadido a mano para hoy desde «Organizar la semana». */
export function TodayExtras({ list, sessions, busy, onStart }: { list: WeekExtra[]; sessions: Session[]; busy: boolean; onStart: (x: WeekExtra) => void }) {
  const left = list.filter((x) => !extraDone(x, sessions))
  return <>{left.map((x) => <div key={x.id} className="card tight row" role="group" aria-label={`También hoy: ${x.title}`}><span className="grow"><span className="small muted">También hoy</span><br /><strong>{x.title}</strong></span><button className="btn soft small" disabled={busy} onClick={() => onStart(x)}><Play size={16} aria-hidden /> Empezar</button></div>)}</>
}
