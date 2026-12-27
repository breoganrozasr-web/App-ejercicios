import { Flag, Hourglass, Pause, Play, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { sessionWorkSummary } from '../../domain/sessions'
import { lastSet, type StaleReview } from '../../domain/stale'
import type { Session } from '../../domain/types'
import { formatDateShort, formatTime, minutesText, toLocalDate } from '../../domain/util'
import { DecimalInput } from '../components/inputs'
import { Sheet } from '../components/overlay'

/** «18:02» si es de hoy; «ayer 18:02» o «el 24 dic, 18:02» si no. */
export function whenText(ms: number, now = Date.now()): string {
  const d = toLocalDate(new Date(ms))
  if (d === toLocalDate(new Date(now))) return `a las ${formatTime(ms)}`
  if (d === toLocalDate(new Date(now - 86400000))) return `ayer a las ${formatTime(ms)}`
  return `el ${formatDateShort(d)} a las ${formatTime(ms)}`
}

export interface FinishFix { minutes: number; how: 'last_set' | 'typed' }

/** ¿Sigues entrenando? (1.16) Enseña lo que consta y deja decidir. Cerrar la hoja no cambia nada. */
export function ReviewSheet({ open, r, s, onClose, onKeep, onFinish, onDiscard }: { open: boolean; r: StaleReview | null; s: Session; onClose: () => void; onKeep: () => void; onFinish: (fix: FinishFix, later: boolean) => void; onDiscard: () => void }) {
  return <Sheet open={open && !!r} onClose={onClose} title="¿Sigues entrenando?">{r && <Body r={r} s={s} onKeep={onKeep} onFinish={onFinish} onDiscard={onDiscard} />}</Sheet>
}

function Body({ r, s, onKeep, onFinish, onDiscard }: { r: StaleReview; s: Session; onKeep: () => void; onFinish: (fix: FinishFix, later: boolean) => void; onDiscard: () => void }) {
  const [typing, setTyping] = useState(false)
  const [min, setMin] = useState<number | null>(r.proposedMin)
  const last = lastSet(s)
  const { planned, done } = sessionWorkSummary(s)
  const gap = r.why !== 'long'
  return (
    <div className="stack">
      <dl className="facts">
        <div><dt>Empezaste</dt><dd>{whenText(r.startedAt)}</dd></div>
        <div><dt>Última serie</dt><dd>{last ? <>{whenText(last.at)}<span className="small muted">{last.name}, {last.label}</span></> : 'ninguna'}</dd></div>
        {(!last || Math.abs(r.lastActivity - last.at) > 120000) && <div><dt>Última actividad</dt><dd>{whenText(r.lastActivity)}</dd></div>}
        <div><dt>Lleva abierta</dt><dd className="num">{minutesText(r.totalMin)}{r.pausedMin > 0 && <span className="small muted">{minutesText(r.pausedMin)} en pausa</span>}</dd></div>
        {r.proposedMin !== null && <div className="key"><dt>Hasta la última serie</dt><dd className="num">{minutesText(r.proposedMin)}</dd></div>}
      </dl>
      {!last && <p className="small muted">No hay ninguna serie registrada en esta sesión.</p>}
      <button className="btn primary big block" onClick={onKeep}><Play size={19} aria-hidden /> Continuar entrenamiento</button>
      {gap && <p className="tiny muted center-text">Lo que ha pasado sin tocar la sesión contará como pausa.</p>}
      {last && r.proposedMin !== null && (
        <>
          <button className="btn soft block" onClick={() => onFinish({ minutes: r.proposedMin as number, how: 'last_set' }, false)}><Flag size={18} aria-hidden /> Terminar en la última serie · {minutesText(r.proposedMin)}</button>
          {typing ? (
            <div className="card tight stack-sm">
              <label className="row between"><span>¿Cuánto duró?</span><span className="row" style={{ gap: 6 }}><DecimalInput className="input short num" integer label="Duración en minutos" value={min} onChange={setMin} max={600} /> min</span></label>
              <button className="btn primary block" disabled={!min} onClick={() => min && onFinish({ minutes: min, how: 'typed' }, false)}>Terminar con {min ? minutesText(min) : '…'}</button>
            </div>
          ) : <button className="btn soft block" onClick={() => setTyping(true)}><Hourglass size={18} aria-hidden /> Corregir la duración…</button>}
          {done < planned && <button className="btn soft block" onClick={() => onFinish({ minutes: r.proposedMin as number, how: 'last_set' }, true)}><Pause size={18} aria-hidden /> Guardar a medias y seguirla otro día</button>}
        </>
      )}
      <button className="btn ghost danger block" onClick={onDiscard}><Trash2 size={18} aria-hidden /> Descartar entrenamiento</button>
    </div>
  )
}
