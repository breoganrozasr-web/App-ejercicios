import { beforeEach, describe, expect, it, vi } from 'vitest'
import { blankRoutineDraft, createRoutine, getMeta } from '../../src/data/repo'
import { db, useDatabase } from '../../src/data/db'
import { keepRoutineMedia } from '../../src/data/offline'
import { EXERCISES } from '../../src/domain/catalog/exercises'
import { contributionOf } from '../../src/domain/engine/contribution'
import { dayDuration } from '../../src/domain/engine/analysis'
import { generateRoutine } from '../../src/domain/engine/generator'
import { suggestNext } from '../../src/domain/engine/progression'
import { alternativesFor } from '../../src/domain/engine/substitution'
import { warmupPlan } from '../../src/domain/plates'
import { DEFAULT_INCREMENTS, defaultProfile } from '../../src/domain/profile'
import { closestExercises, searchExercises } from '../../src/domain/search'
import { looksWrong, missingField, warmupPlaceholder, workPlaceholder } from '../../src/domain/setEntry'
import type { Profile, Session, SetEntry } from '../../src/domain/types'

/** Una prueba por cada error corregido en la 1.6 (docs/CAMBIOS.md). */

let n = 0
beforeEach(() => {
  useDatabase(`a16-${Date.now()}-${n++}`)
})

function st(p: Partial<SetEntry> = {}): SetEntry {
  return { id: `x${Math.random().toString(36).slice(2)}`, kind: 'work', weightKg: null, reps: null, rir: null, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: false, completedAt: null, ...p }
}
const done = (p: Partial<SetEntry>) => st({ completed: true, completedAt: 1, ...p })

describe('1 · Crear una rutina propia no toca la actual', () => {
  it('abrir el editor no guarda nada; guardar sin usarla deja la actual como estaba', async () => {
    const day = { id: 'd1', name: 'A', focus: 'custom' as const, exercises: [] }
    const current = await createRoutine({ ...blankRoutineDraft('La mía'), days: [day] })
    const draft = blankRoutineDraft()
    expect(await db().routines.count()).toBe(1)
    expect(await getMeta('currentRoutineId', null)).toBe(current.id)
    await createRoutine(draft, { makeCurrent: false })
    expect(await db().routines.count()).toBe(2)
    expect(await getMeta('currentRoutineId', null)).toBe(current.id)
  })
})

describe('2 · Calentamientos con su propio peso', () => {
  it('cada calentamiento propone su escalón y ninguno el peso de trabajo', () => {
    const plan = warmupPlan(80, 2, 'barbell_total', DEFAULT_INCREMENTS)
    const ph = [0, 1].map((i) => warmupPlaceholder(plan, i))
    expect(ph[0].weightKg).toBeLessThan(ph[1].weightKg!)
    expect(ph[1].weightKg).toBeLessThan(80)
    expect(warmupPlaceholder([], 0)).toEqual({})
  })
  it('la primera serie de trabajo no copia el último calentamiento', () => {
    const warm = done({ kind: 'warmup', weightKg: 50, reps: 3 })
    expect(workPlaceholder({ lt: 'barbell_total', sug: null, last: done({ weightKg: 80, reps: 6 }), prevWork: warm, repMin: 5 }).weightKg).toBe(80)
    expect(workPlaceholder({ lt: 'barbell_total', sug: null, prevWork: warm, repMin: 5 }).weightKg).toBeUndefined()
  })
  it('con el mismo peso propone las repeticiones de la última vez; si el peso cambia, el mínimo del rango', () => {
    const last = done({ weightKg: 60, reps: 10 })
    expect(workPlaceholder({ lt: 'barbell_total', sug: { targetWeightKg: 60, targetReps: [8, 12] }, last, repMin: 8 })).toEqual({ weightKg: 60, reps: 10 })
    expect(workPlaceholder({ lt: 'barbell_total', sug: { targetWeightKg: 62.5, targetReps: [8, 12] }, last, repMin: 8 })).toEqual({ weightKg: 62.5, reps: 8 })
    // Lo que llevas hoy manda sobre la sugerencia.
    expect(workPlaceholder({ lt: 'barbell_total', sug: { targetWeightKg: 62.5, targetReps: [8, 12] }, last, prevWork: done({ weightKg: 60, reps: 9 }), repMin: 8 }).weightKg).toBe(60)
  })
})

