import { countText } from '../../domain/util'
import { Check, CornerUpLeft, MapPin, Undo2, Zap } from 'lucide-react'
import type { OwnPace } from '../../domain/timeLeft'
import { doNow } from '../../domain/sessions'
import type { Session, SessionExercise } from '../../domain/types'
import { Sheet } from '../components/overlay'
import { Thumb } from '../components/RoutineParts'
import { TimeLeftLine } from './Clock'
import type { Upd } from './shared'

const work = (e: SessionExercise) => e.sets.filter((x) => x.kind === 'work')
export const exerciseDone = (e: SessionExercise): boolean => work(e).length > 0 && work(e).every((x) => x.completed)

/** La sesión de un vistazo: saltar a un ejercicio no cambia el orden; recuperar uno aplazado, sí, y se puede deshacer. */
export function SessionSheet({ open, onClose, s, currentUid, view, onView, onJump, update, pace, onRush, onRestore, gymName, onGym }: {
  open: boolean; onClose: () => void; s: Session; currentUid?: string; view: 'list' | 'focus'; onView: (v: 'list' | 'focus') => void; onJump: (uid: string) => void; update: Upd
  pace: OwnPace | null; onRush: () => void; onRestore: () => void; gymName: string | null; onGym: () => void
}) {
  const pending = s.exercises.some((e) => !exerciseDone(e))
  return (
    <Sheet open={open} onClose={onClose} title={s.title}>
      <div className="stack">
        {!s.backdated && <TimeLeftLine s={s} pace={pace} long />}
        <div className="list" role="list" aria-label="Ejercicios de hoy">
          {s.exercises.map((e, i) => {
            const n = work(e).filter((x) => x.completed).length
            const done = exerciseDone(e)
            const state = done ? 'hecho' : e.movedLater ? 'aplazado' : e.uid === currentUid ? 'ahora' : n ? 'empezado' : 'pendiente'
            return (
              <div key={e.uid} className="row jump" role="listitem">
                <button className="list-item grow" onClick={() => onJump(e.uid)}>
                  <Thumb exerciseId={e.exerciseId} />
                  <span className="grow stack-sm" style={{ gap: 2 }}>
                    <strong>{i + 1}. {e.nameSnapshot}</strong>
                    <span className="small muted">{n} de {countText(work(e).length, 'serie', 'series')} · {state}</span>
                  </span>
                  {done ? <Check className="ok-ic" aria-hidden /> : e.uid === currentUid ? <span className="now-dot" aria-hidden /> : null}
                </button>
                {e.movedLater && !done && <button className="btn soft small" onClick={() => { update((x) => ({ ...x, exercises: doNow(x.exercises, e.uid) }), `${e.nameSnapshot}, ahora`); onClose() }}><CornerUpLeft size={16} aria-hidden /> Hacer ahora</button>}
              </div>
            )
          })}
        </div>
        {s.exercises.length > 1 && (
          <div className="seg" role="group" aria-label="Vista del entrenamiento">
            <button aria-pressed={view === 'list'} onClick={() => onView('list')}>Ver todos</button>
            <button aria-pressed={view === 'focus'} onClick={() => onView('focus')}>Ver uno a uno</button>
          </div>
        )}
        <div className="row wrap">
          {!s.backdated && pending && s.exercises.length > 0 && <button className="btn soft grow" onClick={onRush}><Zap size={18} aria-hidden /> Tengo prisa</button>}
          {gymName && <button className="btn soft grow" onClick={onGym}><MapPin size={18} aria-hidden /> {gymName}</button>}
        </div>
        {s.trimmed && <button className="btn soft" onClick={onRestore}><Undo2 size={18} aria-hidden /> Recuperar lo que quitaste hoy</button>}
      </div>
    </Sheet>
  )
}
