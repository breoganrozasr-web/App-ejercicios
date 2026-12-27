import { describe, expect, it } from 'vitest'
import { STALE, keepGoing, lastSet, oddDuration, staleReview, timeParts, undoDuration, withDuration } from '../../src/domain/stale'
import { realMinutes } from '../../src/domain/pace'
import { knownMinutes } from '../../src/domain/periods'
import { shareContent, SHARE_DEFAULT } from '../../src/domain/shareCard'
import { PRESETS, equipmentFor, materialState, moveLocations, presetOf } from '../../src/domain/material'
import { formatClock, minutesText } from '../../src/domain/util'
import type { Session, SetEntry } from '../../src/domain/types'

const MIN = 60000
const T0 = new Date(2026, 11, 20, 10, 0, 0).getTime()
const set = (id: string, at: number | null, o: Partial<SetEntry> = {}): SetEntry => ({ id, kind: 'work', weightKg: 20, reps: 10, rir: null, durationSec: null, distanceM: null, assistKg: null, addedKg: null, bandLabel: null, side: 'both', completed: at !== null, completedAt: at, ...o } as SetEntry)
const mk = (marks: (number | null)[], o: Partial<Session> = {}): Session => ({
  id: 's', status: 'active', routineId: 'r', routineVersionId: 'v', dayId: 'd', title: 'Día', date: '2026-12-20', startedAt: T0, endedAt: null, pausedAt: null, pausedTotalMs: 0, notes: '', rampApplied: false, engineVersion: 'x', updatedAt: T0, rest: null,
  exercises: [{ uid: 'e', exerciseId: 'press_banca_barra', nameSnapshot: 'Press', loadTypeSnapshot: 'barbell_total', unilateralSnapshot: false, prescription: { sets: marks.length, repMin: 8, repMax: 12, rirMin: 1, rirMax: 3, restSec: 120, warmupSets: 0 }, notes: '', painFlag: false, sets: marks.map((m, i) => set(`x${i}`, m === null ? null : T0 + m * MIN)) }],
  ...o,
} as unknown as Session)

describe('sesión olvidada', () => {
  it('avisa por inactividad, por duración o por cambio de día, y solo entonces', () => {
    const s = mk([5, 10, null])
    expect(staleReview(s, T0 + 60 * MIN)).toBeNull()
    expect(staleReview(s, T0 + (10 + STALE.idleMin) * MIN)?.why).toBe('idle')
    const late = mk([5], { startedAt: new Date(2026, 11, 20, 23, 30).getTime(), exercises: mk([]).exercises })
    expect(staleReview(late, late.startedAt + 40 * MIN)).toBeNull() // pasa la medianoche entrenando: nada que preguntar
    expect(staleReview(late, late.startedAt + 50 * MIN)?.why).toBe('day')
    const long = mk(Array.from({ length: 25 }, (_, i) => i * 10))
    expect(staleReview(long, T0 + 241 * MIN)?.why).toBe('long')
    expect(staleReview({ ...long, pausedTotalMs: 30 * MIN }, T0 + 241 * MIN)).toBeNull() // la pausa no es entreno
    expect(staleReview({ ...long, reviewedAt: T0 + 235 * MIN }, T0 + 241 * MIN)).toBeNull()
    expect(staleReview({ ...s, backdated: true }, T0 + 9000 * MIN)).toBeNull()
  })
  it('guardar al cerrar la app no cuenta como actividad; tocar algo, sí', () => {
    const now = T0 + 200 * MIN
    expect(staleReview({ ...mk([5]), updatedAt: now }, now)).not.toBeNull()
    expect(staleReview({ ...mk([5]), touchedAt: now - 5 * MIN }, now)).toBeNull()
  })
  it('propone la hora real de la última serie y nunca inventa una', () => {
    const r = staleReview(mk([5, 40, null]), T0 + 733 * MIN)!
    expect([r.totalMin, r.proposedMin]).toEqual([733, 40])
    expect(staleReview(mk([null]), T0 + 733 * MIN)!.proposedMin).toBeNull()
    expect(lastSet(mk([null]))).toBeNull()
  })
  it('continuar cuenta el hueco como pausa y no toca las series', () => {
    const s = mk([5, 40, null])
    const k = keepGoing(s, T0 + 240 * MIN)
    expect(k.pausedTotalMs).toBe(200 * MIN)
    expect(k.exercises).toEqual(s.exercises)
    expect(staleReview(k, T0 + 241 * MIN)).toBeNull()
    // En pausa desde antes: cuenta desde la pausa, no dos veces.
    expect(keepGoing({ ...s, pausedAt: T0 + 50 * MIN }, T0 + 240 * MIN).pausedTotalMs).toBe(190 * MIN)
  })
})

