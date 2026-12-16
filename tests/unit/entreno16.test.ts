import { beforeEach, describe, expect, it } from 'vitest'
import { db, useDatabase } from '../../src/data/db'
import { backToVersion, createRoutine, getRoutineBundle, plannedSlot, startSessionFromDay, swapInRoutine } from '../../src/data/repo'
import { getExercise } from '../../src/domain/catalog'
import { generateRoutine } from '../../src/domain/engine/generator'
import type { Suggestion, SuggestionKind } from '../../src/domain/engine/progression'
import { shortDose } from '../../src/domain/engine/prescription'
import { swappedExercise } from '../../src/domain/engine/swap'
import { defaultProfile } from '../../src/domain/profile'
import { suggestionLine } from '../../src/domain/suggestionLine'
import type { LoadType, RoutineExercise } from '../../src/domain/types'

let n = 0
beforeEach(() => useDatabase(`w16-${Date.now()}-${n++}`))

async function routine() {
  const p = { ...defaultProfile(0), days: [0, 2, 4] }
  await db().profile.put(p)
  const g = generateRoutine(p)
  if (g.status !== 'ok') throw new Error(g.status)
  return { p, r: await createRoutine(g.draft) }
}

describe('Sugerencia en una línea', () => {
  const kinds: SuggestionKind[] = ['first_time', 'increase', 'increase_optional', 'increment_review', 'repeat', 'harder_variant', 'reduce_assistance', 'more_time', 'return_after_break', 'stalled', 'familiarization', 'scheme_changed', 'context_changed', 'paused_pain', 'paused_scope', 'mixed_loads', 'check_data', 'range_idle']
  const cues: Suggestion['cue'][] = [undefined, 'reps', 'limit', 'limit_last', 'margin', 'sets', 'side']
  const reasons: Suggestion['altReason'][] = [undefined, 'margin', 'jump', 'easy_day', 'easier', 'last']
  const loads: LoadType[] = ['barbell_total', 'dumbbell_each', 'machine', 'cable', 'bodyweight', 'assisted', 'band', 'time']
  it('cabe en la pantalla y nunca enseña huecos', () => {
    for (const kind of kinds) {
      for (const lt of loads) {
        for (const full of [true, false]) for (const cue of cues) for (const altReason of reasons) for (const below of [undefined, 1, 12]) {
          const s: Suggestion = { kind, title: 't', detail: 'd', cue, altReason, below, ...(kind === 'range_idle' ? { gapDays: 121, fresh: true } : {}), ...(kind === 'return_after_break' && full ? { gapDays: 121, fresh: true } : {}), ...(kind === 'reduce_assistance' ? { targetAssistKg: 12.5 } : full || ['increase', 'increase_optional', 'increment_review'].includes(kind) ? { targetWeightKg: 62.5, altWeightKg: 65 } : {}), targetReps: full ? [12, 20] : [8, 12] }
          const line = suggestionLine(s, lt)
          expect(line, `${kind}/${lt}`).not.toMatch(/undefined|null|—/)
          expect(line.length, line).toBeLessThanOrEqual(33)
        }
      }
    }
  })
  it('la dosis también va en una línea corta', () => {
    expect(shortDose({ sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 120, warmupSets: 2 }).replace(/\u00a0/g, ' ')).toBe('3 × 8–12 · RIR 1–3 · descanso 2:00')
    expect(shortDose({ sets: 2, repMin: 0, repMax: 0, rirMin: 0, rirMax: 0, restSec: 60, warmupSets: 0, timeMinSec: 20, timeMaxSec: 40, unit: 'time' }).replace(/\u00a0/g, ' ')).toBe('2 × 20–40 s · descanso 1:00')
  })
})

describe('Cambiar un ejercicio para siempre', () => {
  it('cambia solo ese hueco, conserva las series y guarda la versión anterior', async () => {
    const { p, r } = await routine()
    const before = (await getRoutineBundle(r.id))!
    const s = await startSessionFromDay(r.id, before.version.days[0].id)
    const e = s.exercises[1]
    const prev = await swapInRoutine(s, e, 'press_banca_mancuernas', p)
    expect(prev).toBe(before.version.id)
    const after = (await getRoutineBundle(r.id))!
    expect(after.version.days[0].exercises[1].exerciseId).toBe('press_banca_mancuernas')
    expect(after.version.days[0].exercises[1].prescription.sets).toBe(before.version.days[0].exercises[1].prescription.sets)
    expect(after.version.days[0].exercises.filter((_, i) => i !== 1)).toEqual(before.version.days[0].exercises.filter((_, i) => i !== 1))
    expect(after.version.days.slice(1)).toEqual(before.version.days.slice(1))
    expect(after.versions).toHaveLength(2)
    expect((await db().sessions.get(s.id))!.exercises[1].exerciseId).toBe(e.exerciseId)
    await backToVersion(r.id, prev!)
    expect((await getRoutineBundle(r.id))!.version.days[0].exercises[1].exerciseId).toBe(before.version.days[0].exercises[1].exerciseId)
  })
  it('encuentra el hueco aunque se haya movido y no inventa uno si el ejercicio no es de la rutina', async () => {
    const { p, r } = await routine()
    const b = (await getRoutineBundle(r.id))!
    const s = await startSessionFromDay(r.id, b.version.days[0].id)
    const day = b.version.days[0]
    expect(plannedSlot(day, { ...s.exercises[2], plannedIndex: undefined })).toBe(2)
    expect(plannedSlot(day, { exerciseId: 'curl_barra', replacedFrom: day.exercises[0].exerciseId, plannedIndex: 0 })).toBe(0)
    expect(plannedSlot(day, { exerciseId: 'no_existe' })).toBe(-1)
    expect(await swapInRoutine(s, { ...s.exercises[0], exerciseId: 'no_existe', plannedIndex: undefined }, 'curl_barra', p)).toBeNull()
    expect(await swapInRoutine({ routineId: null, dayId: null }, s.exercises[0], 'curl_barra', p)).toBeNull()
  })
  it('recalcula repeticiones y descanso, y quita una técnica que el nuevo no admite', () => {
    const re: RoutineExercise = { uid: 'd1-x', exerciseId: 'press_pecho_maquina', optional: true, superset: 'ss', technique: { method: 'drop', mode: 'extend', extra: 1 }, prescription: { sets: 4, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 120, warmupSets: 2 } }
    const next = swappedExercise(re, 'plancha_frontal', defaultProfile(0), 'd1')
    expect(next).toMatchObject({ exerciseId: 'plancha_frontal', optional: true, superset: 'ss' })
    expect(next.prescription.sets).toBe(4)
    expect(next.prescription.timeMinSec ?? next.prescription.unit).toBeTruthy()
    expect(getExercise('plancha_frontal')!.loadType).toBe('time')
    expect(next.technique).toBeUndefined()
  })
})
