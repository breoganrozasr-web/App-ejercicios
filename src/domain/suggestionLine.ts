import type { Suggestion } from './engine/progression'
import { needsWeight } from './setEntry'
import type { LoadType } from './types'
import { formatNumber } from './util'

/** Lo que la persona puede elegir con su propio toque («Probar 42,5 kg»). Nunca se aplica sola ni con el ✓ de una serie. */
export interface LoadOption {
  field: 'weightKg' | 'assistKg' | 'addedKg'
  /** Los kilos que se proponen ahora mismo en las filas. Null: hoy no se propone ninguno y están vacías. */
  from: number | null
  to: number
  label: string
  /** Para volver atrás después de elegirla. */
  back: string
  /** La línea corta mientras está elegida. */
  line: string
}

export function loadOption(s: Suggestion | null): LoadOption | null {
  if (!s) return null
  // El último peso de un rango que hace tiempo que no se hace: nada lo rellena, salvo este botón.
  if (s.altReason === 'last') {
    if (s.altWeightKg !== undefined) return { field: 'weightKg', from: null, to: s.altWeightKg, label: `Usar último peso (${formatNumber(s.altWeightKg)} kg)`, back: 'Quitar ese peso', line: `Hoy usas ${formatNumber(s.altWeightKg)} kg, como entonces` }
    if (s.altAssistKg !== undefined) return { field: 'assistKg', from: null, to: s.altAssistKg, label: `Usar última ayuda (${formatNumber(s.altAssistKg)} kg)`, back: 'Quitar esa ayuda', line: `Hoy usas ${formatNumber(s.altAssistKg)} kg de ayuda` }
    if (s.altAddedKg !== undefined) return { field: 'addedKg', from: null, to: s.altAddedKg, label: `Usar último lastre (+${formatNumber(s.altAddedKg)} kg)`, back: 'Quitar ese lastre', line: `Hoy usas +${formatNumber(s.altAddedKg)} kg` }
    return null
  }
  const pct = s.kind === 'increment_review' && s.incrementPct ? ` (+${s.incrementPct} %)` : ''
  if (s.altWeightKg !== undefined && s.targetWeightKg !== undefined) {
    const to = `${formatNumber(s.altWeightKg)} kg`
    const from = `${formatNumber(s.targetWeightKg)} kg`
    const down = s.altWeightKg < s.targetWeightKg
    return { field: 'weightKg', from: s.targetWeightKg, to: s.altWeightKg, label: down ? `Bajar a ${to}` : `Probar ${to}${pct}`, back: `Volver a ${from}`, line: down ? `Hoy bajas a ${to}` : `Hoy pruebas ${to}` }
  }
  if (s.altAssistKg !== undefined && s.targetAssistKg !== undefined) {
    const to = `${formatNumber(s.altAssistKg)} kg de ayuda`
    // Con ayuda, lo fácil es más: se dice como es, no «bajar».
    const easier = s.altAssistKg > s.targetAssistKg
    return { field: 'assistKg', from: s.targetAssistKg, to: s.altAssistKg, label: easier ? `Subir la ayuda a ${formatNumber(s.altAssistKg)} kg` : `Probar con ${to}`, back: `Volver a ${formatNumber(s.targetAssistKg)} kg`, line: easier ? `Hoy, ${to}` : `Hoy pruebas con ${to}` }
  }
  if (s.altAddedKg !== undefined && s.targetAddedKg !== undefined) {
    const to = `+${formatNumber(s.altAddedKg)} kg`
    const [label, line] = !s.altAddedKg ? ['Hacerlo sin lastre', 'Hoy, sin lastre'] : s.altAddedKg < s.targetAddedKg ? [`Bajar a ${to}`, `Hoy bajas a ${to}`] : [`Probar ${to}`, `Hoy pruebas ${to}`]
    return { field: 'addedKg', from: s.targetAddedKg, to: s.altAddedKg, label, back: `Volver a +${formatNumber(s.targetAddedKg)} kg`, line }
  }
  return null
}