describe('3 · Una serie sin kilos no se da por hecha', () => {
  it('pide el dato que falta según el tipo de ejercicio', () => {
    expect(missingField(st({ reps: 10 }), 'barbell_total')).toBe('weightKg')
    expect(missingField(st({ reps: 10 }), 'machine')).toBe('weightKg')
    expect(missingField(st({ weightKg: 0, reps: 10 }), 'machine')).toBeNull()
    expect(missingField(st({ weightKg: 40 }), 'cable')).toBe('reps')
    expect(missingField(st({ reps: 10 }), 'bodyweight')).toBeNull()
    expect(missingField(st({ reps: 10 }), 'assisted')).toBe('assistKg')
    expect(missingField(st(), 'time')).toBe('durationSec')
    expect(missingField(st({ kind: 'warmup' }), 'barbell_total')).toBeNull()
  })
  it('avisa de un peso que parece mal escrito, no de una subida normal', () => {
    expect(looksWrong(600, 60)).toBe(true)
    expect(looksWrong(70, 60)).toBe(false)
    expect(looksWrong(12, 5)).toBe(false)
    expect(looksWrong(5000, null)).toBe(true)
    expect(looksWrong(100, null)).toBe(false)
  })
})

describe('4 · Buscador', () => {
  const cases: [string, string][] = [
    ['pres banca', 'press_banca_barra'], ['curl biceps', 'curl_barra'], ['triceps polea', 'extension_triceps_polea'], ['press hombro', 'press_hombro_mancuernas'],
    ['remo barra', 'remo_barra_supino'], ['contractora', 'contractor_pecho'], ['abdominales', 'encogimientos_abdominales'], ['gemelos sentado', 'gemelos_sentado_maquina'],
    ['prensa inclinada', 'prensa'], ['bicpes mancuernas', 'curl_mancuernas'], ['BÍCEPS', 'curl_barra'], ['sentadila', 'sentadilla_barra'],
  ]
  it.each(cases)('«%s» encuentra el ejercicio', (q, id) => {
    const ids = searchExercises(EXERCISES, q).map((e) => e.id)
    expect(EXERCISES.some((e) => e.id === id), `${id} existe`).toBe(true)
    expect(ids).toContain(id)
  })
  it('sin resultados ofrece lo más parecido y no inventa coincidencias', () => {
    expect(searchExercises(EXERCISES, 'zzzz')).toEqual([])
    expect(closestExercises(EXERCISES, 'curl zzzz').length).toBeGreaterThan(0)
    expect(searchExercises(EXERCISES, '   ')).toHaveLength(EXERCISES.length)
  })
})

describe('5 · Fuerza con poco tiempo', () => {
  const prof = (p: Partial<Profile>): Profile => ({ ...defaultProfile(0), goal: 'strength', continuity: 'regular', ...p })
  const weeks = [[0], [0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5]]
  it.each([30, 45, 60])('%i min: pecho, espalda, cuádriceps e isquios siempre tienen trabajo', (minutesPerSession) => {
    for (const level of ['beginner', 'intermediate'] as const) {
      for (const days of weeks) {
        const r = generateRoutine(prof({ level, experience: level, days, minutesPerSession }))
        expect(r.status).toBe('ok')
        if (r.status !== 'ok') continue
        const regions = new Set(r.draft.days.flatMap((d) => d.exercises.flatMap((e) => contributionOf(e.exerciseId).items.filter((i) => i.role === 'principal').map((i) => i.region))))
        for (const g of ['chest', 'back', 'quads'] as const) expect(regions.has(g), `${level} ${days.length} días: ${g}`).toBe(true)
        expect(regions.has('hamstrings') || regions.has('glutes')).toBe(true)
      }
    }
  })
  it('si para cubrirlo hace falta quitar series se avisa, y cabe en el tiempo', () => {
    const r = generateRoutine(prof({ level: 'intermediate', experience: 'intermediate', days: [0, 2, 4], minutesPerSession: 30 }))
    if (r.status !== 'ok') throw new Error(r.status)
    expect(r.notices.join(' ')).toMatch(/Hay menos series para que quepa todo/)
    expect(Math.max(...r.draft.days.map((d) => dayDuration(d).minutes))).toBeLessThanOrEqual(30)
  })
})

