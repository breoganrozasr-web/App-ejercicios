import { ChevronDown, Clock3 } from 'lucide-react'
import { endClock, timeLeft, type OwnPace } from '../../domain/timeLeft'
import type { Session } from '../../domain/types'
import { formatClock } from '../../domain/util'
import { useNow } from '../hooks'

/** El reloj vive aparte: solo él se repinta cada segundo, no la tabla de series ni las sugerencias. */
export function Elapsed({ s }: { s: Session }) {
  const now = useNow(1000, !s.pausedAt)
  return <>{formatClock(((s.pausedAt ?? now) - s.startedAt - s.pausedTotalMs) / 1000)}</>
}

/** «Quedan 22–28 min · fin sobre las 19:40». En pausa se congela y no se promete hora. */
export function TimeLeftLine({ s, pace, long }: { s: Session; pace: OwnPace | null; long?: boolean }) {
  const now = useNow(10_000, !s.pausedAt)
  const t = timeLeft(s, now, pace)
  if (!t) return null
  return (
    <span className={long ? 'small' : 'tiny muted wk-left'} data-testid="time-left">
      <Clock3 size={13} aria-hidden /> Quedan {t.low}–{t.high} min{t.end ? ` · fin sobre las ${endClock(t.end)}` : ''}
      {long && <span className="muted"> · {t.basis === 'own' ? `a tu ritmo de las ${t.n} últimas veces` : 'cálculo aproximado'}</span>}
    </span>
  )
}

export function HeadTitle({ s, index, onOpen, note }: { s: Session; index: number; onOpen: () => void; note: string }) {
  const many = s.exercises.length > 1
  const label = `Ejercicio ${index + 1} de ${s.exercises.length}`
  return (
    <button className="wk-title" onClick={onOpen} aria-label={`${s.title}. ${many ? `${label}. ` : ''}Ver la sesión`}>
      <span className="name">{s.title.replace(/^Día [A-Z0-9]+ · /, '')}{note && <span className="tiny muted"> {note}</span>}</span>
      <span className="sub num"><strong><Elapsed s={s} /></strong><span className="cut">{s.pausedAt ? 'en pausa' : many ? `${index + 1} de ${s.exercises.length}` : ''}</span><ChevronDown size={15} aria-hidden /></span>
    </button>
  )
}
