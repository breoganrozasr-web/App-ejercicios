import { getExercise } from '../catalog'
import type { Exercise, MuscleId, MuscleMapVersion, Region } from '../types'

/**
 * Contabilidad muscular del panel orientativo (motor 2, docs/EVIDENCIA.md, RV21).
 * Política conservadora por FAMILIAS de ejercicios, asignadas a mano por id (no por parecido del nombre):
 *   principal = 1 · secundario definido = 0,5 · estabilizador = 0.
 * NO son porcentajes de crecimiento medidos: «no lo contamos» no significa «no recibe estímulo».
 * Los ejercicios fuera de estas familias conservan la clasificación antigua de Forja (principal 1, secundario 0,5),
 * marcada como «heredada» en la interfaz.
 */

export type ContributionRole = 'principal' | 'secundario' | 'estabilizador'

export interface Contribution {
  region: Region
  weight: 1 | 0.5 | 0
  role: ContributionRole
}

export interface ExerciseContribution {
  family: FamilyId | null
  /** true = clasificación antigua (no revisada con la política de familias). */
  legacy: boolean
  items: Contribution[]
  note?: string
}

export type FamilyId =
  | 'isquios_suelo'
  | 'press_pecho'
  | 'antebrazo'
  | 'elevacion_frontal'
  | 'espinilla'
  | 'cardio'
  | 'potencia'
  | 'movilidad'
  | 'agarre'
  | 'escapular'
  | 'press_vertical'
  | 'remo'
  | 'jalon_dominada'
  | 'sentadilla_zancada'
  | 'rumano'
  | 'curl_femoral'
  | 'puente'
  | 'extension_rodilla'
  | 'elevacion_lateral'
  | 'pajaros'
  | 'curl_biceps'
  | 'extension_triceps'
  | 'gemelos'
  | 'plancha'
  | 'peso_muerto'
  | 'aperturas_pecho'
  | 'abduccion'
  | 'tronco_dinamico'
  | 'fondos'
  | 'triceps_compuesto'
  | 'pullover'
  | 'extension_cadera'
  | 'lumbar'
  | 'encogimientos'
  | 'patada_gluteo'
  | 'aduccion'

const P = (region: Region): Contribution => ({ region, weight: 1, role: 'principal' })
const S = (region: Region): Contribution => ({ region, weight: 0.5, role: 'secundario' })
const Z = (region: Region): Contribution => ({ region, weight: 0, role: 'estabilizador' })

interface FamilyDef {
  label: string
  ids: string[]
  items: (id: string) => Contribution[]
  note?: string
}

/** Remos en los que el deltoides posterior se cuenta como secundario (codos separados del tronco en la ficha). */
const ROW_REAR_DELT = new Set(['remo_polea_baja', 'remo_mancuerna', 'remo_invertido', 'remo_pecho_apoyado', 'remo_banda_anclaje', 'remo_maquina', 'remo_barra_prono', 'remo_polea_unilateral', 'remo_alto_maquina', 'remo_pendlay', 'remo_mancuernas', 'remo_meadows'])

