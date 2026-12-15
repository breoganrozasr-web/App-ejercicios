import type { Suggestion } from './engine/progression'
import type { LoadType } from './types'
import { formatNumber } from './util'

/** La sugerencia de hoy en una línea, para leerla entre series. La explicación completa queda detrás de «por qué». */
export function suggestionLine(s: Suggestion, lt: LoadType): string {
  const kg = s.targetWeightKg !== undefined ? `${formatNumber(s.targetWeightKg)} kg` : null
  const reps = s.targetReps?.[0]
  switch (s.kind) {
    case 'first_time':
      return lt === 'time' ? 'Primera vez: cuida la postura' : lt === 'assisted' ? 'Primera vez: usa bastante ayuda' : lt === 'bodyweight' || lt === 'band' ? 'Primera vez: cuenta las que salen' : 'Primera vez: empieza ligero'
    case 'increase': return `Sube a ${kg}${reps ? ` × ${reps}` : ''}`
    case 'increase_optional': return `Si te sobró, sube a ${kg}${reps ? ` × ${reps}` : ''}`
    case 'increment_review': return `Repite ${kg} o salta a ${formatNumber(s.altWeightKg)} kg`
    case 'repeat': return kg ? `Hoy ${kg}, a por más reps` : 'A por más repeticiones'
    case 'harder_variant': return lt === 'band' ? 'Prueba una banda más dura' : 'Prueba una variante más difícil'
    case 'reduce_assistance': return `Menos ayuda: ${formatNumber(s.targetAssistKg)} kg${reps ? ` × ${reps}` : ''}`
    case 'more_time': return 'Intenta aguantar un poco más'
    case 'return_after_break': return 'Tras la pausa, un peso cómodo'
    case 'stalled': return 'Llevas 3 sesiones igual'
    case 'familiarization': return kg ? `Hoy ${kg}, que te sobren 3–4` : lt === 'time' ? 'Para antes de perder la postura' : 'Peso cómodo: que te sobren 3–4'
    case 'scheme_changed': return 'Cambia el rango: ajusta el peso'
    case 'context_changed': return kg ? `Hoy ${kg}, de otra forma` : 'Hoy lo haces de otra forma'
    case 'paused_pain': return 'No subas: te molestó'
    case 'cardio': return 'Que puedas hablar a frases cortas'
    case 'paused_scope': return 'Sin subidas de peso por ahora'
  }
}
