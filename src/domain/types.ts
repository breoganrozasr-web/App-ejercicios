/**
 * Modelo de dominio de Forja.
 * Todo lo que se guarda en IndexedDB usa estos tipos. Los IDs son cadenas estables.
 * Las fechas se guardan como milisegundos epoch (number) o como 'YYYY-MM-DD' (string local).
 */

// ───────────────────────── Catálogo ─────────────────────────

export type MuscleId =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'shins'
  | 'abs'
  // Solo como secundarios (no tienen objetivo de volumen propio):
  | 'traps'
  | 'lower_back'
  | 'forearms'
  | 'adductors'
  | 'abductors'
  | 'obliques'

export type EquipmentId =
  | 'barbell' // barra olímpica + discos
  | 'ez_bar'
  | 'rack' // jaula/soportes para sentadilla y banca
  | 'dumbbell'
  | 'bench' // banco plano/inclinable (en casa vale un banco o silla estable cuando se indica)
  | 'machine' // máquinas guiadas (prensa, extensiones, etc.)
  | 'cable' // poleas
  | 'smith' // multipower
  | 'pullup_bar'
  | 'low_bar' // barra fija a la altura de la cadera (multipower, rack o parque)
  | 'bands'
  | 'hyper_bench' // banco de hiperextensiones
  | 'chair' // silla/sofá estable (casa)
  | 'step' // escalón o escalera firme
  | 'wall' // pared despejada (flexiones en pared): solo si se confirma
  | 'band_anchor' // punto de anclaje diseñado para bandas (nunca pomos ni muebles improvisados)
  | 'dip_bars' // barras paralelas para fondos
  | 'ab_wheel' // rueda abdominal
  | 'jump_rope'
  | 'plyo_box' // cajón de saltos
  | 'med_ball' // balón medicinal
  | 'sled' // trineo

export type Pattern =
  | 'squat' // dominante de rodilla bilateral
  | 'lunge' // dominante de rodilla unilateral
  | 'hinge' // bisagra de cadera
  | 'glute' // extensión de cadera / glúteo
  | 'push_h' // empuje horizontal
  | 'push_v' // empuje vertical
  | 'pull_h' // tirón horizontal
  | 'pull_v' // tirón vertical
  | 'lats_iso'
  | 'chest_iso'
  | 'shoulder_lat' // elevaciones laterales
  | 'shoulder_rear'
  | 'traps'
  | 'biceps'
  | 'triceps'
  | 'knee_ext'
  | 'knee_flex'
  | 'hip_abd'
  | 'hip_add'
  | 'calves'
  | 'shins'
  | 'core_flex'
  | 'core_stab'
  | 'back_ext'
  | 'forearms'
  | 'cardio' // se anota en minutos y no cuenta como series de ningún músculo
  | 'power' // saltos, lanzamientos, aceleraciones y trineo (1.17): tampoco cuenta como series
  | 'mobility' // movilidad y estiramientos (1.17): ídem

/**
 * Qué representa el número de "peso" en un ejercicio. Es CLAVE para no sumar ni duplicar pesos ambiguos.
 * - barbell_total: carga total de la barra (barra + discos).
 * - dumbbell_each: peso de UNA mancuerna (si usas dos, cada una pesa eso).
 * - machine: la carga que marca la máquina (no comparable entre máquinas distintas).
 * - cable: la carga que marca la polea.
 * - bodyweight: solo peso corporal; se pueden anotar lastre (añadido) o asistencia (restada).
 * - assisted: máquina/banda de asistencia: el número es la asistencia (más asistencia = más fácil).
 * - band: banda elástica; se anota la resistencia de la banda como texto/nivel.
 * - time: ejercicio por tiempo (isométrico).
 */
export type LoadType =
  | 'barbell_total'
  | 'dumbbell_each'
  | 'machine'
  | 'cable'
  | 'bodyweight'
  | 'assisted'
  | 'band'
  | 'time'

export type Level = 'beginner' | 'returning' | 'intermediate'

export interface MediaRef {
  /** id en el manifiesto de medios */
  mediaId: string
}

export interface Exercise {
  id: string
  name: string
  synonyms: string[]
  primary: MuscleId[]
  secondary: MuscleId[]
  /** Todo el material imprescindible. Alternativas de material se modelan como ejercicios distintos. */
  equipment: EquipmentId[]
  pattern: Pattern
  category: 'compound' | 'isolation' | 'core'
  /** Nivel mínimo recomendado para usarlo en rutinas generadas. */
  minLevel: Level
  loadType: LoadType
  /** true si se registra por lado (zancada, remo a una mano...). */
  unilateral: boolean
  /** Perfil de repeticiones: condiciona los rangos por defecto. */
  repProfile: 'heavy' | 'moderate' | 'light'
  instructions: string[]
  errors: string[]
  media: MediaRef[]
  /** 'verificada': demo revisada que corresponde a esta variante. 'pendiente': sin demo válida (no se usa en rutinas incluidas). */
  demoStatus: 'verificada' | 'pendiente'
  /** Ejercicio más fácil/difícil de la misma familia (progresión de variantes). */
  easier?: string
  harder?: string
  /** Contenido creado por la persona usuaria. */
  custom?: boolean
  /** Nota visible sobre la variante (p. ej. "la ilustración muestra máquina de fondos asistidos"). */
  variantNote?: string
  archived?: boolean
  createdAt?: number
  /** Tres claves para ver durante la sesión (fichas enriquecidas). */
  keys?: string[]
  /** Códigos de la biblioteca de fuentes en los que se apoya la ficha. */
  sources?: string[]
}