describe('duración de una sesión guardada', () => {
  const odd = mk([10, 20, 40], { status: 'completed', endedAt: T0 + 733 * MIN })
  it('la que se quedó abierta no cuenta para lo habitual, ni se comparte, hasta revisarla', () => {
    expect(oddDuration(odd)).toEqual({ minutes: 733, proposedMin: 40 })
    expect(realMinutes(odd)).toBeNull()
    expect(knownMinutes(odd)).toBeNull()
    expect(shareContent(odd, [odd], SHARE_DEFAULT).stats.some((x) => x.label === 'minutos')).toBe(false)
    expect(oddDuration(mk([10, 20, 60], { status: 'completed', endedAt: T0 + 65 * MIN }))).toBeNull()
  })
  it('corregir hasta la última serie o a mano, y volver a lo de antes', () => {
    const a = withDuration(odd, 40, 'last_set', T0 + 800 * MIN)
    expect(a.endedAt).toBe(T0 + 40 * MIN)
    expect(knownMinutes(a)).toBe(40)
    const b = withDuration({ ...odd, pausedTotalMs: 10 * MIN }, 55, 'typed', T0 + 800 * MIN)
    expect(b.endedAt).toBe(T0 + 65 * MIN)
    expect(knownMinutes(b)).toBe(55)
    expect(realMinutes(b)).toBeNull() // escrita a mano: no está medida
    for (const x of [a, b]) expect(undoDuration(x)).toMatchObject({ endedAt: odd.endedAt })
    expect(undoDuration(b).pausedTotalMs).toBe(10 * MIN)
    expect(undoDuration(a).durationFix).toBeUndefined()
  })
  it('separa total, pausa, activo y el rato entre series', () => {
    expect(timeParts(mk([2, 5, 8, 11], { status: 'completed', endedAt: T0 + 30 * MIN, pausedTotalMs: 6 * MIN }))).toEqual({ total: 30, paused: 6, active: 24, between: 180 })
  })
  it('el reloj y las duraciones se leen en horas', () => {
    expect([formatClock(65), formatClock(3599), formatClock(3600 + 65), formatClock(732 * 60 + 54)]).toEqual(['1:05', '59:59', '1:01:05', '12:12:54'])
    expect([minutesText(1), minutesText(60), minutesText(75), minutesText(733)]).toEqual(['1 min', '1 h', '1 h 15 min', '12 h 13 min'])
  })
})

describe('material de cada sitio', () => {
  it('distingue sin configurar, sin material a propósito y lista de verdad', () => {
    expect(materialState({ equipment: [] })).toBe('unset')
    expect(materialState({ equipment: [], noEquipment: true })).toBe('none')
    expect(materialState({ equipment: ['cable'], noEquipment: true })).toBe('set')
  })
  it('cambiar de sitio no pisa lo ajustado a mano', () => {
    expect(moveLocations(equipmentFor(['gym']), ['gym'], [])).toEqual([])
    expect(moveLocations([], [], ['home'])).toEqual(equipmentFor(['home']))
    const own = equipmentFor(['gym']).filter((x) => x !== 'smith')
    const next = moveLocations(own, ['gym'], ['gym', 'outdoor'])
    expect(next).not.toContain('smith')
    expect(next).toContain('step')
  })
  it('las preselecciones son distintas entre sí y se reconocen aunque cambie el orden', () => {
    for (const p of PRESETS) expect(presetOf([...p.items].reverse())?.id).toBe(p.id)
  })
})

import { searchExercises } from '../../src/domain/search'
import { EXERCISES } from '../../src/domain/catalog/exercises'
import { beforeAfter } from '../../src/domain/beforeAfter'
import { unmarkSet } from '../../src/domain/sessionEdits'
import { unitText } from '../../src/ui/workout/AdjustSheet'