/** La sugerencia de hoy en una línea (33 letras: cabe en el móvil). La explicación completa queda detrás de «por qué». */
export function suggestionLine(s: Suggestion, lt: LoadType): string {
  const kg = s.targetWeightKg !== undefined ? `${formatNumber(s.targetWeightKg)} kg`
    : s.targetAssistKg !== undefined ? `${formatNumber(s.targetAssistKg)} kg`
    : s.targetAddedKg !== undefined ? `+${formatNumber(s.targetAddedKg)} kg`
    : null
  const start = s.targetReps?.[0] ? ` × ${s.targetReps[0]}` : ''
  const again = kg ? `Repite ${kg}` : 'Repite igual'
  switch (s.kind) {
    case 'first_time':
      return lt === 'time' ? 'Primera vez: cuida la postura' : lt === 'assisted' ? 'Primera vez: usa bastante ayuda' : lt === 'bodyweight' || lt === 'band' ? 'Primera vez: cuenta las que salen' : 'Primera vez: empieza ligero'
    case 'increase': return `Sube a ${kg}${start}`
    case 'increase_optional': return s.altReason === 'easy_day' ? `Hoy repite ${kg}` : `Hoy ${kg}. ¿Te quedó margen?`
    case 'increment_review': return `Hoy ${kg}: el salto es grande`
    case 'repeat':
      if ((s.below ?? 1) > 1 && s.targetReps) return `Van ${s.below} veces sin llegar a ${s.targetReps[0]}`
      if (s.altReason === 'easier') return s.altAssistKg !== undefined ? `Ayuda: ${kg}, o un poco más` : `${again} o baja un poco`
      if (s.below) return `${again}: no llegas a ${s.targetReps?.[0] ?? 'lo previsto'}`
      // «Fuiste al límite», sin decir en qué serie: el detalle lo explica.
      if (s.cue === 'limit_last' || s.cue === 'limit') return `${again}: fuiste al límite`
      if (s.cue === 'margin') return `${again}: te faltó margen`
      if (s.cue === 'sets') return `${again}: faltaron series`
      if (s.cue === 'side') return `${again}: faltó un lado`
      return s.fresh ? 'Elige tú el peso' : kg ? `Hoy ${kg}: suma repeticiones` : 'Suma alguna repetición'
    case 'mixed_loads': return (s.below ?? 1) > 1 && s.targetReps ? `Van ${s.below} veces sin llegar a ${s.targetReps[0]}` : 'Cada serie, con su peso'
    case 'check_data': return 'Falta un dato: elige tú el peso'
    case 'harder_variant': return lt === 'band' ? 'Prueba una banda más dura' : 'Prueba una variante más difícil'
    case 'reduce_assistance': return !s.altReason ? `Menos ayuda: ${kg}${start}` : s.altReason === 'margin' ? `Ayuda: ${kg}. ¿Te quedó margen?` : `Hoy, la misma ayuda: ${kg}`
    case 'more_time': return 'Intenta aguantar un poco más'
    case 'return_after_break': return s.gapDays ? `Hace ${s.gapDays} días. Elige el peso` : kg ? `Vuelta con calma: ${kg}` : 'Vuelta con calma: elige el peso'
    case 'range_idle': return `Hace ${s.gapDays} días que no ${s.targetReps ? `haces ${[...new Set(s.targetReps)].join('–')}` : 'lo haces así'}`
    case 'stalled': return 'Llevas 3 veces igual'
    case 'familiarization': return kg ? `Hoy ${kg}, que te sobren 3–4` : lt === 'time' ? 'Para antes de perder la postura' : 'Peso cómodo: que te sobren 3–4'
    case 'scheme_changed': return s.fresh ? 'Rango nuevo: elige el peso' : 'Cambia el tiempo de cada serie'
    case 'context_changed': return s.fresh ? 'Otra máquina: elige el peso' : kg ? `Hoy ${kg}, de otra forma` : 'Hoy lo haces de otra forma'
    case 'paused_pain': return !s.painNow ? 'No subas: te molestó' : lt === 'assisted' ? 'Te molesta: elige tú la ayuda' : needsWeight(lt) ? 'Te molesta: elige tú el peso' : 'Te molesta: haz menos o cambia'
    case 'cardio': return s.title === 'Cardio' ? 'Que puedas hablar a frases cortas' : s.title
    case 'power': return 'Rápido, bien hecho y descansado'
    case 'mobility': return 'Tensión, nunca dolor'
    case 'paused_scope': return 'Sin subidas de peso por ahora'
  }
}
