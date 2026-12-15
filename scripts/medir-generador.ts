/**
 * Mide la propuesta automática en los 504 perfiles de la matriz y en los perfiles difíciles (scripts/perfiles.ts).
 * Uso: npx vite-node scripts/medir-generador.ts [carpeta de otra versión del código]   ·   VER=10 enseña ejemplos.
 * Imprime siempre las mismas cuentas sobre el mismo total, para comparar versiones.
 */
import { resolve } from 'node:path'
import { edge, matrix, type ProfileCase } from './perfiles'

const ROOT = resolve(process.argv[2] ?? '.')
const { generateRoutine } = await import(`${ROOT}/src/domain/engine/generator.ts`)
const { defaultProfile } = await import(`${ROOT}/src/domain/profile.ts`)
const { dayDuration, weeklyRegionVolume } = await import(`${ROOT}/src/domain/engine/analysis.ts`)

const BIG = ['chest', 'back', 'quads', 'hamstrings']
const ROWS = ['pide decidir algo antes', 'falta un grupo grande y no lo dice', 'falta un grupo grande', 'algún día con menos de 3 ejercicios', 'algún día se pasa del tiempo', 'algún día se pasa más del 5 %', 'algún día usa menos del 60 %', 'algún día usa menos del 80 %', 'más de 8 o 12 series directas de un grupo', 'ejercicio repetido el mismo día'] as const

function measure(title: string, cases: ProfileCase[]): void {
  const count = new Map<string, string[]>()
  const add = (k: (typeof ROWS)[number], v: string) => count.set(k, [...(count.get(k) ?? []), v])
  for (const { key, patch } of cases) {
    const p = { ...defaultProfile(0), ...patch }
    const r = generateRoutine(p)
    if (r.status !== 'ok') { add('pide decidir algo antes', key); continue }
    const { days, schedule } = r.draft
    const vol = weeklyRegionVolume({ days, schedule })
    const direct = (g: string): number => vol.find((v: { region: string }) => v.region === g)?.direct ?? 0
    const missing = BIG.filter((g) => direct(g) === 0)
    if (missing.length) {
      add('falta un grupo grande', `${key}:${missing.join('+')}`)
      if (!/espalda|isquio|pecho|sentadilla|bisagra/i.test([...r.notices, ...r.draft.warnings].join(' '))) add('falta un grupo grande y no lo dice', key)
    }
    const mins: number[] = days.map((d: never) => dayDuration(d).minutes)
    const sizes: number[] = days.map((d: { exercises: unknown[] }) => d.exercises.length)
    const max = Math.max(...mins), min = Math.min(...mins)
    if (sizes.some((x) => x < 3)) add('algún día con menos de 3 ejercicios', `${key}:${sizes.join('/')}`)
    if (max > p.minutesPerSession) add('algún día se pasa del tiempo', `${key}:${Math.round(max)}`)
    if (max > p.minutesPerSession * 1.05) add('algún día se pasa más del 5 %', `${key}:${Math.round(max)}`)
    if (min < p.minutesPerSession * 0.6) add('algún día usa menos del 60 %', `${key}:${mins.map(Math.round).join('/')}`)
    if (min < p.minutesPerSession * 0.8) add('algún día usa menos del 80 %', key)
    const cap = p.level === 'intermediate' ? 12 : 8
    const over = BIG.filter((g) => direct(g) > cap)
    if (over.length) add('más de 8 o 12 series directas de un grupo', `${key}:${over.map((g) => `${g} ${direct(g)}`).join('+')}`)
    if (days.some((d: { exercises: { exerciseId: string }[] }) => new Set(d.exercises.map((e) => e.exerciseId)).size !== d.exercises.length)) add('ejercicio repetido el mismo día', key)
  }
  console.log(`\n${title}: ${cases.length} perfiles`)
  for (const k of ROWS) console.log(`  ${k}: ${count.get(k)?.length ?? 0}${process.env.VER && count.get(k) ? `  → ${count.get(k)!.slice(0, Number(process.env.VER)).join(' , ')}` : ''}`)
}

measure('Matriz de gimnasio', matrix())
measure('Perfiles difíciles', edge())
