import type { EquipmentId, Exercise, Pattern } from '../types'

/** Lo que conserva una alternativa del mismo tipo de movimiento. */
const KEEPS: Partial<Record<Pattern, string>> = {
  push_h: 'Mismo empuje de pecho', push_v: 'Mismo empuje de hombro', chest_iso: 'Misma apertura de pecho',
  pull_v: 'Mismo tirón desde arriba', pull_h: 'Mismo remo', lats_iso: 'También dorsal sin bíceps', traps: 'Mismo gesto de hombros',
  shoulder_lat: 'Misma elevación lateral', shoulder_rear: 'También hombro posterior',
  biceps: 'También bíceps', triceps: 'También tríceps', forearms: 'También antebrazo',
  squat: 'Mismos músculos de pierna', lunge: 'También una pierna cada vez', knee_ext: 'Misma extensión de rodilla', knee_flex: 'Misma flexión de rodilla',
  hinge: 'Misma bisagra de cadera', glute: 'Misma extensión de cadera', back_ext: 'También zona lumbar y glúteo', hip_abd: 'También abre la cadera', hip_add: 'También cierra la cadera',
  calves: 'También gemelos', shins: 'También espinilla', core_flex: 'También abdomen', core_stab: 'También aguantar la postura', cardio: 'También cardio', power: 'También potencia', mobility: 'También movilidad',
}

/** Cuando cambia el tipo de movimiento, qué cambia: compartir músculo no basta para que sea lo mismo. */
const CHANGES: Record<string, string> = {
  'knee_flex>hinge': 'Cambia doblar la rodilla por inclinarte desde la cadera',
  'hinge>knee_flex': 'Cambia inclinarte desde la cadera por doblar la rodilla',
  'hinge>glute': 'Más glúteo y menos isquios',
  'hinge>back_ext': 'Parecido, con menos carga',
  'glute>hinge': 'Más isquios y espalda',
  'pull_v>pull_h': 'Tiras hacia ti, no desde arriba',
  'pull_h>pull_v': 'Tiras desde arriba, no hacia ti',
  'push_h>push_v': 'Pasa de pecho a hombro',
  'push_v>push_h': 'Pasa de hombro a pecho',
  'chest_iso>push_h': 'Añade tríceps: ya no es solo pecho',
  'squat>lunge': 'Parecido, una pierna cada vez',
  'lunge>squat': 'Parecido, con las dos piernas',
  'knee_ext>squat': 'Añade glúteo: ya no es solo cuádriceps',
  'core_flex>core_stab': 'Aguantas la postura en vez de doblarte',
  'core_stab>core_flex': 'Te doblas en vez de aguantar la postura',
}

const HOW: [EquipmentId, string][] = [
  ['smith', 'en multipower'], ['cable', 'en polea'], ['machine', 'en máquina'], ['barbell', 'con barra'], ['ez_bar', 'con barra Z'], ['dumbbell', 'con mancuernas'], ['bands', 'con banda'],
  ['dip_bars', 'en paralelas'], ['pullup_bar', 'en barra de dominadas'], ['low_bar', 'en una barra baja'], ['ab_wheel', 'con rueda'], ['hyper_bench', 'en el banco de hiperextensiones'],
]

const INCLINE = new Set(['press_inclinado_barra', 'press_inclinado_mancuernas', 'press_inclinado_maquina', 'press_inclinado_multipower', 'flexiones_pies_elevados'])
const CHEST_SUPPORTED = new Set(['remo_maquina', 'remo_pecho_apoyado', 'remo_alto_maquina'])
const DIPS = new Set(['fondos_asistidos', 'fondos_paralelas', 'fondos_entre_bancos'])
/** Mismo movimiento, pero bastante más duro: no es un cambio fácil. */
export const MUCH_HARDER = new Set(['curl_nordico', 'rueda_abdominal', 'rueda_abdominal_barra'])

/** Detalle que distingue variantes del mismo movimiento (y que se intenta conservar al cambiar). */
export function variantTrait(id: string): string | null {
  return INCLINE.has(id) ? 'inclinado' : CHEST_SUPPORTED.has(id) ? 'con el pecho apoyado' : DIPS.has(id) ? 'fondos' : null
}

/** Con qué se hace, dicho corto: «en polea», «con mancuernas», «con tu peso». */
export function mainImplement(ex: Pick<Exercise, 'equipment'>): string {
  return HOW.find(([eq]) => ex.equipment.includes(eq))?.[1] ?? 'con tu peso'
}

/** Por qué se propone, en una línea: qué conserva o qué cambia, y con qué se hace. */
export function swapReason(from: Exercise, to: Exercise): string {
  if (DIPS.has(from.id) && DIPS.has(to.id)) return `También fondos, ${to.id === 'fondos_asistidos' ? 'con ayuda de la máquina' : to.id === 'fondos_paralelas' ? 'sin ayuda' : 'con las manos en un banco'}`
  if (DIPS.has(from.id) && to.pattern === 'push_h') return `También pecho y tríceps ${mainImplement(to)}`
  if (from.pattern !== to.pattern) return CHANGES[`${from.pattern}>${to.pattern}`] ?? 'Parecido, pero no trabaja lo mismo'
  const keeps = KEEPS[to.pattern] ?? 'Mismo movimiento'
  if (to.pattern === 'cardio' || to.pattern === 'power' || to.pattern === 'mobility') return keeps
  const trait = variantTrait(to.id)
  return `${keeps} ${mainImplement(to)}${trait && trait !== 'fondos' ? `, ${trait}` : ''}`
}
