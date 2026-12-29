import { EQUIPMENT_LABEL, MUSCLE_LABEL, PATTERN_LABEL } from './catalog/exercises'
import type { Exercise, MuscleId } from './types'

/**
 * Buscador de ejercicios: palabras sueltas en cualquier orden, sin tildes, con sinónimos, músculo y material, y
 * perdonando una errata. Antes se buscaba la frase exacta y «curl biceps» no encontraba «Curl de bíceps».
 */

/** Nombres que se usan en el gimnasio y no están en la ficha. */
const ALIASES: Record<string, string[]> = {
  curl_predicador: ['predicador', 'banco scott'],
  remo_maquina: ['remo máquina', 'remo convergente'],
  contractor_pecho: ['contractora', 'pec deck', 'peck deck', 'mariposa', 'aperturas en máquina'],
  prensa: ['prensa inclinada', 'prensa 45', 'leg press'],
  prensa_sentada: ['prensa horizontal', 'leg press'],
  extension_cuadriceps: ['extensiones de cuádriceps', 'extensión de piernas', 'sillón de cuádriceps', 'leg extension'],
  encogimientos_abdominales: ['abdominales', 'abdominal', 'crunch'],
  crunch_polea: ['abdominales en polea', 'encogimiento en polea'],
  bicicleta_abdominal: ['abdominales bicicleta'],
  elevaciones_piernas: ['abdominales inferiores', 'elevación de piernas', 'leg raise'],
  rueda_abdominal_barra: ['rueda abdominal', 'rodillo abdominal', 'ab wheel', 'abdominales con rueda'],
  extension_triceps_sobre_cabeza: ['copa de tríceps', 'copa a dos manos', 'tríceps tras nuca', 'katana'],
  gemelos_sentado_maquina: ['gemelos sentado', 'sóleo'],
  gemelos_maquina_pie: ['gemelos de pie'],
  jalon_pecho: ['polea al pecho', 'dorsalera', 'lat pulldown'],
  remo_polea_baja: ['remo gironda', 'remo sentado', 'remo en polea', 'seated row'],
  remo_barra_prono: ['remo con barra', 'barbell row', 'bb row', 'remo inclinado'],
  remo_barra_supino: ['remo yates', 'remo supino'],
  remo_mancuerna: ['remo a una mano', 'remo serrucho', 'dumbbell row'],
  elevaciones_laterales: ['laterales', 'vuelos laterales', 'lateral raise'],
  pajaros_tumbado: ['vuelos posteriores', 'deltoides posterior', 'hombro posterior', 'rear delt'],
  zancadas_mancuernas: ['lunges', 'desplantes', 'estocadas'],
  zancadas_barra: ['lunges', 'desplantes', 'estocadas'],
  zancadas_caminando: ['lunges', 'desplantes', 'estocadas'],
  subidas_banco: ['step up', 'subidas al cajón'],
  hip_thrust_barra: ['empuje de cadera', 'puente con barra'],
  peso_muerto_rumano: ['rdl', 'rumano'],
  peso_muerto_rumano_mancuernas: ['rdl', 'rumano'],
  curl_femoral_tumbado: ['femoral tumbado', 'isquios', 'leg curl'],
  curl_femoral_sentado: ['femoral sentado', 'isquios', 'leg curl'],
  abductores_maquina: ['máquina de abrir piernas', 'glúteo medio'],
  aductores_maquina: ['máquina de cerrar piernas'],
  press_banca_multipower: ['smith', 'banca guiada'],
  sentadilla_multipower: ['smith', 'sentadilla guiada'],
  press_inclinado_multipower: ['smith', 'inclinado guiado'],
  hip_thrust_multipower: ['smith'],
  press_pecho_maquina: ['press en máquina', 'chest press'],
  press_hombro_maquina: ['press en máquina', 'shoulder press'],
  press_militar_barra_sentado: ['press militar', 'military press', 'overhead press', 'ohp'],
  press_banca_barra: ['bench press', 'press plano', 'pecho plano', 'banca plana'],
  press_banca_mancuernas: ['dumbbell press', 'db press', 'press plano con mancuernas'],
  press_inclinado_barra: ['incline bench press', 'banca inclinada'],
  press_inclinado_mancuernas: ['incline dumbbell press', 'incline bench', 'press superior'],
  peso_muerto_convencional: ['peso muerto', 'deadlift'],
  dominadas: ['pull up', 'pullups'],
  flexiones: ['push up', 'pushups', 'lagartijas'],
  press_frances: ['skull crusher', 'rompecráneos'],
  curl_martillo: ['hammer curl'],
  cinta: ['correr', 'andar', 'caminar', 'treadmill'],
  curl_barra_z: ['barra ez', 'barra zeta'],
  patada_gluteo_polea: ['glúteo en polea', 'kickback'],
  encogimientos_mancuernas: ['trapecio', 'shrugs'],
}

