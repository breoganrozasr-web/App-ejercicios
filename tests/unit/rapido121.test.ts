import { describe, expect, it } from 'vitest'
import { shareSession } from '../../src/domain/share'
import type { Session } from '../../src/domain/types'

const s = { id: 's', notes: '', rest: { startedAt: 1, durationSec: 90 }, readiness: undefined, exercises: [0, 1, 2].map((i) => ({ uid: `u${i}`, exerciseId: `e${i}`, notes: '', painFlag: false, sets: [0, 1].map((k) => ({ id: `${i}${k}`, completed: false, weightKg: null, rir: null })) })) } as unknown as Session

describe('Piezas que no cambian al marcar una serie', () => {
  it('solo el ejercicio tocado es nuevo; el resultado vale lo mismo, valor a valor', () => {
    const next = structuredClone(s)
    next.exercises[1].sets[0].completed = true
    const out = shareSession(s, next)
    expect(out).toEqual(next)
    expect(JSON.stringify(out)).toBe(JSON.stringify(next))
    expect(out.exercises[0]).toBe(s.exercises[0])
    expect(out.exercises[2]).toBe(s.exercises[2])
    expect(out.exercises[1]).not.toBe(s.exercises[1])
    expect(out.rest).toBe(s.rest)
  })
  it('null, 0, vacío y «sin clave» no se confunden', () => {
    for (const v of [0, '', false, undefined]) {
      const next = structuredClone(s)
      ;(next.exercises[0].sets[0] as unknown as Record<string, unknown>).rir = v
      expect(shareSession(s, next).exercises[0].sets[0].rir).toBe(v)
    }
    const less = structuredClone(s)
    delete (less.exercises[0].sets[0] as unknown as Record<string, unknown>).rir
    expect('rir' in shareSession(s, less).exercises[0].sets[0]).toBe(false)
  })
  it('cambiar el orden, quitar o añadir se respeta', () => {
    const next = structuredClone(s)
    next.exercises = [next.exercises[2], next.exercises[0]]
    expect(shareSession(s, next).exercises.map((e) => e.uid)).toEqual(['u2', 'u0'])
    expect(shareSession(s, structuredClone(s)).exercises).toBe(s.exercises)
  })
})
