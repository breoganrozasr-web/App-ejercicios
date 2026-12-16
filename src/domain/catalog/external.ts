/**
 * Vídeos de YouTube que se ven DENTRO de la app al pulsarlos (necesitan conexión; no se descargan ni se copian). Solo
 * quedan los de ejercicios sin vídeo propio de la app. Se comprobaron el 15/12/2026 con la ficha pública de YouTube:
 * existen, el título es de ESTE ejercicio y los publica la entidad indicada. No se ha revisado la técnica fotograma a
 * fotograma. Hasta la 1.9 la app también enlazaba páginas de fuera (MuscleWiki, ACE, búsquedas): se quitaron en la 1.10
 * porque sacaban de la app en mitad del entrenamiento.
 */
export interface ExternalDemo {
  exerciseId: string
  author: string
  title: string
  videoUrl: string
}

const yt = (id: string) => `https://www.youtube.com/watch?v=${id}`

export const EXTERNAL_DEMOS: ExternalDemo[] = [
  { exerciseId: 'press_pecho_maquina', author: 'NASM', title: 'How to do a Chest Press on a Machine', videoUrl: yt('lRo9zZ7EwpM') },
  { exerciseId: 'flexiones_inclinadas', author: 'NASM', title: 'How to do an Incline Push-Up', videoUrl: yt('0JUrOH--Kdk') },
  { exerciseId: 'puente_gluteo', author: 'NASM', title: 'How to do a Floor Bridge', videoUrl: yt('Z3cY3d3BBo4') },
  { exerciseId: 'remo_banda_anclaje', author: 'NASM', title: 'How to do a Standing Tubing Row', videoUrl: yt('qykwviNOIyc') },
  { exerciseId: 'zancada_atras_peso_corporal', author: 'Universidad de Wyoming', title: 'Backward Lunge (Stationary)', videoUrl: yt('gd1a7i7-CMY') },
]

const BY_EX = new Map(EXTERNAL_DEMOS.map((d) => [d.exerciseId, d]))

export function externalDemoFor(exerciseId: string): ExternalDemo | undefined {
  return BY_EX.get(exerciseId)
}
