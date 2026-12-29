import type { Exercise, Pattern } from '../types'
import { anatomyOf, type AnatRegion, type AnatRole } from './anatomy'

/**
 * Mapa anatómico detallado (1.18). Es DESCRIPTIVO: dice qué músculo hace qué, no cuánto se activa ni cuánto crece, y no interviene en
 * el recuento de series (engine/contribution.ts), que sigue con sus grupos y sus versiones. Parte de los grupos de anatomy.ts y los
 * reparte en porciones según la articulación que se mueve. Orientación funcional: OpenStax, Anatomy and Physiology 2e (S04).
 */
export type Fine =
  | 'pec_clav' | 'pec_stern' | 'serratus'
  | 'lats' | 'trap_up' | 'trap_mid' | 'trap_low' | 'rhomboids' | 'teres' | 'cuff' | 'erectors'
  | 'delt_front' | 'delt_side' | 'delt_rear'
  | 'biceps' | 'brachialis' | 'brachioradialis' | 'tri_long' | 'tri_lat' | 'tri_med' | 'fore_flex' | 'fore_ext'
  | 'abs' | 'obliques' | 'transverse'
  | 'rectus_femoris' | 'vasti' | 'hamstrings' | 'glute_max' | 'glute_med' | 'adductors' | 'hip_flexors' | 'gastrocnemius' | 'soleus' | 'tibialis'

export interface FineInfo {
  name: string
  /** Región del esquema por grupos a la que pertenece. */
  group: AnatRegion
  /** Qué hace, para la ficha del músculo. */
  does: string
  where: 'front' | 'back' | 'both'
  /** Está debajo de otro músculo: en el dibujo va con línea discontinua. */
  deep?: string
}

