import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { getExercise, hasEquipment } from '../../src/domain/catalog'
import { RECIPE_DATA, type RecipeItem } from '../../src/domain/engine/recipes-data'
import { RECIPES, RECIPE_BY_CODE, buildFromRecipe, changeKey, rankRecipes, recipeMatches } from '../../src/domain/engine/recipes'
import { NO_LIMITATIONS, defaultProfile } from '../../src/domain/profile'
import type { EquipmentId, Profile } from '../../src/domain/types'
import { stableHash } from '../../src/domain/util'

/** Parte 4 · las 38 plantillas: la fuente, los controles, a quién se recomienda cada una y los cambios en la vista previa. */

const MID: Partial<Profile> = { level: 'intermediate', experience: 'intermediate', continuity: 'regular' }
const prof = (p: Partial<Profile> = {}): Profile => ({ ...defaultProfile(0), ...MID, ...p })
const R = (code: string) => RECIPE_BY_CODE[code]
const fit = (p: Profile, code: string) => rankRecipes(p).find((f) => f.recipe.code === code)!
const order = (p: Profile) => rankRecipes(p).filter((f) => f.fits).map((f) => f.recipe.code)
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]

const KIND: Record<string, string> = { recovery: 'recupera', easy: 'suave', long: 'larga', steady: 'moderado', intervals: 'intervalos', run_walk: 'corre_anda' }
const cardioSource = (it: RecipeItem) => {
  const c = it[5]!, p = c.intervals
  return `${it[0]} @${KIND[c.kind]} ${p ? `${p.reps}x${p.workSec}/${p.recoverSec}+${p.warmupSec}+${p.cooldownSec}` : `${it[2] / 60}–${it[3] / 60}`}`
}

describe('Fuente y datos', () => {
  it('lo generado coincide, fila a fila, con scripts/plantillas.txt', () => {
    const text = readFileSync('scripts/plantillas.txt', 'utf8').split('\n').filter((l) => !l.startsWith('#')).join('\n').trim()
    const blocks = text.split(/\n\s*\n/)
    expect(blocks).toHaveLength(RECIPE_DATA.length)
    const week = 'LMXJVSD'
    blocks.forEach((b, i) => {
      const lines = b.split('\n'), d = RECIPE_DATA[i]
      expect(lines[0]).toBe(`${d.code} | ${d.title}`)
      expect(lines.filter((l) => /^[LMXJVSD] \| /.test(l))).toEqual(d.sessions.map((s) => `${week[s.weekday]} | ${s.name} | ${s.items.map((it) => (it[5] ? cardioSource(it) : `${it[0]} ${it[1]}×${it[2]}–${it[3]}${it[4] === 's' ? ' s' : ''}`)).join(', ')}`))
      expect(lines.find((l) => l.startsWith('control: '))).toBe(`control: ${Object.entries(d.controls).map(([g, [n, days]]) => `${g} ${n}/${days}`).join(' · ')}`)
    })
  })
  it('las 26 anteriores no han cambiado, salvo A19 y las tres que suben en la 1.22, con el mismo identificador', () => {
    const before: Record<string, string> = { A01: '1yilef5', A02: '1pebnbd', A03: '1rwzce4', A04: 'g0lwig', A05: '96o6u9', A06: '1kb0orl', A07: '1tdflej', A08: '8b4tqc', A09: '1ja998i', A10: '1742qc0', A11: '133t05k', A12: '18fvm1n', A13: '1evzj8i', A14: 'ing8zy', A15: '1u5l86h', A16: 'n6nbuw', A17: 'jdgl4s', A18: 'r52iss', A20: 'wfrgj6', A21: '1o70a1j', A22: '1jmstcw', A23: '1lxzjtm' }
    for (const d of RECIPE_DATA) if (before[d.code]) expect(stableHash(JSON.stringify([d.sessions, d.controls, d.perSession])), d.code).toBe(before[d.code])
    expect([R('A19').id, R('A19').version]).toEqual(['ul5_lower', 2])
    expect(['A24', 'A25', 'A26'].map((x) => [R(x).id, R(x).version])).toEqual([['home_none', 3], ['park2', 2], ['park_calisthenics', 3]])
    const c = (code: string) => { const x = R(code).controls; return [x['cuádriceps'][0], x.isquios[0], x['glúteos'][0]] }
    // Frente a torso/pierna de cuatro días: más cuádriceps e isquios. No se promete más glúteo.
    expect(c('A06')).toEqual([10, 8, 13])
    expect(c('A19')).toEqual([12, 10, 12])
    expect(R('A19').summary).not.toMatch(/glúteo/)
  })
  it('la duración calculada queda como mucho a cinco o diez minutos de la prevista al diseñarlas', () => {
    for (const r of RECIPES.filter((x) => x.minutes)) {
      buildFromRecipe(r, prof({ days: ALL_DAYS })).minutes.forEach((m, i) => {
        expect(Math.abs(m.base.low - r.minutes![i][0]), `${r.code} día ${i}`).toBeLessThanOrEqual(5)
        expect(Math.abs(m.base.high - r.minutes![i][1]), `${r.code} día ${i}`).toBeLessThanOrEqual(10)
      })
    }
  })
  it('las de máquinas no piden barra, banco ni mancuernas', () => {
    for (const code of ['A37', 'A38']) for (const s of R(code).sessions) for (const it of s.items) {
      for (const e of ['barbell', 'rack', 'bench', 'dumbbell', 'ez_bar'] as EquipmentId[]) expect(getExercise(it[0])!.equipment, `${code} ${it[0]}`).not.toContain(e)
    }
  })
})