export const FAMILIES: Record<FamilyId, FamilyDef> = {
  press_pecho: {
    label: 'Press de pecho / flexiones',
    ids: ['press_banca_barra', 'press_banca_mancuernas', 'press_inclinado_barra', 'press_inclinado_mancuernas', 'press_pecho_maquina', 'press_banca_multipower', 'flexiones', 'flexiones_pies_elevados', 'flexiones_pared', 'flexiones_inclinadas', 'flexiones_rodillas', 'press_inclinado_multipower', 'press_inclinado_maquina', 'press_convergente', 'press_declinado_barra'],
    items: () => [P('chest'), S('triceps'), S('delt_front'), Z('core')],
  },
  press_vertical: {
    label: 'Press vertical',
    ids: ['press_militar_barra_sentado', 'press_hombro_mancuernas', 'press_hombro_maquina', 'press_arnold', 'press_hombro_unilateral', 'flexiones_pica', 'press_militar_pie'],
    items: () => [P('delt_front'), S('delt_side'), S('triceps')],
    note: 'No se convierte en serie directa de deltoides lateral (mapa 2: secundario estimado).',
  },
  remo: {
    label: 'Remo',
    ids: ['remo_polea_baja', 'remo_mancuerna', 'remo_invertido', 'remo_barra_supino', 'remo_pecho_apoyado', 'remo_banda_anclaje', 'remo_maquina', 'remo_t', 'remo_barra_prono', 'remo_polea_unilateral', 'remo_alto_maquina', 'remo_pendlay', 'remo_mancuernas', 'remo_meadows'],
    items: (id) => [P('back'), S('biceps'), ...(ROW_REAR_DELT.has(id) ? [S('delt_rear')] : [])],
    note: 'El deltoides posterior solo se cuenta en las variantes donde corresponde.',
  },
  jalon_dominada: {
    label: 'Jalón / dominada',
    ids: ['jalon_pecho', 'jalon_supino', 'jalon_estrecho', 'dominadas', 'dominadas_supinas', 'dominadas_negativas', 'dominadas_neutras', 'dominadas_explosivas', 'jalon_unilateral', 'jalon_convergente'],
    items: () => [P('back'), S('biceps')],
    note: 'No se cuenta deltoides lateral.',
  },
  sentadilla_zancada: {
    label: 'Sentadilla / prensa / zancada',
    ids: [
      'prensa', 'prensa_sentada', 'sentadilla_barra', 'sentadilla_frontal', 'sentadilla_mancuernas', 'sentadilla_banco_mancuernas', 'sentadilla_banco_barra', 'sentadilla_multipower',
      'sentadilla_sumo_mancuerna', 'sentadilla_banda', 'sentadilla_peso_corporal', 'sentadilla_silla', 'zancadas_mancuernas', 'zancadas_barra', 'zancadas_caminando',
      'subidas_banco', 'zancada_apoyo', 'subida_escalon', 'zancada_atras_peso_corporal', 'sentadilla_hack', 'sentadilla_bulgara', 'sentadilla_copa', 'sentadilla_pendular', 'zancada_multipower', 'prensa_unilateral',
    ],
    items: () => [P('quads'), P('glutes'), Z('hamstrings')],
    note: 'Glúteos cuentan como grupo por convención. Los isquios no se dan por cubiertos.',
  },
  rumano: {
    label: 'Peso muerto rumano',
    ids: ['peso_muerto_rumano', 'peso_muerto_rumano_mancuernas', 'buenos_dias', 'peso_muerto_rumano_unilateral'],
    items: () => [P('hamstrings'), P('glutes')],
    note: 'Erectores y agarre: estabilización, no se cuentan en este panel.',
  },
  curl_femoral: { label: 'Curl femoral', ids: ['curl_femoral_tumbado', 'curl_femoral_sentado', 'curl_nordico'], items: () => [P('hamstrings')] },
  isquios_suelo: { label: 'Isquios en el suelo', ids: ['puente_talones_lejos', 'curl_femoral_deslizante'], items: () => [P('hamstrings'), S('glutes')], note: 'Con tu peso: cuenta como serie directa, pero la carga es pequeña y no equivale a un curl en máquina.' },
  puente: {
    label: 'Puente / hip thrust',
    ids: ['puente_gluteo', 'hip_thrust_barra', 'hip_thrust_maquina', 'hip_thrust_multipower', 'hip_thrust_unilateral'],
    items: () => [P('glutes'), Z('hamstrings')],
    note: 'No da por cubierta la flexión de rodilla de los isquios.',
  },
  extension_rodilla: { label: 'Extensión de rodilla', ids: ['extension_cuadriceps', 'extension_cuadriceps_unilateral'], items: () => [P('quads')] },
  elevacion_lateral: { label: 'Elevación lateral', ids: ['elevaciones_laterales', 'elevacion_lateral_polea', 'elevacion_lateral_maquina', 'elevacion_lateral_tumbado'], items: () => [P('delt_side')] },
  pajaros: { label: 'Pájaros', ids: ['pajaros_tumbado', 'aperturas_posteriores_banda', 'pajaros_maquina', 'pajaros_polea', 'face_pull', 'pajaros_sentado'], items: () => [P('delt_rear')] },
  curl_biceps: { label: 'Curl de bíceps', ids: ['curl_barra', 'curl_barra_z', 'curl_mancuernas', 'curl_martillo', 'curl_inclinado', 'curl_polea', 'curl_banda', 'curl_concentrado', 'curl_predicador', 'curl_maquina', 'curl_bayesian', 'curl_arana', 'curl_martillo_polea', 'curl_predicador_unilateral'], items: () => [P('biceps')] },
  extension_triceps: { label: 'Extensión de tríceps', ids: ['extension_triceps_polea', 'extension_triceps_cuerda', 'extension_triceps_sobre_cabeza', 'press_frances', 'patada_triceps', 'triceps_polea_sobre_cabeza', 'extension_triceps_unilateral', 'patada_triceps_polea', 'press_frances_mancuernas'], items: () => [P('triceps')] },
  gemelos: { label: 'Gemelos', ids: ['gemelos_maquina_pie', 'gemelos_sentado_maquina', 'gemelos_prensa', 'gemelos_banda', 'gemelos_peso_corporal'], items: () => [P('calves')] },
  plancha: {
    label: 'Plancha',
    ids: ['plancha_frontal', 'plancha_lateral'],
    items: () => [P('core_iso')],
    note: 'Series de tronco por tiempo: apartado propio; no son series de hombro ni equivalen a encogimientos.',
  },
  peso_muerto: {
    label: 'Peso muerto convencional',
    ids: ['peso_muerto_convencional', 'peso_muerto_sumo'],
    items: (id) => [P('glutes'), S('quads'), S('hamstrings'), ...(id === 'peso_muerto_sumo' ? [S('adductors')] : [])],
    note: 'Aproximación de producto: glúteo directo; cuádriceps e isquios como secundarios estimados. Erectores y agarre estabilizan y no se convierten en series de espalda. No es equivalencia biológica.',
  },
  aperturas_pecho: { label: 'Aperturas de pecho', ids: ['contractor_pecho', 'aperturas_mancuernas', 'cruce_poleas', 'aperturas_banda', 'aperturas_inclinadas', 'aperturas_polea_banco', 'cruce_polea_baja'], items: () => [P('chest')], note: 'Una apertura no reproduce la extensión de codo de un press: no se cuenta tríceps.' },
  abduccion: { label: 'Abducción de cadera', ids: ['abductores_maquina'], items: () => [P('abductors')], note: 'Abductores aparte: no se suma como si fuera trabajo de glúteo mayor idéntico al hip thrust.' },
  tronco_dinamico: {
    label: 'Tronco dinámico',
    ids: ['crunch_polea', 'elevacion_cadera_rodillas', 'encogimientos_abdominales', 'elevaciones_piernas', 'bicicleta_abdominal', 'rueda_abdominal_barra', 'elevacion_rodillas_colgado', 'elevacion_piernas_colgado', 'rueda_abdominal', 'giro_polea', 'elevacion_rodillas_paralelas', 'pallof', 'dead_bug', 'bird_dog'],
    items: () => [P('core')],
  },
  fondos: { label: 'Fondos', ids: ['fondos_asistidos', 'fondos_paralelas'], items: () => [P('chest'), P('triceps'), S('delt_front')] },
  triceps_compuesto: {
    label: 'Press cerrado y fondos de tríceps',
    ids: ['press_banca_cerrado', 'flexiones_cerradas', 'fondos_entre_bancos'],
    items: (id) => [P('triceps'), id === 'fondos_entre_bancos' ? S('chest') : P('chest'), S('delt_front')],
  },
  pullover: { label: 'Pullover', ids: ['pullover_polea', 'pullover_mancuerna'], items: (id) => [P('back'), ...(id === 'pullover_mancuerna' ? [P('chest')] : []), S('triceps')] },
  extension_cadera: { label: 'Extensión de cadera en banco', ids: ['hiperextensiones'], items: () => [P('glutes'), P('hamstrings'), S('lower_back')] },
  lumbar: { label: 'Zona lumbar', ids: ['superman'], items: () => [P('lower_back'), S('glutes')] },
  encogimientos: { label: 'Encogimientos de hombros', ids: ['encogimientos_mancuernas'], items: () => [P('traps')] },
  patada_gluteo: { label: 'Patada de glúteo', ids: ['patada_gluteo_polea'], items: () => [P('glutes'), S('hamstrings')] },
  antebrazo: { label: 'Antebrazo', ids: ['curl_muneca_mancuernas', 'curl_muneca', 'curl_inverso'], items: (id) => [P('forearms'), ...(id === 'curl_inverso' ? [S('biceps')] : [])] },
  elevacion_frontal: { label: 'Elevación frontal', ids: ['elevaciones_frontales'], items: () => [P('delt_front')] },
  espinilla: { label: 'Espinilla', ids: ['tibial_anterior'], items: () => [], note: 'La espinilla no tiene grupo propio en el panel: no cuenta como serie de gemelos.' },
  cardio: { label: 'Cardio', ids: ['cinta', 'bici', 'eliptica', 'remo_ergometro', 'carrera_exterior', 'caminata', 'caminata_inclinada', 'bici_exterior', 'escaleras', 'comba', 'natacion', 'otro_cardio'], items: () => [], note: 'Se anota en minutos: no cuenta como series de ningún músculo.' },
  potencia: { label: 'Potencia', ids: ['salto_vertical', 'salto_horizontal', 'salto_cajon', 'balon_suelo', 'balon_lateral', 'aceleraciones', 'trineo_empuje', 'trineo_arrastre'], items: () => [], note: 'Son pocas repeticiones rápidas y lejos del fallo: no cuentan como series de ningún músculo.' },
  movilidad: { label: 'Movilidad', ids: ['mov_gemelo', 'mov_tobillo', 'mov_cadera_90', 'mov_flexor', 'mov_sentadilla', 'mov_zancada_giro', 'mov_gato', 'mov_nino', 'mov_hombro', 'mov_muneca'], items: () => [], note: 'Movilidad y estiramientos: no cuentan como series de ningún músculo.' },
  agarre: { label: 'Agarre', ids: ['suspension_barra', 'paseo_granjero'], items: () => [P('forearms')] },
  escapular: { label: 'Dominadas escapulares', ids: ['dominadas_escapulares'], items: () => [S('back')], note: 'Recorrido muy corto, para aprender el gesto: no cuenta como serie de espalda.' },

  aduccion: { label: 'Aducción de cadera', ids: ['aductores_maquina'], items: () => [P('adductors')] },
}