export const FINE: Record<Fine, FineInfo> = {
  pec_clav: { name: 'Pecho, parte alta (clavicular)', group: 'chest', where: 'front', does: 'Lleva el brazo hacia arriba y al centro.' },
  pec_stern: { name: 'Pecho, parte media y baja (esternocostal)', group: 'chest', where: 'front', does: 'Lleva el brazo al centro y hacia abajo.' },
  serratus: { name: 'Serrato anterior', group: 'chest', where: 'front', does: 'Adelanta la paletilla y la gira al subir el brazo.' },
  lats: { name: 'Dorsal ancho', group: 'lats', where: 'back', does: 'Baja el brazo y lo lleva atrás.' },
  trap_up: { name: 'Trapecio superior', group: 'upper_back', where: 'both', does: 'Sube el hombro y ayuda a girar la paletilla.' },
  trap_mid: { name: 'Trapecio medio', group: 'upper_back', where: 'back', does: 'Junta las paletillas.' },
  trap_low: { name: 'Trapecio inferior', group: 'upper_back', where: 'back', does: 'Baja la paletilla y la gira al subir el brazo.' },
  rhomboids: { name: 'Romboides', group: 'upper_back', where: 'back', does: 'Junta las paletillas.', deep: 'Está debajo del trapecio.' },
  teres: { name: 'Redondo mayor', group: 'lats', where: 'back', does: 'Ayuda al dorsal a bajar el brazo.' },
  cuff: { name: 'Infraespinoso y redondo menor', group: 'upper_back', where: 'back', does: 'Gira el brazo hacia fuera y sujeta el hombro.' },
  erectors: { name: 'Erectores y zona lumbar', group: 'lower_back', where: 'back', does: 'Estira la espalda y la mantiene recta.' },
  delt_front: { name: 'Hombro anterior', group: 'delt_front', where: 'front', does: 'Sube el brazo al frente.' },
  delt_side: { name: 'Hombro lateral', group: 'delt_side', where: 'both', does: 'Separa el brazo del cuerpo.' },
  delt_rear: { name: 'Hombro posterior', group: 'delt_rear', where: 'back', does: 'Abre el brazo hacia atrás.' },
  biceps: { name: 'Bíceps braquial', group: 'biceps', where: 'front', does: 'Dobla el codo y gira la palma hacia arriba.' },
  brachialis: { name: 'Braquial', group: 'biceps', where: 'front', does: 'Dobla el codo con cualquier agarre.', deep: 'Está en su mayor parte debajo del bíceps.' },
  brachioradialis: { name: 'Braquiorradial', group: 'forearms', where: 'front', does: 'Dobla el codo, sobre todo con la palma de lado o hacia abajo.' },
  tri_long: { name: 'Tríceps, cabeza larga', group: 'triceps', where: 'back', does: 'Estira el codo y ayuda a llevar el brazo atrás.' },
  tri_lat: { name: 'Tríceps, cabeza lateral', group: 'triceps', where: 'back', does: 'Estira el codo.' },
  tri_med: { name: 'Tríceps, cabeza medial', group: 'triceps', where: 'back', does: 'Estira el codo.', deep: 'Está casi toda debajo de las otras dos.' },
  fore_flex: { name: 'Flexores del antebrazo', group: 'forearms', where: 'both', does: 'Cierran la mano y doblan la muñeca hacia la palma.' },
  fore_ext: { name: 'Extensores del antebrazo', group: 'forearms', where: 'back', does: 'Llevan la muñeca hacia atrás y la mantienen firme.' },
  abs: { name: 'Recto abdominal', group: 'abs', where: 'front', does: 'Acerca las costillas a la pelvis.' },
  obliques: { name: 'Oblicuos', group: 'obliques', where: 'both', does: 'Giran e inclinan el tronco, o evitan que gire.' },
  transverse: { name: 'Transverso', group: 'abs', where: 'front', does: 'Rodea la cintura y da firmeza al tronco.', deep: 'Es la capa más profunda del abdomen.' },
  rectus_femoris: { name: 'Recto femoral', group: 'quads', where: 'front', does: 'Estira la rodilla y ayuda a subir el muslo.' },
  vasti: { name: 'Vastos', group: 'quads', where: 'both', does: 'Estiran la rodilla.' },
  hamstrings: { name: 'Isquiotibiales', group: 'hamstrings', where: 'back', does: 'Doblan la rodilla y estiran la cadera.' },
  glute_max: { name: 'Glúteo mayor', group: 'glutes', where: 'back', does: 'Estira la cadera y gira el muslo hacia fuera.' },
  glute_med: { name: 'Glúteo medio y abductores', group: 'abductors', where: 'both', does: 'Separan la pierna y mantienen la cadera nivelada.' },
  adductors: { name: 'Aductores', group: 'adductors', where: 'both', does: 'Juntan las piernas; el mayor también ayuda a estirar la cadera.' },
  hip_flexors: { name: 'Flexores de la cadera (psoas ilíaco)', group: 'abs', where: 'front', does: 'Suben el muslo hacia el tronco.', deep: 'Es profundo: solo asoma en la ingle.' },
  gastrocnemius: { name: 'Gastrocnemio', group: 'calves', where: 'both', does: 'Sube el talón y ayuda a doblar la rodilla.' },
  soleus: { name: 'Sóleo', group: 'calves', where: 'both', does: 'Sube el talón, también con la rodilla doblada.' },
  tibialis: { name: 'Tibial anterior', group: 'shins', where: 'front', does: 'Sube la punta del pie.' },
}
export const FINE_IDS = Object.keys(FINE) as Fine[]

/** Porciones que se pintan cuando solo se conoce el grupo (series de la semana, ejercicios propios). */
export const FINE_OF_GROUP: Record<AnatRegion, Fine[]> = {
  chest: ['pec_clav', 'pec_stern'], delt_front: ['delt_front'], delt_side: ['delt_side'], delt_rear: ['delt_rear'], lats: ['lats', 'teres'], upper_back: ['trap_up', 'trap_mid', 'trap_low', 'rhomboids'],
  lower_back: ['erectors'], biceps: ['biceps', 'brachialis'], triceps: ['tri_long', 'tri_lat', 'tri_med'], forearms: ['fore_flex', 'fore_ext', 'brachioradialis'], abs: ['abs'], obliques: ['obliques'], glutes: ['glute_max'],
  abductors: ['glute_med'], quads: ['rectus_femoris', 'vasti'], hamstrings: ['hamstrings'], adductors: ['adductors'], calves: ['gastrocnemius', 'soleus'], shins: ['tibialis'],
}