export interface MediaItem {
  id: string
  exerciseId: string
  kind: 'frames' | 'video_embed' | 'user_image'
  provider: 'everkinetic' | 'wikimedia-commons' | 'repdb' | 'wger' | 'forja' | 'youtube' | 'user'
  /** Rutas relativas a la app (frames) o URL externa (vídeo). */
  frames?: string[]
  /** Duración de cada fotograma (ms). Si falta, se alterna con fundido (dos posiciones). */
  frameDurationsMs?: number[] | null
  /** Dibujo en color: no se invierten los colores en tema oscuro. */
  colored?: boolean
  embedUrl?: string
  watchUrl?: string
  sourceUrl: string
  sourceFiles?: string[]
  author: string
  license: string
  licenseUrl: string
  attribution: string
  modifications?: string
  cachePolicy: 'offline_permitido' | 'solo_online'
  checkedAt: string
  verification: string
  bytes?: number
}

// ───────────────────────── Perfil ─────────────────────────

export type Goal = 'hypertrophy' | 'strength' | 'mixed' | 'general'
export type Location = 'gym' | 'home' | 'outdoor'

// ───────────────────────── Modalidades y cardio (1.17) ─────────────────────────

/** Modalidad opcional. Sin valor = los cuatro objetivos de siempre (`goal`), con su generador y sus plantillas. */
export type Modality = 'hybrid' | 'calisthenics' | 'endurance' | 'custom'
export type HybridFocus = 'balanced' | 'strength' | 'hypertrophy' | 'endurance' | 'calisthenics'
/** Objetivo secundario que se puede sumar a cualquier objetivo principal. */
export type SecondaryAim = 'endurance' | 'calisthenics' | 'strength' | 'mobility' | 'aesthetic'
/** Tiempo desde la última temporada entrenando resistencia de forma regular. */
export type SinceTraining = 'now' | 'weeks' | 'months' | 'year' | 'never'

/** Preferencias deportivas. Todas opcionales y solo se usan en los planes combinados: no cambian la rutina ni el generador de siempre. */
export interface SportPrefs {
  focus?: HybridFocus
  secondary?: SecondaryAim[]
  /** Nivel por disciplina: se puede tener años de pesas y empezar a correr. */
  cardioLevel?: Level
  calisthenicsLevel?: Level
  cardioSince?: SinceTraining
  /** Días en los que se puede ir al gimnasio y días en los que se puede hacer cardio (0 = lunes). Sin valor = los del perfil. */
  gymDays?: number[]
  cardioDays?: number[]
  /** Puede entrenar dos veces algún día. */
  twoADay?: boolean
  /** Actividades de cardio preferidas, en orden. */
  activities?: string[]
  /** Quiere trabajo de potencia (nunca se añade solo). */
  power?: boolean
  /** Zonas de pulso propias (latidos por minuto), si las conoce. No se calculan ni se exigen. */
  hr?: { max?: number | null; rest?: number | null; zones?: { easy: number; moderate: number; hard: number } | null }
}

/** Intensidad de una sesión de cardio, de menos a más. Se guía por el esfuerzo percibido y por si se puede hablar. */
export type Intensity = 'recovery' | 'easy' | 'moderate' | 'hard' | 'very_hard'
/** Tipo de sesión de cardio. */
export type CardioKind = 'recovery' | 'easy' | 'long' | 'steady' | 'intervals' | 'run_walk'

export interface IntervalPlan {
  warmupSec: number
  workSec: number
  recoverSec: number
  reps: number
  blocks: number
  blockRestSec: number
  cooldownSec: number
}

/** Lo previsto en un ejercicio de cardio. El tiempo total va en timeMinSec/timeMaxSec de la prescripción. */
export interface CardioDose {
  kind: CardioKind
  intensity: Intensity
  /** Esfuerzo percibido 1–10. */
  rpe: [number, number]
  intervals?: IntervalPlan
  /** 1.19: metros que se quieren completar, sin mirar el ritmo. El tiempo de la dosis es entonces una estimación. */
  distanceM?: number
  /** 1.19: sesión de un programa por etapas (runPrograms.ts). Al cambiarla a mano deja de seguirlo. */
  program?: { id: string; stage: number; slot: number }
}

/** Lo que se apunta de una sesión de cardio, además del tiempo (durationSec), la distancia (distanceM) y el esfuerzo (effort). */
export interface CardioLog {
  inclinePct?: number | null
  elevationM?: number | null
  watts?: number | null
  hrAvg?: number | null
  hrMax?: number | null
  /** Intervalos hechos de los previstos, con sus tiempos. Los metros de cada uno solo si se escriben. */
  intervals?: { plan: IntervalPlan; done: number; partial: boolean; workSec: number; meters?: (number | null)[] } | null
  notes?: string
}

/** Lo que se apunta de un salto, un lanzamiento, una aceleración o un transporte. */
export interface PowerLog {
  heightCm?: number | null
  distanceM?: number | null
  timeSec?: number | null
  loadKg?: number | null
  /** Calidad percibida: 1 = floja, 2 = normal, 3 = buena. */
  quality?: 1 | 2 | 3 | null
}

