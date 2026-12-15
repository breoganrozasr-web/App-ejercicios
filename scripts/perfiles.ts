/** Perfiles con los que se mide la propuesta automática. Datos puros: los usan scripts/medir-generador.ts y tests/unit/generador18.test.ts. */

const DAYS: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] }
export interface ProfileCase { key: string; patch: Record<string, unknown> }

/** 4 objetivos × 3 niveles × 1–6 días × 7 duraciones, gimnasio con material estándar: 504 perfiles. */
export function matrix(): ProfileCase[] {
  const out: ProfileCase[] = []
  for (const goal of ['hypertrophy', 'strength', 'mixed', 'general']) for (const level of ['beginner', 'returning', 'intermediate']) for (const n of [1, 2, 3, 4, 5, 6]) for (const min of [30, 40, 45, 50, 60, 75, 90]) {
    out.push({
      key: `${goal}/${level}/${n}d/${min}`,
      patch: { goal, level, experience: level === 'returning' ? 'unconfirmed' : level, continuity: level === 'returning' ? 'returning' : 'regular', days: DAYS[n], minutesPerSession: min },
    })
  }
  return out
}

const HOME_NONE = { locations: ['home'], equipment: ['chair'] }
const HOME_DB = { locations: ['home'], equipment: ['dumbbell', 'bench', 'chair'] }
const PARK = { locations: ['outdoor'], equipment: ['pullup_bar', 'low_bar', 'chair', 'step', 'dip_bars'] }
const MID = { level: 'intermediate', experience: 'intermediate', continuity: 'regular' }

/** Perfiles difíciles: avanzado, vuelta, frecuencia pedida, fin de semana, 7 días, casa, parque, exclusiones y prioridades. */
export function edge(): ProfileCase[] {
  const out: ProfileCase[] = []
  const add = (key: string, patch: Record<string, unknown>) => out.push({ key, patch })
  for (const min of [30, 45, 60, 90]) {
    for (const goal of ['hypertrophy', 'strength', 'mixed', 'general']) {
      add(`avanzado/${goal}/4d/${min}`, { ...MID, experience: 'advanced', goal, days: [0, 1, 3, 4], minutesPerSession: min })
      add(`avanzado que vuelve/${goal}/3d/${min}`, { ...MID, experience: 'advanced', continuity: 'returning', goal, days: [0, 2, 4], minutesPerSession: min })
      add(`sin confirmar/${goal}/3d/${min}`, { level: 'returning', experience: 'unconfirmed', continuity: 'unconfirmed', goal, days: [0, 2, 4], minutesPerSession: min })
      add(`sábado y domingo/${goal}/${min}`, { ...MID, goal, days: [5, 6], minutesPerSession: min })
      add(`martes, jueves, sábado y domingo/${goal}/${min}`, { ...MID, goal, days: [1, 3, 5, 6], minutesPerSession: min })
      add(`7 días/${goal}/${min}`, { ...MID, goal, days: [0, 1, 2, 3, 4, 5, 6], minutesPerSession: min })
      add(`7 días principiante/${goal}/${min}`, { goal, days: [0, 1, 2, 3, 4, 5, 6], minutesPerSession: min })
    }
    for (const n of [2, 3, 4]) {
      add(`casa sin material/${n}d/${min}`, { ...HOME_NONE, days: DAYS[n], minutesPerSession: min })
      add(`casa con mancuernas/${n}d/${min}`, { ...MID, ...HOME_DB, days: DAYS[n], minutesPerSession: min })
      add(`parque/${n}d/${min}`, { ...MID, ...PARK, days: DAYS[n], minutesPerSession: min })
      add(`sin prensa, sentadilla ni peso muerto/${n}d/${min}`, { ...MID, days: DAYS[n], minutesPerSession: min, excludedExercises: ['prensa', 'sentadilla_barra', 'sentadilla_banco_mancuernas', 'sentadilla_mancuernas', 'peso_muerto_rumano', 'peso_muerto_rumano_mancuernas'] })
      add(`prioridad de brazos/${n}d/${min}`, { ...MID, days: DAYS[n], minutesPerSession: min, priorityRegions: ['biceps', 'triceps'] })
      add(`prioridad de pecho y espalda/${n}d/${min}`, { ...MID, days: DAYS[n], minutesPerSession: min, priorityRegions: ['chest', 'back'] })
    }
    for (const f of [1, 2, 3]) add(`frecuencia ${f}/4d/${min}`, { ...MID, frequency: f, days: [0, 1, 3, 4], minutesPerSession: min })
  }
  return out
}