/**
 * Mapa 3 (motor 2.4): estos 18 ya cuentan para su región. En los mapas 1 y 2 siguen con su cuenta antigua, para no cambiar
 * lo que se calculó en rutinas y sesiones anteriores.
 */
const CLASSIFIED_IN_V3 = new Set([
  'aperturas_mancuernas', 'cruce_poleas', 'aperturas_banda', 'encogimientos_abdominales', 'elevaciones_piernas', 'bicicleta_abdominal', 'rueda_abdominal_barra', 'fondos_asistidos', 'press_banca_cerrado',
  'flexiones_cerradas', 'fondos_entre_bancos', 'pullover_polea', 'pullover_mancuerna', 'hiperextensiones', 'superman', 'encogimientos_mancuernas', 'patada_gluteo_polea', 'aductores_maquina',
])

/**
 * Mapa 1 (motor ≤ 2.1): diferencias con el mapa 2. Se conserva para reproducir el cálculo de las rutinas y sesiones
 * creadas antes (no se reescribe el historial). Ejercicios que no existían en el mapa 1 usan el mapa 2.
 */
const V1_DIFF: Record<string, 'legacy' | Contribution[]> = {
  press_militar_barra_sentado: [P('delt_front'), S('triceps')],
  press_hombro_mancuernas: [P('delt_front'), S('triceps')],
  press_hombro_maquina: [P('delt_front'), S('triceps')],
  press_arnold: [P('delt_front'), S('triceps')],
  press_hombro_unilateral: [P('delt_front'), S('triceps')],
  contractor_pecho: 'legacy',
  abductores_maquina: 'legacy',
  crunch_polea: 'legacy',
  elevacion_cadera_rodillas: 'legacy',
}

