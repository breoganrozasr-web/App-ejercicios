/**
 * Vídeos y páginas de fuera de la app: solo se enlazan (necesitan conexión; no se descargan ni se copian).
 * Los vídeos se comprobaron el 15/12/2026 con la ficha pública de YouTube: existen, el título es de ESTE ejercicio y los
 * publica la entidad indicada. No se ha revisado la técnica fotograma a fotograma. Para el resto, la app abre la búsqueda
 * de YouTube con el nombre exacto y deja poner un vídeo propio.
 */
export interface ExternalDemo {
  exerciseId: string
  author: string
  title: string
  /** Vídeo que se reproduce dentro de la app. */
  videoUrl?: string
  /** Página con explicación e imágenes o vídeo. */
  pageUrl?: string
}

const yt = (id: string) => `https://www.youtube.com/watch?v=${id}`

export const EXTERNAL_DEMOS: ExternalDemo[] = [
  { exerciseId: 'press_banca_barra', author: 'NASM', title: 'How to do a Barbell Bench Press', videoUrl: yt('CayG6UYqL8g') },
  { exerciseId: 'press_pecho_maquina', author: 'NASM', title: 'How to do a Chest Press on a Machine', videoUrl: yt('lRo9zZ7EwpM') },
  { exerciseId: 'prensa', author: 'NASM', title: 'How to do a Leg Press', videoUrl: yt('cDGOn-yfKJA') },
  { exerciseId: 'peso_muerto_rumano_mancuernas', author: 'NASM', title: 'How to Do a Dumbbell Romanian Deadlift', videoUrl: yt('V8Hdl1FiNt4') },
  { exerciseId: 'curl_femoral_sentado', author: 'NASM', title: 'How to do a Seated Leg Curl', videoUrl: yt('_2Kd0d-JEUM') },
  { exerciseId: 'flexiones_inclinadas', author: 'NASM', title: 'How to do an Incline Push-Up', videoUrl: yt('0JUrOH--Kdk') },
  { exerciseId: 'puente_gluteo', author: 'NASM', title: 'How to do a Floor Bridge', videoUrl: yt('Z3cY3d3BBo4') },
  { exerciseId: 'peso_muerto_convencional', author: 'NASM', title: 'How to Do a Barbell Deadlift', videoUrl: yt('Z6gcRfPNcZo') },
  { exerciseId: 'remo_banda_anclaje', author: 'NASM', title: 'How to do a Standing Tubing Row', videoUrl: yt('qykwviNOIyc') },
  { exerciseId: 'zancada_atras_peso_corporal', author: 'Universidad de Wyoming', title: 'Backward Lunge (Stationary)', videoUrl: yt('gd1a7i7-CMY') },
  { exerciseId: 'prensa_sentada', author: 'ACE', title: 'Seated Leg Press', pageUrl: 'https://www.acefitness.org/resources/everyone/exercise-library/154/seated-leg-press/' },
  { exerciseId: 'flexiones_rodillas', author: 'ACE', title: 'Bent-knee Push-up', pageUrl: 'https://www.acefitness.org/resources/everyone/exercise-library/13/bent-knee-push-up/' },
  { exerciseId: 'plancha_frontal', author: 'ACE', title: 'Front Plank', pageUrl: 'https://www.acefitness.org/resources/everyone/exercise-library/32/front-plank/' },
  { exerciseId: 'hip_thrust_barra', author: 'PureGym', title: 'Barbell Hip Thrust', pageUrl: 'https://www.puregym.com/exercises/glutes/hip-thrusts/barbell-hip-thrust/' },
  { exerciseId: 'remo_pecho_apoyado', author: 'PureGym', title: 'Incline Row', pageUrl: 'https://www.puregym.com/exercises/back/rows/incline-row/' },
]

const BY_EX = new Map(EXTERNAL_DEMOS.map((d) => [d.exerciseId, d]))

export function externalDemoFor(exerciseId: string): ExternalDemo | undefined {
  return BY_EX.get(exerciseId)
}

export function hasExternalDemo(exerciseId: string): boolean {
  return BY_EX.has(exerciseId)
}

/**
 * Páginas en español de MuscleWiki del mismo ejercicio y material. ChatGPT las abrió una a una el 15/12/2026 y comprobó el
 * nombre y la variante (no la reproducción del vídeo). Solo se enlazan: no se incrustan ni se descargan.
 */
const MUSCLEWIKI: Record<string, string> = {
  press_banca_barra: 'barbell-bench-press',
  press_banca_mancuernas: 'dumbbell-bench-press',
  press_inclinado_barra: 'barbell-incline-bench-press',
  press_inclinado_mancuernas: 'dumbbell-incline-bench-press',
  press_pecho_maquina: 'machine-chest-press',
  press_banca_cerrado: 'barbell-close-grip-bench-press',
  press_hombro_mancuernas: 'dumbbell-seated-overhead-press',
  press_arnold: 'dumbbell-arnold-press',
  sentadilla_barra: 'barbell-squat',
  sentadilla_peso_corporal: 'bodyweight-squat',
  sentadilla_hack: 'machine-hack-squat',
  sentadilla_bulgara: 'dumbbell-bulgarian-split-squat',
  peso_muerto_convencional: 'barbell-deadlift',
  peso_muerto_sumo: 'barbell-sumo-deadlift',
  peso_muerto_rumano: 'barbell-romanian-deadlift',
  peso_muerto_rumano_mancuernas: 'dumbbell-romanian-deadlift',
  hip_thrust_barra: 'barbell-hip-thrust',
  curl_barra: 'barbell-curl',
  curl_mancuernas: 'dumbbell-curl',
  curl_martillo: 'dumbbell-hammer-curl',
  elevaciones_laterales: 'dumbbell-lateral-raise',
  encogimientos_mancuernas: 'dumbbell-shrug',
  curl_femoral_sentado: 'machine-seated-leg-curl',
  extension_cuadriceps: 'machine-leg-extension',
  abductores_maquina: 'machine-hip-abduction',
  aductores_maquina: 'machine-hip-adduction',
  pajaros_maquina: 'machine-reverse-fly',
  extension_triceps_cuerda: 'cable-rope-pushdown',
  contractor_pecho: 'machine-pec-fly',
  flexiones: 'push-up',
}

export function muscleWikiUrl(exerciseId: string): string | null {
  const slug = Object.hasOwn(MUSCLEWIKI, exerciseId) ? MUSCLEWIKI[exerciseId] : null
  return slug ? `https://musclewiki.com/es-es/exercise/${slug}` : null
}
export const MUSCLEWIKI_IDS = Object.keys(MUSCLEWIKI)

/** Búsqueda de YouTube con el nombre exacto: «Press de banca con barra técnica». */
export function videoSearchUrl(name: string): string {
  const q = `${name.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim()} técnica`
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
}
