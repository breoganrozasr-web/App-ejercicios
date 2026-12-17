import { describe, expect, it } from 'vitest'
import { getExercise } from '../../src/domain/catalog'
import { EXERCISES } from '../../src/domain/catalog/exercises'
import { dayDuration, weeklyRegionVolume } from '../../src/domain/engine/analysis'
import { generateRoutine } from '../../src/domain/engine/generator'
import { referenceOf, suggestNext, type HistoryItem, type Suggestion } from '../../src/domain/engine/progression'
import { RECIPES, buildFromRecipe } from '../../src/domain/engine/recipes'
import { defaultProfile, DEFAULT_INCREMENTS } from '../../src/domain/profile'
import { REP_CHOICES, repPreview } from '../../src/domain/repPreference'
import { adoptLoad, completeSet, editSet, leaveLoad, loadField, missingField, withoutBlanks, workPlaceholder, type LoadField } from '../../src/domain/setEntry'
import { loadOption, suggestionLine } from '../../src/domain/suggestionLine'
import { conventionalWork } from '../../src/domain/techniques'
import type { LoadType, Prescription, ProgramState, RoutineVersion, Session, SessionExercise, SetEntry } from '../../src/domain/types'
import { addDays, daysBetween } from '../../src/domain/util'

/**
 * Comprobaciones en masa: casos inventados al azar (siempre los mismos, con semilla) para buscar lo que los ejemplos
 * elegidos a mano no tienen: datos que faltan, RIR imposibles, filas de más, lados sueltos, otra máquina, otro rango…
 */

function random(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let x = Math.imul(a ^ (a >>> 15), 1 | a)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}
const TODAY = '2026-12-14'
const sameRange = (h: HistoryItem[], p: Prescription, time: boolean) => h.find((x) => !!x.ex.prescription && (time ? x.ex.prescription.timeMinSec === p.timeMinSec && x.ex.prescription.timeMaxSec === p.timeMaxSec : x.ex.prescription.repMin === p.repMin && x.ex.prescription.repMax === p.repMax))

