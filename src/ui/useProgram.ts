import { useLiveQuery } from 'dexie-react-hooks'
import { useApp } from '../App'
import { db } from '../data/db'
import { getProgramState, getRoutineBundle } from '../data/repo'
import { computeProgram, type ProgramView } from '../domain/program'
import type { ProgramState, Session } from '../domain/types'
import { toLocalDate } from '../domain/util'

/** Estado del programa calculado con los datos actuales (sin efectos: las decisiones se guardan con updateProgramState). */
export function useProgram(): { view: ProgramView | null; state: ProgramState; bundle: Awaited<ReturnType<typeof getRoutineBundle>> | undefined; sessions: Session[] } {
  const { profile, currentRoutineId } = useApp()
  const today = toLocalDate()
  const state = useLiveQuery(() => getProgramState(), [], {} as ProgramState)
  const bundle = useLiveQuery(async () => (currentRoutineId ? await getRoutineBundle(currentRoutineId) : null), [currentRoutineId])
  const sessions = useLiveQuery(() => db().sessions.toArray(), [], [] as Session[])
  const view = profile && bundle !== undefined ? computeProgram({ profile, routine: bundle?.routine ?? null, version: bundle?.version ?? null, sessions, state, today }) : null
  return { view, state, bundle, sessions }
}
