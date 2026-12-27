/**
 * Caminos de calistenia (1.17): de lo más fácil a lo más difícil. Es una guía práctica de la app, no un resultado de estudios, y no
 * promete plazos. `when`: cuándo suele merecer la pena probar el siguiente.
 */
export interface Ladder { id: string; name: string; steps: { id: string; note?: string }[]; when: string }
export const LADDERS: Ladder[] = [
  { id: 'dominada', name: 'Camino a la dominada', when: 'Prueba el siguiente cuando hagas tres series de ocho —o de 30 segundos— y te sobre alguna.',
    steps: [{ id: 'suspension_barra' }, { id: 'dominadas_escapulares' }, { id: 'jalon_pecho', note: 'Para coger fuerza, si hay polea' }, { id: 'dominadas_negativas' }, { id: 'dominadas', note: 'Con ayuda, libre y, después, con lastre' }] },
  { id: 'fondo', name: 'Camino al fondo', when: 'Prueba el siguiente cuando hagas tres series de ocho y te sobre alguna.',
    steps: [{ id: 'flexiones' }, { id: 'fondos_asistidos' }, { id: 'fondos_paralelas', note: 'Libre y, después, con lastre' }] },
  { id: 'flexion', name: 'Camino a la flexión', when: 'Prueba el siguiente cuando hagas tres series de doce y te sobre alguna.',
    steps: [{ id: 'flexiones_pared' }, { id: 'flexiones_inclinadas' }, { id: 'flexiones_rodillas' }, { id: 'flexiones', note: 'También con lastre' }, { id: 'flexiones_pies_elevados' }, { id: 'flexiones_pica', note: 'Más hombro que pecho' }] },
  { id: 'piernas', name: 'Camino a la elevación de piernas', when: 'Prueba el siguiente cuando hagas tres series de doce sin balancearte.',
    steps: [{ id: 'elevacion_cadera_rodillas' }, { id: 'elevaciones_piernas' }, { id: 'elevacion_rodillas_colgado' }, { id: 'elevacion_piernas_colgado' }] },
  { id: 'agarre', name: 'Camino al agarre', when: 'Suma segundos hasta 45–60 y después más peso.',
    steps: [{ id: 'suspension_barra' }, { id: 'paseo_granjero' }] },
]
export const laddersOf = (exerciseId: string): Ladder[] => LADDERS.filter((l) => l.steps.some((s) => s.id === exerciseId))
