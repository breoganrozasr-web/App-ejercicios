import { ChevronRight, X } from 'lucide-react'
import { useMemo } from 'react'
import { useApp } from '../../App'
import { updateProgramState } from '../../data/repo'
import { ACTION_LABEL, reviewCardio, reviewDue } from '../../domain/cardioReview'
import { toLocalDate, addDays, formatDateShort, weekdayMon0 } from '../../domain/util'
import { weekReview, weekToReview } from '../../domain/weekReview'
import { href } from '../router'
import { useProgram } from '../useProgram'

/** En Hoy, como mucho una de las dos: la semana pasada (de lunes a miércoles) o la revisión del cardio. Las dos se pueden quitar. */
export function TodayReviews() {
  const { profile } = useApp()
  const { ready, bundle, sessions, state } = useProgram()
  const today = toLocalDate()
  const cardio = useMemo(() => (ready && profile && bundle ? reviewCardio({ version: bundle.version, routineId: bundle.routine.id, sessions, profile, today }) : null), [ready, profile, bundle, sessions, today])
  const monday = ready ? weekToReview(sessions, today, state.weekReviewSeen, weekdayMon0(today)) : null
  const week = useMemo(() => (monday && profile ? weekReview({ sessions, monday, today, profile, version: bundle?.version, routineId: bundle?.routine.id, state, cardio }) : null), [monday, profile, sessions, today, bundle, state, cardio])
  if (!ready || !profile) return null
  if (week) {
    return (
      <details className="note-card more week-rev" aria-label="Tu semana pasada">
        <summary><span className="grow"><strong>Tu semana pasada</strong><br /><span className="small muted">{formatDateShort(week.monday)} – {formatDateShort(addDays(week.monday, 6))} · {week.facts[0].text}</span></span></summary>
        <div className="stack-sm">
          <strong className="small">Lo que hiciste</strong>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{week.facts.map((f) => <li key={f.text}>{f.text}</li>)}</ul>
          <strong className="small">Para esta semana</strong>
          {week.hints.map((h) => (h.to
            ? <a key={h.text} className="hint-row" href={href(h.to)}><span className="grow"><strong className="small">{h.text}</strong><br /><span className="small muted">{h.why}</span></span><ChevronRight size={18} className="faint" aria-hidden /></a>
            : <span key={h.text} className="hint-row"><span className="grow"><strong className="small">{h.text}</strong><br /><span className="small muted">{h.why}</span></span></span>))}
          {week.note && <span className="small muted">{week.note}</span>}
          <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => void updateProgramState((s) => ({ ...s, weekReviewSeen: week.monday }))}><X size={16} aria-hidden /> Quitar</button>
        </div>
      </details>
    )
  }
  if (!cardio || !bundle || !reviewDue(cardio, state, bundle.version.id, today)) return null
  const it = cardio.items.find((i) => i.way === 'down') ?? cardio.items.find((i) => i.after || i.action === 'reorganize')!
  return (
    <a className="card tight row plain-link" href={href('rutinas/revision')} aria-label="Revisar el cardio">
      <span className="grow"><strong>Puedes revisar tu cardio</strong><br /><span className="small muted">Propuesta: {ACTION_LABEL[it.action].toLowerCase()}. Decides tú</span></span><ChevronRight size={18} className="faint" aria-hidden />
    </a>
  )
}
