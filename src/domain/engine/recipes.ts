import { getExercise, hasEquipment, isCardio } from '../catalog'
import { EQUIPMENT_LABEL } from '../catalog/exercises'
import { cardioPrescription } from '../cardio'
import type {
  EquipmentId, Exercise, Goal, HybridFocus, Level, Location, Prescription, Profile, Region, RoutineDay, RoutineExercise, RoutineExerciseOrigin, RoutinePlanInfo, SplitPref,
} from '../types'
import { listText, stableHash } from '../util'
import { dayDuration, exercisePractice, weeklyRegionVolume, type RegionVolume } from './analysis'
import { CURRENT_MUSCLE_MAP, REGION_LABEL } from './contribution'
import { pickSpacedDays, prescriptionFor, targetRegionsFor, type FrequencyRow, type RoutineDraft } from './generator'
import { AUTO_SESSION_CAP, ENGINE_VERSION, FAMILIARIZATION_SESSIONS, isBodyweightDynamic, isLoadedDynamic, warmupSets } from './params'
import { applyFamiliarization } from './prescription'
import { RECIPE_DATA, type RecipeData, type RecipeItem } from './recipes-data'
import { checkScope } from './scope'
import { wantsReturnAdaptation } from '../profile'
import { alternativesFor } from './substitution'

/**
 * Catálogo editorial de plantillas (fuente: scripts/plantillas.txt). Cada receta tiene su DOSIS PROPIA:
 * no se aplana a dos series ni a un mismo rango por el perfil. El perfil decide la elegibilidad (edad, salud, material),
 * el orden del catálogo y la dosis TEMPORAL de aprendizaje, nunca la receta base. Son propuestas editoriales de Forja,
 * no rutinas validadas como conjunto en ensayos.
 */

/** Versión de los contenidos editoriales de las plantillas (fecha de la última revisión de la fuente). */
export const TEMPLATE_CONTENT_VERSION = '2026-12-30'

/** Planes que mezclan disciplinas (1.17). Solo se recomiendan a quien ha elegido una modalidad; se ven siempre. */
export type RecipeMix = 'hybrid' | 'endurance' | 'calisthenics'
export const MIX_LABEL: Record<RecipeMix, string> = { hybrid: 'Pesas y cardio', endurance: 'Prioridad cardio', calisthenics: 'Calistenia y pesas' }

export type RecipeSplit = 'full' | 'upper_lower' | 'ppl' | 'ant_post' | 'strength' | 'groups' | 'paired'
export type RecipePlace = 'gym' | 'machines' | 'home_db' | 'home_mixed' | 'home_none' | 'park'

interface RecipeMeta {
  /** Id estable, independiente del título visible. Las continuaciones conservan el id de la plantilla anterior. */
  id: string
  /** Versión editorial: 2 = continuación de una plantilla anterior con el mismo significado; 1 = nueva. */
  version: number
  name: string
  /** Objetivos: el primero es el principal. */
  goals: Goal[]
  splits: RecipeSplit[]
  place: RecipePlace
  /** Niveles con los que «encaja» (el catálogo completo se ve siempre). */
  levels: Level[]
  forWhom: string
  summary: string
  /** Límites de cobertura que hay que ver antes de elegir. */
  limits?: string[]
  /** Solo por elección explícita (no se recomienda automáticamente). */
  explicitOnly?: boolean
  /** Pensada para volver tras una pausa: es lo primero en ese caso y no se recomienda en los demás. */
  comeback?: boolean
  /** Solo se recomienda si se ha elegido ese reparto (en la pantalla sigue a la vista). */
  bySplit?: boolean
  /** Mucho volumen o seis días: no se recomienda mientras dura el aprendizaje o la vuelta tras una pausa. */
  settled?: boolean
  /** Solo encaja si se ha pedido prioridad de pierna/glúteos. */
  lowerPriority?: boolean
  /** Sale antes si se ha marcado alguno de estos músculos como prioridad. */
  priority?: Region[]
  /** Variante breve de esta receta (si existe) y receta estándar de una breve. */
  briefVariant?: string
  standardOf?: string
  /** Practica sentadilla/banca/peso muerto como levantamientos específicos. */
  sbd?: boolean
  mix?: RecipeMix[]
  /** Prioridad dentro de los planes combinados, para ordenarlos. */
  focus?: HybridFocus[]
  aliases: string[]
}

const FULL = ['full body', 'cuerpo completo', 'fullbody']
const UL = ['torso pierna', 'torso/pierna', 'upper lower', 'upper/lower']
const PPL = ['ppl', 'push pull legs', 'empuje tiron pierna', 'empuje/tiron/pierna']
const AP = ['anterior', 'posterior', 'anterior posterior', 'anterior/posterior']
const PB = ['powerbuilding', 'fuerza y musculo', 'fuerza e hipertrofia', 'mixta', 'basicos y accesorios']
const SBD = ['sbd', 'powerlifting', 'sentadilla banca peso muerto', 'peso muerto']
const BRIEF = ['breve', 'poco tiempo', 'corta', 'rapida']
const ALL: Level[] = ['beginner', 'returning', 'intermediate']
const OFTEN = ['alta frecuencia', 'muchos dias']
const GROUPS = ['por grupos', 'grupos musculares', 'bro split', 'brosplit', 'dividida', 'un musculo por dia', 'weider']
const SHOULDER_ARM = ['hombros brazos', 'hombro brazo', 'hombros y brazos']
const MACHINES = ['maquinas', 'poleas', 'guiada', 'guiadas', 'sin pesos libres']
const VOLUME = ['mas volumen', 'alto volumen', 'muchas series', 'volumen']

const HYB = ['hibrida', 'hibrido', 'atleta hibrido', 'pesas y cardio', 'concurrente', 'correr y pesas', 'hyrox', 'cardio']