/** Cronómetro de intervalos en marcha. Solo marcas de tiempo: sobrevive a recargar y a bloquear el móvil. */
export interface IntervalRun {
  exUid: string
  setId: string
  plan: IntervalPlan
  startedAt: number
  pausedAt: number | null
  pausedMs: number
  /** Milisegundos adelantados al saltar tramos. */
  skippedMs: number
  /** Segundos añadidos a un tramo, por su posición. */
  extra: Record<number, number>
  /** Tramos saltados: no cuentan como hechos. */
  skipped: number[]
  /** Lo paró el entrenamiento entero, no la persona. */
  pausedBySession?: boolean
}
export type AgeBand = 'under14' | '14to17' | '18to39' | '40to64' | '65plus'
export type FrequencyPref = 'auto' | 1 | 2 | 3

/** Señales que sacan a la persona del alcance de un generador general. */
export interface Limitations {
  painNow: boolean // dolor articular o muscular persistente al moverse/entrenar
  recentInjury: boolean // lesión reciente, cirugía o rehabilitación en curso
  cardioMetabolic: boolean // enfermedad cardiovascular, metabólica o renal, o síntomas (dolor torácico, mareos, ahogo desproporcionado)
  pregnancy: boolean // embarazo o posparto reciente
  otherCondition: boolean // otra condición médica que limite el ejercicio
  notes: string
  /** La persona declara que un profesional sanitario la ha valorado y autorizado. */
  clearedByProfessional: boolean
}

export interface Increments {
  barbellKg: number // salto mínimo de carga total en barra (p. ej. 2,5 = 1,25 por lado)
  dumbbellKg: number // salto entre mancuernas disponibles
  machineKg: number
  cableKg: number
  barKg: number // peso de la barra vacía
}

/**
 * Regiones del panel de volumen (motor 2). No son medidas de crecimiento: es una contabilidad orientativa
 * (principal 1, secundario 0,5, estabilizador 0; ver docs/EVIDENCIA.md, sección 4 del encargo).
 */
export type Region =
  | 'chest'
  | 'back'
  | 'delt_front'
  | 'delt_side'
  | 'delt_rear'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  /** Tronco con repeticiones (encogimientos, etc.). */
  | 'core'
  /** Tronco por tiempo (planchas): unidad propia, no se suma con el dinámico. */
  | 'core_iso'
  /** Hombro sin región: clasificación antigua de ejercicios no revisados con la política nueva. */
  | 'delt_unspecified'
  /** Abductores de cadera (mapa 2: abducción en máquina). No se suma al glúteo mayor. */
  | 'abductors'
  /** Trapecio, zona lumbar, antebrazo y aductores (1.6): solo se enseñan si algún ejercicio los trabaja. */
  | 'traps'
  | 'lower_back'
  | 'forearms'
  | 'adductors'

export interface Profile {
  id: 'me'
  level: Level
  goal: Goal
  /** Días de la semana disponibles: 0 = lunes … 6 = domingo. */
  days: number[]
  minutesPerSession: number
  locations: Location[]
  equipment: EquipmentId[]
  frequency: FrequencyPref
  excludedExercises: string[]
  priorityMuscles: MuscleId[]
  preferences: string
  ageBand: AgeBand
  limitations: Limitations
  increments: Increments
  createdAt: number
  updatedAt: number
  /** Prioridades por región (motor 2). Si falta, se deriva de priorityMuscles. */
  priorityRegions?: Region[]
  /** Grupos añadidos al objetivo de frecuencia (opción avanzada). Por defecto: pecho, espalda, cuádriceps, isquios y glúteos. */
  frequencyExtraRegions?: Region[]
  /** Fuerza/mixto: hasta 4 básicos (3 antes de la 1.22), en orden de prioridad. Vacío = los elige la app. */
  strengthRefs?: string[]
  /** Vuelta tras pausa: empezar con 4 sesiones de adaptación (por defecto sí). */
  returningAdaptation?: boolean
  /** Reparto preferido para ordenar el catálogo de plantillas (1.4). Sin valor = sin preferencia. */
  splitPref?: SplitPref
  /**
   * 1.5: experiencia declarada (autodescripción, no certificado) y situación actual, independientes entre sí.
   * `level` se conserva como NIVEL EFECTIVO del motor y se deriva de ambas (ver domain/profile.ts).
   */
  experience?: Experience
  continuity?: Continuity
  /** 1.16: sin material a propósito. Con la lista vacía y sin esto, es que falta por configurar. */
  noEquipment?: boolean
  /** 1.17: modalidad opcional y preferencias deportivas. Sin valor = como siempre. Nunca se activan solas. */
  modality?: Modality
  sport?: SportPrefs
  /** 1.22: ajustes finos de quien tiene experiencia avanzada. */
  tuning?: AdvancedTuning
}

/** Cuánto pide una práctica de un básico: pesada, moderada o de técnica (ligera y con mucho margen). */
export type Exposure = 'heavy' | 'moderate' | 'technique'

/**
 * Ajustes de quien se declara avanzado (1.22). Todos son opcionales y sin ellos sale lo mismo que con nivel intermedio: decir que eres
 * avanzado no añade series, peso ni días. Se guardan aunque se cambie el nivel, pero solo se usan con «avanzado».
 */
export interface AdvancedTuning {
  /** Días por semana para un grupo grande concreto. */
  regionDays?: Partial<Record<Region, 1 | 2 | 3>>
  /** Repeticiones de los multiarticulares con peso que no son un básico pesado. */
  compoundReps?: '6-10' | '8-12' | '10-15'
  volume?: 'less' | 'usual' | 'more'
  /** Días pesados a la semana por básico. El resto son moderados. */
  heavyDays?: 1 | 2
  /** Partir de las series que ya haces cada semana (por defecto, sí). */
  useHistory?: boolean
}

