import { ArrowRight, Check, Flag, Timer, Trophy, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Session } from '../../domain/types'
import { formatDuration } from '../../domain/util'
import { Sheet } from '../components/overlay'
import { useNow } from '../hooks'
import { restDoneAlert } from '../sound'
import type { Upd } from './shared'

/** Lo último que se registró, con su «Deshacer». Una sola línea, siempre en el mismo sitio. */
export interface LastDone { text: string; record?: string; saved: boolean; failed: boolean; undo: () => void; retry: () => void }
/** Lo que toca al acabar un ejercicio o la sesión entera. */
export type NextStep = { kind: 'go'; name: string; run: () => void } | { kind: 'finish'; run: () => void } | null

const stretch = (update: Upd, n: number) => update((x) => (x.rest ? { ...x, rest: { ...x.rest, durationSec: Math.max(0, x.rest.durationSec + n) } } : x))

export function RestZone({ s, update, last, next, after }: { s: Session; update: Upd; last: LastDone | null; next: NextStep; /** «serie 3 de 3» */ after: string | null }) {
  const rest = s.rest
  const now = useNow(1000, !!rest)
  const [more, setMore] = useState(false)
  const alerted = useRef<number | null>(null)
  const left = rest ? Math.round((rest.startedAt + rest.durationSec * 1000 - now) / 1000) : null
  useEffect(() => {
    if (!rest || left === null || left > 0 || alerted.current === rest.startedAt) return
    // Al volver mucho después no pita un descanso que acabó hace rato.
    if (left > -5 && document.visibilityState === 'visible' && rest.kind !== 'transition') restDoneAlert()
    alerted.current = rest.startedAt
  }, [left, rest])
  // Lo que ocupa abajo, para que nada quede tapado y los avisos salgan encima.
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = document.documentElement.style
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') { root.removeProperty('--wk-low'); return }
    const set = () => root.setProperty('--wk-low', `${Math.round(el.getBoundingClientRect().height)}px`)
    const o = new ResizeObserver(set)
    o.observe(el)
    set()
    // Sin quitar la medida entre un segundo y el siguiente: la página se acortaba un instante y, abajo del todo, subía sola.
    return () => o.disconnect()
  })
  useEffect(() => () => { document.documentElement.style.removeProperty('--wk-low') }, [])
  const showRest = rest && left !== null && left > -600
  if (!showRest && !last && !next) return null

  const kind = rest?.kind ?? 'rest'
  const over = (left ?? 0) <= 0
  const title = kind === 'transition' ? (over ? 'Cuando estés listo' : 'Transición') : kind === 'short' ? (over ? 'Listo: siguiente miniserie' : 'Pausa breve') : kind === 'round' ? (over ? 'Listo: siguiente ronda' : 'Descanso de la ronda') : over ? (after ? 'Listo: siguiente serie' : 'Descanso terminado') : 'Descanso'
  const name = kind === 'transition' ? 'Transición de superserie' : kind === 'short' ? 'Pausa breve' : kind === 'round' ? 'Descanso de la ronda' : 'Descanso'
  const time = left === null ? '' : over ? `+${formatDuration(-left)}` : formatDuration(left)
  const [minus, plus] = kind === 'short' ? [-10, 10] : [-15, 30]
  return (
    <div className="wk-zone" ref={box}>
      {last && (
        <div className={`wk-status${last.record ? ' rec' : ''}`} role="status" aria-live="polite">
          {last.record ? <Trophy size={18} aria-hidden /> : <Check size={17} aria-hidden />}
          <span className="grow">{last.failed ? 'No guardada · lo escrito sigue aquí' : last.record ?? `${last.text}${showRest && !next && after && kind !== 'transition' ? ` · después, ${after}` : ''}`}</span>
          {last.failed && <button className="btn small" onClick={last.retry}>Reintentar</button>}
          <button className="btn small" onClick={last.undo}><Undo2 size={16} aria-hidden /> Deshacer</button>
        </div>
      )}
      {next && (
        <div className="wk-next">
          <button className="btn block" onClick={next.run}>
            {next.kind === 'go' ? <><span className="cut">Ir a {next.name}</span> <ArrowRight size={18} aria-hidden /></> : <><Flag size={18} aria-hidden /> Revisar y terminar</>}
          </button>
        </div>
      )}
      {showRest && rest && (
        <div className={`restbar ${over ? 'over' : ''} ${kind}`} role="timer" aria-label={name}>
          <progress max={Math.max(1, rest.durationSec)} value={Math.max(0, rest.durationSec - Math.max(0, left ?? 0))} aria-hidden />
          <div className="inner">
            <button className="rest-main" onClick={() => setMore(true)} aria-label={`${title}. Más opciones de descanso`}>
              <Timer className="ic" aria-hidden />
              <span>
                <span className="tiny">{title}</span>
                <span className="time" aria-live={over && kind !== 'transition' ? 'assertive' : 'off'}>{time}</span>
              </span>
            </button>
            <button className="btn" onClick={() => stretch(update, minus)} disabled={over} aria-label={`Quitar ${-minus} segundos`}>−{-minus}</button>
            <button className="btn" onClick={() => stretch(update, plus)} aria-label={`Añadir ${plus} segundos`}>+{plus}</button>
            <button className="btn skip" onClick={() => update((x) => ({ ...x, rest: null }))} aria-label={kind === 'transition' ? 'Cerrar transición' : 'Saltar descanso'}>{over ? 'Seguir' : 'Saltar'}</button>
          </div>
          {(kind === 'transition' || (after && !next && !last)) && <div className="rest-after tiny">{kind === 'transition' ? `${rest.label ?? 'Pasa al otro ejercicio'}. Descansas después de hacer los dos.` : `Después, ${after}`}</div>}
        </div>
      )}
      <Sheet open={more && !!showRest} onClose={() => setMore(false)} title="Descanso">
        <div className="stack center">
          <span className="big-time num">{time}</span>
          <div className="adjust-grid">
            {[-30, -15, 15, 30, 60, 120].map((n) => <button key={n} className="btn soft" disabled={n < 0 && over} onClick={() => stretch(update, n)} aria-label={`${n < 0 ? 'Quitar' : 'Añadir'} ${Math.abs(n)} segundos`}>{n < 0 ? '−' : '+'}{Math.abs(n)} s</button>)}
          </div>
          <button className="btn primary block" onClick={() => { update((x) => ({ ...x, rest: null })); setMore(false) }}>Saltar el descanso</button>
          <p className="small muted">Cuenta por la hora: sigue igual si bloqueas el móvil o cambias de pantalla. Con el iPhone bloqueado no puede sonar.</p>
        </div>
      </Sheet>
    </div>
  )
}
