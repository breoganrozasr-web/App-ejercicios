import { Check, TriangleAlert } from 'lucide-react'
import { mainFirst, shownConflicts, weekFixes } from '../../domain/hybridWeek'
import type { HybridFocus, RoutineVersion } from '../../domain/types'

/** Lo que se pisa en la semana y salidas con un toque. Son avisos: dejarlo como está siempre se puede. */
export function WeekFixes<T extends Pick<RoutineVersion, 'days' | 'schedule'>>({ version, onApply, keep, only }: { version: T; /** Solo cambios de día. */ only?: 'move'; onApply: (v: T, text: string) => void; /** Quitar el aviso sin cambiar nada. */ keep?: () => void }) {
  const conflicts = shownConflicts(version)
  if (!conflicts.length) return null
  const fixes = weekFixes(version).filter((f) => !only || f.kind === only)
  return (
    <div className="stack-sm" role="group" aria-label="Lo que se pisa esta semana">
      <div className="note warn" role="status"><TriangleAlert aria-hidden /><span className="stack-sm">{conflicts.map((c) => <span key={c.text} className="small">{c.text}</span>)}</span></div>
      {fixes.map((f) => (
        <button key={f.text} className="choice" onClick={() => onApply(f.version, f.text)}><strong>{f.text}</strong><span className="small">{f.left.length ? `Quedaría: ${f.left[0].text}` : 'No queda nada que se pise. Las series de pesas no cambian.'}</span></button>
      ))}
      {keep && <button className="btn ghost small" onClick={keep}><Check size={16} aria-hidden /> Dejarlo como está</button>}
    </div>
  )
}

/** Pesas y cardio el mismo día, en el orden contrario a lo que la persona eligió como prioridad. Solo si eligió una. */
export function DayOrder<T extends Pick<RoutineVersion, 'days' | 'schedule'>>({ version, focus, onApply }: { version: T; focus?: HybridFocus | null; onApply: (v: T, text: string) => void }) {
  if (!focus || (focus !== 'endurance' && focus !== 'strength' && focus !== 'hypertrophy')) return null
  const found = version.days.map((d) => ({ name: d.name, fix: mainFirst(d, focus) })).filter((x) => x.fix)
  if (!found.length) return null
  const text = focus === 'endurance' ? 'Cardio primero en los días mixtos' : 'Pesas primero en los días mixtos'
  return <button className="choice" onClick={() => onApply({ ...version, days: version.days.map((d) => mainFirst(d, focus)?.day ?? d) }, text)}><strong>{text}</strong><span className="small">{found[0].fix!.text} {found.length === 1 ? `Cambia «${found[0].name}»` : `Cambian ${found.length} días`}; no se quita nada.</span></button>
}