const META: Record<string, RecipeMeta> = {
  A01: { id: 'fb2_gym', version: 2, name: 'Cuerpo completo · 2 días', goals: ['hypertrophy', 'mixed'], splits: ['full'], place: 'gym', levels: ALL, forWhom: 'Cualquier nivel', summary: 'Todo el cuerpo dos días, con tres series en lo principal.', briefVariant: 'A03', aliases: [...FULL, 'gimnasio'] },
  A02: { id: 'fb3_gym', version: 2, name: 'Cuerpo completo · 3 días', goals: ['hypertrophy'], splits: ['full'], place: 'gym', levels: ALL, forWhom: 'Cualquier nivel', summary: 'Todo el cuerpo tres días: cada grupo grande se trabaja en las tres sesiones.', briefVariant: 'A04', aliases: [...FULL, 'gimnasio'] },
  A03: { id: 'fb2_brief', version: 1, name: 'Cuerpo completo breve · 2 días', goals: ['general', 'hypertrophy'], splits: ['full'], place: 'gym', levels: ALL, forWhom: 'Cualquier nivel con poco tiempo', summary: 'Cuatro ejercicios y dos series de cada uno. Menos trabajo que la normal, para semanas apretadas.', standardOf: 'A01', aliases: [...FULL, ...BRIEF] },
  A04: { id: 'fb3_brief', version: 1, name: 'Cuerpo completo breve · 3 días', goals: ['general', 'hypertrophy'], splits: ['full'], place: 'gym', levels: ALL, forWhom: 'Cualquier nivel con poco tiempo', summary: 'Tres sesiones cortas: cuatro ejercicios y dos series de cada uno.', standardOf: 'A02', aliases: [...FULL, ...BRIEF] },
  A05: { id: 'fb3_machines', version: 1, name: 'Cuerpo completo en máquinas · 3 días', goals: ['hypertrophy'], splits: ['full'], place: 'machines', levels: ALL, forWhom: 'Cualquier nivel', summary: 'Prensa, press, remo y curl femoral en máquinas y poleas, sin barra.', limits: ['Los glúteos se trabajan de forma directa dos de los tres días.'], aliases: [...FULL, 'maquinas', 'sin barra'] },
  A06: { id: 'ul4_gym', version: 2, name: 'Torso / pierna · 4 días', goals: ['hypertrophy'], splits: ['upper_lower'], place: 'gym', levels: ALL, forWhom: 'Mejor con algo de experiencia', summary: 'Dos días de torso y dos de pierna: cada grupo grande se trabaja dos veces.', briefVariant: 'A07', aliases: [...UL, 'gimnasio'] },
  A07: { id: 'ul4_brief', version: 1, name: 'Torso / pierna breve · 4 días', goals: ['general', 'hypertrophy'], splits: ['upper_lower'], place: 'gym', levels: ALL, forWhom: 'Cualquier nivel con poco tiempo', summary: 'Torso y pierna con tres o cuatro ejercicios por sesión. Menos trabajo que la normal.', standardOf: 'A06', aliases: [...UL, ...BRIEF] },
  A08: { id: 'ulf3', version: 1, name: 'Torso / pierna / cuerpo completo · 3 días', goals: ['hypertrophy'], splits: ['upper_lower', 'full'], place: 'gym', levels: ALL, forWhom: 'Cualquier nivel', summary: 'Un día de torso, otro de pierna y otro de cuerpo completo.', aliases: [...UL, ...FULL] },
  A09: { id: 'ppl3_gym', version: 2, name: 'Empuje / tirón / pierna (PPL) · 3 días', goals: ['hypertrophy'], splits: ['ppl'], place: 'gym', levels: ALL, forWhom: 'Mejor con algo de experiencia', summary: 'Un día para empujar, otro para tirar y otro de pierna: cada grupo se trabaja una vez por semana.', aliases: [...PPL] },
  A10: { id: 'ppl6_gym', version: 2, name: 'Empuje / tirón / pierna (PPL) · 6 días', goals: ['hypertrophy'], splits: ['ppl'], place: 'gym', levels: ['intermediate'], forWhom: 'Con experiencia y seis días', summary: 'Empuje, tirón y pierna, dos vueltas por semana. Cada día lleva menos series que en la de tres días.', explicitOnly: true, aliases: [...PPL, '6 dias'] },
  A11: { id: 'ppl_ul5', version: 1, name: 'PPL + torso / pierna · 5 días', goals: ['hypertrophy'], splits: ['ppl', 'upper_lower'], place: 'gym', levels: ['intermediate'], forWhom: 'Con experiencia', summary: 'Empuje, tirón y pierna, y después un torso y otra pierna.', aliases: [...PPL, ...UL] },
  A12: { id: 'antpost4', version: 1, name: 'Anterior / posterior · 4 días', goals: ['hypertrophy'], splits: ['ant_post'], place: 'gym', levels: ['intermediate'], forWhom: 'Con experiencia', summary: 'Dos días para la parte de delante (sentadilla y press) y dos para la de atrás (peso muerto y tirón).', limits: ['En días seguidos repite glúteos. Con lunes, miércoles, viernes y domingo se separan mejor.'], aliases: [...AP, ...FULL] },
  A13: { id: 'ul4_antpost', version: 1, name: 'Torso / pierna: anterior y posterior · 4 días', goals: ['hypertrophy'], splits: ['upper_lower', 'ant_post'], place: 'gym', levels: ALL, forWhom: 'Mejor con algo de experiencia', summary: 'Torso y pierna, con un día de pierna para cuádriceps y otro para isquios y glúteos.', aliases: [...UL, ...AP, 'pierna anterior', 'pierna posterior'] },
  A14: { id: 'sh3', version: 1, name: 'Fuerza + hipertrofia · 3 días', goals: ['mixed'], splits: ['strength', 'full'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Quien ya conoce sentadilla, banca y peso muerto', summary: 'Sentadilla, banca y peso muerto para ganar fuerza, con accesorios para el resto.', sbd: true, aliases: [...PB, ...SBD] },
  A15: { id: 'sh4', version: 1, name: 'Fuerza + hipertrofia · 4 días', goals: ['mixed'], splits: ['strength', 'upper_lower'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Quien ya conoce sentadilla, banca y peso muerto', summary: 'Banca dos días, sentadilla uno y peso muerto uno, con accesorios para ganar músculo.', sbd: true, aliases: [...PB, ...SBD, ...UL] },
  A16: { id: 'sh5', version: 1, name: 'Fuerza + hipertrofia · 5 días', goals: ['mixed'], splits: ['strength', 'upper_lower'], place: 'gym', levels: ['intermediate'], forWhom: 'Quien ya conoce sentadilla, banca y peso muerto', summary: 'Los básicos de fuerza en cuatro días y un quinto para hombros y brazos.', sbd: true, aliases: [...PB, ...SBD, 'brazos'] },
  A17: { id: 'sbd3', version: 1, name: 'Fuerza SBD · 3 días', goals: ['strength'], splits: ['strength'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Quien ya domina sentadilla, banca y peso muerto', summary: 'Sentadilla dos días, banca tres y peso muerto uno. No hace falta probar máximos.', sbd: true, aliases: [...SBD, 'fuerza'] },
  A18: { id: 'sbd4', version: 1, name: 'Fuerza SBD · 4 días', goals: ['strength'], splits: ['strength'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Quien ya domina sentadilla, banca y peso muerto', summary: 'Sentadilla y banca dos días, peso muerto uno y pocos accesorios.', sbd: true, aliases: [...SBD, 'fuerza'] },
  A19: { id: 'ul5_lower', version: 2, name: 'Torso / pierna con prioridad de tren inferior · 5 días', goals: ['hypertrophy'], splits: ['upper_lower'], place: 'gym', levels: ['intermediate'], forWhom: 'Con experiencia y ganas de más pierna', summary: 'Tres días de pierna y dos de torso, alternos. Frente a «Torso / pierna · 4 días», más cuádriceps e isquios.', lowerPriority: true, aliases: [...UL, 'gluteos', 'pierna', 'tren inferior'] },
  A20: { id: 'home_db2', version: 1, name: 'Casa con mancuernas y banco · 2 días', goals: ['hypertrophy'], splits: ['full'], place: 'home_db', levels: ALL, forWhom: 'Cualquier nivel', summary: 'Todo el cuerpo con mancuernas ajustables y un banco que se incline.', limits: ['Sin jalones ni dominadas: la espalda trabaja con remos.'], aliases: [...FULL, 'casa', 'mancuernas', 'banco'] },
  A21: { id: 'home_db3', version: 1, name: 'Casa con mancuernas y banco · 3 días', goals: ['hypertrophy'], splits: ['full'], place: 'home_db', levels: ALL, forWhom: 'Cualquier nivel', summary: 'Tres sesiones de todo el cuerpo con mancuernas ajustables y banco.', limits: ['Sin jalones ni dominadas: la espalda trabaja con remos.', 'Si las mancuernas se quedan cortas para la pierna, la app te propone una variante más difícil.'], aliases: [...FULL, 'casa', 'mancuernas', 'banco'] },
  A22: { id: 'home_db_ul4', version: 1, name: 'Casa: torso / pierna con mancuernas · 4 días', goals: ['hypertrophy'], splits: ['upper_lower'], place: 'home_db', levels: ALL, forWhom: 'Mejor con algo de experiencia', summary: 'Torso y pierna en casa con mancuernas ajustables y banco.', limits: ['Sin jalones ni dominadas: la espalda trabaja con remos.'], aliases: [...UL, 'casa', 'mancuernas'] },
  A23: { id: 'home_mixed3', version: 1, name: 'Casa con material mixto · 3 días', goals: ['hypertrophy', 'general'], splits: ['full'], place: 'home_mixed', levels: ALL, forWhom: 'Mejor con algo de experiencia', summary: 'Mancuernas, bandas con anclaje y barra de dominadas. Hace falta todo.', limits: ['Usa un anclaje hecho para bandas: una puerta o un mueble pueden ceder.'], aliases: [...FULL, 'casa', 'bandas', 'dominadas', 'mancuernas'] },
  A24: { id: 'home_none', version: 3, name: 'Casa sin material · 3 días', goals: ['general'], splits: ['full'], place: 'home_none', levels: ALL, forWhom: 'Quien empieza o vuelve tras una pausa', summary: 'Pierna por delante y por detrás, empuje, glúteos y tronco con tu peso, en el suelo.', limits: ['Sin tirón para la espalda: en el suelo no hay con qué cargarla, y colgarse de una mesa o una puerta no es seguro. Con mancuernas y banco, mira «Casa con mancuernas y banco»; con bandas y barra, «Casa con material mixto»; con barras cerca, «Parque / calistenia».', 'Los isquios trabajan con poca carga. Si el puente se queda corto, cámbialo por el curl deslizando los talones o hazlo a una pierna.'], aliases: [...FULL, 'casa', 'sin material', 'peso corporal'] },
  A25: { id: 'park2', version: 2, name: 'Parque / calistenia · 2 días', goals: ['general', 'hypertrophy'], splits: ['full'], place: 'park', levels: ALL, forWhom: 'Mejor con algo de experiencia', summary: 'Dominadas, remo en barra baja, flexiones y pierna con tu peso.', limits: ['Los isquios trabajan con poca carga: el puente con los talones lejos es lo que permite el sitio.', 'Si no llegas a las dominadas, usa una banda o cámbialas: no hace falta forzar.'], aliases: [...FULL, 'parque', 'calistenia', 'barras'] },
  A26: { id: 'park_calisthenics', version: 3, name: 'Parque / calistenia · 3 días', goals: ['general', 'hypertrophy'], splits: ['full'], place: 'park', levels: ALL, forWhom: 'Mejor con algo de experiencia', summary: 'Tres sesiones de dominadas, remo en barra baja, flexiones y pierna con tu peso.', limits: ['Los isquios trabajan con poca carga: el puente con los talones lejos es lo que permite el sitio.', 'Si no llegas a las dominadas, usa una banda o cámbialas: no hace falta forzar.'], aliases: [...FULL, 'parque', 'calistenia', 'barras'] },
  A27: { id: 'fb4_rotate', version: 1, name: 'Cuerpo completo · 4 días', goals: ['hypertrophy'], splits: ['full'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Con experiencia o de vuelta tras una pausa', summary: 'Cuatro sesiones de todo el cuerpo con el énfasis repartido.', aliases: [...FULL, ...OFTEN] },
  A28: { id: 'fb5_short', version: 1, name: 'Cuerpo completo breve · 5 días', goals: ['hypertrophy', 'general'], splits: ['full'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Quien puede ir a menudo con poco tiempo', summary: 'Todo el cuerpo en cinco días, con tres o cuatro ejercicios al día.', aliases: [...FULL, ...BRIEF, ...OFTEN] },
  A29: { id: 'groups4', version: 1, name: 'Por grupos · 4 días', goals: ['hypertrophy'], splits: ['groups'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Con experiencia y gusto por centrarse en un grupo al día', summary: 'Pecho y tríceps, espalda y bíceps, pierna, y hombros y brazos.', limits: ['Pecho, espalda y pierna se entrenan un solo día. Si prefieres dos, mira «Torso / pierna · 4 días».'], bySplit: true, aliases: [...GROUPS, ...SHOULDER_ARM] },
  A30: { id: 'groups5', version: 1, name: 'Por grupos · 5 días', goals: ['hypertrophy'], splits: ['groups'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Con experiencia y gusto por centrarse en un grupo al día', summary: 'Un grupo principal al día y un repaso corto más tarde: cada grupo grande se entrena dos días.', bySplit: true, aliases: [...GROUPS, ...SHOULDER_ARM] },
  A31: { id: 'paired6', version: 1, name: 'Pecho y espalda, hombros y brazos, pierna · 6 días', goals: ['hypertrophy'], splits: ['paired'], place: 'gym', levels: ['intermediate'], forWhom: 'Con experiencia y seis días', summary: 'El reparto que muchos llaman «Arnold», dos vueltas por semana.', limits: ['Los hombros y los brazos trabajan casi todos los días de torso.'], bySplit: true, settled: true, aliases: ['arnold', 'arnold split', 'pecho espalda', ...SHOULDER_ARM, ...OFTEN] },
  A32: { id: 'chest4', version: 1, name: 'Prioridad pecho · 4 días', goals: ['hypertrophy'], splits: ['upper_lower'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Con experiencia y ganas de más pecho', summary: 'Los dos días de torso empiezan por el pecho, con presses distintos.', priority: ['chest'], aliases: [...UL, 'pecho', 'prioridad pecho', 'especializacion'] },
  A33: { id: 'back4', version: 1, name: 'Prioridad espalda · 4 días', goals: ['hypertrophy'], splits: ['upper_lower'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Con experiencia y ganas de más espalda', summary: 'Los dos días de torso empiezan por un jalón y un remo.', priority: ['back'], aliases: [...UL, 'espalda', 'prioridad espalda', 'especializacion'] },
  A34: { id: 'arms4', version: 1, name: 'Hombros y brazos · 4 días', goals: ['hypertrophy'], splits: ['upper_lower'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Con experiencia y ganas de más hombro y brazo', summary: 'Hombro lateral, bíceps y tríceps directos los dos días de torso.', priority: ['delt_side', 'biceps', 'triceps'], aliases: [...UL, ...SHOULDER_ARM, 'brazos', 'biceps', 'triceps', 'especializacion'] },
  A35: { id: 'volume4', version: 1, name: 'Más volumen · 4 días', goals: ['hypertrophy'], splits: ['upper_lower'], place: 'gym', levels: ['intermediate'], forWhom: 'Quien ya aguanta bien muchas series', summary: 'Doce series de pecho, espalda y cuádriceps en cuatro días.', limits: ['Los días de torso son largos: unos 75 minutos.'], explicitOnly: true, settled: true, aliases: [...UL, ...VOLUME] },
  A36: { id: 'volume5', version: 1, name: 'Más volumen · 5 días', goals: ['hypertrophy'], splits: ['upper_lower', 'ppl'], place: 'gym', levels: ['intermediate'], forWhom: 'Quien ya aguanta bien muchas series', summary: 'Las mismas series que la de cuatro días, con sesiones más cortas.', explicitOnly: true, settled: true, aliases: [...PPL, ...UL, ...VOLUME] },
  A37: { id: 'guided2', version: 1, name: 'Máquinas y poleas · 2 días', goals: ['hypertrophy'], splits: ['full'], place: 'machines', levels: ALL, forWhom: 'Cualquiera que prefiera máquinas', summary: 'Dos sesiones de cuerpo completo sin barra, banco ni mancuernas.', aliases: [...FULL, ...MACHINES] },
  A38: { id: 'guided4', version: 1, name: 'Máquinas y poleas · 4 días', goals: ['hypertrophy'], splits: ['upper_lower'], place: 'machines', levels: ALL, forWhom: 'Cualquiera que prefiera máquinas', summary: 'Torso y pierna con ejercicios guiados, fáciles de repetir igual cada semana.', aliases: [...UL, ...MACHINES] },
  H01: { id: 'hy_start3', version: 1, name: 'Híbrida para empezar · 3 días', goals: ['general', 'mixed'], splits: ['full'], place: 'gym', levels: ['beginner'], forWhom: 'Quien empieza', summary: 'Dos días de pesas completos con algo de bici suave al final, y un día de correr y andar a ratos.', mix: ['hybrid'], focus: ['balanced'], aliases: HYB },
  H02: { id: 'hy_return3', version: 1, name: 'Regreso al entreno híbrido · 3 días', goals: ['general', 'mixed'], splits: ['full'], place: 'gym', levels: ['returning', 'beginner', 'intermediate'], forWhom: 'Quien vuelve tras una pausa', summary: 'Pocas series, cardio suave sin impacto y algo de movilidad. Para recuperar el hábito antes de apretar.', mix: ['hybrid'], focus: ['balanced'], comeback: true, aliases: [...HYB, 'vuelta', 'volver', 'readaptacion'] },
  H03: { id: 'hy_bal4', version: 1, name: 'Híbrida equilibrada · 4 días', goals: ['mixed', 'general'], splits: ['full'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Con algo de experiencia en pesas y corriendo', summary: 'Dos días de pesas completos, una carrera suave y otra con cambios de ritmo.', settled: true, mix: ['hybrid'], focus: ['balanced'], aliases: HYB },
  H04: { id: 'hy_bal5', version: 1, name: 'Híbrida equilibrada · 5 días', goals: ['mixed', 'hypertrophy'], splits: ['upper_lower', 'full'], place: 'gym', levels: ['intermediate'], forWhom: 'Con experiencia', summary: 'Tres días de pesas y dos de carrera, con la pierna pesada después del descanso.', settled: true, mix: ['hybrid'], focus: ['balanced'], aliases: HYB },
  H05: { id: 'hy_bal6', version: 1, name: 'Híbrida equilibrada · 6 días', goals: ['mixed', 'general'], splits: ['upper_lower', 'full'], place: 'gym', levels: ['intermediate'], forWhom: 'Con experiencia y seis días', summary: 'Tres días de pesas y tres de cardio: uno con cambios de ritmo, uno de bici suave y uno largo.', settled: true, mix: ['hybrid'], focus: ['balanced'], aliases: HYB },
  H06: { id: 'hy_pb4', version: 2, name: 'Powerbuilding híbrido · 4 días', goals: ['mixed', 'strength'], splits: ['strength', 'upper_lower'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Quien ya conoce sentadilla, banca y peso muerto', summary: 'Básicos pesados y accesorios tres días, y una carrera suave aparte.', limits: ['Los tres días de pesas duran entre 60 y 65 minutos.'], settled: true, sbd: true, mix: ['hybrid'], focus: ['strength'], aliases: [...HYB, ...PB] },
  H07: { id: 'hy_pb5', version: 2, name: 'Powerbuilding híbrido · 5 días', goals: ['mixed', 'strength'], splits: ['strength', 'upper_lower'], place: 'gym', levels: ['intermediate'], forWhom: 'Con experiencia en los tres básicos y alguna dominada', summary: 'Cuatro días de pesas con los tres básicos y dominadas dos veces, una carrera suave y cambios de ritmo en bici.', limits: ['Si no llegas a cinco dominadas, usa ayuda o cámbialas por un jalón: el resto no cambia.'], settled: true, sbd: true, mix: ['hybrid'], focus: ['strength'], aliases: [...HYB, ...PB] },
  H08: { id: 'hy_all6', version: 1, name: 'Fuerza, hipertrofia y carrera · 6 días', goals: ['mixed', 'hypertrophy'], splits: ['upper_lower', 'strength'], place: 'gym', levels: ['intermediate'], forWhom: 'Con experiencia y seis días', summary: 'Un día de fuerza y otro de músculo para torso y para pierna, y dos carreras.', settled: true, sbd: true, mix: ['hybrid'], focus: ['strength', 'hypertrophy'], aliases: [...HYB, ...PB] },
  H09: { id: 'hy_look5', version: 1, name: 'Híbrida con prioridad estética · 5 días', goals: ['hypertrophy', 'mixed'], splits: ['upper_lower'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Con experiencia y ganas de músculo', summary: 'Cuatro días de torso y pierna para ganar músculo, con cardio suave que no compite.', settled: true, mix: ['hybrid'], focus: ['hypertrophy'], aliases: [...HYB, 'estetica', 'estetico'] },
  H10: { id: 'hy_run5', version: 1, name: 'Prioridad carrera, 5 km · 5 días', goals: ['general', 'mixed'], splits: ['full'], place: 'gym', levels: ['intermediate'], forWhom: 'Quien ya corre media hora seguida', summary: 'Tres carreras —suave, con cambios de ritmo y larga— y dos días de fuerza.', settled: true, mix: ['hybrid', 'endurance'], focus: ['endurance'], aliases: [...HYB, '5k', '5 km', '10 km', 'correr', 'carrera', 'running'] },
  H11: { id: 'hy_cali4', version: 1, name: 'Calistenia y gimnasio · 4 días', goals: ['mixed', 'hypertrophy'], splits: ['upper_lower'], place: 'gym', levels: ['returning', 'intermediate'], forWhom: 'Quien hace alguna dominada o usa ayuda', summary: 'El torso con tu peso —dominadas, fondos, flexiones— y la pierna con barra y máquinas.', settled: true, mix: ['calisthenics', 'hybrid'], focus: ['calisthenics'], aliases: ['calistenia', 'street workout', 'dominadas', 'fondos', 'peso corporal'] },
  H12: { id: 'hy_short4', version: 2, name: 'Híbrida de sesiones cortas · 4 días', goals: ['general', 'mixed'], splits: ['full'], place: 'gym', levels: ALL, forWhom: 'Cualquier nivel con poco tiempo', summary: 'Dos días de pesas y dos de cardio suave, de 30 a 45 minutos cada uno.', mix: ['hybrid'], focus: ['balanced'], aliases: [...HYB, ...BRIEF] },
}

export const PLACE_LABEL: Record<RecipePlace, string> = { gym: 'Gimnasio completo', machines: 'Máquinas y poleas', home_db: 'Casa: mancuernas y banco', home_mixed: 'Casa: material mixto', home_none: 'Casa sin material', park: 'Parque / calistenia' }
export const SPLIT_LABEL: Record<RecipeSplit, string> = { full: 'Cuerpo completo', upper_lower: 'Torso / pierna', ppl: 'Empuje / tirón / pierna', ant_post: 'Anterior / posterior', strength: 'Fuerza y básicos', groups: 'Por grupos', paired: 'Pecho y espalda / hombros y brazos / pierna' }
export const GOAL_LABEL: Record<Goal, string> = { hypertrophy: 'Músculo', mixed: 'Fuerza + músculo', strength: 'Fuerza', general: 'General' }
export const SPLIT_PREF_LABEL: Record<SplitPref, string> = { none: 'Sin preferencia de reparto', full: 'Cuerpo completo', upper_lower: 'Torso / pierna', ppl: 'Empuje / tirón / pierna', ant_post: 'Anterior / posterior', strength: 'Fuerza y básicos (SBD)', groups: 'Por grupos musculares', paired: 'Pecho y espalda / hombros y brazos / pierna' }
const PLACE_LOCATION: Record<RecipePlace, Location> = { gym: 'gym', machines: 'gym', home_db: 'home', home_mixed: 'home', home_none: 'home', park: 'outdoor' }

export interface Recipe extends RecipeData, RecipeMeta {
  /** Material imprescindible: unión del material de sus ejercicios. */
  equipment: EquipmentId[]
  location: Location
}

/** Ids de las referencias de fuerza (práctica específica de sentadilla, banca y peso muerto convencional). */
const SBD_IDS = new Set(['sentadilla_barra', 'press_banca_barra', 'peso_muerto_convencional'])

export const RECIPES: Recipe[] = RECIPE_DATA.map((d) => {
  const meta = META[d.code]
  const equipment = [...new Set(d.sessions.flatMap((s) => s.items.flatMap((i) => getExercise(i[0])?.equipment ?? [])))].sort()
  return { ...d, ...meta, equipment, location: PLACE_LOCATION[meta.place] }
})

export const RECIPE_BY_ID: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.id, r]))
export const RECIPE_BY_CODE: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.code, r]))

/** Plantillas anteriores retiradas del catálogo: las rutinas y sesiones que las usaron siguen funcionando (guardan su copia). */
export const RETIRED_TEMPLATES: Record<string, { name: string; why: string }> = {
  strength3_gym: { name: 'Fuerza básica · 3 días', why: 'Era una plantilla de fuerza para empezar. No se ha convertido en la SBD de 3 días (pensada para intermedios): compárala con una propuesta actualizada si quieres.' },
  mixed4_gym: { name: 'Mixta fuerza + músculo · 4 días', why: 'Sustituida en el catálogo por las recetas de fuerza + hipertrofia, que cambian la elegibilidad. Tu rutina no se modifica.' },
  home_basic: { name: 'Casa con material básico · 3 días', why: 'Sustituida por «Casa con material mixto» (exige un anclaje para bandas) y por las plantillas de mancuernas. Tu rutina no se modifica.' },
}

// ───────────────────────── Dosis base (apartado 3.3) ─────────────────────────

/** ¿Es una referencia de fuerza? Sentadilla, banca o convencional a pocas repeticiones (≤ 8) en las recetas A14–A18. */
export function isStrengthReference(recipe: Pick<Recipe, 'sbd'>, item: RecipeItem): boolean {
  return !!recipe.sbd && SBD_IDS.has(item[0]) && item[4] === 'rep' && item[3] <= 8
}

/**
 * Prescripción base de una fila de la receta. Series y rango: los del anexo. RIR, descanso y aproximaciones: valores
 * iniciales prácticos del apartado 3.3 (editables; +30/+60 s en la sesión). No se multiplica nada por el perfil.
 */
export function recipePrescription(ex: Exercise, item: RecipeItem, opts: { reference: boolean; firstCompound: boolean; level: Level }): Prescription {
  const [, sets, min, max, unit, run] = item
  if (run) return cardioPrescription(run.kind, [min / 60, max / 60], run.intervals)
  if (ex.pattern === 'mobility') return { sets, repMin: 0, repMax: 0, rirMin: 0, rirMax: 0, restSec: 15, warmupSets: 0, timeMinSec: min, timeMaxSec: max, unit: 'time' }
  if (unit === 's') return { sets, repMin: 0, repMax: 0, rirMin: 0, rirMax: 0, restSec: 60, warmupSets: 0, timeMinSec: min, timeMaxSec: max, unit: 'time' }
  const compound = ex.category === 'compound'
  let rir: [number, number]
  let rest: number
  if (opts.reference) {
    rir = [2, 3]
    rest = 180
  } else if (ex.category === 'core') {
    rir = [1, 3]
    rest = 60
  } else if (isBodyweightDynamic(ex)) {
    rir = opts.level === 'beginner' ? [2, 3] : [1, 3]
    rest = ex.pattern === 'pull_v' || ex.pattern === 'pull_h' || ex.pattern === 'push_h' ? 120 : ex.pattern === 'calves' ? 60 : 90
  } else if (compound) {
    rir = opts.level === 'beginner' ? [2, 3] : [1, 3]
    rest = ex.loadType === 'band' ? 120 : 150
  } else {
    rir = [1, 3]
    rest = 90
  }
  const role = opts.reference || opts.firstCompound ? 'main' : 'secondary'
  const wu = compound && isLoadedDynamic(ex) ? warmupSets(opts.level, ex, role, opts.reference) : 0
  const note = opts.reference && ex.id === 'peso_muerto_convencional' ? 'Si necesitas más descanso en el convencional, usa 240–300 s (+60 s en la sesión).' : undefined
  return { sets, repMin: min, repMax: max, rirMin: rir[0], rirMax: rir[1], restSec: rest, warmupSets: wu, unit: 'reps', ...(opts.reference ? { reference: true } : {}), ...(note ? { note } : {}) }
}

// ───────────────────────── Construcción de la propuesta ─────────────────────────

export interface RecipeSubstitution {
  from: string
  to: string | null
  reason: string
}

export interface DayMinutes {
  dayId: string
  base: { minutes: number; low: number; high: number }
  learning: { minutes: number; low: number; high: number } | null
}

export interface RecipeBuild {
  recipe: Recipe
  draft: RoutineDraft
  /** uid del ejercicio → su hueco en la receta, para cambiarlo en la vista previa. */
  positions: Record<string, string>
  /** Material que falta en el perfil (la receta no se puede elegir sin él). */
  missing: EquipmentId[]
  /** Ejercicios excluidos en el perfil: sustitución con el mismo patrón y material disponible (o retirada si no hay). */
  substitutions: RecipeSubstitution[]
  /** Protección que impide usar la receta (menores o señales de salud). */
  blocked: string | null
  minutes: DayMinutes[]
  maxMinutes: number
  maxLearningMinutes: number | null
  table: FrequencyRow[]
  volume: RegionVolume[]
}

/** Ejercicios cambiados en la vista previa. Clave: día y posición en la receta («0-2»), que no se mueven aunque se quite otro. */
export type RecipeChanges = Record<string, string>
export const changeKey = (session: number, item: number) => `${session}-${item}`

const LETTER = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

function fmtRange(d: { low: number; high: number }): string {
  return d.low === d.high ? `≈${d.low} min` : `${d.low}–${d.high} min`
}
export { fmtRange as minutesText }

/**
 * Construye la propuesta de una receta para un perfil. No guarda nada. Mismo perfil + misma versión editorial = mismo
 * resultado. Las exclusiones del perfil se sustituyen por el mismo patrón con material disponible (y se explica).
 */
export function buildFromRecipe(r: Recipe, profile: Profile, opts: { learningDone?: boolean; changes?: RecipeChanges } = {}): RecipeBuild {
  const scope = checkScope(profile)
  const blocked = scope.kind === 'youth'
    ? 'Las plantillas son para adultos. Entre 14 y 17 años, usa el programa supervisado.'
    : scope.kind === 'out'
      ? profile.ageBand === 'under14'
        ? 'Las plantillas son para adultos. Con menos de 14 años, la fuerza se entrena con un adulto cualificado.'
        : 'Con lo que has marcado en salud, habla antes con un profesional sanitario. Puedes verla, pero no usarla.'
      : null
  const level: Level = profile.level
  const excluded = new Set(profile.excludedExercises)
  const substitutions: RecipeSubstitution[] = []
  const missing = new Set<EquipmentId>()
  const references: string[] = []
  const positions: Record<string, string> = {}
  const days: RoutineDay[] = r.sessions.map((s, di) => {
    const id = `d${di + 1}`
    let compoundSeen = false
    const exercises: RoutineExercise[] = []
    s.items.forEach((item, ii) => {
      let exId = item[0]
      const change = opts.changes?.[changeKey(di, ii)]
      const base = getExercise(exId)
      if (!base) return
      const adaptations: NonNullable<RoutineExerciseOrigin['adaptations']> = []
      if (change && change !== exId && getExercise(change) && !excluded.has(change)) {
        adaptations.push({ kind: 'substitution', text: `Cambiado por ti: en la plantilla es ${base.name}.`, at: 0 })
        exId = change
      } else if (excluded.has(exId)) {
        const alt = alternativesFor(exId, profile.equipment, level, [...excluded]).find((a) => a.available && a.exercise.pattern === base.pattern && !a.exercise.custom)
        if (!alt) {
          substitutions.push({ from: exId, to: null, reason: `Lo has excluido y no hay otra variante del mismo patrón con tu material: se quita de «${s.name}». Revisa la cobertura.` })
          return
        }
        substitutions.push({ from: exId, to: alt.exercise.id, reason: `Lo has excluido: se usa ${alt.exercise.name} (mismo patrón, tu material). Los kg no se trasladan.` })
        adaptations.push({ kind: 'exclusion', text: `Sustituye a ${base.name} (excluido en tu perfil).`, at: 0 })
        exId = alt.exercise.id
      }
      const ex = getExercise(exId) as Exercise
      for (const e of ex.equipment) if (!hasEquipment(profile.equipment, { ...ex, equipment: [e] })) missing.add(e)
      const reference = isStrengthReference(r, [exId, ...item.slice(1)] as RecipeItem)
      const firstCompound = ex.category === 'compound' && isLoadedDynamic(ex) && !compoundSeen
      if (ex.category === 'compound' && isLoadedDynamic(ex)) compoundSeen = true
      if (reference && !references.includes(exId)) references.push(exId)
      // Un cambio puede llevar a otra unidad (de repeticiones a segundos): entonces manda la dosis habitual del nuevo.
      const sameUnit = (ex.loadType === 'time') === (item[4] === 's')
      const prescription = sameUnit ? recipePrescription(ex, item, { reference, firstCompound, level }) : { ...(prescriptionFor(exId, ex.category === 'compound' ? 'secondary' : 'accessory', profile) ?? recipePrescription(ex, item, { reference, firstCompound, level })), ...(isCardio(exId) ? {} : { sets: item[1] }) }
      const origin: RoutineExerciseOrigin = {
        base: { templateId: r.id, templateVersion: r.version, sets: item[1], repMin: item[4] === 'rep' ? item[2] : 0, repMax: item[4] === 'rep' ? item[3] : 0, ...(item[4] === 's' ? { timeMinSec: item[2], timeMaxSec: item[3] } : {}) },
        ...(adaptations.length ? { adaptations } : {}),
        ...(r.sbd ? { role: reference ? 'strength' as const : 'complement' as const } : {}),
      }
      const uid = `${id}-${exercises.length}-${exId}`
      positions[uid] = changeKey(di, ii)
      exercises.push({ uid, exerciseId: exId, prescription, origin })
    })
    return { id, name: s.name, focus: focusOf(r, s.name), exercises }
  })
  const schedule = r.sessions.map((s, i) => ({ weekday: s.weekday, dayId: days[i].id }))
  const targets = targetRegionsFor(profile)
  const version = { days, schedule, engineVersion: ENGINE_VERSION, plan: { muscleMap: CURRENT_MUSCLE_MAP } }
  const volume = weeklyRegionVolume(version)
  const table = frequencyRows(volume, targets, profile)
  // Aprendizaje / adaptación: dosis temporal (no cambia la receta). Se calcula aparte para mostrar las dos duraciones.
  const famReason: 'beginner' | 'returning' | null = blocked || opts.learningDone ? null : level === 'beginner' ? 'beginner' : wantsReturnAdaptation(profile) ? 'returning' : null
  const familiarization = famReason ? { sessions: FAMILIARIZATION_SESSIONS, reason: famReason } : null
  const minutes: DayMinutes[] = days.map((d) => {
    const b = dayDuration(d)
    const l = familiarization ? dayDuration({ ...d, exercises: d.exercises.map((re) => ({ ...re, technique: undefined, prescription: applyFamiliarization(re.prescription, getExercise(re.exerciseId)) })) }) : null
    return { dayId: d.id, base: { minutes: b.minutes, low: b.low, high: b.high }, learning: l ? { minutes: l.minutes, low: l.low, high: l.high } : null }
  })
  const maxMinutes = Math.max(0, ...minutes.map((m) => m.base.minutes))
  const maxLearningMinutes = familiarization ? Math.max(0, ...minutes.map((m) => m.learning?.minutes ?? 0)) : null
  const warnings: string[] = [...(r.limits ?? [])]
  for (const s of substitutions) warnings.push(s.reason)
  if (missing.size) warnings.push(`Te falta material: ${listText([...missing].map((e) => lower(EQUIPMENT_LABEL[e])))}.`)
  if (!r.levels.includes(level)) warnings.push(`Pensada para: ${lower(r.forWhom)}.`)
  const freqTxt = table.filter((t) => t.target).map((t) => `${REGION_LABEL[t.region].toLowerCase()} ${t.directDays}`).join(', ')
  const rationale = [
    r.summary,
    'Cada ejercicio trae sus series y repeticiones. Puedes cambiarlas cuando quieras.',
    `Días con trabajo directo: ${freqTxt}.`,
    ...(familiarization ? [`${famReason === 'beginner' ? 'Tus primeros' : 'Para volver,'} ${familiarization.sessions} días válidos llevan la mitad de las series, dejando 3–4 repeticiones en reserva.`] : []),
    'Es una propuesta de Forja: el conjunto no se ha probado en un estudio.',
  ]
  const plan: RoutinePlanInfo = {
    engineVersion: ENGINE_VERSION, goal: r.goals[0], level, desiredFrequency: profile.frequency, targetRegions: targets, references, minutes: profile.minutesPerSession,
    template: { id: r.id, code: r.code, version: r.version, contentVersion: TEMPLATE_CONTENT_VERSION }, muscleMap: CURRENT_MUSCLE_MAP,
  }
  const draft: RoutineDraft = {
    name: r.name, kind: 'template', templateId: r.id, days, schedule, rampWeeks: 0, familiarization, plan, rationale, warnings: [...new Set(warnings)], engineVersion: ENGINE_VERSION, youth: false,
  }
  return { recipe: r, draft, positions, missing: [...missing], substitutions, blocked, minutes, maxMinutes, maxLearningMinutes, table, volume }
}

const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1)

function focusOf(r: Recipe, sessionName: string): RoutineDay['focus'] {
  const n = sessionName.toLowerCase()
  if (n.startsWith('torso')) return 'upper'
  if (n.startsWith('pierna')) return 'legs'
  if (n.startsWith('empuje')) return 'push'
  if (n.startsWith('tirón')) return 'pull'
  if (n.startsWith('hombros')) return 'arms_shoulders'
  return r.splits.includes('full') || r.splits.includes('ant_post') ? 'full' : 'custom'
}

function frequencyRows(volume: RegionVolume[], targets: Region[], profile: Profile): FrequencyRow[] {
  const desired = profile.frequency === 'auto' ? null : profile.frequency
  const order: Region[] = ['chest', 'back', 'quads', 'hamstrings', 'glutes', 'delt_front', 'delt_side', 'delt_rear', 'biceps', 'triceps', 'calves', 'core', 'core_iso']
  const by = new Map(volume.map((v) => [v.region, v]))
  return order.map((region) => {
    const v = by.get(region)
    const target = targets.includes(region)
    return { region, desired: target ? desired : null, target, directDays: v?.directDays ?? 0, secondaryOnlyDays: v?.secondaryOnlyDays ?? 0, direct: v?.direct ?? 0, estimated: v?.estimated ?? 0 }
  })
}

// ───────────────────────── Resúmenes para tarjetas y comparador ─────────────────────────

/** Días propuestos: los de la plantilla si los tienes marcados; si no, de entre los tuyos, los más separados. */
export function weekdaysFor(r: Pick<Recipe, 'sessions'>, available: number[]): number[] {
  const own = r.sessions.map((s) => s.weekday)
  const mine = new Set(available)
  return own.every((d) => mine.has(d)) || mine.size < own.length ? own : pickSpacedDays([...mine], own.length)
}

/** La propuesta con esos días ya puestos. */
export function onMyDays(b: Pick<RecipeBuild, 'draft' | 'recipe'>, available: number[]): RoutineDraft {
  const days = weekdaysFor(b.recipe, available)
  return { ...b.draft, schedule: b.draft.days.map((d, i) => ({ weekday: days[i], dayId: d.id })) }
}

/** «Barra y discos, banco, poleas y máquinas». */
export function equipmentText(r: Pick<Recipe, 'equipment'>): string {
  const s = listText(r.equipment.map((e) => lower(EQUIPMENT_LABEL[e])))
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Sin material'
}

/** Calendario corto: «L J» o «L M J V». */
export function calendarText(r: Pick<Recipe, 'sessions'>): string {
  return r.sessions.map((s) => LETTER[s.weekday]).join(' ')
}

/** Práctica semanal de básicos (días con el ejercicio exacto; el rumano no cuenta como convencional). */
export function basicsPractice(r: Recipe): { id: string; name: string; days: number }[] {
  const p = exercisePractice({ days: r.sessions.map((s, i) => ({ id: `d${i}`, name: s.name, focus: 'custom', exercises: s.items.map((it) => ({ uid: it[0], exerciseId: it[0], prescription: { sets: it[1], repMin: it[2], repMax: it[3], rirMin: 2, rirMax: 3, restSec: 90, warmupSets: 0 } })) })), schedule: r.sessions.map((s, i) => ({ weekday: s.weekday, dayId: `d${i}` })) })
  return ['sentadilla_barra', 'press_banca_barra', 'peso_muerto_convencional'].filter((id) => p.has(id)).map((id) => ({ id, name: getExercise(id)?.name ?? id, days: p.get(id) ?? 0 }))
}

// ───────────────────────── Búsqueda ─────────────────────────

export function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/\s+/g, ' ').trim()
}

/** Busca por nombre, código, alias (PPL, upper lower, powerbuilding, SBD…), reparto, lugar y ejercicios. */
export function recipeMatches(r: Recipe, q: string): boolean {
  const nq = normalize(q).replace(/[/·]/g, ' ').replace(/\s+/g, ' ')
  if (!nq) return true
  const hay = normalize([r.name, r.code, ...r.aliases, ...r.splits.map((s) => SPLIT_LABEL[s]), ...(r.mix ?? []).map((m) => MIX_LABEL[m]), PLACE_LABEL[r.place], ...r.sessions.flatMap((s) => s.items.map((i) => getExercise(i[0])?.name ?? ''))].join(' | ')).replace(/[/·]/g, ' ')
  return nq.split(' ').every((w) => hay.includes(w))
}

// ───────────────────────── Selección determinista (apartado 4.3) ─────────────────────────

export interface RecipeConflict {
  kind: 'blocked' | 'material' | 'place' | 'days' | 'level' | 'goal' | 'explicit' | 'priority' | 'frequency' | 'time'
  text: string
  /** Impide que «encaje» (la plantilla sigue visible en el catálogo completo). */
  hard: boolean
}

export interface RecipeFit {
  recipe: Recipe
  build: RecipeBuild
  fits: boolean
  conflicts: RecipeConflict[]
  /** Por qué encaja (para la tarjeta). */
  reasons: string[]
  /** Clave de orden: menor = antes. */
  rank: number[]
}

const GOAL_COMPAT: Record<Goal, Goal[]> = { hypertrophy: ['hypertrophy', 'mixed', 'general'], mixed: ['mixed', 'strength', 'hypertrophy'], strength: ['strength', 'mixed', 'hypertrophy'], general: ['general', 'hypertrophy'] }
const LOWER: Region[] = ['quads', 'hamstrings', 'glutes']

/**
 * Orden fijo de desempate (documentado en EVIDENCIA): puntos de partida prácticos «sin preferencia» del apartado 4.3.
 * 2 días: cuerpo completo estándar o breve; 3: cuerpo completo o torso/pierna/cuerpo completo (PPL 3 como alternativa);
 * 4: torso/pierna, pierna anterior/posterior o anterior/posterior; 5: PPL+torso/pierna; casa y parque según material.
 */
const TIE_ORDER = [
  'A01', 'A02', 'A06', 'A15', 'A14', 'A17', 'A18', 'A16', 'A11', 'A08', 'A13', 'A12', 'A27', 'A09', 'A05', 'A37', 'A38', 'A21', 'A22', 'A20', 'A23', 'A26', 'A25', 'A24', 'A03', 'A04', 'A07', 'A28',
  'A32', 'A33', 'A34', 'A30', 'A29', 'A19', 'A10', 'A31', 'A35', 'A36',
  'H02', 'H12', 'H01', 'H03', 'H04', 'H05', 'H06', 'H07', 'H08', 'H09', 'H11', 'H10',
]

export function sessionTarget(profile: Profile): number {
  const available = new Set(profile.days).size
  return Math.min(available, AUTO_SESSION_CAP[profile.level])
}

/** ¿La modalidad elegida pide un plan así? Sin modalidad, nunca: los objetivos de siempre siguen con sus recomendaciones. */
export function wantsMix(p: Pick<Profile, 'modality' | 'sport'>, r: Pick<Recipe, 'mix'>): boolean {
  if (!p.modality || !r.mix) return false
  const second = p.sport?.secondary ?? []
  if (p.modality === 'hybrid') return true
  if (p.modality === 'endurance') return r.mix.includes('endurance') || r.mix.includes('hybrid')
  if (p.modality === 'calisthenics') return r.mix.includes('calisthenics') || (second.includes('endurance') && r.mix.includes('hybrid'))
  return (second.includes('endurance') && (r.mix.includes('hybrid') || r.mix.includes('endurance'))) || (second.includes('calisthenics') && r.mix.includes('calisthenics'))
}

/** Evalúa todas las recetas para un perfil y las ordena. Determinista: sin azar y con desempate fijo. */
export function rankRecipes(profile: Profile, opts: { split?: SplitPref; learningDone?: boolean; changes?: { id: string; map: RecipeChanges } } = {}): RecipeFit[] {
  const split = opts.split ?? profile.splitPref ?? 'none'
  const available = new Set(profile.days).size
  const target = sessionTarget(profile)
  const priorities = new Set(profile.priorityRegions ?? [])
  const wantsLower = LOWER.some((r) => priorities.has(r))
  const adapting = profile.level !== 'intermediate' ? !opts.learningDone : wantsReturnAdaptation(profile)
  const mixed = !!profile.modality
  const focus: HybridFocus = profile.modality === 'endurance' || profile.modality === 'calisthenics' ? profile.modality : profile.modality === 'custom' ? (profile.sport?.secondary?.includes('calisthenics') ? 'calisthenics' : profile.goal === 'hypertrophy' ? 'hypertrophy' : 'balanced') : profile.sport?.focus ?? 'balanced'
  const out: RecipeFit[] = RECIPES.map((r) => {
    const build = buildFromRecipe(r, profile, { learningDone: opts.learningDone, changes: opts.changes?.id === r.id ? opts.changes.map : undefined })
    const k = r.sessions.length
    const conflicts: RecipeConflict[] = []
    const reasons: string[] = []
    if (r.mix && !wantsMix(profile, r)) conflicts.push({ kind: 'goal', text: r.mix[0] === 'calisthenics' ? 'Se recomienda si eliges la modalidad Calistenia o Atleta híbrido.' : 'Mezcla pesas y cardio: se recomienda si eliges una modalidad que los combine.', hard: true })
    if (r.comeback && !wantsReturnAdaptation(profile)) conflicts.push({ kind: 'explicit', text: 'Pensada para volver tras una pausa.', hard: true })
    if (build.blocked) conflicts.push({ kind: 'blocked', text: build.blocked, hard: true })
    if (build.missing.length) conflicts.push({ kind: 'material', text: `Te falta material: ${listText(build.missing.map((e) => lower(EQUIPMENT_LABEL[e])))}.`, hard: true })
    if (k > available) conflicts.push({ kind: 'days', text: `Necesita ${k} días y tienes ${available}.`, hard: true })
    if (!profile.locations.includes(r.location)) conflicts.push({ kind: 'place', text: `Es para ${PLACE_LABEL[r.place].toLowerCase()} y no lo tienes marcado.`, hard: true })
    if (r.explicitOnly) conflicts.push({ kind: 'explicit', text: 'Es exigente: elígela solo si lo tienes claro.', hard: true })
    if (!r.levels.includes(profile.level)) conflicts.push({ kind: 'level', text: `Pensada para: ${lower(r.forWhom)}.`, hard: true })
    if (r.bySplit && split !== 'none' && !matchesSplit(r, split)) conflicts.push({ kind: 'explicit', text: 'Reparto distinto del que has elegido.', hard: true })
    else if (r.bySplit && split === 'none') conflicts.push({ kind: 'explicit', text: 'Se recomienda solo si eliges ese reparto.', hard: true })
    if (r.settled && adapting && r.levels.includes(profile.level)) conflicts.push({ kind: 'level', text: 'Mejor cuando termines la adaptación.', hard: true })
    if (r.lowerPriority && !wantsLower) conflicts.push({ kind: 'priority', text: 'Solo si has pedido prioridad de pierna o glúteos.', hard: true })
    const goalIdxs = r.goals.map((g) => GOAL_COMPAT[profile.goal].indexOf(g)).filter((i) => i >= 0)
    const goalIdx = goalIdxs.length ? Math.min(...goalIdxs) : 9
    if (goalIdx === 9) conflicts.push({ kind: 'goal', text: `Su objetivo es otro: ${GOAL_LABEL[r.goals[0]].toLowerCase()}.`, hard: true })
    if (profile.frequency !== 'auto') {
      const f = profile.frequency
      const short = build.table.filter((t) => t.target && t.directDays < f)
      if (short.length) conflicts.push({ kind: 'frequency', text: `Pediste ${f} ${f === 1 ? 'día' : 'días'} por grupo y sale: ${short.map((t) => `${REGION_LABEL[t.region].toLowerCase()} ${t.directDays}`).join(', ')}.`, hard: false })
    }
    const overTime = build.maxMinutes > profile.minutesPerSession * 1.05
    if (overTime) {
      const longest = build.minutes.reduce((a, b) => (b.base.minutes > a.base.minutes ? b : a))
      conflicts.push({ kind: 'time', text: `La sesión más larga dura ${fmtRange(longest.base)} y tienes ${profile.minutesPerSession}.`, hard: false })
    } else if (build.maxMinutes > profile.minutesPerSession) {
      // Pasarse por poco no la descarta, pero se dice: antes salía como «Cabe en 60 min».
      conflicts.push({ kind: 'time', text: `Se pasa un poco: la sesión más larga sale en unos ${build.maxMinutes} min y tienes ${profile.minutesPerSession}. Hay versión corta al abrirla.`, hard: false })
    }
    if (k === target) reasons.push(`Usa ${k} de tus ${available} días`)
    if (split !== 'none' && matchesSplit(r, split)) reasons.push(`Reparto preferido: ${SPLIT_PREF_LABEL[split].toLowerCase()}`)
    if (goalIdx === 0) reasons.push(`Objetivo: ${GOAL_LABEL[r.goals[0]].toLowerCase()}`)
    if (build.maxMinutes <= profile.minutesPerSession) reasons.push(`Cabe en ${profile.minutesPerSession} min`)
    const fits = !conflicts.some((c) => c.hard)
    const dayRank = k === target ? 0 : k < target ? 1 + (target - k) : 10 + (k - target)
    const splitRank = split === 'none' ? 0 : matchesSplit(r, split) ? 0 : 1
    const freqRank = conflicts.some((c) => c.kind === 'frequency') ? 1 : 0
    const placeRank = profile.locations.includes(r.location) ? 0 : 1
    // Una prioridad marcada adelanta la plantilla que la trabaja; sin prioridades, no cambia nada.
    const wanted = (r.lowerPriority && wantsLower) || (r.priority ?? []).some((x) => priorities.has(x))
    if (wanted) reasons.push('Da prioridad a lo que has marcado')
    const tie = TIE_ORDER.indexOf(r.code)
    if (r.mix && mixed && fits) reasons.unshift(MIX_LABEL[r.mix[0]])
    // Con una modalidad elegida, primero lo que la mezcla y tiene su prioridad. Sin ella, el orden de siempre.
    const mixRank = mixed ? [r.mix ? 0 : 1, r.comeback && fits ? 0 : 1, r.focus?.includes(focus) ? 0 : 1] : []
    const rank = [fits ? 0 : 1, ...mixRank, splitRank, dayRank, placeRank, goalIdx, freqRank, overTime ? 1 : 0, wanted ? 0 : 1, tie < 0 ? TIE_ORDER.length : tie]
    return { recipe: r, build, fits, conflicts, reasons, rank }
  })
  return out.sort((a, b) => cmp(a.rank, b.rank))
}

function cmp(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0)
  return 0
}

export function matchesSplit(r: Recipe, split: SplitPref): boolean {
  if (split === 'none') return true
  if (split === 'strength') return r.splits.includes('strength')
  return r.splits.includes(split)
}

/** Alternativas cuando la receta no cabe en el tiempo indicado (no se recorta nada sin aceptación). */
export function timeAlternatives(fit: RecipeFit, all: RecipeFit[], profile: Profile): { label: string; detail: string; recipeId?: string }[] {
  const out: { label: string; detail: string; recipeId?: string }[] = []
  const r = fit.recipe
  const max = fit.build.maxMinutes
  out.push({ label: `Indicar más minutos (≈${Math.ceil(max / 5) * 5})`, detail: 'Cambia el tiempo en tu perfil.' })
  if (r.briefVariant) {
    const b = all.find((x) => x.recipe.code === r.briefVariant)
    if (b) out.push({ label: `Variante breve: ${b.recipe.name}`, detail: `Sesión más larga ≈${b.build.maxMinutes} min, con menos series.`, recipeId: b.recipe.id })
  }
  const other = all.find((x) => x.fits && x.recipe.id !== r.id && x.build.maxMinutes <= profile.minutesPerSession * 1.05 && x.recipe.sessions.length >= r.sessions.length)
  if (other) out.push({ label: `Otro reparto: ${other.recipe.name}`, detail: `Sesión más larga ≈${other.build.maxMinutes} min.`, recipeId: other.recipe.id })
  return out
}

/** Id estable de una propuesta (para comparar «misma propuesta»). */
export function buildFingerprint(b: RecipeBuild): string {
  return stableHash(JSON.stringify([b.recipe.id, b.recipe.version, b.draft.days.map((d) => d.exercises.map((e) => [e.exerciseId, e.prescription.sets, e.prescription.repMin, e.prescription.repMax]))]))
}