export type FineRoles = Partial<Record<Fine, AnatRole>>
const RANK: Record<AnatRole, number> = { primary: 3, secondary: 2, stabilizer: 1 }

/** Press y aperturas en los que el brazo sube en diagonal: manda la porción clavicular. */
export const INCLINED = new Set(['press_inclinado_barra', 'press_inclinado_mancuernas', 'press_inclinado_multipower', 'press_inclinado_maquina', 'flexiones_pies_elevados', 'aperturas_inclinadas', 'aperturas_polea_banco', 'cruce_polea_baja'])
/** El brazo baja en diagonal: manda la esternocostal. */
export const DECLINED = new Set(['press_declinado_barra', 'fondos_paralelas', 'fondos_asistidos', 'cruce_poleas'])
const NEUTRAL_CURL = new Set(['curl_martillo', 'curl_martillo_polea', 'curl_inverso'])
const HIP_FLEX = new Set(['elevacion_rodillas_colgado', 'elevacion_piernas_colgado', 'elevacion_rodillas_paralelas', 'elevaciones_piernas', 'elevacion_cadera_rodillas', 'bicicleta_abdominal', 'dead_bug'])
const ROTATE = new Set(['giro_polea', 'pallof'])

/** Porciones que participan en un ejercicio y con qué papel. */
export function fineOf(ex: Exercise): FineRoles {
  const coarse = anatomyOf(ex).roles
  const out: FineRoles = {}
  const put = (r: AnatRole | undefined, ...l: Fine[]) => { if (r) for (const f of l) if (!out[f] || RANK[r] > RANK[out[f]!]) out[f] = r }
  const less = (r: AnatRole | undefined): AnatRole | undefined => (r === 'primary' ? 'secondary' : r)
  const p: Pattern = ex.pattern
  for (const [g, role] of Object.entries(coarse) as [AnatRegion, AnatRole][]) {
    if (ex.custom) { put(role, ...FINE_OF_GROUP[g]); continue }
    switch (g) {
      case 'chest':
        put(DECLINED.has(ex.id) ? less(role) : role, 'pec_clav'); put(INCLINED.has(ex.id) ? less(role) : role, 'pec_stern')
        break
      case 'upper_back':
        if (p === 'traps') { put(role, 'trap_up'); put('secondary', 'trap_mid') } else if (p === 'push_v' || p === 'shoulder_lat') put(role, 'trap_up', 'trap_low')
        else if (p === 'pull_v') put(role, 'trap_low', 'trap_mid', 'rhomboids')
        else if (role === 'stabilizer') put(role, 'trap_up', 'trap_mid')
        else { put(role, 'trap_mid', 'rhomboids'); put('secondary', 'trap_low') }
        break
      case 'lats': put(role, 'lats'); put(less(role), 'teres'); break
      case 'biceps':
        if (NEUTRAL_CURL.has(ex.id)) { put(role, 'biceps', 'brachialis'); put('primary', 'brachioradialis') } else { put(role, 'biceps'); put('secondary', 'brachialis') }
        break
      case 'triceps':
        // Con el brazo estirado que baja desde arriba solo ayuda la cabeza que cruza el hombro.
        if (p === 'lats_iso') put(role, 'tri_long'); else put(role, 'tri_long', 'tri_lat', 'tri_med')
        break
      case 'forearms':
        if (p === 'biceps') put(NEUTRAL_CURL.has(ex.id) ? 'primary' : role, 'brachioradialis')
        else if (p === 'pull_v' || p === 'pull_h') put(role, 'brachioradialis', 'fore_flex')
        else if (ex.id === 'curl_inverso') { put('primary', 'brachioradialis'); put('secondary', 'fore_ext') } else put(role, 'fore_flex')
        break
      case 'quads':
        // En la sentadilla el recto femoral cruza también la cadera y participa menos que los vastos.
        put(role, 'vasti'); put(p === 'knee_ext' ? role : less(role), 'rectus_femoris')
        break
      case 'glutes': put(role, 'glute_max'); break
      case 'abductors': put(role, 'glute_med'); break
      case 'calves':
        if (p === 'knee_flex') put(role, 'gastrocnemius')
        else if (ex.id === 'gemelos_sentado_maquina') { put(role, 'soleus'); put(less(role), 'gastrocnemius') } else put(role, 'gastrocnemius', 'soleus')
        break
      case 'shins': put(role, 'tibialis'); break
      case 'lower_back': put(role, 'erectors'); break
      default: put(role, g as Fine)
    }
  }
  if (ex.custom) return out
  if (p === 'shoulder_rear') { put('secondary', 'cuff'); put('secondary', 'trap_mid', 'rhomboids') }
  if (p === 'push_v' && ex.id !== 'elevaciones_frontales') put('secondary', 'serratus')
  if (p === 'push_h' && ex.id.startsWith('flexiones')) put('secondary', 'serratus')
  if (p === 'core_stab' || p === 'core_flex') put('stabilizer', 'transverse')
  if (HIP_FLEX.has(ex.id)) put('secondary', 'hip_flexors', 'rectus_femoris')
  if (ROTATE.has(ex.id)) put('primary', 'obliques')
  if (p === 'lunge' || ex.id === 'peso_muerto_rumano_unilateral' || ex.id === 'hip_thrust_unilateral') put('stabilizer', 'glute_med')
  return out
}

