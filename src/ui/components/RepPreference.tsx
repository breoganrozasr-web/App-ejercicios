import { Hash } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../../App'
import { backToVersion, saveRoutineVersion, updateProgramState } from '../../data/repo'
import { KEEP_TEXT, REP_CHOICES, rangeText, repGate, repPreview } from '../../domain/repPreference'
import type { Routine, RoutineVersion } from '../../domain/types'
import { formatDateShort } from '../../domain/util'
import type { ProgramData } from '../useProgram'
import { useToast } from './overlay'

/** Preferencia opcional de repeticiones en los ejercicios grandes: vista previa y, si se acepta, versión nueva. */
export function RepPreference({ routine, version, program: { view, state, sessions } }: { routine: Routine; version: RoutineVersion; program: ProgramData }) {
  const { activeSession } = useApp()
  const toast = useToast()
  const [choice, setChoice] = useState<number | null>(null)
  const [pick, setPick] = useState<Record<string, boolean>>({})
  if (!view) return null
  const gate = repGate(view, !!activeSession)
  if (gate.hide) return null
  const p = choice === null ? null : repPreview(version, REP_CHOICES[choice], { sessions, state, pick })
  const picked = p ? p.changes.filter((c) => c.on) : []
  const reset = () => { setChoice(null); setPick({}) }
  const use = async () => {
    if (!p || !picked.length) return
    const to = rangeText(p.to)
    const at = Date.now()
    await saveRoutineVersion(routine.id, { days: repPreview(version, p.to, { sessions, state, pick, at }).days }, `Principales a ${to} repeticiones`)
    // Marcar uno que aún estaba conociendo es decir que ya lo hacía bien: queda igual que si lo dijera en su ficha.
    const fresh = picked.filter((c) => !c.known)
    const told = [...new Set(fresh.map((c) => c.exerciseId))]
    const names = [...new Set(fresh.map((c) => c.name))].join(', ')
    if (told.length) await updateProgramState((s) => ({ ...s, knownExercises: { ...s.knownExercises, ...Object.fromEntries(told.map((id) => [id, { at, basis: 'prior' as const }])) } }), `Dijiste que ya conocías: ${names}`)
    reset()
    const undo = async () => {
      await backToVersion(routine.id, version.id)
      if (told.length) await updateProgramState((s) => ({ ...s, knownExercises: Object.fromEntries(Object.entries(s.knownExercises ?? {}).filter(([id]) => !told.includes(id))) }), `Declaración retirada: ${names}`)
    }
    toast(`${picked.length === 1 ? 'Un ejercicio' : `${picked.length} ejercicios`} a ${to} repeticiones`, { label: 'Deshacer', run: () => void undo() })
  }
  return (
    <details className="more card flat">
      <summary><Hash size={18} aria-hidden /> Repeticiones en ejercicios principales</summary>
      <div className="stack-sm" style={{ padding: '6px 0 12px' }}>
        {gate.why ? <p className="small muted">{gate.why}</p> : (
          <>
            <div className="seg" role="group" aria-label="Repeticiones en ejercicios principales">
              <button aria-pressed={choice === null} onClick={reset}>Como está</button>
              {REP_CHOICES.map((r, i) => <button key={r.join()} aria-pressed={choice === i} onClick={() => { setChoice(i); setPick({}) }}>{rangeText(r)}</button>)}
            </div>
            {!p && <p className="small muted">Elige las que te resulten más cómodas. Para ganar músculo valen todas si la serie te cuesta.</p>}
            {p && p.changes.length > 0 && (
              <>
                {p.changes.some((c) => !c.known) && <p className="small muted" id="rep-new">Sin marcar, los que aún estás conociendo. Márcalos solo si ya los hacías bien de antes.</p>}
                <ul className="list" aria-label="Ejercicios que cambian" style={{ margin: 0, padding: 0 }}>
                  {p.changes.map((c) => (
                    <li key={c.uid} style={{ listStyle: 'none' }}>
                      <label className="list-item" style={{ gap: 12 }}>
                        <input type="checkbox" className="check" checked={c.on} onChange={() => setPick({ ...pick, [c.uid]: !c.on })} aria-label={`Cambiar ${c.name}, ${c.dayName}`} aria-describedby={c.known ? undefined : 'rep-new'} />
                        <span className="grow stack-sm" style={{ gap: 0 }}>
                          <span style={{ fontWeight: 650 }}>{c.name}</span>
                          <span className="small muted">{c.dayName} · <span style={{ whiteSpace: 'nowrap' }}>{c.on ? `${rangeText(c.from)} → ${rangeText(p.to)}` : `sigue con ${rangeText(c.from)}`}</span></span>
                          {c.on && c.since && <span className="tiny muted">Sigues desde el {formatDateShort(c.since)}, la última vez con {rangeText(p.to)}.</span>}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
                {picked.some((c) => !c.since) && <p className="small">La primera vez con {rangeText(p.to)} eliges tú el peso: los kilos del otro rango no se pasan. Lo que ya hiciste no cambia.</p>}
                {p.minutes.some((m) => m.before !== m.after)
                  ? <p className="small muted">{p.minutes.filter((m) => m.before !== m.after).map((m) => `${m.dayName}: de unos ${m.before} a ${m.after} min.`).join(' ')}</p>
                  : picked.length > 0 && <p className="small muted">Los días duran lo mismo.</p>}
              </>
            )}
            {p && !p.changes.length && <p className="small" role="status">Ahora no cambiaría ninguno.</p>}
            {p && p.kept.some((k) => k.why !== 'same') && (
              <details className="more">
                <summary>Se quedan como están ({p.kept.filter((k) => k.why !== 'same').length})</summary>
                <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
                  {p.kept.filter((k) => k.why !== 'same').map((k, i) => <li key={i}>{k.name} ({k.dayName}): {KEEP_TEXT[k.why]}.</li>)}
                </ul>
              </details>
            )}
            {p && (
              <div className="row">
                <button className="btn ghost grow" onClick={reset}>Mantener</button>
                {p.changes.length > 0 && <button className="btn primary grow" disabled={!picked.length} onClick={() => void use()}>Usar</button>}
              </div>
            )}
          </>
        )}
      </div>
    </details>
  )
}