describe('6 · Todos los ejercicios cuentan para su músculo', () => {
  it('ningún ejercicio de la biblioteca queda sin clasificar', () => {
    const strength = EXERCISES.filter((e) => !['cardio', 'power', 'mobility'].includes(e.pattern) && !['dominadas_escapulares', 'tibial_anterior'].includes(e.id))
    expect(strength.filter((e) => contributionOf(e).legacy || !contributionOf(e).items.some((i) => i.role === 'principal')).map((e) => e.id)).toEqual([])
    expect(EXERCISES.filter((e) => contributionOf(e).items.some((i) => i.region === 'delt_unspecified')).map((e) => e.id)).toEqual([])
  })
  it('encogimientos y aductores cuentan para trapecio y aductores', () => {
    expect(contributionOf('encogimientos_mancuernas').items.find((i) => i.role === 'principal')?.region).toBe('traps')
    expect(contributionOf('aductores_maquina').items.find((i) => i.role === 'principal')?.region).toBe('adductors')
  })
})

describe('8 · Vídeos e imágenes de la rutina guardados solos', () => {
  it('descarga los que faltan; no hace nada sin permiso o con ahorro de datos', async () => {
    const store = new Map<string, Response>()
    const cache = { match: async (u: string) => store.get(u), put: async (u: string, r: Response) => void store.set(u, r), keys: async () => [...store.keys()].map((url) => ({ url })) }
    vi.stubGlobal('caches', { open: async () => cache, delete: async () => true, keys: async () => [] })
    const fetchMock = vi.fn(async () => new Response('x'))
    vi.stubGlobal('fetch', fetchMock)
    try {
      await keepRoutineMedia(['press_banca_barra'], false)
      expect(fetchMock).not.toHaveBeenCalled()
      Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true })
      await keepRoutineMedia(['press_banca_barra'], true)
      expect(fetchMock).not.toHaveBeenCalled()
      Object.defineProperty(navigator, 'connection', { value: undefined, configurable: true })
      await keepRoutineMedia(['press_banca_barra', 'press_banca_barra'], true)
      const first = fetchMock.mock.calls.length
      expect(first).toBeGreaterThan(0)
      await keepRoutineMedia(['press_banca_barra'], true)
      expect(fetchMock.mock.calls.length).toBe(first)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('9 · Textos', () => {
  it('«al menos 1 repetición», en singular', () => {
    const p = { sets: 3, repMin: 8, repMax: 10, rirMin: 1, rirMax: 2, restSec: 90, warmupSets: 0 }
    const ses = (date: string): Session => ({ id: date, status: 'completed', routineId: 'r', routineVersionId: 'v', dayId: 'd', title: 'D', date, startedAt: new Date(`${date}T18:00:00`).getTime(), endedAt: 1, pausedAt: null, pausedTotalMs: 0, notes: '', rampApplied: false, engineVersion: '2.3.0', updatedAt: 1, rest: null, exercises: [{ uid: 'u', exerciseId: 'press_pecho_maquina', nameSnapshot: 'x', loadTypeSnapshot: 'machine', unilateralSnapshot: false, prescription: p, sets: [1, 2, 3].map(() => done({ weightKg: 50, reps: 10 })), notes: '', painFlag: false }] })
    const s = suggestNext({ exerciseId: 'press_pecho_maquina', prescription: p, history: [ses('2026-11-10')].map((x) => ({ session: x, ex: x.exercises[0], date: x.date })), increments: DEFAULT_INCREMENTS, today: '2026-11-13', progressionAllowed: true } as Parameters<typeof suggestNext>[0])
    expect(s.detail).toMatch(/al menos 1 repetición/)
    expect(s.detail).not.toMatch(/1 repeticiones/)
  })
  it('cada alternativa trae su razón en una línea', () => {
    for (const a of alternativesFor('press_banca_barra', null, 'intermediate').slice(0, 6)) {
      expect(a.short.length).toBeGreaterThan(8)
      expect(a.short.length).toBeLessThan(120)
    }
  })
})