describe('buscador', () => {
  const first = (q: string) => searchExercises(EXERCISES, q)[0]?.id
  it.each([
    ['Press banca', 'press_banca_barra'], ['Pres banca', 'press_banca_barra'], ['Banca', 'press_banca_barra'], ['Curl biceps', 'curl_barra'], ['biceps curl', 'curl_barra'], ['Triceps polea', 'extension_triceps_cuerda'],
    ['Facepull', 'face_pull'], ['Face pull', 'face_pull'], ['Hack', 'sentadilla_hack'], ['Bulgara', 'sentadilla_bulgara'], ['Hip thrust', 'hip_thrust_barra'], ['Peso muerto', 'peso_muerto_convencional'], ['Jalones', 'jalon_pecho'],
    ['Dominadas', 'dominadas'], ['Contractora', 'contractor_pecho'], ['Peck deck', 'contractor_pecho'], ['Press militar', 'press_militar_barra_sentado'], ['Remo maquina', 'remo_maquina'], ['Remo T', 'remo_t'],
    ['Cuadriceps', 'extension_cuadriceps'], ['Femoral', 'curl_femoral_sentado'], ['bench press', 'press_banca_barra'], ['ohp', 'press_militar_barra_sentado'], ['incline bench', 'press_inclinado_mancuernas'], ['domindas', 'dominadas'], ['pierna', 'prensa'],
  ])('«%s» enseña primero %s', (q, id) => expect(first(q)).toBe(id))
  it('gemelos y abdominales enseñan solo lo suyo', () => {
    for (const e of searchExercises(EXERCISES, 'Gemelos').filter((x) => x.pattern !== 'mobility')) expect(e.primary).toContain('calves')
    for (const e of searchExercises(EXERCISES, 'Abdominales').slice(0, 5)) expect(e.primary).toContain('abs')
  })
  it('una palabra de músculo busca lo que lo trabaja, no lo que lo nombra de pasada', () => {
    expect(searchExercises(EXERCISES, 'mancuernas pecho').slice(0, 4).every((e) => e.primary.includes('chest'))).toBe(true)
    expect(searchExercises(EXERCISES, 'pierna').slice(0, 8).every((e) => !e.primary.includes('abs'))).toBe(true)
  })
})

describe('antes y ahora', () => {
  const day = (date: string, kg: number, reps: number, o: Partial<Session['exercises'][number]> = {}, rx: Partial<{ repMin: number; repMax: number }> = {}) => {
    const s = mk([5], { id: date, date, status: 'completed', endedAt: T0 + 60 * MIN })
    s.exercises[0] = { ...s.exercises[0], ...o, prescription: { ...s.exercises[0].prescription!, ...rx }, sets: [set('a', T0, { weightKg: kg, reps })] }
    return { session: s, ex: s.exercises[0], date } as never
  }
  it('60 kg × 8 → 65 kg × 8: +5 kg', () => {
    expect(beforeAfter([day('2026-12-20', 65, 8), day('2026-12-01', 60, 8), day('2026-11-20', 62.5, 6)], '', false)).toMatchObject({ before: '60\u00a0kg × 8', now: '65\u00a0kg × 8', diff: '+5 kg', better: true })
  })
  it('no compara otra máquina, otro rango ni una superserie, y no resume en una cifra lo que cambia por dos lados', () => {
    expect(beforeAfter([day('2026-12-20', 65, 8), day('2026-12-01', 90, 8, { equipmentContext: 'Otra' })], '', false)).toBeNull()
    expect(beforeAfter([day('2026-12-20', 65, 8), day('2026-12-01', 80, 4, {}, { repMin: 4, repMax: 6 })], '', false)).toBeNull()
    expect(beforeAfter([day('2026-12-20', 65, 8), day('2026-12-01', 60, 10)], '', false)).toMatchObject({ diff: null, better: false })
    expect(beforeAfter([day('2026-12-20', 65, 8)], '', false)).toBeNull()
  })
})

describe('deshacer una serie', () => {
  it('devuelve el descanso que ya corría, no uno nuevo ni ninguno', () => {
    const s = mk([5, 7])
    const prev = { startedAt: T0 + 5 * MIN, durationSec: 120, setId: 'x0' }
    expect(unmarkSet({ ...s, rest: { startedAt: T0 + 7 * MIN, durationSec: 120, setId: 'x1', prev } }, 'e', 'x1').rest).toEqual(prev)
    expect(unmarkSet({ ...s, rest: { startedAt: T0 + 7 * MIN, durationSec: 120, setId: 'x1' } }, 'e', 'x1').rest).toBeNull()
  })
})

describe('qué son esos kilos', () => {
  it('dice si es por mancuerna, en total, de ayuda o de lastre', () => {
    const t = (lt: string, field = 'weightKg', smith = false) => unitText({ lt, field, smith } as never)
    expect([t('dumbbell_each'), t('barbell_total'), t('machine'), t('cable'), t('machine', 'weightKg', true), t('assisted', 'assistKg'), t('bodyweight', 'addedKg')]).toEqual(['kg por mancuerna', 'kg en total, con la barra', 'kg que marca la máquina', 'kg en la polea', 'kg en la multipower', 'kg de ayuda', 'kg de lastre'])
  })
})
