import { Pause, Play, Square, Timer, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { effortDone, effortSec, pauseEffort, prepLeft, resumeEffort, startEffort, takeEffort } from '../../domain/effort'
import type { Session } from '../../domain/types'
import { formatDuration, timeLabel } from '../../domain/util'
import { useNow } from '../hooks'
import { restDoneAlert, unlockAudio } from '../sound'
import type { Upd } from './shared'

const PREP = 'forja-prep'
const prepPref = (): number => { try { const n = Number(localStorage.getItem(PREP) ?? 5); return [0, 5, 10].includes(n) ? n : 5 } catch { return 5 } }

/** Cronómetro del ejercicio: cuenta atrás o libre. Al parar deja los segundos en la casilla, sin marcar la serie. */
export function EffortPanel({ s, exUid, setId, setName, target, update }: { s: Session; exUid: string; setId: string; setName: string; target: number | null; update: Upd }) {
  const t = s.effort && s.effort.exUid === exUid ? s.effort : null
  const now = useNow(250, !!t?.runningSince)
  const beep = useRef(false)
  const done = !!t && effortDone(t, now)
  useEffect(() => {
    if (!t) { beep.current = false; return }
    if (!done || beep.current) return
    beep.current = true
    if (document.visibilityState === 'visible') restDoneAlert()
    update((x) => takeEffort(x, Date.now()))
  }, [done, t, update])
  const begin = (sec: number | null) => {
    unlockAudio()
    // Uno cada vez: si había otro en marcha, sus segundos se quedan en su casilla.
    update((x) => { const y = takeEffort(x, Date.now()); return { ...y, rest: null, effort: startEffort(exUid, setId, sec, prepPref(), Date.now()) } })
  }
  if (!t) {
    return (
      <div className="effort idle" role="group" aria-label={`Cronómetro, ${setName}`}>
        {target ? <button className="btn soft grow" onClick={() => begin(target)}><Timer size={18} aria-hidden /> Cuenta atrás · {timeLabel(target)}</button> : null}
        <button className="btn soft grow" onClick={() => begin(null)}><Play size={18} aria-hidden /> Cronómetro</button>
        <label className="tiny muted prep">Antes, <select aria-label="Segundos de preparación" defaultValue={prepPref()} onChange={(e) => { try { localStorage.setItem(PREP, e.target.value) } catch { /* nada */ } }}><option value={0}>0 s</option><option value={5}>5 s</option><option value={10}>10 s</option></select></label>
      </div>
    )
  }
  const prep = prepLeft(t, now)
  const sec = effortSec(t, now)
  return (
    <div className="effort on" role="timer" aria-label="Tiempo del ejercicio">
      <span className="tiny muted">{prep > 0 ? 'Prepárate' : t.runningSince === null ? 'En pausa' : t.targetSec ? 'Aguanta' : 'Tiempo del ejercicio'}</span>
      <span className="big-time num">{prep > 0 ? prep : formatDuration(t.targetSec ? Math.max(0, t.targetSec - sec) : sec)}</span>
      <div className="row">
        <button className="btn soft grow" onClick={() => update((x) => (x.effort ? { ...x, effort: x.effort.runningSince === null ? resumeEffort(x.effort, Date.now()) : pauseEffort(x.effort, Date.now()) } : x))}>{t.runningSince === null ? <><Play size={18} aria-hidden /> Seguir</> : <><Pause size={18} aria-hidden /> Pausa</>}</button>
        <button className="btn primary grow" onClick={() => update((x) => takeEffort(x, Date.now()))}><Square size={16} aria-hidden /> Parar y usar</button>
        <button className="icon-btn soft" aria-label="Cancelar el cronómetro" onClick={() => update((x) => ({ ...x, effort: null }))}><X /></button>
      </div>
    </div>
  )
}