describe('A quién se recomienda', () => {
  it('A19 solo con prioridad de pierna o glúteos', () => {
    expect(fit(prof({ days: [0, 1, 2, 4, 5] }), 'A19').fits).toBe(false)
    expect(fit(prof({ days: [0, 1, 2, 4, 5], priorityRegions: ['quads'] }), 'A19').fits).toBe(true)
  })
  it('por grupos y el reparto de seis días, solo si se elige ese reparto', () => {
    for (const code of ['A29', 'A30', 'A31']) {
      const f = fit(prof({ days: ALL_DAYS }), code)
      expect(f.fits).toBe(false)
      expect(f.conflicts.map((c) => c.text).join(' ')).toMatch(/solo si eliges ese reparto/)
    }
    expect(fit(prof({ days: ALL_DAYS, splitPref: 'groups' }), 'A29').fits).toBe(true)
    expect(fit(prof({ days: ALL_DAYS, splitPref: 'groups' }), 'A30').fits).toBe(true)
    expect(order(prof({ days: [0, 1, 3, 4], splitPref: 'groups' }))[0]).toBe('A29')
    // A31 pide además seis días y experiencia, y espera a que acabe la adaptación.
    expect(fit(prof({ days: [0, 1, 2, 3, 4, 5], splitPref: 'paired' }), 'A31').fits).toBe(true)
    expect(fit(prof({ days: [0, 1, 2, 3, 4], splitPref: 'paired' }), 'A31').fits).toBe(false)
    expect(fit(prof({ days: [0, 1, 2, 3, 4, 5], splitPref: 'paired', level: 'beginner', experience: 'beginner' }), 'A31').fits).toBe(false)
    expect(fit(prof({ days: [0, 1, 2, 3, 4, 5], splitPref: 'paired', continuity: 'returning' }), 'A31').fits).toBe(false)
  })
  it('una prioridad marcada adelanta la plantilla que la trabaja; sin prioridad, sigue primero la general', () => {
    const base = { days: [0, 1, 3, 4] }
    expect(order(prof(base))[0]).toBe('A06')
    expect(order(prof({ ...base, priorityRegions: ['chest'] }))[0]).toBe('A32')
    expect(order(prof({ ...base, priorityRegions: ['back'] }))[0]).toBe('A33')
    expect(order(prof({ ...base, priorityRegions: ['delt_side'] }))[0]).toBe('A34')
    expect(order(prof({ ...base, priorityRegions: ['biceps'] }))[0]).toBe('A34')
  })
  it('las de mucho volumen nunca se recomiendan solas', () => {
    for (const p of [prof({ days: ALL_DAYS, minutesPerSession: 90 }), prof({ days: [0, 1, 3, 4], minutesPerSession: 90, priorityRegions: ['chest'] })]) for (const code of ['A35', 'A36']) expect(fit(p, code).fits).toBe(false)
  })
  it('sin barra ni banco, las de máquinas y poleas entran', () => {
    const p = prof({ equipment: ['machine', 'cable'], days: [0, 1, 3, 4] })
    expect(order(p)).toContain('A38')
    expect(order(p)).not.toContain('A06')
    expect(order({ ...p, days: [0, 3] })[0]).toBe('A37')
  })
  it('menores y señales de salud: ninguna plantilla de adultos encaja, ni siquiera por enlace directo', () => {
    for (const p of [prof({ ageBand: '14to17' }), prof({ ageBand: 'under14' }), prof({ limitations: { ...NO_LIMITATIONS, cardioMetabolic: true } })]) {
      const fits = rankRecipes(p)
      expect(fits.filter((f) => f.fits)).toEqual([])
      for (const f of fits) expect(f.build.blocked).toBeTruthy()
    }
  })
  it('con 2 a 6 días, gimnasio y 60 min siempre hay una que encaja, cabe y usa esos días o menos', () => {
    for (const level of ['beginner', 'intermediate'] as const) for (const n of [2, 3, 4, 5, 6]) {
      const f = rankRecipes(prof({ level, experience: level, days: ALL_DAYS.slice(0, n) })).find((x) => x.fits && x.build.maxMinutes <= 60)
      expect(f, `${level} ${n} días`).toBeTruthy()
      expect(f!.recipe.sessions.length).toBeLessThanOrEqual(n)
    }
  })
})