/** Experiencia declarada. «unconfirmed» solo procede de migrar el antiguo «vuelvo tras una pausa». */
export type Experience = 'beginner' | 'intermediate' | 'advanced' | 'unconfirmed'
/** Situación actual. «unconfirmed» = no consta (perfiles anteriores). */
export type Continuity = 'regular' | 'returning' | 'not_started' | 'unconfirmed'

/** Reparto preferido. «none» = sin preferencia. Son criterios de interfaz, no una clasificación científica. */
export type SplitPref = 'none' | 'full' | 'upper_lower' | 'ppl' | 'ant_post' | 'strength' | 'groups' | 'paired'

// ───────────────────────── Rutinas ─────────────────────────

export interface Prescription {
  sets: number
  repMin: number
  repMax: number
  /** Repeticiones en reserva objetivo (rango). */
  rirMin: number
  rirMax: number
  restSec: number
  warmupSets: number
  /** Para ejercicios por tiempo: segundos objetivo. */
  timeMinSec?: number
  timeMaxSec?: number
  note?: string
  /** Unidad de la serie (motor 2). Sin valor = dato antiguo: se deduce del ejercicio. */
  unit?: 'reps' | 'time' | 'distance'
  /** Ejercicio de referencia de fuerza (se practica primero). */
  reference?: boolean
  /** 1.22: exigencia de esa práctica del básico. Sin valor (rutinas anteriores) = pesada. */
  exposure?: Exposure
  /**
   * 1.5: objetivos por serie de trabajo («Personalizar series»). Grupos de series CONVENCIONALES con su rango, RIR y
   * descanso (p. ej. 1×4–6 principal + 2×6–8 complementarias). Sin valor = todas las series iguales (como antes).
   * Si existe, `sets` es la suma de `count` y repMin/repMax/rir/restSec reflejan el primer grupo (compatibilidad).
   */
  setGroups?: SetGroup[]
  /** 1.17: tipo e intensidad de una sesión de cardio. */
  cardio?: CardioDose
}

/** Grupo de prescripción con identificador ESTABLE (reordenar no cambia su identidad ni une referencias distintas). */
export interface SetGroup {
  id: string
  label?: 'principal' | 'complementaria' | null
  count: number
  repMin: number
  repMax: number
  rirMin: number
  rirMax: number
  restSec: number
}

export interface RoutineExercise {
  /** id único dentro de la versión */
  uid: string
  exerciseId: string
  prescription: Prescription
  /** Grupo de superserie (mismo valor = se alternan). Opción avanzada. */
  superset?: string
  /** Accesorio opcional: es lo primero que se quita si no hay tiempo. */
  optional?: boolean
  /** Técnica elegida para este ejercicio (series descendentes o rest-pause). Sin valor = series normales. */
  technique?: RoutineTechnique
  /**
   * Origen de la dosis (1.4): receta base de una plantilla y adaptaciones aceptadas. Sin valor = dato anterior (no se inventa).
   * La dosis temporal de hoy (aprendizaje/readaptación) NO se guarda aquí: va en la sesión.
   */
  origin?: RoutineExerciseOrigin
}

export interface RoutineExerciseOrigin {
  /** Receta base de la plantilla (series y rango tal como los define la versión editorial). */
  base?: { templateId: string; templateVersion: number; sets: number; repMin: number; repMax: number; timeMinSec?: number; timeMaxSec?: number }
  /** Adaptaciones aceptadas por la persona, en orden. */
  adaptations?: {
    kind: 'exclusion' | 'material' | 'dose' | 'range' | 'substitution'
    text: string
    at: number
    /** El rango lo puso la preferencia de repeticiones, no una edición a mano (1.12). */
    by?: 'preference'
  }[]
  /** Papel del ejercicio en la plantilla: práctica de fuerza o trabajo complementario. */
  role?: 'strength' | 'complement'
}

/** Método de un bloque especial. Sin método = serie convencional. No es un tipo de calentamiento. */
export type SetMethod = 'drop' | 'rest_pause'

/**
 * Técnica configurada en la rutina (queda registrada en la versión).
 * - reorganize: dos series normales se sustituyen por un bloque (inicial + bajada/miniserie). Puede ahorrar tiempo; no se garantiza la misma dosis.
 * - extend: la última serie se prolonga con una bajada/miniserie. Añade trabajo.
 */
export interface RoutineTechnique {
  method: SetMethod
  mode: 'reorganize' | 'extend'
  /** Bajadas o miniseries tras el tramo inicial: 1 por defecto; 2 solo si se elige expresamente. */
  extra: 1 | 2
}

export interface RoutineDay {
  id: string
  name: string
  focus: SessionFocus
  exercises: RoutineExercise[]
}

export type SessionFocus = 'full' | 'upper' | 'lower' | 'push' | 'pull' | 'legs' | 'arms_shoulders' | 'custom'

export interface MuscleVolume {
  muscle: MuscleId
  directSets: number
  indirectSets: number
  /** directas + 0,5 × indirectas (estimación documentada). */
  weighted: number
  /** Nº de días de la semana en que recibe al menos una serie directa. */
  frequencyDirect: number
  /** Nº de días con estímulo directo o indirecto. */
  frequencyAny: number
}

export interface RoutineAnalysis {
  volume: MuscleVolume[]
  dayMinutes: { dayId: string; minutes: number; breakdown: DurationBreakdown }[]
  /** Pares de días con el mismo grupo entrenado en días naturales consecutivos (incluye domingo→lunes). */
  recoveryWarnings: string[]
  coverageGaps: string[]
}