/** Nombres cortos y agrupados: las tres cabezas del tríceps son «tríceps», y las dos porciones del pecho, «pecho». */
const GROUPED: [string, Fine[]][] = [['pecho', ['pec_clav', 'pec_stern']], ['tríceps', ['tri_long', 'tri_lat', 'tri_med']], ['trapecio', ['trap_up', 'trap_mid', 'trap_low']], ['centro de la espalda', ['trap_mid', 'rhomboids']], ['cuádriceps', ['rectus_femoris', 'vasti']], ['gemelo y sóleo', ['gastrocnemius', 'soleus']]]
const SHORT: Partial<Record<Fine, string>> = { pec_clav: 'parte alta del pecho', pec_stern: 'parte media y baja del pecho', tri_long: 'cabeza larga del tríceps', tri_lat: 'tríceps', tri_med: 'tríceps', trap_mid: 'trapecio medio', vasti: 'cuádriceps (vastos)', erectors: 'zona lumbar', cuff: 'rotadores del hombro', biceps: 'bíceps', fore_flex: 'antebrazo', fore_ext: 'antebrazo', glute_med: 'lado del glúteo', hip_flexors: 'flexores de la cadera', gastrocnemius: 'gemelo', abs: 'abdomen', hamstrings: 'isquios', lats: 'dorsal', teres: 'redondo mayor', tibialis: 'tibial anterior' }
export function groupNames(list: Fine[]): string[] {
  const left = new Set(list), out: string[] = []
  for (const f of list) {
    if (!left.has(f)) continue
    const g = GROUPED.find(([, l]) => l.includes(f) && l.every((x) => left.has(x)))
    if (g) { g[1].forEach((x) => left.delete(x)); out.push(g[0]) } else { left.delete(f); out.push(SHORT[f] ?? FINE[f].name.toLowerCase()) }
  }
  return [...new Set(out)]
}

/** Papel de un músculo en un ejercicio, o null si no participa. */
export const roleIn = (ex: Exercise, f: Fine): AnatRole | null => fineOf(ex)[f] ?? null

// ───────────────────────── Articulaciones y función ─────────────────────────

export type Joint = 'Hombro' | 'Paletilla' | 'Codo' | 'Muñeca y mano' | 'Columna' | 'Cadera' | 'Rodilla' | 'Tobillo'
export interface Action { joint: Joint; text: string; by: Fine[]; hold?: boolean }
const A = (joint: Joint, text: string, by: Fine[], hold = false): Action => ({ joint, text, by, ...(hold ? { hold } : {}) })

