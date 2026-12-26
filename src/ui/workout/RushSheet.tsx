import { useMemo, useState } from 'react'
import { rushPlan } from '../../domain/rush'
import { exerciseDone } from './SessionSheet'
import type { Session } from '../../domain/types'
import { listText } from '../../domain/util'
import { Segmented } from '../components/inputs'
import { Sheet } from '../components/overlay'

/** «Tengo prisa»: elegir minutos u hora, ver qué se queda fuera y solo entonces aceptar. Cerrar no cambia nada. */
export function RushSheet({ s, factor, onClose, onAccept, title = 'Tengo prisa' }: { s: Session | null; factor: number; onClose: () => void; onAccept: (next: Session) => void; title?: string }) {
  return <Sheet open={!!s} onClose={onClose} title={title}>{s && <Body s={s} factor={factor} onClose={onClose} onAccept={onAccept} />}</Sheet>
}

function Body({ s, factor, onClose, onAccept }: { s: Session; factor: number; onClose: () => void; onAccept: (next: Session) => void }) {
  const [how, setHow] = useState<'min' | 'at'>('min')
  const [min, setMin] = useState(30)
  const [at, setAt] = useState(() => { const d = new Date(Date.now() + 40 * 60000); return `${String(d.getHours()).padStart(2, '0')}:${String(Math.floor(d.getMinutes() / 5) * 5).padStart(2, '0')}` })
  const open = s.exercises.filter((e) => !exerciseDone(e))
  const [keep, setKeep] = useState<string[]>([])
  const minutes = how === 'min' ? min : untilClock(at)
  const plan = useMemo(() => (minutes > 0 ? rushPlan(s, minutes, keep, factor) : null), [s, minutes, keep, factor])
  const r = (n: number) => Math.max(1, Math.round(n))
  return (
    <div className="stack">
      <Segmented label="Cómo decirlo" value={how} onChange={setHow} options={[{ value: 'min', label: 'Tengo unos minutos' }, { value: 'at', label: 'Salir a las…' }]} />
      {how === 'min' ? (
        <div className="row wrap" role="group" aria-label="Minutos disponibles">{[15, 20, 25, 30, 40, 50].map((n) => <button key={n} className="chip" aria-pressed={min === n} onClick={() => setMin(n)}>{n} min</button>)}</div>
      ) : (
        <label className="stack-sm" style={{ gap: 4 }}><span className="small">Hora a la que quieres terminar</span><input type="time" className="input" value={at} onChange={(e) => setAt(e.target.value)} />{minutes <= 0 && <span className="small" role="alert">Esa hora ya ha pasado.</span>}</label>
      )}
      <details className="more"><summary>No quitar…{keep.length ? ` (${keep.length})` : ''}</summary>
        <div className="row wrap" role="group" aria-label="Ejercicios que no se tocan">{open.map((e) => <button key={e.uid} className="chip" aria-pressed={keep.includes(e.uid)} onClick={() => setKeep((k) => (k.includes(e.uid) ? k.filter((x) => x !== e.uid) : [...k, e.uid]))}>{e.nameSnapshot}</button>)}</div>
      </details>
      {plan && (
        <div className="stack" aria-live="polite">
          <div className="before-after">
            <div><span className="tiny muted">Lo que falta</span><strong className="num">{r(plan.before)} min</strong></div>
            <span aria-hidden>→</span>
            <div><span className="tiny muted">Hoy</span><strong className="num">{r(plan.after)} min</strong></div>
          </div>
          {!plan.lines.length ? <p className="small">{plan.fits ? 'Te da tiempo a todo: no hace falta quitar nada.' : 'No se puede quitar nada más sin tocar lo hecho o lo que has protegido.'}</p> : (
            <>
              <span className="label">Hoy se queda fuera</span>
              <ul className="plain-list">
                {plan.lines.map((l) => <li key={l.uid}><strong>{l.name}</strong><span className="muted">{l.whole ? 'entero' : `${l.off} ${l.off === 1 ? 'serie' : 'series'} (haces ${l.left})`}</span></li>)}
              </ul>
              <p className="small muted">Los descansos y lo que ya has hecho no se tocan. Tu rutina sigue igual, y esto no cuenta como hecho.</p>
            </>
          )}
          {plan.lost.length > 0 && <div className="note warn"><span className="small">Hoy no harías nada directo de {listText(plan.lost.map((x) => x.toLowerCase()))}.</span></div>}
          {!plan.fits && <div className="note warn" role="alert"><span className="small"><strong>No cabe en {minutes} min.</strong> Lo más corto son unos {r(plan.after)}. Puedes seguir así, o hacer lo primero y guardarlo a medias.</span></div>}
          {plan.lines.length > 0 && <button className="btn primary big block" onClick={() => onAccept({ ...plan.session, trimmed: plan.session.trimmed ? { ...plan.session.trimmed, at: Date.now(), minutes } : null })}>Hacerlo así hoy</button>}
          <button className="btn ghost block" onClick={onClose}>{plan.lines.length ? 'Dejarlo como estaba' : 'Cerrar'}</button>
        </div>
      )}
    </div>
  )
}

function untilClock(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  if (!Number.isFinite(h)) return 0
  const d = new Date()
  d.setHours(h, m || 0, 0, 0)
  let min = Math.round((d.getTime() - Date.now()) / 60000)
  // Entrenar pasada la medianoche: las 0:30 dichas a las 23:50 son dentro de 40 minutos.
  if (min < -720) min += 1440
  return min
}