export interface DurationBreakdown {
  generalWarmupMin: number
  warmupSetsMin: number
  workMin: number
  restMin: number
  transitionsMin: number
}

export interface RoutineVersion {
  id: string
  routineId: string
  version: number
  createdAt: number
  engineVersion: string
  days: RoutineDay[]
  /** Asignación día de la semana (0=lunes) → id de día de rutina. */
  schedule: { weekday: number; dayId: string }[]
  /** Semanas de familiarización: una serie menos y más margen (RIR) al principio. */
  rampWeeks: number
  rationale: string[]
  warnings: string[]
  changeNote: string
  /** Motor 2: familiarización por sesiones completadas (≥70 % de las series). Sustituye a rampWeeks en versiones nuevas. */
  familiarization?: { sessions: number; reason: 'beginner' | 'returning' } | null
  /** Entradas del plan guardadas para reproducirlo (la cobertura real se calcula de days/schedule). */
  plan?: RoutinePlanInfo
  /** Las series siguen siendo las del reparto de la app, salvo lo apuntado en cada ejercicio (1.12). Sin valor: no consta. */
  setsFrom?: 'split'
}

export interface RoutinePlanInfo {
  engineVersion: string
  goal: Goal
  level: Level
  /** Frecuencia pedida: 'auto' o 1/2/3. */
  desiredFrequency: FrequencyPref
  /** Grupos a los que se aplica la frecuencia pedida. */
  targetRegions: Region[]
  /** Fuerza/mixto: referencias en orden de prioridad. */
  references: string[]
  minutes: number
  /** Plantilla editorial de origen y su versión (1.4). Sin valor = rutina generada, manual o anterior. */
  template?: { id: string; code: string; version: number; contentVersion: string }
  /** Versión del mapa muscular usado para la propuesta (1.4). Sin valor: se deduce de engineVersion. */
  muscleMap?: MuscleMapVersion
  /** 1.17: plan combinado (generador aparte, con su propia versión). */
  hybrid?: { version: string; modality: Modality; focus: HybridFocus; secondary: SecondaryAim[]; strengthDays: number; cardioDays: number }
}

/** Versión del mapa de contabilidad muscular: v1 hasta el motor 2.1; v2 desde el 2.2 (anexo B del 15/11/2026). */
export type MuscleMapVersion = 'v1' | 'v2' | 'v3'

export type RoutineKind = 'template' | 'generated' | 'custom' | 'blank'

export interface Routine {
  id: string
  name: string
  kind: RoutineKind
  templateId?: string
  status: 'active' | 'archived'
  currentVersionId: string
  createdAt: number
  updatedAt: number
  /** Fecha (YYYY-MM-DD) en que se activó; sirve para contar semanas. */
  startedOn: string
  isDemo?: boolean
}

/** Mover una sesión concreta a otra fecha sin tocar la plantilla. */
export interface ScheduleOverride {
  id: string
  routineId: string
  /** Fecha original planificada (YYYY-MM-DD). */
  fromDate: string
  /** Nueva fecha (YYYY-MM-DD) o null si se salta. */
  toDate: string | null
  dayId: string
}

// ───────────────────────── Sesiones ─────────────────────────

export type SetKind = 'warmup' | 'work'

export interface SetEntry {
  id: string
  kind: SetKind
  /** kg según el loadType del ejercicio (null = sin anotar). 0 es un valor válido. */
  weightKg: number | null
  reps: number | null
  /** Repeticiones en reserva declaradas (opcional, null = no anotado; NUNCA se inventa). */
  rir: number | null
  durationSec: number | null
  distanceM: number | null
  /** Asistencia (kg) en máquina/banda: más asistencia = más fácil. */
  assistKg: number | null
  /** Lastre añadido sobre el peso corporal. */
  addedKg: number | null
  /** Texto libre para bandas ("roja", "media"...). */
  bandLabel: string | null
  side: 'both' | 'left' | 'right'
  completed: boolean
  completedAt: number | null
  /** Isométricos: esfuerzo percibido 0–10 (opcional; no es RIR ni se convierte a RIR). */
  effort?: number | null
  /**
   * Bloque especial (serie descendente o rest-pause). Sin valor = serie convencional.
   * En un bloque, weightKg/reps de la serie quedan vacíos: lo real está en block.segments (tramo a tramo).
   */
  method?: SetMethod
  block?: SpecialBlock
  /** 1.5: grupo de prescripción de esta serie de trabajo (objetivos por serie). Sin valor = grupo único implícito. */
  groupId?: string
  /** 1.11: datos que la persona borró a propósito y siguen vacíos: no se vuelve a proponer el de otro día. */
  blank?: ('weightKg' | 'reps' | 'assistKg' | 'addedKg' | 'durationSec')[]
  /** 1.17: datos de cardio y de potencia. Todo opcional: lo que no se escribe no se inventa. */
  cardio?: CardioLog
  power?: PowerLog
}

/** Tramo REAL de un bloque: su propia carga y repeticiones (40 kg × 10 → 30 kg × 8 son dos tramos, no 40 × 18). */
export interface BlockSegment {
  id: string
  weightKg: number | null
  assistKg?: number | null
  addedKg?: number | null
  reps: number | null
  rir: number | null
  /** Pausa real antes de este tramo, en segundos (cambio de carga o pausa breve). null en el tramo inicial. */
  pauseSec: number | null
  /** Carga sugerida cuando se registró (informativa; lo que cuenta es la real). */
  suggestedKg?: number | null
  completedAt: number
}