export const ACTIONS = {
  hadd: A('Hombro', 'lleva el brazo hacia el centro del cuerpo', ['pec_stern', 'pec_clav', 'delt_front']),
  hadd_up: A('Hombro', 'lleva el brazo hacia arriba y al centro', ['pec_clav', 'pec_stern', 'delt_front']),
  hadd_down: A('Hombro', 'lleva el brazo hacia abajo y al centro', ['pec_stern', 'pec_clav', 'delt_front']),
  raise: A('Hombro', 'sube el brazo por encima de la cabeza', ['delt_front', 'delt_side']),
  front: A('Hombro', 'sube el brazo al frente', ['delt_front', 'pec_clav', 'delt_side']),
  side: A('Hombro', 'separa el brazo del cuerpo', ['delt_side']),
  open: A('Hombro', 'abre el brazo hacia atrás', ['delt_rear', 'cuff']),
  pull_down: A('Hombro', 'baja el brazo hacia el costado', ['lats', 'teres', 'delt_rear', 'tri_long', 'pec_stern']),
  pull_back: A('Hombro', 'lleva el codo hacia atrás', ['lats', 'teres', 'delt_rear']),
  outward: A('Hombro', 'gira el brazo hacia fuera', ['cuff']),
  still_sh: A('Hombro', 'mantiene el brazo firme', ['delt_front', 'delt_rear', 'lats'], true),
  retract: A('Paletilla', 'junta las paletillas', ['trap_mid', 'rhomboids', 'trap_low']),
  depress: A('Paletilla', 'baja los hombros', ['trap_low', 'lats', 'trap_mid', 'rhomboids']),
  shrug: A('Paletilla', 'sube los hombros', ['trap_up', 'trap_mid']),
  uprot: A('Paletilla', 'gira la paletilla para que el brazo suba', ['trap_up', 'trap_low', 'serratus']),
  protract: A('Paletilla', 'adelanta la paletilla al terminar de empujar', ['serratus']),
  el_ext: A('Codo', 'estira el codo', ['tri_long', 'tri_lat', 'tri_med']),
  el_flex: A('Codo', 'dobla el codo', ['biceps', 'brachialis', 'brachioradialis']),
  wrist: A('Muñeca y mano', 'cierra la mano y dobla la muñeca', ['fore_flex']),
  wrist_firm: A('Muñeca y mano', 'mantiene la muñeca recta', ['fore_ext'], true),
  grip: A('Muñeca y mano', 'sujeta el agarre', ['fore_flex'], true),
  crunch: A('Columna', 'acerca las costillas a la pelvis', ['abs', 'obliques']),
  twist: A('Columna', 'gira el tronco', ['obliques', 'abs']),
  brace: A('Columna', 'mantiene el tronco quieto', ['transverse', 'abs', 'obliques', 'erectors', 'trap_up', 'trap_mid'], true),
  back_ext: A('Columna', 'estira la espalda', ['erectors']),
  hip_ext: A('Cadera', 'estira la cadera', ['glute_max', 'hamstrings', 'adductors']),
  hip_level: A('Cadera', 'mantiene la cadera nivelada', ['glute_med'], true),
  hip_abd: A('Cadera', 'separa la pierna', ['glute_med']),
  hip_add: A('Cadera', 'junta las piernas', ['adductors']),
  hip_flex: A('Cadera', 'sube el muslo', ['hip_flexors', 'rectus_femoris']),
  knee_ext: A('Rodilla', 'estira la rodilla', ['vasti', 'rectus_femoris']),
  knee_flex: A('Rodilla', 'dobla la rodilla', ['hamstrings', 'gastrocnemius']),
  heel: A('Tobillo', 'sube el talón', ['gastrocnemius', 'soleus']),
  toes: A('Tobillo', 'sube la punta del pie', ['tibialis']),
} as const
export type ActionId = keyof typeof ACTIONS