export const CURRENT_MUSCLE_MAP: MuscleMapVersion = 'v3'

/** Mapa usado por una rutina/sesión: el guardado o, si falta, el de su versión de motor (2.2 → v2; desde 2.3.1 → v3). */
export function muscleMapFor(info?: { engineVersion?: string; plan?: { muscleMap?: MuscleMapVersion } | null } | null): MuscleMapVersion {
  if (info?.plan?.muscleMap) return info.plan.muscleMap
  const ev = info?.engineVersion
  if (!ev) return CURRENT_MUSCLE_MAP
  const [maj, min, fix = 0] = ev.split('.').map((x) => Number(x) || 0)
  if (maj > 2 || (maj === 2 && (min > 3 || (min === 3 && fix >= 1)))) return 'v3'
  return maj === 2 && min >= 2 ? 'v2' : 'v1'
}

const FAMILY_OF: Record<string, FamilyId> = {}
for (const [fid, def] of Object.entries(FAMILIES) as [FamilyId, FamilyDef][]) for (const id of def.ids) FAMILY_OF[id] = fid

/** Conversión de la clasificación antigua (músculos) a regiones. Los no listados no se contabilizan en el panel. */
const LEGACY_REGION: Partial<Record<MuscleId, Region>> = {
  chest: 'chest',
  back: 'back',
  shoulders: 'delt_unspecified',
  biceps: 'biceps',
  triceps: 'triceps',
  quads: 'quads',
  hamstrings: 'hamstrings',
  glutes: 'glutes',
  calves: 'calves',
  abs: 'core',
  obliques: 'core',
}