describe('Búsqueda con las palabras que usa la gente', () => {
  it.each([
    ['por grupos', ['A29', 'A30']], ['bro split', ['A29', 'A30']], ['arnold', ['A31']], ['hombros brazos', ['A29', 'A30', 'A31', 'A34']], ['maquinas', ['A05', 'A37', 'A38']],
    ['alta frecuencia', ['A27', 'A28']], ['más volumen', ['A35', 'A36']], ['pecho', ['A32']], ['espalda', ['A33']],
  ])('%s', (q, codes) => {
    const found = RECIPES.filter((r) => recipeMatches(r, q)).map((r) => r.code)
    for (const c of codes) expect(found, q).toContain(c)
  })
  it('el nombre de una persona solo está en las palabras de búsqueda, no en el título ni el resumen de otra plantilla', () => {
    expect(RECIPES.filter((r) => /arnold/i.test(r.name))).toEqual([])
  })
})

describe('Cambiar ejercicios en la vista previa', () => {
  const p = prof({ days: [0, 1, 3, 4] })
  it('recalcula cobertura, material y tiempo, y no toca la plantilla original', () => {
    const r = R('A06')
    const before = JSON.stringify(r)
    const base = buildFromRecipe(r, p)
    const di = 0, ii = r.sessions[0].items.findIndex((it) => it[0] === 'press_banca_barra')
    const b = buildFromRecipe(r, p, { changes: { [changeKey(di, ii)]: 'press_banca_mancuernas' } })
    const ids = b.draft.days[0].exercises.map((e) => e.exerciseId)
    expect(ids).toContain('press_banca_mancuernas')
    expect(ids).not.toContain('press_banca_barra')
    expect(b.maxMinutes).not.toBe(base.maxMinutes)
    expect(b.draft.days[0].exercises.find((e) => e.exerciseId === 'press_banca_mancuernas')!.prescription.sets).toBe(r.sessions[0].items[ii][1])
    expect(b.draft.days[0].exercises.find((e) => e.exerciseId === 'press_banca_mancuernas')!.origin?.adaptations?.[0].text).toMatch(/Cambiado por ti: en la plantilla es Press de banca con barra/)
    expect(JSON.stringify(r)).toBe(before)
    expect(JSON.stringify(buildFromRecipe(r, p))).toBe(JSON.stringify(base))
  })
  it('distingue dos apariciones del mismo ejercicio y conserva el hueco aunque otro se quite', () => {
    const r = R('A19')
    const spots = r.sessions.flatMap((s, di) => s.items.map((it, ii) => ({ id: it[0], key: changeKey(di, ii) }))).filter((x) => x.id === 'extension_cuadriceps')
    expect(spots).toHaveLength(3)
    const q = prof({ days: ALL_DAYS, priorityRegions: ['quads'], excludedExercises: ['sentadilla_barra'] })
    const b = buildFromRecipe(r, q, { changes: { [spots[1].key]: 'zancadas_mancuernas' } })
    const left = b.draft.days.flatMap((d) => d.exercises.filter((e) => e.exerciseId === 'extension_cuadriceps'))
    expect(left).toHaveLength(2)
    const changed = b.draft.days.flatMap((d) => d.exercises).find((e) => b.positions[e.uid] === spots[1].key)!
    expect(changed.exerciseId).toBe('zancadas_mancuernas')
    // Cada fila de la vista previa sabe de qué hueco viene.
    for (const e of b.draft.days.flatMap((d) => d.exercises)) expect(b.positions[e.uid]).toMatch(/^\d+-\d+$/)
  })
  it('un cambio a otra unidad usa la dosis del nuevo; uno excluido o desconocido se ignora; si falta material, se bloquea', () => {
    const r = R('A06')
    const at = (id: string) => { for (const [di, s] of r.sessions.entries()) for (const [ii, it] of s.items.entries()) if (it[0] === id) return changeKey(di, ii); throw new Error(id) }
    const plank = buildFromRecipe(r, p, { changes: { [at('plancha_lateral')]: 'crunch_polea' } }).draft.days.flatMap((d) => d.exercises).find((e) => e.exerciseId === 'crunch_polea')!
    expect(plank.prescription.unit ?? 'reps').toBe('reps')
    expect(plank.prescription.repMax).toBeGreaterThan(0)
    const key = at('press_banca_barra')
    for (const to of ['no_existe', 'press_pecho_maquina']) {
      const b = buildFromRecipe(r, { ...p, excludedExercises: ['press_pecho_maquina'] }, { changes: { [key]: to } })
      expect(b.draft.days[0].exercises.map((e) => e.exerciseId)).toContain('press_banca_barra')
    }
    const home = { ...p, equipment: ['dumbbell', 'bench'] as EquipmentId[] }
    const h = buildFromRecipe(R('A22'), home, { changes: { '0-0': 'press_banca_barra' } })
    expect(hasEquipment(home.equipment, getExercise('press_banca_barra')!)).toBe(false)
    expect(h.missing).toContain('barbell')
  })
})