const BY_PATTERN: Record<Pattern, ActionId[]> = {
  push_h: ['hadd', 'el_ext', 'protract', 'brace'], chest_iso: ['hadd'], push_v: ['raise', 'uprot', 'el_ext', 'brace'], pull_v: ['pull_down', 'depress', 'el_flex', 'grip', 'brace'], pull_h: ['pull_back', 'retract', 'el_flex', 'grip', 'brace'],
  lats_iso: ['pull_down', 'hadd'], shoulder_lat: ['side', 'uprot'], shoulder_rear: ['open', 'retract'], traps: ['shrug', 'grip'], biceps: ['el_flex'], triceps: ['el_ext'], squat: ['knee_ext', 'hip_ext', 'brace'], lunge: ['knee_ext', 'hip_ext', 'hip_level', 'grip'],
  hinge: ['hip_ext', 'brace', 'grip', 'hip_level'], glute: ['hip_ext', 'knee_ext', 'hip_level'], back_ext: ['hip_ext', 'back_ext'], knee_flex: ['knee_flex', 'brace', 'hip_ext'], knee_ext: ['knee_ext'], hip_abd: ['hip_abd'], hip_add: ['hip_add'], calves: ['heel'], shins: ['toes'],
  core_flex: ['crunch', 'hip_flex', 'brace', 'grip'], core_stab: ['brace'], forearms: ['wrist'], cardio: [], power: [], mobility: [],
}
const BY_ID: Record<string, ActionId[]> = {
  peso_muerto_convencional: ['hip_ext', 'knee_ext', 'brace', 'grip'], peso_muerto_sumo: ['hip_ext', 'knee_ext', 'brace', 'grip'], elevaciones_frontales: ['front', 'uprot'], fondos_paralelas: ['hadd_down', 'el_ext'], fondos_asistidos: ['hadd_down', 'el_ext'],
  fondos_entre_bancos: ['el_ext'], face_pull: ['open', 'outward', 'retract'], curl_inverso: ['el_flex', 'wrist_firm'], suspension_barra: ['grip'], paseo_granjero: ['grip', 'brace'], tibial_anterior: ['toes'], giro_polea: ['twist', 'brace'], pallof: ['brace'],
  dominadas_escapulares: ['depress', 'grip'], bicicleta_abdominal: ['crunch', 'twist', 'hip_flex', 'brace'], rueda_abdominal: ['brace', 'pull_down'], rueda_abdominal_barra: ['brace', 'pull_down'], dead_bug: ['brace', 'hip_flex'], superman: ['back_ext', 'hip_ext'],
  patada_gluteo_polea: ['hip_ext'], puente_gluteo: ['hip_ext'], flexiones_pica: ['raise', 'uprot', 'el_ext'], plancha_lateral: ['brace', 'hip_level'],
}

export function actionsOf(ex: Exercise): Action[] {
  if (ex.custom) return []
  const base = BY_ID[ex.id] ?? BY_PATTERN[ex.pattern]
  return base.map((id) => ACTIONS[id === 'hadd' && INCLINED.has(ex.id) ? 'hadd_up' : id === 'hadd' && DECLINED.has(ex.id) ? 'hadd_down' : id])
}

/** Articulaciones que se mueven, sin las que solo aguantan. */
export const jointsOf = (ex: Exercise): Joint[] => [...new Set(actionsOf(ex).filter((a) => !a.hold && a.by.some((f) => fineOf(ex)[f])).map((a) => a.joint))]

export interface Part { fine: Fine; role: AnatRole; text: string }
/** Qué hace cada músculo EN este ejercicio: principales, los que ayudan y los que aguantan, en ese orden. */
export function partsOf(ex: Exercise): Part[] {
  const roles = fineOf(ex), acts = actionsOf(ex)
  // En el orden de anatomy.ts, que pone delante lo más representativo del ejercicio.
  return (Object.keys(roles) as Fine[]).map((f) => {
    const role = roles[f]!
    const mine = acts.filter((a) => a.by.includes(f))
    const pick = role === 'stabilizer' ? mine.filter((a) => a.hold) : mine.filter((a) => !a.hold)
    const l = (pick.length ? pick : mine).slice(0, 2).map((a) => a.text)
    return { fine: f, role, text: l.length ? l.join(' y ') : role === 'stabilizer' ? 'aguanta la postura' : FINE[f].does.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase()) }
  }).sort((a, b) => RANK[b.role] - RANK[a.role])
}
