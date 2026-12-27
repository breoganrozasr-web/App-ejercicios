import { Check } from 'lucide-react'
import { useState } from 'react'
import { saveMaterial } from '../../data/places'
import { profileAt, type MoveLine } from '../../domain/places'
import type { Gym, Profile } from '../../domain/types'
import { MaterialPicker } from '../components/MaterialPicker'
import { Sheet, useToast } from '../components/overlay'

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

/** Elegir el material sin salir del entrenamiento. No toca la sesión: solo lo que se sabe de este sitio. */
export function MaterialSheet({ open, onClose, gym, profile }: { open: boolean; onClose: () => void; gym: Gym; profile?: Profile }) {
  return <Sheet open={open && !!profile} onClose={onClose} title={`Material de ${gym.name}`}>{profile && <MaterialBody gym={gym} profile={profile} onClose={onClose} />}</Sheet>
}
function MaterialBody({ gym, profile, onClose }: { gym: Gym; profile: Profile; onClose: () => void }) {
  const here = profileAt(profile, gym)
  const [eq, setEq] = useState(here.equipment)
  const [none, setNone] = useState(!!here.noEquipment)
  const toast = useToast()
  const save = async () => { try { await saveMaterial(gym, profile, eq, none); toast('Material guardado'); onClose() } catch { toast('No se pudo guardar. Prueba otra vez.') } }
  return (
    <div className="stack">
      <MaterialPicker value={eq} none={none} before={here.equipment} onChange={(e, n) => { setEq(e); setNone(n) }} />
      <div className="sticky-low"><button className="btn primary big block" disabled={!eq.length && !none} onClick={() => void save()}>Guardar</button></div>
    </div>
  )
}
