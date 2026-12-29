import { describe, expect, it } from 'vitest'
import { jointAngle, len, LEN, poseAt, skeletonAt, sub, type V3 } from '../../src/domain/motion/engine'
import { MOTIONS } from '../../src/domain/motion/poses'
import { getExercise } from '../../src/domain/catalog'
import { clipForExercise } from '../../src/domain/catalog/media'

/** Lo que se puede comprobar con números de las animaciones propias: que el cuerpo es posible y que nada se escurre. */
const all = Object.entries(MOTIONS)
const steps = (id: string) => Array.from({ length: 41 }, (_, i) => skeletonAt(MOTIONS[id], MOTIONS[id].loop ? i / 41 : i / 80))

describe('Animaciones propias (1.18)', () => {
  it('cada una es de un ejercicio que existe y que no tiene vídeo propio', () => {
    for (const [id] of all) { expect(getExercise(id), id).toBeTruthy(); expect(clipForExercise(id), id).toBeUndefined() }
  })
  it('las manos y los pies llegan a su sitio: ninguna postura estira un hueso', () => {
    const bad = all.map(([id]) => [id, Math.max(...steps(id).map((s) => s.miss))] as const).filter(([, m]) => m > 0.004)
    expect(bad).toEqual([])
  })
  it('los huesos miden siempre lo mismo', () => {
    for (const [id] of all) for (const s of steps(id)) for (const k of ['R', 'L'] as const) {
      const d = (a: V3, b: V3) => len(sub(a, b))
      expect(d(s.arms[k].shoulder, s.arms[k].elbow), id).toBeCloseTo(LEN.upperArm, 5)
      expect(d(s.arms[k].elbow, s.arms[k].wrist), id).toBeCloseTo(LEN.forearm, 5)
      expect(d(s.legs[k].hip, s.legs[k].knee), id).toBeCloseTo(LEN.thigh, 5)
      expect(d(s.legs[k].knee, s.legs[k].ankle), id).toBeCloseTo(LEN.shank, 5)
    }
  })
  it('las rodillas no se doblan hacia delante y ninguna articulación se cierra más de lo posible', () => {
    const bad: string[] = []
    for (const [id] of all) for (const s of steps(id)) for (const k of ['R', 'L'] as const) {
      const G = s.legs[k], A = s.arms[k], knee = jointAngle(G.hip, G.knee, G.ankle), elbow = jointAngle(A.shoulder, A.elbow, A.wrist)
      const thigh = sub(G.knee, G.hip), shank = sub(G.ankle, G.knee)
      // Producto vectorial en el lado del cuerpo: positivo, la tibia va hacia atrás.
      const c: V3 = [thigh[1] * shank[2] - thigh[2] * shank[1], thigh[2] * shank[0] - thigh[0] * shank[2], thigh[0] * shank[1] - thigh[1] * shank[0]]
      const back = -(c[0] * s.hipSide[0] + c[1] * s.hipSide[1] + c[2] * s.hipSide[2])
      if (knee < 20 || elbow < 26) bad.push(`${id} ${k} cerrada ${Math.round(knee)}/${Math.round(elbow)}`)
      if (back < -0.03) bad.push(`${id} ${k} rodilla al revés ${back.toFixed(3)}`)
    }
    expect([...new Set(bad.map((b) => b.split(' ').slice(0, 3).join(' ')))]).toEqual([])
  })
  it('nada atraviesa el suelo', () => {
    const bad = all.map(([id]) => [id, Math.min(...steps(id).flatMap((s) => [s.head[1] - 0.09, s.pelvis[1] - 0.07, ...(['R', 'L'] as const).flatMap((k) => [s.legs[k].toe[1], s.legs[k].heel[1], s.legs[k].knee[1] - 0.03, s.arms[k].wrist[1] - 0.02, s.arms[k].elbow[1] - 0.02])]))] as const).filter(([, y]) => y < -0.035)
    expect(bad.map(([id, y]) => `${id} ${y.toFixed(3)}`)).toEqual([])
  })
  it('entre una postura y la siguiente no hay saltos', () => {
    for (const [id, m] of all) {
      const pairs = m.k.map((p, i) => [p, m.k[(i + 1) % m.k.length]] as const).slice(0, m.loop ? undefined : -1)
      for (const [a, b] of pairs) for (const f of ['a', 'l'] as const) {
        const kind = (x: unknown) => (x === undefined ? 'nada' : Array.isArray(x) ? 'angulos' : 'punto')
        expect(kind(a[f]), `${id} ${f}`).toBe(kind(b[f]))
        const g = f === 'a' ? 'a2' : 'l2'
        expect(kind(a[g] ?? a[f]), `${id} ${g}`).toBe(kind(b[g] ?? b[f]))
      }
      expect(poseAt(m, 0)).toEqual(poseAt(m, 1))
    }
  })
})