/** Regiones con panel propio desde el mapa 3: antes no se contabilizaban. */
const REGION_V3: Partial<Record<MuscleId, Region>> = {
  traps: 'traps',
  lower_back: 'lower_back',
  forearms: 'forearms',
  adductors: 'adductors',
  abductors: 'abductors',
}

export function familyOf(exerciseId: string): FamilyId | null {
  return FAMILY_OF[exerciseId] ?? null
}

export function contributionOf(exOrId: Exercise | string, map: MuscleMapVersion = CURRENT_MUSCLE_MAP): ExerciseContribution {
  const ex = typeof exOrId === 'string' ? getExercise(exOrId) : exOrId
  if (!ex) return { family: null, legacy: true, items: [] }
  const v1 = map === 'v1' && !ex.custom ? V1_DIFF[ex.id] : undefined
  const fam = ex.custom || v1 === 'legacy' || (map !== 'v3' && CLASSIFIED_IN_V3.has(ex.id)) ? null : FAMILY_OF[ex.id]
  if (fam && Array.isArray(v1)) return { family: fam, legacy: false, items: v1 }
  if (fam) {
    const def = FAMILIES[fam]
    return { family: fam, legacy: false, items: def.items(ex.id), note: def.note }
  }
  // Clasificación heredada: principal 1, secundario 0,5 (conservada tal cual, marcada como antigua).
  const items: Contribution[] = []
  const seen = new Set<Region>()
  for (const m of ex.primary) {
    const r = LEGACY_REGION[m] ?? (map === 'v3' ? REGION_V3[m] : undefined)
    if (r && !seen.has(r)) {
      items.push(P(r))
      seen.add(r)
    }
  }
  for (const m of ex.secondary) {
    const r = LEGACY_REGION[m] ?? (map === 'v3' ? REGION_V3[m] : undefined)
    if (r && !seen.has(r)) {
      items.push(S(r))
      seen.add(r)
    }
  }
  return { family: null, legacy: true, items }
}

/** Regiones que reciben trabajo DIRECTO (peso 1) de un ejercicio. */
export function directRegions(exerciseId: string, map: MuscleMapVersion = CURRENT_MUSCLE_MAP): Region[] {
  return contributionOf(exerciseId, map).items.filter((c) => c.weight === 1).map((c) => c.region)
}

export const REGION_LABEL: Record<Region, string> = {
  chest: 'Pecho',
  back: 'Espalda',
  delt_front: 'Deltoides anterior',
  delt_side: 'Deltoides lateral',
  delt_rear: 'Deltoides posterior',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  quads: 'Cuádriceps',
  hamstrings: 'Isquiosurales',
  glutes: 'Glúteos',
  calves: 'Gemelos',
  core: 'Tronco (repeticiones)',
  core_iso: 'Tronco por tiempo',
  delt_unspecified: 'Hombro en general',
  abductors: 'Abductores de cadera',
  traps: 'Trapecio',
  lower_back: 'Zona lumbar',
  forearms: 'Antebrazo',
  adductors: 'Aductores',
}

/** Orden del panel. */
export const PANEL_REGIONS: Region[] = ['chest', 'back', 'delt_front', 'delt_side', 'delt_rear', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core', 'core_iso']
/** Regiones que solo se muestran si algún ejercicio las trabaja. */
export const OPTIONAL_PANEL_REGIONS: Region[] = ['traps', 'lower_back', 'forearms', 'adductors', 'abductors']

/** Grupos a los que se aplica por defecto la frecuencia pedida (3.4). */
export const DEFAULT_TARGET_REGIONS: Region[] = ['chest', 'back', 'quads', 'hamstrings', 'glutes']

/** Grupos con presupuesto semanal propio de series directas (3.3). Glúteos se cubren con los patrones que ya los trabajan. */
export const BUDGET_REGIONS: Region[] = ['chest', 'back', 'quads', 'hamstrings']

/** Prioridades antiguas (músculos) → regiones. «Hombros» = las tres regiones. */
export function regionsFromMuscles(muscles: MuscleId[]): Region[] {
  const out = new Set<Region>()
  for (const m of muscles) {
    if (m === 'shoulders') ['delt_front', 'delt_side', 'delt_rear'].forEach((r) => out.add(r as Region))
    else if (m === 'abs' || m === 'obliques') out.add('core')
    else {
      const r = LEGACY_REGION[m]
      if (r) out.add(r)
    }
  }
  return [...out]
}