describe('20.000 historiales inventados', () => {
  it('no sube sin el rango completo, el margen anotado y menos de 21 días; no escribe nada raro ni toca el historial', () => {
    const rnd = random(7)
    const pick = <T,>(l: readonly T[]): T => l[Math.floor(rnd() * l.length)]
    const ids = new Map<LoadType, string[]>()
    for (const e of EXERCISES) ids.set(e.loadType, [...(ids.get(e.loadType) ?? []), e.id])
    const seen = new Set<string>()
    const problems: string[] = []
    const check = (ok: boolean, why: string, s: Suggestion) => { if (!ok) problems.push(`${why}: ${JSON.stringify(s)}`) }
    let n = 0
    for (let i = 0; i < 20_000; i++) {
      const lt = pick<LoadType>(['barbell_total', 'barbell_total', 'dumbbell_each', 'machine', 'cable', 'assisted', 'bodyweight', 'band', 'time'])
      const exerciseId = pick(ids.get(lt)!)
      const time = lt === 'time'
      const [repMin, repMax] = pick([[4, 6], [6, 8], [8, 10], [8, 12], [10, 15], [12, 20], [8, 8]])
      const p: Prescription = { sets: pick([1, 2, 3, 4]), repMin, repMax, rirMin: pick([0, 1, 2, 3]), rirMax: 3, restSec: 120, warmupSets: 0, ...(time ? { unit: 'time' as const, timeMinSec: 20, timeMaxSec: 40 } : {}) }
      const load = pick([0, 5, 10, 20, 22.5, 40, 60, 100, 1.25])
      const helped = lt === 'assisted' || (lt === 'bodyweight' && load === 22.5)
      // Uno de cada tres es limpio (todo hecho, mismo peso y repeticiones): si no, casi nunca tocaría subir.
      const clean = rnd() < 0.35
      const cleanReps = pick([repMax, repMax, repMax - 1, repMin])
      const cleanRir = pick([2, 3, 2, 1, 0, null])
      const history: HistoryItem[] = []
      let date = addDays(TODAY, -pick([0, 1, 2, 3, 5, 7, 20, 21, 22, 60]))
      for (let k = pick([0, 1, 1, 2, 3, 4]); k > 0; k--) {
        const rows = clean ? p.sets : pick([p.sets, p.sets, p.sets, Math.max(1, p.sets - 1), p.sets + 1])
        const sides = !clean && rnd() < 0.1
        const sets: SetEntry[] = Array.from({ length: rows }, (_, j) => ({
          id: `f${n++}`, kind: !clean && rnd() < 0.05 ? 'warmup' : 'work',
          weightKg: ['assisted', 'bodyweight', 'band', 'time'].includes(lt) ? null : clean ? load : rnd() < 0.04 ? null : rnd() < 0.12 ? load + 2.5 : load,
          reps: time ? null : clean ? cleanReps : rnd() < 0.04 ? null : rnd() < 0.6 ? repMax : pick([repMin - 2, repMin, repMin + 1, repMax - 1, repMax + 2]),
          rir: clean ? cleanRir : rnd() < 0.35 ? null : pick([0, 1, 2, 2, 3, 3, 4, Number.NaN, 47, -1]),
          durationSec: time ? pick([10, 20, 30, 40, 45]) : null, distanceM: null, assistKg: helped ? load : null, addedKg: lt === 'bodyweight' && !helped && load > 0 ? load : null,
          bandLabel: lt === 'band' ? 'roja' : null, side: sides ? (j % 2 ? 'left' : 'right') : 'both', completed: clean || rnd() > 0.04, completedAt: 1,
        }))
        const ex: SessionExercise = { uid: `u${n++}`, exerciseId, nameSnapshot: exerciseId, loadTypeSnapshot: lt, unilateralSnapshot: sides, prescription: rnd() < 0.05 ? null : clean || rnd() < 0.8 ? p : { ...p, repMin: repMin + 2, repMax: repMax + 3 }, sets, notes: '', painFlag: !clean && rnd() < 0.03, ...(!clean && rnd() < 0.1 ? { equipmentContext: 'Máquina B' } : {}) }
        const session: Session = { id: `s${n++}`, status: rnd() < 0.15 ? 'partial' : 'completed', routineId: null, routineVersionId: null, dayId: null, title: 't', date, startedAt: Date.parse(`${date}T18:00:00`), endedAt: 1, pausedAt: null, pausedTotalMs: 0, exercises: [ex], notes: '', rampApplied: false, engineVersion: 't', updatedAt: 1, rest: null }
        history.push({ date, session, ex })
        date = addDays(date, -pick([1, 2, 3, 7, 25]))
      }
      const before = JSON.stringify(history)
      const input = { exerciseId, prescription: p, history, increments: DEFAULT_INCREMENTS, today: TODAY, progressionAllowed: true, easyDay: rnd() < 0.1, ...(rnd() < 0.1 ? { familiarization: { index: 1, total: 4 } } : {}) }
      const s = suggestNext(input)
      seen.add(s.kind)
      const last = history[0]
      const ref = history.find((h) => h.date === s.basedOnDate) ?? last
      const line = suggestionLine(s, lt)
      check(JSON.stringify(history) === before, 'cambia el historial', s)
      check(!/undefined|NaN|null|Infinity|\[object|\+0 %/.test(`${line} ${s.title} ${s.detail} ${(s.options ?? []).join(' ')}`), 'texto raro', s)
      check(line.length <= 33, `línea de ${line.length} letras`, s)
      check([s.targetWeightKg, s.targetAssistKg, s.targetAddedKg, s.altWeightKg, s.altAssistKg, s.altAddedKg].every((x) => x === undefined || (Number.isFinite(x) && x >= 0)), 'kilos raros', s)
      const option = loadOption(s)
      check(!option || option.from !== option.to, 'la opción es el mismo peso', s)
      if (s.kind === 'increase' || (s.kind === 'reduce_assistance' && !s.altReason)) {
        const done = ref.ex.sets.filter((x) => x.kind === 'work' && x.completed)
        check(done.length >= p.sets && done.every((x) => (x.reps ?? 0) >= repMax), 'sube sin completar lo previsto', s)
        check(done.every((x) => x.rir !== null && x.rir > 0 && x.rir <= 10 && x.rir >= p.rirMin), 'sube sin margen anotado', s)
        check(daysBetween(ref.date, TODAY) < 21 && daysBetween(last.date, TODAY) < 21, 'sube tras una pausa', s)
        check(!last.ex.painFlag, 'sube después de una molestia', s)
        // 1.13: tampoco si molestó la última vez que se hizo este rango, aunque después se hiciera otro.
        check(!ref.ex.painFlag && !(sameRange(history, p, time)?.ex.painFlag), 'sube con el peso que molestó en este rango', s)
      } else if (last && s.targetWeightKg !== undefined) {
        check(s.targetWeightKg <= Math.max(...ref.ex.sets.filter((x) => x.completed).map((x) => x.weightKg ?? 0)), 'propone más peso del que se hizo', s)
      }
      const row = workPlaceholder({ lt, sug: s, last: last?.ex.sets.filter((x) => x.kind === 'work' && x.completed)[0], assistMode: helped && lt === 'bodyweight', repMin, timeMin: p.timeMinSec })
      check(!s.fresh || [row.weightKg, row.assistKg, row.addedKg].every((x) => x === undefined), 'peso puesto sin referencia', s)
      // 1.13: un peso que se guarda con solo tocar ✓ sale siempre de los últimos 20 días y de una vez que no molestó.
      const used = referenceOf(history, p, time, undefined, TODAY)
      const mine = workPlaceholder({ lt, sug: s, last: used ? conventionalWork(used.ex.sets).filter((x) => x.completed)[0] : undefined, assistMode: helped && lt === 'bodyweight', repMin, timeMin: p.timeMinSec })
      if (used && [mine.weightKg, mine.assistKg, mine.addedKg].some((x) => x !== undefined)) {
        check(daysBetween(used.date, TODAY) < 21, 'el ✓ guardaría un peso de hace 21 días o más', s)
        check(!used.ex.painFlag && !last.ex.painFlag, 'el ✓ guardaría el peso que molestó', s)
      }
      check(s.kind !== 'range_idle' || (daysBetween(last.date, TODAY) < 21 && (s.gapDays ?? 0) >= 21 && s.incrementPct === undefined), 'rango abandonado mal contado', s)
      // 1.13.1: por debajo del rango se dice siempre, se anote como se anote. Si hay un paso más fácil de verdad se ofrece, y va en
      // la buena dirección (con ayuda, más es más fácil); si no lo hay, se dice otra salida.
      const work = ref ? conventionalWork(ref.ex.sets).filter((x) => x.completed) : []
      const under = !time && work.length > 0 && work.every((x) => x.reps !== null && x.reps < repMin)
      check(!s.below || under, 'dice que no llegaste y sí llegaste', s)
      check(!under || !['stalled', 'increase', 'increase_optional', 'increment_review', 'reduce_assistance', 'harder_variant'].includes(s.kind), 'no llegaste y lo llama de otra manera', s)
      check(s.kind !== 'mixed_loads' || !under || !!s.below, 'pesos distintos por debajo sin decirlo', s)
      if (s.below && s.altReason === 'easier') {
        check(option !== null, 'hay un paso más fácil y no se ofrece', s)
        check((s.altWeightKg ?? 0) < (s.targetWeightKg ?? 1) && (s.altAddedKg ?? 0) < (s.targetAddedKg ?? 1) && (s.altAssistKg ?? 1) > (s.targetAssistKg ?? 0), 'el paso más fácil es más difícil', s)
      } else if (s.below) check(/más fácil|más suave|pasa(r)? a «|donde más te costó/.test(s.detail), 'por debajo y sin salida', s)
      check(s.detail.length <= 220 || s.kind === 'mixed_loads' || s.kind === 'increase_optional' || s.kind === 'increment_review', 'explicación demasiado larga', s)
      // Si hoy molesta, da igual lo que diga el historial: nada de kilos ni de opciones.
      if (i % 4 === 0) {
        const now = suggestNext({ ...input, painToday: true })
        const fill = workPlaceholder({ lt, sug: now, last: work[0], assistMode: helped && lt === 'bodyweight', repMin, timeMin: p.timeMinSec })
        check(now.kind === 'paused_pain' && !!now.painNow && loadOption(now) === null, 'molesta hoy y propone algo', now)
        check([fill.weightKg, fill.assistKg, fill.addedKg].every((x) => x === undefined), 'molesta hoy y rellena kilos', now)
        check(suggestionLine(now, lt).length <= 33 && now.detail.length <= 220, 'texto largo', now)
      }
    }
    expect(problems.slice(0, 5)).toEqual([])
    // Si algún tipo de sugerencia no hubiera salido nunca, la prueba no diría nada de él.
    for (const k of ['increase', 'increase_optional', 'increment_review', 'reduce_assistance', 'repeat', 'mixed_loads', 'check_data', 'stalled', 'return_after_break', 'scheme_changed', 'range_idle', 'paused_pain', 'familiarization']) expect(seen).toContain(k)
  })
})

describe('6.000 entrenamientos inventados, con los toques en cualquier orden', () => {
  it('el ✓ guarda lo que se ve; la opción solo cambia las filas que enseñan ese peso; lo hecho y lo borrado no se tocan', () => {
    const rnd = random(11)
    const pick = <T,>(l: readonly T[]): T => l[Math.floor(rnd() * l.length)]
    const same = (a: number | null, b: number | null) => a === b || (a !== null && b !== null && Math.abs(a - b) < 0.005)
    const ID: Partial<Record<LoadType, string>> = { barbell_total: 'press_banca_barra', machine: 'prensa', dumbbell_each: 'press_inclinado_mancuernas', assisted: 'fondos_asistidos', bodyweight: 'dominadas' }
    const problems: string[] = []
    let n = 0
    let ticks = 0
    let options = 0
    const row = (p: Partial<SetEntry>): SetEntry => ({ id: `r${n++}`, kind: 'work', weightKg: null, reps: null, rir: null, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: false, completedAt: null, ...p })
    for (let i = 0; i < 6_000; i++) {
      const lt = pick<LoadType>(['barbell_total', 'machine', 'dumbbell_each', 'assisted', 'bodyweight'])
      const exerciseId = ID[lt] as string
      const assistMode = lt === 'bodyweight' && rnd() < 0.3
      const f = loadField(lt, assistMode) as LoadField
      const [repMin, repMax] = pick([[6, 8], [8, 12], [8, 10]])
      const p: Prescription = { sets: pick([2, 3, 4]), repMin, repMax, rirMin: pick([1, 2]), rirMax: 3, restSec: 120, warmupSets: 1 }
      const history: HistoryItem[] = []
      let date = addDays(TODAY, -pick([1, 3, 7, 25]))
      for (let k = pick([0, 1, 1, 2]); k > 0; k--) {
        const load = pick([10, 20, 40, 42.5])
        const mixed = rnd() < 0.2
        const top = rnd() < 0.5
        const sets = Array.from({ length: p.sets }, (_, j) => row({ [f]: mixed ? load - 2.5 * j : load, reps: top ? repMax : pick([repMax, repMax - 1, repMin]), rir: top ? null : pick([null, 2, 3, 0]), completed: true, completedAt: 1 }))
        const ex: SessionExercise = { uid: `u${n++}`, exerciseId, nameSnapshot: exerciseId, loadTypeSnapshot: lt, unilateralSnapshot: false, prescription: rnd() < 0.85 ? p : { ...p, repMin: 4, repMax: 6 }, sets, notes: '', painFlag: false }
        history.push({ date, ex, session: { id: `s${n++}`, status: 'completed', date, startedAt: Date.parse(`${date}T18:00:00`), exercises: [ex] } as unknown as Session })
        date = addDays(date, -3)
      }
      const sug = suggestNext({ exerciseId, prescription: p, history, increments: DEFAULT_INCREMENTS, today: TODAY, progressionAllowed: true })
      const option = loadOption(sug)
      const last = history.length ? conventionalWork(referenceOf(history, p, false)!.ex.sets) : []
      let today: SetEntry[] = [row({ kind: 'warmup' }), ...Array.from({ length: p.sets }, () => row({}))]
      /** Lo que enseña cada fila, calculado como en la pantalla de entrenar. */
      const shown = (): { set: SetEntry; kg: number | null; reps: number | null; fill: Partial<SetEntry> }[] => {
        const work = conventionalWork(today)
        return work.map((set, j) => {
          const prevWork = work.slice(0, j).filter((x) => x.completed).pop()
          const fill = withoutBlanks(workPlaceholder({ lt, sug, last: last[j], lastBefore: prevWork && last[work.indexOf(prevWork)], prevWork, own: set, assistMode, repMin }), set)
          return { set, kg: set[f] ?? fill[f] ?? null, reps: set.reps ?? fill.reps ?? null, fill }
        })
      }
      const change = (id: string, g: (s: SetEntry) => SetEntry) => { today = today.map((s) => (s.id === id ? g(s) : s)) }
      const log: string[] = [sug.kind]
      for (let k = 0; k < 8; k++) {
        const rows = shown()
        const before = today
        const j = Math.floor(rnd() * rows.length)
        const { set, kg, reps, fill } = rows[j]
        const act = pick(['✓', '✓', '✓', 'kilos', 'borrar', 'reps', 'opción', 'opción', 'desmarcar'])
        log.push(`${act} ${j + 1}`)
        const bad = (why: string) => problems.push(`${why} · ${lt} · ${log.join(' > ')} · se veía ${JSON.stringify(rows.map((r) => [r.kg, r.reps, r.set.completed]))} · queda ${JSON.stringify(shown().map((r) => [r.kg, r.reps, r.set.completed]))}`)
        if (act === '✓' && !set.completed) {
          const add: Partial<SetEntry> = {}
          for (const c of ['weightKg', 'reps', 'assistKg', 'addedKg'] as const) if (set[c] === null && fill[c] != null) add[c] = fill[c]
          if (missingField({ ...set, ...add }, lt)) { if (kg !== null && reps !== null) bad('pide un dato que se ve'); continue }
          change(set.id, (s) => completeSet(s, add, 5))
          ticks++
          const saved = today.find((s) => s.id === set.id)!
          if (!same(saved[f] || null, kg || null) || saved.reps !== reps) bad('guarda otra cosa')
          if (saved.rir !== null) bad('inventa un RIR')
        } else if (act === 'desmarcar' && set.completed) change(set.id, (s) => ({ ...s, completed: false, completedAt: null }))
        else if (act === 'kilos' && !set.completed) change(set.id, (s) => editSet(s, { [f]: pick([15, 37.5, 60]) }))
        else if (act === 'reps' && !set.completed) change(set.id, (s) => editSet(s, { reps: pick([7, 9, 11]) }))
        else if (act === 'borrar' && !set.completed && set[f] !== null) {
          change(set.id, (s) => editSet(s, { [f]: null }))
          if (shown()[j].kg !== null) bad('lo borrado vuelve')
        } else if (act === 'opción' && option) {
          const now = rows.find((r) => !r.set.completed)?.kg ?? null
          const on = same(now, option.to)
          if (!on && !same(now, option.from)) continue
          options++
          const [was, next] = on ? [option.to, option.from] : [option.from, option.to]
          const ids = rows.filter((r) => !r.set.completed && same(r.kg, was)).map((r) => r.set.id)
          today = (on ? leaveLoad : adoptLoad)({ sets: today }, f, option.from, option.to, ids).sets
          shown().forEach((r, x) => { if (!same(r.kg, ids.includes(r.set.id) ? next : rows[x].kg)) bad(`la opción deja mal la serie ${x + 1}`) })
        }
        // Nada de esto toca otra serie ya hecha ni el calentamiento.
        before.forEach((s, x) => { if (s.id !== set.id && (s.completed || s.kind === 'warmup') && today[x] !== s && JSON.stringify(today[x]) !== JSON.stringify(s)) bad('cambia una serie hecha o el calentamiento') })
      }
    }
    expect(problems.slice(0, 5)).toEqual([])
    expect([ticks > 5_000, options > 500]).toEqual([true, true])
  })
})

describe('«Repeticiones en ejercicios principales» en las 38 plantillas y en 45 propuestas', () => {
  it('solo cambia el rango de multiarticulares con peso; ni series, ni descansos, ni fuerza, ni volumen semanal', () => {
    const prof = { ...defaultProfile(), level: 'intermediate' as const, goal: 'mixed' as const, minutesPerSession: 75 }
    const plans: [string, Pick<RoutineVersion, 'days' | 'schedule' | 'plan'>][] = RECIPES.map((r) => [r.code, buildFromRecipe(r, prof, { learningDone: true }).draft])
    for (const level of ['beginner', 'returning', 'intermediate'] as const) for (const goal of ['strength', 'hypertrophy', 'mixed'] as const) for (const days of [[0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [5, 6]]) {
      const g = generateRoutine({ ...prof, level, goal, days, minutesPerSession: 60 })
      if (g.status === 'ok') plans.push([`${level} ${goal} ${days.length}`, g.draft])
    }
    expect(plans).toHaveLength(38 + 45)
    const volume = (v: Pick<RoutineVersion, 'days' | 'schedule' | 'plan'>) => weeklyRegionVolume(v).map((x) => [x.region, x.direct, x.secondary, x.directDays])
    let changed = 0
    for (const [name, v] of plans) {
      const state: ProgramState = { knownExercises: Object.fromEntries(v.days.flatMap((d) => d.exercises.map((e) => [e.exerciseId, { at: 1, basis: 'prior' as const }]))) }
      const original = structuredClone(v.days)
      for (const to of REP_CHOICES) {
        const p = repPreview(v, to, { sessions: [], state, at: 1 })
        expect(v.days, name).toEqual(original)
        p.days.forEach((d, i) => d.exercises.forEach((e, j) => {
          const was = original[i].exercises[j]
          if (e === v.days[i].exercises[j]) return
          changed++
          const ex = getExercise(was.exerciseId)!
          expect(e.prescription, `${name} · ${ex.name}`).toEqual({ ...was.prescription, repMin: to[0], repMax: to[1] })
          expect([ex.category, was.prescription.reference ?? false, was.prescription.repMax > 6, !!was.prescription.setGroups, !!was.technique, !!was.superset], `${name} · ${ex.name}`).toEqual(['compound', false, true, false, false, false])
          expect(['barbell_total', 'dumbbell_each', 'machine', 'cable'], `${name} · ${ex.name}`).toContain(ex.loadType)
        }))
        expect(volume({ ...v, days: p.days }), name).toEqual(volume(v))
        for (const m of p.minutes) expect(m.after, name).toBe(dayDuration(p.days.find((d) => d.id === m.dayId)!).minutes)
      }
    }
    expect(changed).toBeGreaterThan(500)
  })
})
