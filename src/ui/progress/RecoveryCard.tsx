import { useMemo } from 'react'
import { recoveryView } from '../../domain/recovery'
import type { Session } from '../../domain/types'
import { countText } from '../../domain/util'

const WAY = { worse: 'Peor que lo tuyo', same: 'Como siempre', better: 'Mejor que lo tuyo' }
/** Cómo vienes llegando a entrenar, comparado contigo. Solo sale si contestas a «¿Cómo llegas hoy?». */
export function RecoveryCard({ sessions, today }: { sessions: Session[]; today: string }) {
  const v = useMemo(() => recoveryView(sessions, today), [sessions, today])
  if (!v) return null
  return (
    <details className="more card flat" aria-label="Cómo vienes llegando" open={!!v.advice}>
      <summary>Cómo vienes llegando</summary>
      <div className="stack-sm" style={{ paddingTop: 8 }}>
        {v.advice ? <p className="small"><strong>{v.advice.text}.</strong> {v.advice.why}</p> : <p className="small">{v.low ? `Con menos margen en ${v.low} de tus ${v.of} últimas respuestas.` : `Bien en tus ${v.of} últimas respuestas.`} Nada que cambiar.</p>}
        {v.lines.length > 0 && <ul className="plain-list small">{v.lines.map((l) => <li key={l.label}><span>{l.label}<br /><span className="muted">{WAY[l.way]}</span></span><span className="num">{l.now}<br /><span className="muted">antes, {l.usual}</span></span></li>)}</ul>}
        <p className="tiny muted">Sale de {countText(v.answers, 'respuesta tuya', 'respuestas tuyas')}, comparadas contigo. No mide la recuperación del músculo ni es un diagnóstico.</p>
      </div>
    </details>
  )
}
