import { expect, it } from 'vitest'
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
it('648 propuestas del generador, idénticas a las de la 1.16', () => {
  const list = profiles()
  expect(list).toHaveLength(648)
  expect(stableHash(JSON.stringify(list.map((p) => { const g = generateRoutine(p); return g.status === 'ok' ? [g.draft.name, g.draft.days, g.draft.schedule, g.draft.familiarization, g.draft.warnings] : g })))).toBe('c1ojvt')
})
it('las 38 plantillas: mismo contenido y mismas recomendaciones en el mismo orden', () => {
  const old = RECIPES.filter((r) => r.code[0] === 'A')
  expect(old).toHaveLength(38)
  expect(stableHash(JSON.stringify(profiles().filter((_, i) => i % 5 === 0).map((p) => [old.map((r) => buildFromRecipe(r, p).draft.days), rankRecipes(p).filter((f) => f.fits).map((f) => f.recipe.code)])))).toBe('lsa3qf')
})
it('las alternativas de cada ejercicio de siempre empiezan igual (a la dominada se le suma la negativa)', () => {
  const ids = [...new Set(RECIPES.filter((r) => r.code[0] === 'A').flatMap((r) => r.sessions.flatMap((s) => s.items.map((i) => i[0]))))].filter((id) => id !== 'dominadas').sort()
  const top = (id: string, out: string[] = []) => alternativesFor(id, defaultProfile(0).equipment, 'intermediate', out).slice(0, 3).map((a) => a.exercise.id)
  const added = EXERCISES_18.map((e) => e.id)
  expect(stableHash(JSON.stringify(ids.map((id) => top(id, added))))).toBe('ppcur9')
  // Las 40 variantes de la 1.18 solo entran entre las tres primeras donde no había tres de la misma función.
  expect(ids.filter((id) => top(id).join() !== top(id, added).join())).toEqual(['elevacion_lateral_maquina', 'elevacion_lateral_polea', 'elevaciones_laterales', 'extension_cuadriceps', 'plancha_frontal', 'plancha_lateral'])
})
