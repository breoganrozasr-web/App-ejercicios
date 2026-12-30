import { readFileSync, writeFileSync } from 'node:fs'
import { getExercise } from '../src/domain/catalog'
import { dayDuration, recoveryOverlaps } from '../src/domain/engine/analysis'
import { REGION_LABEL } from '../src/domain/engine/contribution'
import { shorten } from '../src/domain/engine/fitTime'
import { RECIPES, buildFromRecipe, type Recipe } from '../src/domain/engine/recipes'
import { shownConflicts } from '../src/domain/hybridWeek'
import { defaultProfile } from '../src/domain/profile'
import type { Region } from '../src/domain/types'
import { WEEKDAY_SHORT } from '../src/domain/util'

/** Repaso deportivo de las 50 plantillas (1.22). Las cifras salen del código; los veredictos, de scripts/revision-plantillas.json. */
const V = JSON.parse(readFileSync(new URL('./revision-plantillas.json', import.meta.url), 'utf8')) as Record<string, string>
const p = { ...defaultProfile(0), level: 'intermediate' as const, experience: 'intermediate' as const, continuity: 'regular' as const, days: [0, 1, 2, 3, 4, 5, 6] }
const BIG: Region[] = ['chest', 'back', 'quads', 'hamstrings', 'glutes']
const n = (x: number) => String(x).replace('.', ',')
export function facts(r: Recipe) {
  const b = buildFromRecipe(r, p), vol = (g: Region) => b.volume.find((v) => v.region === g)!
  const flags: string[] = []
  for (const g of BIG) { const v = vol(g); if (!v.direct) flags.push(`${REGION_LABEL[g].toLowerCase()} sin series directas`); else if (v.directDays === 1 && r.sessions.length > 2) flags.push(`${REGION_LABEL[g].toLowerCase()} un solo día`) }
  for (const d of b.draft.days) {
    const pat = new Map<string, number>()
    for (const e of d.exercises) { const x = getExercise(e.exerciseId)!; pat.set(x.pattern, (pat.get(x.pattern) ?? 0) + 1) }
    for (const [k, c] of pat) if (c >= 3 && !['core_stab', 'core_flex', 'mobility', 'cardio'].includes(k)) flags.push(`«${d.name}»: ${c} ejercicios del mismo gesto`)
    const kinds = d.exercises.map((e) => getExercise(e.exerciseId)!).filter((x) => !['cardio', 'mobility'].includes(x.pattern)), lastBig = kinds.map((x) => x.category === 'compound').lastIndexOf(true), firstIso = kinds.findIndex((x) => x.category !== 'compound')
    if (firstIso >= 0 && firstIso < lastBig) flags.push(`«${d.name}»: un aislamiento antes que un multiarticular`)
  }
  const over = recoveryOverlaps(b.draft, BIG)
  if (over.length) flags.push(`días seguidos: ${over.map((o) => `${WEEKDAY_SHORT[o.a]}${WEEKDAY_SHORT[o.b]} ${o.regions.map((x) => REGION_LABEL[x].toLowerCase()).join(' y ')}`).join('; ')}`)
  for (const c of shownConflicts(b.draft)) flags.push(c.text)
  const cut = shorten(b.draft.days, 60)
  return { b, vol, flags, max: b.maxMinutes, short: b.maxMinutes > 60 ? Math.max(...cut.days.map((d) => dayDuration(d).minutes)) : null, rest: [...new Set(b.draft.days.flatMap((d) => d.exercises.filter((e) => getExercise(e.exerciseId)?.category === 'compound').map((e) => e.prescription.restSec)))].sort((a, c) => a - c) }
}
const out = ['# Las 50 plantillas, una a una (1.22)', '', 'Generado con `npx vite-node scripts/revision-plantillas.ts`. Las cifras salen del código; el veredicto es una lectura editorial de Forja, **no la de un entrenador**. Directas por semana y, tras «+», media serie por cada una de ayuda. «Días» son los que llevan trabajo directo.', '',
  '| Código | Plantilla | Pecho | Espalda | Cuádriceps | Isquios | Glúteos | Días P/E/C/I/G | Sesión más larga | Con 60 min | Descanso en multiarticulares | Qué salta al repasarla | Veredicto |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|']
for (const r of RECIPES) {
  const f = facts(r), cell = (g: Region) => { const v = f.vol(g); return `${v.direct}${v.secondary ? ` + ${n(v.secondary / 2)}` : ''}` }
  if (!V[r.code]) console.log('falta veredicto', r.code, f.max, f.flags.join(' | '))
  out.push(`| ${r.code} | ${r.name} (v${r.version}) | ${BIG.map(cell).join(' | ')} | ${BIG.map((g) => f.vol(g).directDays).join('/')} | ${f.max} min | ${f.short === null ? 'cabe' : `se pasa por ${f.max - 60}; versión corta, ${f.short} min`} | ${f.rest.map((x) => `${x} s`).join(', ')} | ${f.flags.join('. ') || 'nada'} | ${V[r.code] ?? 'PENDIENTE'} |`)
}
const extra = readFileSync(new URL('./revision-plantillas.md', import.meta.url), 'utf8')
writeFileSync('docs/PLANTILLAS-REVISION-122.md', `${out.join('\n')}\n\n${extra}`)
