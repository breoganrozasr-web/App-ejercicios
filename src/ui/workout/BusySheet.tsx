import { ArrowLeftRight, ChevronRight, CornerDownRight } from 'lucide-react'
import { getExercise } from '../../domain/catalog'
import type { Alternative } from '../../domain/engine/substitution'
import { shortDose } from '../../domain/engine/prescription'
import type { EquipmentId, SessionExercise } from '../../domain/types'
import { Sheet } from '../components/overlay'
import { Thumb } from '../components/RoutineParts'

/** El aparato que puede estar ocupado: solo se nombra si se conoce. */
const BUSY: Partial<Record<EquipmentId, string>> = { machine: 'Máquina', cable: 'Polea', smith: 'Multipower', rack: 'Rack', bench: 'Banco', barbell: 'Barra', pullup_bar: 'Barra de dominadas', dip_bars: 'Paralelas', dumbbell: 'Mancuernas', hyper_bench: 'Banco' }
const ORDER: EquipmentId[] = ['cable', 'smith', 'machine', 'rack', 'hyper_bench', 'bench', 'pullup_bar', 'dip_bars', 'barbell', 'dumbbell']
export function busyTitle(exerciseId: string): string {
  const eq = getExercise(exerciseId)?.equipment ?? []
  const id = ORDER.find((x) => eq.includes(x))
  const name = id ? BUSY[id] : undefined
  if (!name) return 'Equipo ocupado'
  return /s$/.test(name) ? `¿${name} ocupadas?` : name === 'Banco' || name === 'Rack' || name === 'Multipower' ? `¿${name} ocupado?` : `¿${name} ocupada?`
}

export function BusySheet({ e, next, alternatives, canLater, onClose, onLater, onReplace, onPick }: {
  e: SessionExercise | undefined; next: SessionExercise | undefined; alternatives: (Alternative & { favorite?: boolean })[]; canLater: boolean
  onClose: () => void; onLater: () => void; onReplace: () => void; onPick: (exerciseId: string) => void
}) {
  const left = e?.sets.filter((x) => x.kind === 'work' && !x.completed).length ?? 0
  return (
    <Sheet open={!!e} onClose={onClose} title={e ? busyTitle(e.exerciseId) : ''}>
      {e && (
        <div className="stack">
          <p className="small muted" style={{ marginTop: -8 }}>{e.nameSnapshot} · {left} {left === 1 ? 'serie pendiente' : 'series pendientes'}</p>
          <div className="list">
            {canLater && (
              <button className="list-item" onClick={onLater}>
                <span className="tile" aria-hidden><CornerDownRight /></span>
                <span className="grow"><strong>Hacer después</strong><br /><span className="small muted">Pasa al final de hoy</span></span>
                <ChevronRight size={18} className="faint" aria-hidden />
              </button>
            )}
            <button className="list-item" onClick={onReplace}>
              <span className="tile" aria-hidden><ArrowLeftRight /></span>
              <span className="grow"><strong>Sustituir</strong><br /><span className="small muted">Solo hoy o también en tu rutina</span></span>
              <ChevronRight size={18} className="faint" aria-hidden />
            </button>
          </div>
          {alternatives.length > 0 && (
            <div className="stack-sm">
              <span className="small muted">Lo más parecido con lo que tienes</span>
              <div className="list">
                {alternatives.map((a) => (
                  <button key={a.exercise.id} className="list-item" onClick={() => onPick(a.exercise.id)}>
                    <Thumb exerciseId={a.exercise.id} />
                    <span className="grow"><strong>{a.exercise.name}</strong><br /><span className="small muted">{a.favorite ? 'Favorito · ' : ''}{a.short}</span></span>
                    <ChevronRight size={18} className="faint" aria-hidden />
                  </button>
                ))}
              </div>
            </div>
          )}
          {canLater && next && (
            <div className="stack-sm">
              <span className="small muted">Si lo dejas para después</span>
              <div className="card tight row"><Thumb exerciseId={next.exerciseId} /><span className="grow"><strong>{next.nameSnapshot}</strong>{next.prescription && <><br /><span className="small muted">{shortDose(next.prescription, getExercise(next.exerciseId))}</span></>}</span></div>
            </div>
          )}
        </div>
      )}
    </Sheet>
  )
}
