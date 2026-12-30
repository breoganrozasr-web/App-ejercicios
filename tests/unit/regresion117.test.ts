import { breathe } from './breathe'
import { expect, it } from 'vitest'
import { EXERCISES_22 } from '../../src/domain/catalog/exercises22'
import { HOME_BASIC_EQUIPMENT, OUTDOOR_EQUIPMENT } from '../../src/domain/catalog'
import { EXERCISES_18 } from '../../src/domain/catalog/exercises18'
import { alternativesFor } from '../../src/domain/engine/substitution'
import { generateRoutine } from '../../src/domain/engine/generator'
import { RECIPES, buildFromRecipe, rankRecipes } from '../../src/domain/engine/recipes'
import { defaultProfile } from '../../src/domain/profile'
import type { Profile } from '../../src/domain/types'
import { stableHash } from '../../src/domain/util'

/**
 * Sin modalidad elegida, todo sigue como en la 1.16: el generador, el orden de las 38 plantillas y lo que lleva cada una. Los
 * números se calcularon pasando este mismo archivo contra la 1.16.0 publicada (222245c), no contra este código.
 */
const profiles = (): Profile[] => {
  const out: Profile[] = []
  for (const level of ['beginner', 'returning', 'intermediate'] as const) for (const goal of ['strength', 'hypertrophy', 'mixed', 'general'] as const) for (const days of [[0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [5, 6], [0, 1, 2, 3, 4, 5]]) for (const minutesPerSession of [30, 60, 90]) for (const place of ['gym', 'home', 'park'] as const) {
    const base = defaultProfile(0)
    out.push({ ...base, level, goal, days, minutesPerSession, ...(place === 'gym' ? {} : place === 'home' ? { locations: ['home'], equipment: HOME_BASIC_EQUIPMENT } : { locations: ['outdoor'], equipment: OUTDOOR_EQUIPMENT }) })
  }
  return out
}
const hash = async (list: Profile[]) => {
  const out: unknown[] = []
  for (const [i, p] of list.entries()) { await breathe(i, 25); const g = generateRoutine(p); out.push(g.status === 'ok' ? [g.draft.name, g.draft.days, g.draft.schedule, g.draft.familiarization, g.draft.warnings] : g) }
  return stableHash(JSON.stringify(out))
}
it('músculo y condición general, sin prioridades: 324 propuestas idénticas a las de la 1.16', async () => {
  // Este número sale igual pasando el archivo contra la 1.21.1 publicada (2ef70f4): la 1.22 no toca lo que ya estaba bien.
  const list = profiles().filter((p) => p.goal === 'hypertrophy' || p.goal === 'general')
  expect(list).toHaveLength(324)
  expect(await hash(list)).toBe('1gw0mts')
})
it('fuerza y fuerza con músculo: 324 propuestas nuevas de la 1.22, fijadas para que no cambien sin querer', async () => {
  // Hasta la 1.21 era «1lv9kk2»: cambia a propósito (motores122.test.ts dice en qué).
  const list = profiles().filter((p) => p.goal === 'strength' || p.goal === 'mixed')
  expect(list).toHaveLength(324)
  expect(await hash(list)).toBe('117f4kv')
})
it('35 de las 38 plantillas: mismo contenido que en la 1.21; las recomendaciones, en el mismo orden', async () => {
  // A24, A25 y A26 tienen versión nueva en la 1.22 (plantillas122.test.ts).
  const old = RECIPES.filter((r) => r.code[0] === 'A' && !['A24', 'A25', 'A26'].includes(r.code))
  expect(old).toHaveLength(35)
  const list = profiles().filter((_, i) => i % 5 === 0), built: unknown[] = [], ranked: unknown[] = []
  for (const [i, p] of list.entries()) { await breathe(i, 10); built.push(old.map((r) => buildFromRecipe(r, p).draft.days)); ranked.push(rankRecipes(p).filter((f) => f.fits).map((f) => f.recipe.code)) }
  expect(stableHash(JSON.stringify(built))).toBe('1olt45n')
  expect(stableHash(JSON.stringify(ranked))).toBe('1rghz87')
})
it('las alternativas de cada ejercicio de siempre empiezan igual (a la dominada se le suma la negativa)', () => {
  const ids = [...new Set(RECIPES.filter((r) => r.code[0] === 'A').flatMap((r) => r.sessions.flatMap((s) => s.items.map((i) => i[0]))))].filter((id) => id !== 'dominadas' && !EXERCISES_22.some((e) => e.id === id)).sort()
  const top = (id: string, out: string[] = []) => alternativesFor(id, defaultProfile(0).equipment, 'intermediate', out).slice(0, 3).map((a) => a.exercise.id)
  const added = [...EXERCISES_18, ...EXERCISES_22].map((e) => e.id)
  expect(stableHash(JSON.stringify(ids.map((id) => top(id, added))))).toBe('ppcur9')
  // Las 40 variantes de la 1.18 solo entran entre las tres primeras donde no había tres de la misma función.
  expect(ids.filter((id) => top(id).join() !== top(id, added).join())).toEqual(['elevacion_lateral_maquina', 'elevacion_lateral_polea', 'elevaciones_laterales', 'extension_cuadriceps', 'plancha_frontal', 'plancha_lateral'])
})
