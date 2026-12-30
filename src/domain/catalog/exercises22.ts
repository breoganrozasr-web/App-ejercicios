import type { Exercise } from '../types'
import { ex } from './def'

/**
 * Isquios sin máquina ni pesas (1.22). Tres plantillas de casa y parque no tenían ni una serie directa. Textos y animaciones propios.
 * La propuesta automática no los elige sola: entran con las plantillas, a mano o al cambiar un ejercicio.
 */
const fj = (id: string) => ({ id, media: `fj-${id}` })

export const EXERCISES_22: Exercise[] = [
  ex({
    ...fj('puente_talones_lejos'), name: 'Puente con los talones lejos', syn: ['puente largo', 'long lever bridge', 'puente de isquios', 'puente isquios'],
    p: ['hamstrings'], s: ['glutes'], eq: [], pattern: 'knee_flex', cat: 'isolation', load: 'bodyweight', reps: 'light', easier: 'puente_gluteo', harder: 'curl_femoral_deslizante',
    ins: ['Túmbate boca arriba y apoya solo los talones, con las rodillas apenas dobladas.', 'Aprieta los talones contra el suelo, como si quisieras traerlos hacia ti.', 'Sube la cadera hasta alinear hombros, cadera y rodillas.', 'Aguanta un segundo y baja despacio.'],
    err: ['Acercar los pies: el trabajo pasa al glúteo.', 'Arquear la zona lumbar para subir más.', 'Dejarse caer.'],
    keys: ['Talones lejos', 'Tira de ellos hacia ti', 'Baja despacio'],
    note: 'Si te da un calambre detrás del muslo, acerca un poco los pies. A una pierna es bastante más difícil.',
  }),
  ex({
    ...fj('curl_femoral_deslizante'), name: 'Curl femoral deslizando los talones', syn: ['sliding leg curl', 'curl deslizante', 'curl femoral con toalla', 'curl con calcetines'],
    p: ['hamstrings'], s: ['glutes'], eq: [], pattern: 'knee_flex', cat: 'isolation', load: 'bodyweight', reps: 'moderate', lvl: 'returning', easier: 'puente_talones_lejos',
    ins: ['En un suelo liso, túmbate boca arriba con los talones sobre una toalla o en calcetines.', 'Sube la cadera con las rodillas dobladas.', 'Estira las piernas despacio, sin apoyar la cadera.', 'Vuelve a traer los talones hacia ti. Si no puedes, apoya la cadera y empieza otra vez.'],
    err: ['Dejar caer la cadera al estirar.', 'Ir deprisa.', 'Hacerlo en un suelo que frena o se engancha.'],
    keys: ['Cadera arriba', 'Estira despacio', 'Suelo liso'],
    note: 'Necesitas un suelo que deslice y una toalla o unos calcetines. En la calle no sirve.',
  }),
]