/** Los más habituales: con el mismo parecido salen antes («remo» enseña el de polea antes que el remo en T). */
export const COMMON = new Set([
  'press_banca_barra', 'press_banca_mancuernas', 'press_inclinado_mancuernas', 'contractor_pecho', 'jalon_pecho', 'remo_polea_baja', 'remo_barra_prono', 'dominadas',
  'sentadilla_barra', 'prensa', 'extension_cuadriceps', 'curl_femoral_sentado', 'peso_muerto_convencional', 'peso_muerto_rumano', 'hip_thrust_barra',
  'press_hombro_mancuernas', 'elevaciones_laterales', 'curl_mancuernas', 'curl_barra', 'curl_martillo', 'extension_triceps_cuerda', 'gemelos_maquina_pie', 'crunch_polea', 'plancha_frontal', 'cinta',
])

/** Otras formas de llamar a cada zona: «pierna» encuentra cuádriceps, isquios, glúteos y gemelos. */
const ZONES: Partial<Record<MuscleId, string[]>> = {
  chest: ['pectoral', 'pecho'],
  back: ['dorsal', 'espalda'],
  shoulders: ['hombro', 'deltoides'],
  biceps: ['brazo'],
  triceps: ['brazo'],
  forearms: ['brazo', 'muñeca', 'agarre'],
  traps: ['trapecio'],
  quads: ['pierna', 'muslo'],
  hamstrings: ['pierna', 'femoral', 'isquios'],
  glutes: ['pierna', 'culo'],
  calves: ['pierna', 'pantorrilla', 'sóleo'],
  adductors: ['pierna'],
  shins: ['pierna', 'tibial'],
  abs: ['abdomen', 'core', 'tronco'],
  obliques: ['abdomen', 'core', 'tronco'],
  lower_back: ['lumbar', 'core'],
}

const STOP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'en', 'con', 'y', 'a', 'al', 'para', 'por', 'un', 'una', 'the', 'of'])

/** Minúsculas, sin tildes ni signos. */
export const plain = (s: string): string => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim()

/** Raíz sencilla: «gemelos» = «gemelo», «extensiones» = «extensión». */
const stem = (w: string): string => (w.length > 5 ? w.replace(/(es|s)$/, '') : w.length > 4 ? w.replace(/s$/, '') : w)

const wordsOf = (s: string): string[] => plain(s).split(' ').filter(Boolean)

export function queryWords(q: string): string[] {
  const all = wordsOf(q)
  const useful = all.filter((w) => !STOP.has(w))
  return useful.length ? useful : all
}

/** Distancia de edición con transposiciones («bicpes» ↔ «biceps» = 1). Corta en cuanto supera `max`. */
export function typoDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev2: number[] = []
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1)
      cur[j] = v
      if (v < best) best = v
    }
    if (best > max) return max + 1
    prev2 = prev
    prev = cur
  }
  return prev[b.length]
}

/** Cuánto se parece una palabra buscada a una palabra de la ficha (0 = nada, 1 = igual). */
function likeness(q: string, w: string, typos: boolean): number {
  if (q === w || stem(q) === stem(w)) return 1
  if (q.length >= 2 && (w.startsWith(q) || stem(w).startsWith(stem(q)))) return 0.8
  if (q.length >= 4 && w.includes(q)) return 0.5
  if (!typos || q.length < 4) return 0
  // Con cuatro letras una errata cambia demasiado («remo» ≠ «femoral»): solo palabras enteras y con la misma inicial.
  if (q.length === 4) return q[0] === w[0] && typoDistance(q, w, 1) <= 1 ? 0.35 : 0
  const tol = q.length >= 8 ? 2 : 1
  const near = Math.min(typoDistance(q, w, tol), typoDistance(q, w.slice(0, q.length), tol), typoDistance(q, w.slice(0, q.length + 1), tol))
  return near <= tol ? 0.35 : 0
}

