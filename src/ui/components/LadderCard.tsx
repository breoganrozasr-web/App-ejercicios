import { useMemo } from 'react'
import { powerText } from '../../domain/cardio'
import { getExercise } from '../../domain/catalog'
import { laddersOf } from '../../domain/content/ladders'
import { completedWorkSets } from '../../domain/records'
import type { Session, SetEntry } from '../../domain/types'
import { countText, formatNumber, timeLabel } from '../../domain/util'
import { href } from '../router'

const said = (s: SetEntry, lt?: string): string => (lt === 'time' ? [timeLabel(s.durationSec), powerText(s.power)].filter(Boolean).join(' · ') : lt === 'bodyweight' ? `${countText(s.reps ?? 0, 'repetición', 'repeticiones')}${s.addedKg ? ` con +${formatNumber(s.addedKg)} kg` : s.assistKg ? ` con ${formatNumber(s.assistKg)} kg de ayuda` : ''}` : `${formatNumber(s.weightKg ?? s.assistKg)} kg × ${s.reps}`)

/** El camino de una progresión de calistenia, con lo mejor que hay apuntado en cada paso. */
export function LadderCard({ exerciseId, sessions }: { exerciseId: string; sessions: Session[] }) {
  const list = useMemo(() => laddersOf(exerciseId).map((l) => ({
    ...l, steps: l.steps.map((s) => {
      const e = getExercise(s.id)
      const sets = completedWorkSets(sessions.filter((x) => !x.isDemo), s.id).map((x) => x.set)
      const best = [...sets].sort((a, b) => (e?.loadType === 'time' ? (b.durationSec ?? 0) - (a.durationSec ?? 0) : (b.addedKg ?? 0) - (a.addedKg ?? 0) || (a.assistKg ?? 0) - (b.assistKg ?? 0) || (b.weightKg ?? 0) - (a.weightKg ?? 0) || (b.reps ?? 0) - (a.reps ?? 0)))[0]
      return { ...s, name: e?.name ?? s.id, best: best ? said(best, e?.loadType) : null }
    }),
  })), [exerciseId, sessions])
  return (
    <>
      {list.map((l) => (
        <section key={l.id} className="card stack-sm" aria-label={l.name}>
          <h3>{l.name}</h3>
          <ol className="ladder">
            {l.steps.map((s) => (
              <li key={s.id} className={s.best ? 'done' : ''} aria-current={s.id === exerciseId ? 'step' : undefined}>
                <a className="plain-link" href={href(`ejercicios/${s.id}`)}><strong>{s.name}</strong>{s.note && <span className="small muted">{s.note}</span>}{s.best && <span className="small">Lo mejor: {s.best}</span>}</a>
              </li>
            ))}
          </ol>
          <p className="small muted">{l.when} No hay plazos: cada persona tarda lo suyo.</p>
        </section>
      ))}
    </>
  )
}
