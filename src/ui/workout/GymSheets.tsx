import { Check } from 'lucide-react'
import { useState } from 'react'
import type { MoveLine } from '../../domain/places'
import type { Gym } from '../../domain/types'
import { Sheet } from '../components/overlay'

/** Cambiar de lugar con la sesión abierta: primero, qué pasaría; lo ya hecho se queda donde se hizo. */
export function GymMoveSheet({ open, onClose, gyms, currentId, preview, onMove }: { open: boolean; onClose: () => void; gyms: Gym[]; currentId: string; preview: (g: Gym) => MoveLine[]; onMove: (g: Gym) => void }) {
  const [to, setTo] = useState<Gym | null>(null)
  const lines = to ? preview(to) : []
  const missing = lines.filter((l) => l.what === 'missing')
  const other = lines.filter((l) => l.what === 'other_machine')
  const close = () => { setTo(null); onClose() }
  return (
    <Sheet open={open} onClose={close} title="Dónde entrenas">
      <div className="stack">
        <div className="list">
          {gyms.map((g) => <button key={g.id} className="list-item" aria-pressed={g.id === (to?.id ?? currentId)} onClick={() => (g.id === currentId ? close() : setTo(g))}><span className="grow"><strong>{g.name}</strong></span>{g.id === (to?.id ?? currentId) && <Check className="accent-ic" aria-hidden />}</button>)}
        </div>
        {to && (
          <>
            <p className="small">Lo que ya has hecho se queda como está. Desde ahora, en {to.name}:</p>
            <ul className="plain-list">
              {missing.map((l, i) => <li key={`m${i}`}><strong>{l.name}</strong><span className="muted">allí no tienes el material: podrás cambiarlo</span></li>)}
              {other.map((l, i) => <li key={`o${i}`}><strong>{l.name}</strong><span className="muted">otra máquina: eliges tú los kilos</span></li>)}
              {!missing.length && !other.length && <li><span>Todo sigue igual.</span></li>}
            </ul>
            <button className="btn primary block" onClick={() => { const g = to; setTo(null); onMove(g) }}>Seguir en {to.name}</button>
            <button className="btn ghost block" onClick={close}>Cancelar</button>
          </>
        )}
      </div>
    </Sheet>
  )
}