interface Indexed {
  e: Exercise
  name: string
  phrases: string[]
  fields: { words: string[]; weight: number }[]
}

const cache = new WeakMap<Exercise, Indexed>()
function index(e: Exercise): Indexed {
  const hit = cache.get(e)
  if (hit) return hit
  const x = build(e)
  cache.set(e, x)
  return x
}
/** Palabras que nombran un músculo o una zona, con los músculos a los que se refieren. */
const MUSCLE_WORDS = new Map<string, Set<MuscleId>>()
for (const m of Object.keys(MUSCLE_LABEL) as MuscleId[]) for (const w of [MUSCLE_LABEL[m], ...(ZONES[m] ?? [])].flatMap((x) => plain(x).split(' '))) MUSCLE_WORDS.set(stem(w), (MUSCLE_WORDS.get(stem(w)) ?? new Set()).add(m))

function build(e: Exercise): Indexed {
  const alt = [...e.synonyms, ...(ALIASES[e.id] ?? [])]
  return {
    e,
    name: plain(e.name),
    phrases: alt.map(plain),
    fields: [
      { words: wordsOf(e.name), weight: 10 },
      { words: alt.flatMap(wordsOf), weight: 7 },
      { words: e.primary.flatMap((m) => [MUSCLE_LABEL[m], ...(ZONES[m] ?? [])]).flatMap(wordsOf), weight: 4 },
      { words: [...e.equipment.flatMap((x) => wordsOf(EQUIPMENT_LABEL[x])), ...wordsOf(PATTERN_LABEL[e.pattern])], weight: 3 },
    ],
  }
}

function wordScore(x: Indexed, q: string, typos: boolean): number {
  let best = 0
  for (const f of x.fields) for (const w of f.words) best = Math.max(best, likeness(q, w, typos) * f.weight)
  return best
}

function rank(list: Indexed[], q: string, typos: boolean): Exercise[] {
  const words = queryWords(q)
  const phrase = plain(q)
  const scored: { e: Exercise; score: number; len: number }[] = []
  for (const x of list) {
    let score = 0
    let all = true
    for (const w of words) {
      const s = wordScore(x, w, typos)
      if (!s) {
        all = false
        break
      }
      score += s
    }
    if (!all) continue
    if (x.name.startsWith(phrase)) score += 12
    else if (x.name.includes(phrase)) score += 8
    if (x.phrases.includes(phrase)) score += 12
    // «mancuernas pecho» busca ejercicios de pecho: un remo «con el pecho apoyado» lo nombra, pero no lo trabaja.
    for (const w of words) { const ms = MUSCLE_WORDS.get(stem(w)); if (ms) score += x.e.primary.some((m) => ms.has(m)) ? 3 : -14 }
    if (COMMON.has(x.e.id)) score += 1.5
    scored.push({ e: x.e, score, len: x.name.length })
  }
  return scored.sort((a, b) => b.score - a.score || a.len - b.len || a.e.name.localeCompare(b.e.name, 'es')).map((s) => s.e)
}

/** Ejercicios que cumplen TODAS las palabras, mejores primero. Las erratas solo se perdonan si no hay nada exacto. */
export function searchExercises(list: Exercise[], q: string): Exercise[] {
  if (!queryWords(q).length) return list
  const idx = list.map(index)
  const exact = rank(idx, q, false)
  return exact.length ? exact : rank(idx, q, true)
}

/** Lo más parecido cuando la búsqueda no da nada: los que comparten más palabras. */
export function closestExercises(list: Exercise[], q: string, max = 4): Exercise[] {
  const words = queryWords(q)
  return list.map(index)
    .map((x) => ({ x, score: words.reduce((s, w) => s + wordScore(x, w, true), 0) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.x.name.length - b.x.name.length)
    .slice(0, max)
    .map((r) => r.x.e)
}
