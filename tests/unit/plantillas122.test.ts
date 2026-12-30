import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { getExercise } from '../../src/domain/catalog'
import { directRegions } from '../../src/domain/engine/contribution'
import { RECIPES, buildFromRecipe, rankRecipes, type RecipeBuild } from '../../src/domain/engine/recipes'
import { shownConflicts } from '../../src/domain/hybridWeek'
import { defaultProfile } from '../../src/domain/profile'
import type { Profile, Region } from '../../src/domain/types'

/** 1.22 · repaso de las plantillas: isquios, híbridas y las que se pasan de tiempo. */
const prof = (o: Partial<Profile> = {}): Profile => ({ ...defaultProfile(0), level: 'intermediate', experience: 'intermediate', continuity: 'regular', days: [0, 1, 2, 3, 4, 5, 6], ...o })
const R = (c: string) => RECIPES.find((r) => r.code === c)!
const vol = (b: RecipeBuild, g: Region) => { const v = b.volume.find((x) => x.region === g)!; return [v.direct, v.directDays] }

describe('Plantillas revisadas', () => {
  it('ninguna deja un grupo grande sin series directas, salvo la espalda en casa sin material, que lo explica', () => {
    const none = RECIPES.flatMap((r) => { const b = buildFromRecipe(r, prof()); return (['chest', 'back', 'quads', 'hamstrings', 'glutes'] as Region[]).filter((g) => vol(b, g)[0] === 0).map((g) => `${r.code} ${g}`) })
    expect(none).toEqual(['A24 back'])
    expect(R('A24').limits!.join(' ')).toMatch(/Sin tirón para la espalda.*Casa con mancuernas y banco.*Casa con material mixto.*Parque/)
  })
  it('A24, A25 y A26: seis series de isquios en dos días sin pedir más material', () => {
    for (const c of ['A24', 'A25', 'A26']) expect(vol(buildFromRecipe(R(c), prof()), 'hamstrings'), c).toEqual([6, 2])
    expect(R('A24').equipment).toEqual([])
    expect(R('A25').equipment.sort()).toEqual(['chair', 'low_bar', 'pullup_bar', 'step'])
    for (const id of ['puente_talones_lejos', 'curl_femoral_deslizante']) { expect(getExercise(id)!.equipment).toEqual([]); expect(directRegions(id)).toEqual(['hamstrings']) }
  })
  it('H06 y H07: isquios en dos días; H07 con los tres básicos, dominadas dos veces, un cardio suave y otro exigente', () => {
    const h6 = buildFromRecipe(R('H06'), prof()), h7 = buildFromRecipe(R('H07'), prof())
    expect([R('H06').version, vol(h6, 'hamstrings'), vol(h6, 'quads')]).toEqual([2, [5, 2], [7, 2]])
    expect([R('H07').version, vol(h7, 'hamstrings'), vol(h7, 'chest'), vol(h7, 'back'), vol(h7, 'quads'), vol(h7, 'delt_side')]).toEqual([2, [6, 2], [10, 2], [11, 3], [10, 2], [6, 2]])
    const all = h7.draft.days.flatMap((d) => d.exercises)
    for (const id of ['sentadilla_barra', 'press_banca_barra', 'peso_muerto_convencional']) expect(all.some((e) => e.exerciseId === id && e.prescription.reference && e.prescription.repMax <= 6), id).toBe(true)
    expect(all.filter((e) => e.exerciseId === 'dominadas')).toHaveLength(2)
    expect(all.flatMap((e) => (e.prescription.cardio ? [e.prescription.cardio.intensity] : []))).toEqual(['easy', 'hard'])
    expect(h7.draft.days).toHaveLength(5)
    expect([shownConflicts(h6.draft), shownConflicts(h7.draft)]).toEqual([[], []])
    expect(h7.maxMinutes).toBeLessThanOrEqual(62)
  })
  it('con 60 minutos, ninguna que se pase dice que cabe, y todas dicen por cuánto', () => {
    const over = rankRecipes(prof({ minutesPerSession: 60 })).filter((f) => f.build.maxMinutes > 60)
    expect(over.map((f) => f.recipe.code).sort()).toEqual(['A01', 'A02', 'A14', 'A35', 'H04', 'H05', 'H06', 'H07', 'H10'])
    for (const f of over) { expect(f.reasons.join(' '), f.recipe.code).not.toMatch(/Cabe en/); expect(f.conflicts.find((c) => c.kind === 'time')?.text, f.recipe.code).toMatch(/tienes 60/) }
    for (const min of [30, 45, 60, 75, 90]) for (const f of rankRecipes(prof({ minutesPerSession: min }))) expect(f.reasons.some((x) => x === `Cabe en ${min} min`), `${f.recipe.code} ${min}`).toBe(f.build.maxMinutes <= min)
  })
  it('el documento de la revisión habla de las 50 y no se ha quedado viejo', () => {
    const t = readFileSync('docs/PLANTILLAS-REVISION-122.md', 'utf8')
    for (const r of RECIPES) expect(t, r.code).toContain(`| ${r.code} | ${r.name} (v${r.version}) |`)
    expect(t).not.toMatch(/PENDIENTE/)
  })
})
