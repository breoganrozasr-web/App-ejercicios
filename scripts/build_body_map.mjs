// Genera src/ui/components/bodyPaths.ts a partir de los contornos de react-muscle-highlighter 1.2.0 (MIT, © 2024 My Muscle
// Contributors). Uso: node scripts/build_body_map.mjs <carpeta dist/esm/assets del paquete>
import fs from 'node:fs'
const dir = process.argv[2]
const load = (f) => { const s = fs.readFileSync(`${dir}/${f}`, 'utf8').replace(/export const \w+ =/, 'globalThis.X =').replace(/\/\/# source.*/, ''); (0, eval)(s); return globalThis.X }
const F = load('bodyFront.js'), B = load('bodyBack.js')
const FRONT = { trapezius: ['trap_up'], deltoids: ['delt_front'], chest: ['pec_stern'], triceps: ['tri_long'], biceps: ['biceps'], forearm: ['brachioradialis', 'fore_flex', 'fore_flex'], abs: ['abs', 'abs', 'abs', 'abs'], obliques: ['serratus', 'serratus', 'obliques', 'serratus', 'obliques', 'obliques', 'obliques', 'obliques'], adductors: ['adductors', null, 'adductors'], quadriceps: ['rectus_femoris', 'vasti', 'vasti'], tibialis: ['tibialis'], calves: ['soleus', 'gastrocnemius'] }
const BACK = { trapezius: ['trap_up'], deltoids: ['delt_rear'], 'upper-back': ['cuff', 'teres', 'lats'], triceps: ['tri_lat', 'tri_long', 'tri_lat'], forearm: ['fore_ext', 'fore_ext', 'fore_ext', 'fore_flex'], 'lower-back': ['erectors', 'obliques'], gluteal: ['glute_med', 'glute_max'], adductors: ['adductors'], hamstring: ['hamstrings', 'hamstrings', 'hamstrings', 'vasti'], calves: ['gastrocnemius', 'gastrocnemius', 'soleus', 'soleus'] }
const seen = new Set()
const list = (body, map) => {
  const muscles = [], rest = [], mid = []
  for (const p of body) {
    for (const d of p.path.common ?? []) mid.push(d)
    ;(p.path.right ?? []).forEach((d, i) => {
      const m = map[p.slug]?.[i]; if (map[p.slug]) seen.add(p.slug)
      if (m) muscles.push([m, d]); else rest.push(d)
    })
  }
  return { muscles, rest, mid }
}
const f = list(F, FRONT), b = list(B, BACK)
for (const k of [...Object.keys(FRONT), ...Object.keys(BACK)]) if (!seen.has(k)) throw new Error(`No está ${k}`)
// Un músculo dibujado de una pieza y repartido en porciones con un recorte: [porción, polígono].
const split = (l, from, parts) => { const i = l.findIndex(([m]) => m === from), d = l[i][1]; l.splice(i, 1, ...parts.map(([m, clip]) => [m, d, clip])) }
split(f.muscles, 'pec_stern', [['pec_stern', '360,349 482,392 482,450 360,450'], ['pec_clav', '360,300 482,300 482,389 360,346']])
split(f.muscles, 'delt_front', [['delt_front', '440,295 503,295 507,410 440,410'], ['delt_side', '505,295 545,295 545,410 509,410']])
split(b.muscles, 'trap_up', [['trap_up', '1080,290 1180,290 1180,343 1080,343'], ['trap_mid', '1080,345.5 1180,345.5 1180,398 1080,398'], ['trap_low', '1080,400.5 1180,400.5 1180,490 1080,490']])
split(b.muscles, 'delt_rear', [['delt_rear', '1180,300 1230,300 1238,410 1180,410'], ['delt_side', '1232.5,300 1270,300 1270,410 1240.5,410']])
// Dibujos propios: lo que falta en los contornos y lo profundo, que va con línea discontinua por encima.
f.muscles.push(['brachialis', 'M549 446Q556 462 558 480Q558 494 553 500Q547 494 548.500 478Q550 462 549 446z'], ['glute_med', 'M464 634Q476 655 479 684Q479 698 474 706Q466 690 460 668Q459 648 464 634z'])
const deep = {
  front: [['transverse', 'M374 512Q418 520 462 508L460 588Q418 604 374 600z'], ['hip_flexors', 'M424 612Q440 640 414 690Q402 716 392 730Q392 700 402 668Q410 636 424 612z']],
  back: [['rhomboids', 'M1097 338L1142 358Q1150 384 1139 410L1097 378z'], ['tri_med', 'M1234 470Q1243 482 1242 504Q1240 524 1234 532Q1228 514 1229 494Q1230 478 1234 470z']],
}
const js = (x) => JSON.stringify(x)
const out = `import type { Fine } from '../../domain/catalog/anatomyFine'

/**
 * Generado con scripts/build_body_map.mjs: no se edita a mano. Contornos de react-muscle-highlighter 1.2.0, licencia MIT,
 * © 2024 My Muscle Contributors (texto completo en public/LICENSES/react-muscle-highlighter-MIT.txt). El reparto en porciones, el
 * braquial, el abductor de delante y las capas profundas son dibujo propio. Solo va el lado derecho: el otro es su reflejo.
 */
export type Piece = readonly [fine: Fine, d: string, clip?: string]
export interface Figure { axis: number; muscles: Piece[]; deep: Piece[]; rest: string[]; mid: string[] }
export const FRONT: Figure = { axis: 364, muscles: ${js(f.muscles)}, deep: ${js(deep.front)}, rest: ${js(f.rest)}, mid: ${js(f.mid)} }
export const BACK: Figure = { axis: 1087, muscles: ${js(b.muscles)}, deep: ${js(deep.back)}, rest: ${js(b.rest)}, mid: ${js(b.mid)} }
`
fs.writeFileSync(new URL('../src/ui/components/bodyPaths.ts', import.meta.url), out)
console.log(out.length, f.mid.length, b.mid.length)
