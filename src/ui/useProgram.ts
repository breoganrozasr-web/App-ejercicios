import { useLiveQuery } from 'dexie-react-hooks'
import { useApp } from '../App'
import { db } from '../data/db'
import { getProgramState, getRoutineBundle } from '../data/repo'
import { computeProgram, type ProgramView } from '../domain/program'
import type { ProgramState, Session } from '../domain/types'
import { toLocalDate } from '../domain/util'

export interface ProgramData {
  /** Ya se ha leído todo. Una pantalla que espera a esto no enseña una tarjeta tarde, empujando lo de debajo. */
  ready: boolean
  view: ProgramView | null
  state: ProgramState
  bundle: Awaited<ReturnType<typeof getRoutineBundle>> | undefined
  sessions: Session[]
}

const NO_STATE: ProgramState = {}
const NO_SESSIONS: Session[] = []

/** Estado del programa calculado con los datos actuales (sin efectos: las decisiones se guardan con updateProgramState). */
export function useProgram(): ProgramData {
  const { profile, currentRoutineId } = useApp()
  const today = toLocalDate()
  const saved = useLiveQuery(() => getProgramState(), [])
  const bundle = useLiveQuery(async () => (currentRoutineId ? await getRoutineBundle(currentRoutineId) : null), [currentRoutineId])
  const all = useLiveQuery(() => db().sessions.toArray(), [])
  const state = saved ?? NO_STATE
  const sessions = all ?? NO_SESSIONS
  const view = profile && bundle !== undefined ? computeProgram({ profile, routine: bundle?.routine ?? null, version: bundle?.version ?? null, sessions, state, today }) : null
  return { ready: saved !== undefined && bundle !== undefined && all !== undefined, view, state, bundle, sessions }
}
