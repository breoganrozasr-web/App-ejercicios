import { useAllSessions } from './sessionsStore'
import { useLiveQuery } from 'dexie-react-hooks'
import { useApp } from '../App'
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

type Args = Parameters<typeof computeProgram>[0]
let kept: { a: Args; v: ProgramView } | null = null
/** Hoy lo pide desde varias piezas y se repinta cada medio minuto: con los mismos datos se da lo ya calculado. */
function program(a: Args): ProgramView {
  if (kept && (Object.keys(a) as (keyof Args)[]).every((k) => Object.is(kept!.a[k], a[k]))) return kept.v
  kept = { a, v: computeProgram(a) }
  return kept.v
}

/** Estado del programa calculado con los datos actuales (sin efectos: las decisiones se guardan con updateProgramState). */
export function useProgram(): ProgramData {
  const { profile, currentRoutineId } = useApp()
  const today = toLocalDate()
  const saved = useLiveQuery(() => getProgramState(), [])
  const bundle = useLiveQuery(async () => (currentRoutineId ? await getRoutineBundle(currentRoutineId) : null), [currentRoutineId])
  const all = useAllSessions()
  const state = saved ?? NO_STATE
  const sessions = all ?? NO_SESSIONS
  const view = profile && bundle !== undefined ? program({ profile, routine: bundle?.routine ?? null, version: bundle?.version ?? null, sessions, state, today }) : null
  return { ready: saved !== undefined && bundle !== undefined && all !== undefined, view, state, bundle, sessions }
}
