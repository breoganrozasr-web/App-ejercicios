import type { Profile } from '../types'

export type ScopeResult =
  | { kind: 'adult' }
  | { kind: 'youth'; message: string }
  | { kind: 'out'; reasons: string[]; message: string }

/**
 * Decide si un generador GENERAL puede proponer un programa (RV44 y RV45 en docs/EVIDENCIA.md).
 * - Dolor, lesión reciente, enfermedad cardiometabólica o síntomas, embarazo/posparto u otra condición → fuera de alcance
 *   (cuestionario tipo PAR-Q+ / ACSM 2015): se recomienda valoración profesional. El registro manual sigue disponible.
 * - Menores: no se aplica el motor de adultos. 14–17 años → programa conservador específico con supervisión adulta cualificada.
 *   Menores de 14 → no se genera programa; se recomienda un programa supervisado (NSCA 2009; consenso 2014; AAP 2020).
 */
export function checkScope(p: Pick<Profile, 'limitations' | 'ageBand'>): ScopeResult {
  const l = p.limitations
  const reasons: string[] = []
  if (l.painNow) reasons.push('Has marcado dolor persistente.')
  if (l.recentInjury) reasons.push('Has marcado una lesión reciente, una cirugía o rehabilitación.')
  if (l.cardioMetabolic) reasons.push('Has marcado un problema de corazón, metabólico o renal, o síntomas como dolor en el pecho, mareos o falta de aire.')
  if (l.pregnancy) reasons.push('Has marcado embarazo o posparto reciente.')
  if (l.otherCondition) reasons.push('Has marcado otra condición médica.')
  if (reasons.length && !l.clearedByProfessional) {
    return {
      kind: 'out',
      reasons,
      message:
        'Con esto, la app no puede proponerte una rutina ni subirte los pesos: antes tiene que valorarte un profesional sanitario. Mientras, puedes crear la tuya a mano y anotar.',
    }
  }
  if (p.ageBand === 'under14') {
    return {
      kind: 'out',
      reasons: ['Tienes menos de 14 años.'],
      message:
        'Con menos de 14 años, la fuerza se entrena con un adulto cualificado: un club, tu profesor de Educación Física o un entrenador titulado. La app no te propone rutinas, pero podéis usarla para anotar.',
    }
  }
  if (p.ageBand === '14to17') {
    return {
      kind: 'youth',
      message:
        'Entre 14 y 17 años solo hay un programa propio: técnica, poco peso, sin llegar al límite y siempre con la supervisión de un adulto cualificado.',
    }
  }
  return { kind: 'adult' }
}

/** ¿Se deben ofrecer sugerencias automáticas de progresión? (no con señales fuera de alcance no autorizadas). */
export function progressionAllowed(p: Pick<Profile, 'limitations' | 'ageBand'>): boolean {
  return checkScope(p).kind !== 'out'
}
