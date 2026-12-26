import { useLiveQuery } from 'dexie-react-hooks'
import { Lightbulb } from 'lucide-react'
import { useMemo } from 'react'
import { db } from '../../data/db'
import { listGoals } from '../../data/goals'
import { currentGym, placeExercise } from '../../data/places'
import { makeSessionExercise } from '../../data/repo'
import type { Pace } from '../../domain/pace'
import { localTips, tipOfDay } from '../../domain/tips'
import type { RoutineDay, Session } from '../../domain/types'
import { href } from '../router'

/** Un consejo cada vez, con sus datos detrás de «Por qué» (M15). Quien lo enseña decide antes que no haya un aviso importante. */
export function TodayTip({ sessions, day, routineId, pace, today }: { sessions: Session[]; day: RoutineDay | null; routineId: string | null; pace: Pace | null; today: string }) {
  const extra = useLiveQuery(async () => ({ goals: await listGoals(), versions: routineId ? await db().routineVersions.where('routineId').equals(routineId).toArray() : [], gym: await currentGym(), machines: await db().machines.toArray() }), [routineId])
  const tip = useMemo(() => {
    if (!extra) return null
    const contextOf = (id: string) => placeExercise(makeSessionExercise(id, null), extra.gym, extra.machines, sessions).equipmentContext
    return tipOfDay(localTips({ today, sessions, next: day && routineId ? { day, routineId } : null, versions: extra.versions, goals: extra.goals, contextOf, pace }), today)
  }, [extra, sessions, day, routineId, pace?.minutes, today])
  if (!tip) return null
  return (
    <details className="more tip-card" data-testid="tip">
      <summary><Lightbulb size={20} className="accent-ic" aria-hidden /><span className="grow"><strong>{tip.title}</strong><br /><span className="small">{tip.text}</span></span><span className="sr-only">Por qué</span></summary>
      <div className="stack-sm small">
        <p>{tip.rule}</p>
        {tip.data.length > 0 && <ul className="plain-list">{tip.data.map((d) => <li key={d.text + d.sessionId}>{d.sessionId ? <a href={href(`progreso/sesion/${d.sessionId}`)}>{d.text}</a> : <span>{d.text}</span>}</li>)}</ul>}
        <a href={href('ajustes/ayudas')}>Quitar estos consejos</a>
      </div>
    </details>
  )
}
