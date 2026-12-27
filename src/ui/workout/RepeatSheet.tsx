import { useHere } from '../here'
import { ChevronRight, Repeat } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../../App'
import { repeatSession } from '../../data/repo'
import { hasPlannedExtra, repeatPreview, type RepeatWhat } from '../../domain/repeat'
import { setsText } from '../../domain/records'
import type { Session } from '../../domain/types'
import { formatDateShort, formatNumber, timeLabel } from '../../domain/util'
import { Segmented } from '../components/inputs'
import { Sheet, useToast } from '../components/overlay'
import { Thumb } from '../components/RoutineParts'
import { go } from '../router'

const ISSUE = { missing: 'hoy no está en tu material', excluded: 'lo tienes excluido', unknown: 'ya no está en la app' } as const

/** Repetir una sesión guardada: elegirla, ver qué se copia y empezar un borrador nuevo. `id` vacío = elegir. */
export function RepeatSheet({ id, sessions, onClose, onPick }: { id: string | null; sessions: Session[]; onClose: () => void; onPick: (id: string) => void }) {
  const list = sessions.filter((s) => !s.isDemo && s.exercises.length).sort((a, b) => b.startedAt - a.startedAt)
  const s = id ? list.find((x) => x.id === id) : undefined
  return (
    <Sheet open={id !== null} onClose={onClose} title={s ? 'Repetir esta sesión' : 'Repetir una sesión'}>
      {s ? <Preview key={s.id} s={s} onClose={onClose} /> : (
        <div className="list">
          {list.slice(0, 30).map((x) => <button key={x.id} className="list-item" onClick={() => onPick(x.id)}><span className="grow stack-sm" style={{ gap: 2 }}><strong>{x.title}</strong><span className="small muted">{formatDateShort(x.date)} · {setsText(x)}</span></span><ChevronRight size={18} className="faint" aria-hidden /></button>)}
        </div>
      )}
    </Sheet>
  )
}

function Preview({ s, onClose }: { s: Session; onClose: () => void }) {
  const { activeSession } = useApp()
  const profile = useHere()
  const toast = useToast()
  const [what, setWhat] = useState<RepeatWhat>('done')
  const [skip, setSkip] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const both = hasPlannedExtra(s)
  const lines = repeatPreview(s, what, profile)
  const left = lines.filter((l) => !skip.includes(l.uid))
  if (activeSession) {
    return (
      <div className="stack">
        <p>Tienes un entrenamiento abierto: «{activeSession.title}». Termínalo antes de repetir otro.</p>
        <button className="btn primary block" onClick={() => { onClose(); go(`entreno/${activeSession.id}`) }}>Volver a él</button>
      </div>
    )
  }
  return (
    <div className="stack">
      <p className="small muted" style={{ marginTop: -8 }}>{s.title} · {formatDateShort(s.date)}</p>
      {both && <Segmented label="Qué repetir" value={what} onChange={setWhat} options={[{ value: 'done', label: 'Lo que hice' }, { value: 'planned', label: 'Lo que estaba previsto' }]} />}
      <div className="list">
        {lines.map((l) => {
          const off = skip.includes(l.uid)
          return (
            <label key={l.uid} className="list-item" style={{ opacity: off ? 0.6 : 1 }}>
              <Thumb exerciseId={l.exerciseId} />
              <span className="grow stack-sm" style={{ gap: 2 }}>
                <strong>{l.name}</strong>
                <span className="small muted">{l.sets} {l.sets === 1 ? 'serie' : 'series'}{l.ref.length ? ` · entonces, ${refText(l.ref)}` : ''}</span>
                {l.issue && <span className="small" style={{ color: 'var(--warn)' }}>Ojo: {ISSUE[l.issue]}</span>}
              </span>
              <input type="checkbox" className="check" checked={!off} aria-label={`Incluir ${l.name}`} onChange={() => setSkip((k) => (off ? k.filter((x) => x !== l.uid) : [...k, l.uid]))} />
            </label>
          )
        })}
      </div>
      <p className="small muted">Todas las series salen sin hacer. Los kilos te los propone la app según lo último que hiciste. La sesión de entonces no cambia.</p>
      <button className="btn primary big block" disabled={busy || !left.length} onClick={async () => { setBusy(true); try { const r = await repeatSession(s.id, what, skip); onClose(); go(`entreno/${r.id}`) } catch (e) { toast((e as Error).message) } finally { setBusy(false) } }}><Repeat size={18} aria-hidden /> Empezar con esto</button>
    </div>
  )
}
function refText(ref: Session['exercises'][number]['sets']): string {
  return ref.slice(0, 4).map((x) => (x.durationSec !== null ? timeLabel(x.durationSec) : x.weightKg !== null ? `${formatNumber(x.weightKg)}×${x.reps ?? '?'}` : x.block ? 'bloque' : `${x.reps ?? '?'}`)).join(' · ')
}