export interface BlockTarget {
  /** Tramo inicial. */
  firstRepMin: number
  firstRepMax: number
  /** Bajadas o miniseries. */
  nextRepMin: number
  nextRepMax: number
  /** RIR orientativo por tramo (opcional al registrar; se admite 0). */
  rirMin: number
  rirMax: number
  /** Rest-pause: pausa breve objetivo (s). */
  pauseSec?: number
  /** Descendente: reducción orientativa (%). */
  dropPct?: number
}

export interface SpecialBlock {
  /** Tramos previstos: inicial + bajadas (descendente) o + miniseries (rest-pause). Máximo 3. */
  plannedSegments: number
  segments: BlockSegment[]
  /** Inicio del tramo pendiente (tras «Continuar bajada» o al terminar la pausa breve). */
  nextStartedAt: number | null
  /** Cómo terminó: con todos los tramos previstos o antes de tiempo. null = sin terminar. */
  ended: 'complete' | 'early' | null
  target: BlockTarget
  /** Origen: configurado en la rutina, reorganizando dos series pendientes o prolongando una serie. */
  origin: 'routine' | 'reorganize' | 'extend'
  /** Series normales a las que sustituye (2 al reorganizar, 1 al prolongar): para volver a series normales sin perder nada. */
  replaces?: number
  /** Lo que se está escribiendo del tramo actual (se guarda al momento; se vacía al registrar el tramo). */
  draft?: { weightKg: number | null; reps: number | null; rir: number | null }
}

export interface SessionExercise {
  uid: string
  exerciseId: string
  /** Copia del nombre en el momento de la sesión (no cambia si se edita el catálogo). */
  nameSnapshot: string
  loadTypeSnapshot: LoadType
  unilateralSnapshot: boolean
  prescription: Prescription | null
  sets: SetEntry[]
  notes: string
  /** La persona marca molestia o dolor: frena sugerencias de progresión. */
  painFlag: boolean
  /** 1.13.1: cuándo se marcó. Lo hecho antes ya no propone su peso en las series que quedan. Opcional: las versiones anteriores no lo guardan. */
  painAt?: number
  superset?: string
  /** Si se sustituyó durante la sesión, id del ejercicio planificado originalmente. */
  replacedFrom?: string
  /** Ejercicios de peso corporal: el campo de kg es lastre (añadido) o asistencia (restada). */
  bwMode?: 'added' | 'assist'
  /** 1.5: posición en el plan del día al crear la sesión (el orden real se deduce de las horas de las series). */
  plannedIndex?: number
  /** 1.9.1: lo que lleva ahora la rutina en ese puesto, si se cambió «siempre» con la sesión abierta. Sin valor = lo planificado al empezar. */
  plannedId?: string
  /** 1.5: «Hacer después» aplicado en esta sesión (solo reordena lo pendiente; no cambia la rutina). */
  movedLater?: boolean
  /** 1.5: contexto de material con nombre libre («Polea A»). Sin valor = contexto no especificado. No se comparan contextos distintos. */
  equipmentContext?: string
  /** 1.15: máquina concreta (ficha en «machines»). `equipmentContext` sigue siendo lo que decide con qué se compara. */
  machineId?: string
  /** 1.15: lugar en el que se hizo este ejercicio. Sin valor = el de siempre. */
  gymId?: string
  /** 1.20: técnica que la persona dice que ha tenido ese día. Sin valor = no lo ha dicho. No cambia ningún peso. */
  form?: 'better' | 'worse'
}

/** Esfuerzo cronometrado en marcha (plancha, cardio). Solo marcas de tiempo: sobrevive a recargar y a bloquear el móvil. */
export interface EffortTimer {
  exUid: string
  setId: string
  /** Cuenta atrás hasta los segundos previstos, o cronómetro libre (null). */
  targetSec: number | null
  /** Segundos de preparación antes de empezar a contar. */
  prepSec: number
  /** Desde cuándo corre (incluida la preparación). null = en pausa. */
  runningSince: number | null
  /** Milisegundos ya contados antes de la última pausa (con la preparación). */
  elapsedMs: number
  /** La puso en pausa el entrenamiento entero, no la persona. */
  pausedBySession?: boolean
}

/** «Tengo prisa»: lo que se quitó hoy, para poder recuperarlo y para no contarlo como hecho. La rutina no cambia. */
export interface TrimmedWork {
  at: number
  minutes: number
  /** Series quitadas de un ejercicio que sigue hoy, y ejercicios enteros que se dejan. */
  sets: { exUid: string; sets: SetEntry[] }[]
  exercises: { index: number; exercise: SessionExercise }[]
}

export type SessionStatus = 'active' | 'completed' | 'partial' | 'discarded'

