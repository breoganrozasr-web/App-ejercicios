import { getExercise, hasEquipment } from './catalog'
import type { Profile, Session, SessionExercise, SetEntry } from './types'
import { newId } from './util'

/** Repetir una sesión guardada (M04): un borrador nuevo, sin nada hecho. El original no se toca. */
export type RepeatWhat = 'done' | 'planned'
export interface RepeatLine { uid: string; exerciseId: string; name: string; sets: number; ref: SetEntry[]; /** Por qué hoy conviene cambiarlo. */ issue: 'missing' | 'excluded' | 'unknown' | null }

const isDone = (x: SetEntry) => x.completed || (x.block?.segments.length ?? 0) > 0

/** Lo que se repetiría: lo hecho de verdad o todo lo que estaba previsto ese día (si se conoce). */
export function repeatable(source: Session, what: RepeatWhat): SessionExercise[] {
  const whole = what === 'planned' && source.trimmed
    ? source.trimmed.exercises.reduce((l, x) => [...l.slice(0, x.index), x.exercise, ...l.slice(x.index)], source.exercises.map((e) => ({ ...e, sets: [...e.sets, ...(source.trimmed?.sets.find((t) => t.exUid === e.uid)?.sets ?? [])] })))
    : source.exercises
  if (what === 'planned') return whole.filter((e) => e.sets.some((x) => x.kind === 'work'))
  return whole.map((e) => ({ ...e, sets: e.sets.filter(isDone) })).filter((e) => e.sets.some((x) => x.kind === 'work'))
}
/** ¿Hay diferencia entre lo hecho y lo previsto? Solo entonces se pregunta. */
export const hasPlannedExtra = (s: Session): boolean => repeatable(s, 'planned').reduce((a, e) => a + e.sets.length, 0) > repeatable(s, 'done').reduce((a, e) => a + e.sets.length, 0)

export function repeatPreview(source: Session, what: RepeatWhat, profile?: Profile): RepeatLine[] {
  return repeatable(source, what).map((e) => {
    const ex = getExercise(e.exerciseId)
    return {
      uid: e.uid, exerciseId: e.exerciseId, name: ex?.name ?? e.nameSnapshot, sets: e.sets.filter((x) => x.kind === 'work').length,
      ref: e.sets.filter((x) => x.kind === 'work' && isDone(x)),
      issue: !ex ? 'unknown' : profile?.excludedExercises.includes(e.exerciseId) ? 'excluded' : profile && !hasEquipment(profile.equipment, ex) ? 'missing' : null,
    }
  })
}

const blankSet = (x: SetEntry): SetEntry => ({
  id: newId('set'), kind: x.kind, weightKg: null, reps: null, rir: null, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: x.bandLabel, side: x.side, completed: false, completedAt: null,
  ...(x.groupId ? { groupId: x.groupId } : {}),
  ...(x.method && x.block ? { method: x.method, block: { plannedSegments: x.block.plannedSegments, segments: [], nextStartedAt: null, ended: null, target: { ...x.block.target }, origin: x.block.origin, ...(x.block.replaces ? { replaces: x.block.replaces } : {}) } } : {}),
})

/**
 * El borrador: identificadores nuevos y todas las series pendientes. No se copian marcas, RIR, molestias, tiempos, notas ni
 * récords. Los kilos los propone hoy la app; los de aquel día quedan como referencia en la vista previa.
 */
export function repeatDraft(source: Session, what: RepeatWhat, o: { now: number; date: string; engineVersion: string; skip?: string[]; keepDay: boolean }): Session {
  return {
    id: newId('ses'), status: 'active', routineId: o.keepDay ? source.routineId : null, routineVersionId: o.keepDay ? source.routineVersionId : null, dayId: o.keepDay ? source.dayId : null,
    title: source.title, date: o.date, startedAt: o.now, endedAt: null, pausedAt: null, pausedTotalMs: 0, notes: '', rampApplied: false, engineVersion: o.engineVersion, updatedAt: o.now, rest: null, repeatedFrom: source.id,
    exercises: repeatable(source, what).filter((e) => !o.skip?.includes(e.uid)).map((e, i) => ({
      uid: newId('se'), exerciseId: e.exerciseId, nameSnapshot: getExercise(e.exerciseId)?.name ?? e.nameSnapshot, loadTypeSnapshot: e.loadTypeSnapshot, unilateralSnapshot: e.unilateralSnapshot,
      prescription: e.prescription ? structuredClone(e.prescription) : null, sets: e.sets.map(blankSet), notes: '', painFlag: false, plannedIndex: e.plannedIndex ?? i,
      ...(e.superset ? { superset: e.superset } : {}), ...(e.bwMode ? { bwMode: e.bwMode } : {}),
    })),
  }
}