export interface Session {
  id: string
  status: SessionStatus
  routineId: string | null
  routineVersionId: string | null
  dayId: string | null
  title: string
  /** Fecha local (YYYY-MM-DD) del día de entrenamiento. */
  date: string
  startedAt: number
  endedAt: number | null
  /** Pausa: momento en que se pausó (null si no está pausada). */
  pausedAt: number | null
  pausedTotalMs: number
  exercises: SessionExercise[]
  notes: string
  /** Semana de familiarización aplicada al crear la sesión. */
  rampApplied: boolean
  engineVersion: string
  isDemo?: boolean
  updatedAt: number
  /** Temporizador de descanso persistido como marca temporal. */
  rest: RestTimerState | null
  /** Cómo llegaba la persona a la sesión (opcional; se pregunta al empezar). */
  readiness?: Readiness | null
  /** Sesión registrada a posteriori (sin cronómetro). */
  backdated?: boolean
  /** Duración declarada en minutos (sesiones registradas a posteriori). */
  manualDurationMin?: number
  /** Qué hacer con una sesión parcial: retomarla, pasar a la siguiente o repetirla otro día. */
  partialAction?: 'resume' | 'next' | 'repeat'
  /** Familiarización aplicada al crear la sesión (motor 2): número de sesión dentro de la fase. */
  familiarization?: { index: number; total: number; reason?: 'readaptation' | 'extended' } | null
  /** Tolerancia declarada al terminar (opcional, 1.4). No es una puntuación de recuperación ni un diagnóstico. */
  tolerance?: SessionTolerance | null
  /** Correcciones hechas después de guardar (1.4). Cada una guarda los valores anteriores para poder deshacerla. */
  corrections?: SessionCorrection[]
  /** 1.15: lugar de la sesión y su nombre de entonces. Sin valor = no consta (el de siempre). */
  gymId?: string
  gymName?: string
  effort?: EffortTimer | null
  /** 1.17: cronómetro de intervalos. */
  intervalRun?: IntervalRun | null
  trimmed?: TrimmedWork | null
  /** 1.15: sesión de la que se copió la estructura («Repetir»). */
  repeatedFrom?: string
  /** 1.16: último toque de la persona en la sesión (no los guardados de seguridad) y última vez que dijo que seguía. */
  touchedAt?: number
  reviewedAt?: number
  /** 1.16: duración corregida, con lo que había antes para poder deshacerla. `ok` = revisada y dada por buena. */
  durationFix?: { at: number; how: 'last_set' | 'typed' | 'ok'; fromMs: number | null; fromPaused: number }
}

export interface SessionTolerance {
  /** Dificultad percibida de la sesión. */
  difficulty?: 'easy' | 'normal' | 'hard' | 'very_hard' | null
  /** Hubo una molestia que limitó el movimiento. */
  limitingDiscomfort?: boolean | null
  /** El tiempo disponible fue suficiente. */
  enoughTime?: boolean | null
}

/** Cambio de un campo de una serie (o de un tramo de un bloque) en una sesión guardada. */
export interface CorrectionChange {
  exerciseUid: string
  setId: string
  /** Tramo del bloque (si el cambio es en un tramo). */
  segmentId?: string
  /** `completed` (1.11): una serie que se marcó o se desmarcó al corregir; 1 = hecha, 0 = sin hacer. */
  field: 'weightKg' | 'reps' | 'rir' | 'durationSec' | 'assistKg' | 'addedKg' | 'completed' | 'distanceM' | 'effort'
  from: number | null
  to: number | null
}

export interface SessionCorrection {
  id: string
  at: number
  changes: CorrectionChange[]
  /** Deshecha: se conserva en el registro, con los valores restaurados. */
  undoneAt?: number | null
}

// ───────────────────────── Programa (fases) ─────────────────────────

/** Fase del programa: cómo organiza Forja tus propuestas. No certifica el nivel físico ni cambia la experiencia declarada. */
export type ProgramPhase = 'learning' | 'consolidation' | 'progression'

/** Decisiones guardadas del programa (meta «program»; viaja en las copias). Aprendizaje se deriva de la familiarización. */
export interface ProgramState {
  /** Fecha (YYYY-MM-DD) de entrada en Progresión al aceptar la revisión. Sin valor = Consolidación. */
  progressionSince?: string | null
  /** Última revisión pospuesta o descartada: no se vuelve a ofrecer antes de 14 días y 4 días válidos más. */
  review?: { decision: 'postponed' | 'declined'; on: string; validDaysAt: number } | null
  /** Aprendizaje prolongado a petición: se mantiene la dosis de familiarización hasta que se termine. */
  extendLearning?: boolean
  /**
   * Readaptación (vuelta gradual): se ofrece tras 21 días sin registros o se pide a mano («Preparar mi vuelta»); nunca se
   * aplica en silencio. «trained_outside» = la persona declara que entrenó fuera de Forja (no se inventan sesiones).
   */
  readaptation?: { lastValidBefore: string; decision: 'accepted' | 'declined' | 'trained_outside'; on: string; sessions: number; manual?: boolean; endReviewed?: boolean } | null
  /** «Quiero usar técnicas para ahorrar tiempo o variar». Sin consentimiento no se proponen técnicas. */
  techniquesConsent?: boolean
  /** Ejercicios que la persona confirma manejar (con historial) o declara conocer de antes (sin historial). */
  knownExercises?: Record<string, { at: number; basis: 'history' | 'prior' }>
  /** Avisos ya vistos (p. ej. paso a Consolidación de una versión de rutina). */
  seen?: string[]
  /** 1.19: última respuesta a la revisión del cardio y desde cuándo no se vuelve a ofrecer. */
  cardioReview?: { decision: 'keep' | 'later' | 'accepted'; on: string; versionId: string; until: string } | null
  /** 1.19: semana (lunes) cuya revisión ya se ha visto o se ha quitado. */
  weekReviewSeen?: string | null
  /** Registro de decisiones (no se borra). */
  log?: { at: number; text: string }[]
}

/** Autoevaluación 1–5. Sueño y energía: 1 = muy mal/baja, 5 = muy bien/alta. Agujetas: 1 = ninguna, 5 = muchas. */
export interface Readiness {
  sleep: number
  energy: number
  soreness: number
  at: number
  /** 1.17, opcionales: horas de sueño, cansancio general (1 = nada, 5 = mucho) y si algo molesta. */
  sleepHours?: number | null
  fatigue?: number | null
  discomfort?: boolean | null
  /** 1.20, opcionales: ganas de entrenar (1 = ninguna, 5 = muchas) y cómo fue el entrenamiento anterior. */
  motivation?: number | null
  lastHard?: 'easy' | 'ok' | 'hard' | null
  /** 1.20: contestado con un solo toque. Los números de arriba son entonces un valor de relleno: lo que se enseña es esto. */
  quick?: 'good' | 'normal' | 'low' | null
}

export type MeasureSite = 'waist' | 'hips' | 'chest' | 'arm' | 'thigh' | 'calf' | 'neck'
/** Pruebas de movilidad (1.17): se guardan con las medidas, en centímetros, pero no son una medida del cuerpo. */
export type MobilityTest = 'test_ankle' | 'test_reach'

/** Medida corporal con cinta métrica (cm). */
export interface MeasurementEntry {
  id: string
  date: string
  site: MeasureSite | MobilityTest
  cm: number
  isDemo?: boolean
}

export type PhotoPose = 'front' | 'side' | 'back'

/** Foto de progreso: solo en este dispositivo (JPEG comprimido en data URL). */
export interface ProgressPhoto {
  id: string
  date: string
  pose: PhotoPose
  dataUrl: string
  bytes: number
  width: number
  height: number
  createdAt: number
}

export interface RestTimerState {
  startedAt: number
  durationSec: number
  /** id de la serie que lo inició */
  setId: string | null
  /**
   * Tipo (sin valor = descanso normal): transición de A1 a A2 en una superserie (sin aviso sonoro),
   * descanso de la ronda de superserie, o pausa breve de rest-pause.
   */
  kind?: 'rest' | 'transition' | 'round' | 'short'
  /** 1.16: el descanso que ya corría al marcar la serie. Si se deshace, vuelve tal como estaba. */
  prev?: RestTimerState | null
  /** Texto corto para la barra (p. ej. «Ahora: extensión de tríceps»). */
  label?: string
}

export interface BodyWeightEntry {
  id: string
  date: string
  kg: number
  isDemo?: boolean
}

export interface ChangeLogEntry {
  id: string
  at: number
  entity: 'session' | 'routine' | 'profile' | 'backup'
  entityId: string
  summary: string
}

export interface ExerciseSetting {
  exerciseId: string
  incrementKg?: number
  restSec?: number
  /** «Nota para próximas veces» (persistente): asiento, agarre, máquina… */
  note?: string
  /** 1.5: contextos de material guardados para este ejercicio («Polea A», «Prensa de mi gimnasio»). */
  contexts?: string[]
}

// ───────────────────────── Lugares, máquinas y objetivos (1.15) ─────────────────────────

/** Lugar de entrenamiento. El primero («base») toma material y saltos del perfil: quien solo usa uno no nota nada. */
export interface Gym {
  id: string
  name: string
  /** Sin valor en «base»: valen los del perfil. */
  equipment?: EquipmentId[]
  noEquipment?: boolean
  increments?: Increments
  plates?: number[]
  archivedAt?: number | null
  createdAt: number
  updatedAt: number
}

/** Ficha de una máquina (o de cómo te colocas en un ejercicio) dentro de un lugar. Todo es opcional. */
export interface Machine {
  id: string
  gymId: string
  /** Vacío = solo ajustes de ese ejercicio en ese lugar, sin distinguir máquina. */
  name: string
  exerciseIds: string[]
  /** Nombre estable con el que se comparan los kilos: no cambia al renombrarla. */
  context?: string
  incrementKg?: number
  seat?: string
  back?: string
  pulley?: string
  grip?: string
  note?: string
  /** Se propone antes al sustituir. */
  favorite?: boolean
  archivedAt?: number | null
  createdAt: number
  updatedAt: number
}

/** Foto del equipo, aparte de las corporales. `id` = el de la máquina. */
export interface MachinePhoto {
  id: string
  dataUrl: string
  thumb: string
  bytes: number
  width: number
  height: number
  createdAt: number
}

export type GoalStatus = 'active' | 'paused' | 'done' | 'archived'
export interface PersonalGoal {
  id: string
  /**
   * 1.17: «distance» (metros seguidos), «race» (metros en un tiempo), «relative» (kilos por cada kilo de peso corporal) y «jump»
   * (centímetros).
   */
  kind: 'load' | 'reps' | 'time' | 'sessions' | 'distance' | 'race' | 'relative' | 'jump'
  meters?: number
  ratio?: number
  cm?: number
  exerciseId?: string
  /** Carga con la que se mide («load»): kilos totales, por mancuerna o de lastre, según el ejercicio. */
  kg?: number
  reps?: number
  sec?: number
  /** Entrenamientos en el periodo («sessions»). */
  count?: number
  period?: 'week' | 'month'
  /** Material con el que se compara (el mismo criterio que los kilos). null = sin máquina apuntada. */
  context?: string | null
  from: string
  due?: string | null
  /** Mejor marca comparable al crearlo. null = sin referencia todavía. */
  start?: { value: string; date: string } | null
  status: GoalStatus
  createdAt: number
  updatedAt: number
  doneAt?: string | null
  doneSessionId?: string | null
}

export interface MetaEntry {
  key: string
  value: unknown
}
