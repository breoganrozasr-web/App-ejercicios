import type { Exercise } from '../types'
import { DECLINED, INCLINED, fineOf, groupNames, jointsOf, type Fine } from '../catalog/anatomyFine'
import { mainImplement } from './functions'
import { listText } from '../util'

/**
 * Detalle de las fichas (1.18): en qué momento va cada paso, qué cambia al mover el ángulo, el agarre, la posición o el recorrido,
 * y en qué se diferencian dos ejercicios. Textos propios. Son orientación práctica y anatomía, no medidas: por eso dicen «suele».
 * Lo que sí sale de ensayos está en works.ts, con su referencia en docs/EVIDENCIA.md.
 */
export type Phase = 'P' | 'I' | 'E' | 'R' | 'C'
export const PHASE_LABEL: Record<Phase, string> = { P: 'Preparación', I: 'Posición inicial', E: 'Ejecución', R: 'Vuelta con control', C: 'A tener en cuenta' }

/** Los que no siguen el reparto normal: tres pasos «posición, ejecución, vuelta»; cuatro, con preparación delante. */
const PHASES: Record<string, string> = {
  press_banca_mancuernas: 'PERE', press_banca_multipower: 'PIEP', press_pecho_maquina: 'PIE', cruce_poleas: 'PER', contractor_pecho: 'PER', aperturas_banda: 'PER', jalon_estrecho: 'PER', remo_barra_supino: 'PIE', remo_barra_prono: 'PIE',
  hiperextensiones: 'PER', press_hombro_maquina: 'PER', curl_maquina: 'PER', sentadilla_barra: 'IEER', sentadilla_multipower: 'IERP', sentadilla_sumo_mancuerna: 'PIE', extension_cuadriceps: 'PER', curl_femoral_sentado: 'PER', peso_muerto_rumano: 'IEE',
  sentadilla_peso_corporal: 'IEE', patada_gluteo_polea: 'PER', gemelos_maquina_pie: 'IEE', plancha_lateral: 'IEC', plancha_frontal: 'IEC', crunch_polea: 'ER', peso_muerto_convencional: 'PIEC', hip_thrust_barra: 'PEE', remo_banda_anclaje: 'PER',
  press_inclinado_multipower: 'PER', press_inclinado_maquina: 'PER', remo_maquina: 'PER', face_pull: 'PER', elevacion_lateral_polea: 'PER', elevacion_lateral_maquina: 'PER', pajaros_polea: 'PER', sentadilla_bulgara: 'PER', curl_nordico: 'PER',
  hip_thrust_maquina: 'PER', dominadas_negativas: 'IEC', paseo_granjero: 'IEC', suspension_barra: 'IEC', dominadas_explosivas: 'IERC', curl_martillo_polea: 'PER', extension_cuadriceps_unilateral: 'PER', peso_muerto_rumano_unilateral: 'IEER', bird_dog: 'IEER',
  elevacion_rodillas_paralelas: 'IEER',
}

export interface Step { phase: Phase | null; text: string }
/** Pasos con su momento. En cardio, potencia y movilidad (y en los ejercicios propios) van en orden y sin etiqueta. */
export function stepsOf(ex: Exercise): Step[] {
  const texts = ex.instructions
  if (ex.custom || ['cardio', 'power', 'mobility'].includes(ex.pattern)) return texts.map((text) => ({ phase: null, text }))
  const code = PHASES[ex.id] ?? (texts.length === 4 ? 'PIER' : texts.length === 3 ? 'IER' : '')
  if (code.length !== texts.length) return texts.map((text) => ({ phase: null, text }))
  const order = 'PIERC'
  const list = texts.map((text, i) => ({ phase: code[i] as Phase, text }))
  // Los seguros se ponen antes de empezar aunque estuvieran escritos al final.
  return code.endsWith('P') ? list.sort((a, b) => order.indexOf(a.phase) - order.indexOf(b.phase)) : list
}

export type ChangeKind = 'a' | 'g' | 'p' | 'r'
export const CHANGE_LABEL: Record<ChangeKind, string> = { a: 'Ángulo', g: 'Agarre', p: 'Posición', r: 'Recorrido' }
type Row = Partial<Record<ChangeKind, string>>

const CHANGES: Record<string, Row> = {
  // Pecho
  press_banca_barra: { a: 'Plano: el empuje va recto al frente del pecho. Inclinar el banco sube el trabajo hacia la clavícula.', p: 'Llevar los codos muy abiertos suele cargar más el hombro.', r: 'Si la barra no llega al pecho por comodidad del hombro, baja siempre hasta el mismo punto.' },
  press_banca_mancuernas: { r: 'Puedes bajar algo más que con la barra, porque nada topa con el pecho.', p: 'Pesas menos en total que con barra: parte del esfuerzo es equilibrarlas.' },
  press_inclinado_barra: { g: 'Un agarre muy ancho acorta el recorrido y abre los codos.', r: 'La barra baja más arriba que en plano: a la parte alta del pecho.' },
  press_inclinado_mancuernas: { g: 'Palmas al frente o algo giradas: cambia la comodidad del hombro, no el ejercicio.', r: 'Baja hasta notar estirado el pecho, sin que el hombro se vaya adelante.' },
  press_inclinado_multipower: { a: 'A unos 30° el camino recto de la barra encaja bien con el pecho.', p: 'Un palmo de banco adelante o atrás cambia dónde cae la barra: pruébalo sin peso.' },
  press_inclinado_maquina: { p: 'Con la espalda despegada la inclinación deja de servir: acabas empujando en plano.', r: 'Vuelve hasta notar el estiramiento, sin apoyar las placas.' },
  press_pecho_maquina: { g: 'Con asas verticales los codos van más pegados; con horizontales, más abiertos.', r: 'Muchas máquinas tienen un tope trasero: ponlo donde el hombro vaya cómodo.' },
  press_banca_multipower: { p: 'Los pies firmes importan igual que en la banca libre.', r: 'Como el camino es fijo, si el banco está mal puesto el codo acaba torcido.' },
  flexiones: { a: 'Manos en alto, más fácil; pies en alto, más difícil y más parte alta del pecho.', r: 'Con agarres o discos bajo las manos puedes bajar un poco más.' },
  flexiones_pies_elevados: { r: 'La cabeza llega antes al suelo que el pecho: mira un palmo por delante de las manos.' },
  flexiones_inclinadas: { r: 'Acerca el pecho al borde: quedarte lejos lo convierte en media repetición.', p: 'Cuerpo recto de la cabeza a los pies, también con las manos altas.' },
  flexiones_rodillas: { p: 'Apoya la parte de encima de la rodilla, no la rótula, y lleva la cadera adelante.' },
  flexiones_pared: { a: 'Cuanto más lejos pones los pies, más peso llevas en los brazos.' },
  flexiones_cerradas: { g: 'Manos juntas, pero no pegadas: así la muñeca va más recta.', p: 'Codos cerca del cuerpo, más tríceps; abiertos, vuelve a mandar el pecho.' },
  contractor_pecho: { r: 'Abre hasta donde el hombro vaya cómodo: el tope de la máquina suele dejar regularlo.', p: 'Hombros lejos de las orejas para que junte el pecho y no el trapecio.' },
  aperturas_mancuernas: { r: 'Abajo es donde más cuesta; por eso se usa poco peso.', p: 'Doblar algo más el codo quita carga al hombro.' },
  aperturas_banda: { p: 'Más lejos del anclaje, más tensión al juntar las manos.', r: 'La banda aprieta más al final que al principio, al revés que las mancuernas.' },
  cruce_poleas: { p: 'Un paso adelante mantiene el cable tirando también con los brazos abiertos.', r: 'Cruzar un poco las manos alarga el final.' },
  fondos_paralelas: { r: 'Baja hasta que el brazo quede paralelo al suelo; más abajo solo si el hombro lo lleva bien.', g: 'Barras muy separadas abren el codo y cargan más el hombro.' },
  fondos_asistidos: { p: 'De rodillas en la plataforma cuesta menos inclinarse que en unas paralelas.', r: 'Usa la ayuda que te deje bajar igual en todas las repeticiones.' },
  press_banca_cerrado: { p: 'Codos cerca del cuerpo: abrirlos lo convierte en una banca normal.', r: 'La barra baja un poco más abajo que en la banca.' },
  press_convergente: { r: 'Los brazos se acercan al subir, algo que con la barra no pasa.' },
  press_declinado_barra: { g: 'El mismo que en tu banca plana es un buen punto de partida.', r: 'La barra toca más abajo que en plano: en la parte baja del pecho.' },
  aperturas_inclinadas: { r: 'Baja algo menos que en plano: el hombro llega antes a su límite.' },
  aperturas_polea_banco: { p: 'Banco en el centro: si se mueve, un lado trabaja más.', r: 'Aquí sí merece la pena juntar las manos del todo.' },
  cruce_polea_baja: { p: 'Pecho alto y un pie delante: si te echas atrás, tira la espalda.', r: 'Termina a la altura de los ojos.' },
  // Espalda
  jalon_pecho: { p: 'Echarte un poco atrás deja pasar la barra; mucho, lo acerca a un remo.', r: 'Dejar subir los hombros arriba alarga el estiramiento del dorsal.' },
  jalon_estrecho: { p: 'Pecho alto para que el agarre llegue a la clavícula.', r: 'Es de los jalones con más recorrido: aprovéchalo arriba.' },
  jalon_supino: { g: 'Si la muñeca molesta con las palmas hacia ti, prueba el agarre neutro.', r: 'Termina con los codos a los lados, no detrás del cuerpo.' },
  dominadas: { g: 'Algo más abierto que los hombros es suficiente; muy ancho acorta el recorrido.', r: 'Empezar colgado con los brazos estirados cuenta como repetición entera; a medias, no.' },
  dominadas_supinas: { g: 'Manos a la anchura de los hombros: más juntas fuerzan la muñeca.', r: 'Subir hasta pasar la barbilla y bajar del todo.' },
  dominadas_neutras: { r: 'Baja hasta estirar los codos sin perder los hombros.' },
  dominadas_explosivas: { r: 'Más alto en cada tirón, no más repeticiones.', p: 'Si las piernas se balancean, cruza los pies y para entre repeticiones.' },
  dominadas_negativas: { r: 'Lo que cuenta es frenar todo el camino, también el último tramo.' },
  dominadas_escapulares: { r: 'Son unos centímetros: si doblas los codos, ya es otra cosa.' },
  jalon_unilateral: { g: 'Un asa que gira deja que la mano busque su sitio.', p: 'Siéntate recto: inclinarte hacia el brazo acorta el tirón.' },
  jalon_convergente: { p: 'El rodillo de los muslos bien ajustado evita que te levantes.', r: 'Estira del todo arriba antes de volver a tirar.' },
  remo_polea_baja: { g: 'Agarre cerrado, recorrido más largo; ancho, codos más abiertos.', p: 'Un vaivén pequeño es normal; mucho reparte el trabajo con la zona lumbar.' },
  remo_maquina: { p: 'El apoyo a la altura del pecho: muy bajo se clava en el estómago.', r: 'Estirar los brazos del todo deja que las paletillas se separen.' },
  remo_t: { g: 'Con el agarre estrecho la barra topa antes con el pecho.', a: 'Más vertical, más trapecio; más tumbado, más dorsal y más trabajo lumbar.' },
  remo_barra_prono: { a: 'Cuanto más horizontal el tronco, más recorrido y más trabajo para sostenerlo.', r: 'Barra al ombligo: hacia el pecho abre los codos.' },
  remo_barra_supino: { a: 'Suele hacerse algo más erguido que con las palmas atrás.', p: 'Codos rozando el cuerpo.' },
  remo_mancuerna: { p: 'Con apoyo en el banco la zona lumbar se cansa menos que de pie.', r: 'Deja que el hombro baje al final para estirar la espalda.' },
  remo_pecho_apoyado: { a: 'Banco más bajo, más parecido a un remo; más alto, más trapecio.', g: 'Palmas enfrentadas, codos pegados; palmas atrás, codos abiertos.' },
  remo_invertido: { g: 'Palmas hacia ti ayuda el bíceps; hacia los pies, menos.', p: 'Doblar las rodillas lo hace más fácil.' },
  remo_banda_anclaje: { p: 'Sentado o de pie da igual: lo importante es que no te arrastre.', r: 'La banda aprieta más al final: aguanta ahí un instante.' },
  remo_polea_unilateral: { p: 'Los dos pies firmes evitan que el cable te gire.' },
  remo_alto_maquina: { p: 'Asiento más bajo, tirón más vertical; más alto, más parecido a un remo.', r: 'Termina con las asas junto a las costillas.' },
  remo_pendlay: { a: 'Tronco casi horizontal. Si te vas levantando, baja el peso.', r: 'Cada repetición empieza con los brazos estirados y la barra en el suelo.' },
  remo_mancuernas: { a: 'Tronco cerca de la horizontal, sin perder la espalda recta.', r: 'Las mancuernas dejan llevar los codos algo más atrás que la barra.' },
  remo_meadows: { p: 'El pie de delante apoyado y la otra mano en la rodilla ayudan a sujetar el tronco.', r: 'Deja que la paletilla baje al final.' },
  pullover_polea: { g: 'Con cuerda puedes llevar las manos algo más atrás que con barra.', r: 'Deja subir los brazos hasta notar estirado el costado.' },
  pullover_mancuerna: { p: 'Con el codo más doblado cuesta menos; muy estirado carga el hombro.', r: 'Baja hasta donde no se arquee la espalda.' },
  encogimientos_mancuernas: { r: 'Aguanta un instante arriba: es un recorrido corto.', g: 'Si se te abren las manos antes, usa correas.' },
  hiperextensiones: { a: 'En el banco a 45° cuesta más a media subida; en el horizontal, arriba.', p: 'Apoyo por debajo de la cadera: si queda alto, solo se dobla la espalda.' },
  superman: { r: 'Con unos centímetros basta: subir más es arquear.' },
  // Hombro
  press_hombro_mancuernas: { a: 'Respaldo casi vertical: si lo bajas, empieza a empujar el pecho.', r: 'Baja hasta la altura de la oreja o algo más, según el hombro.' },
  press_hombro_maquina: { g: 'Con las asas al frente los codos van más adelantados y suele ser más cómodo.', p: 'Espalda apoyada durante toda la serie.' },
  press_militar_barra_sentado: { g: 'Antebrazos verticales abajo: esa es tu anchura.', p: 'Con respaldo mueves más peso que de pie y la zona lumbar trabaja menos.', r: 'Baja hasta la barbilla o la clavícula, donde el hombro vaya cómodo.' },
  press_arnold: { g: 'El giro alarga el principio, donde trabaja más la parte de delante.', r: 'Lleva menos peso que un press normal.' },
  press_hombro_unilateral: { p: 'Sujetarte con la otra mano te deja usar más peso; sin sujetarte, trabaja más el tronco.', r: 'Un lado cada vez: descansa menos entre lados que entre series.' },
  press_militar_pie: { g: 'Antebrazos verticales vistos de frente.', r: 'Termina con la barra encima de los hombros, no por delante.' },
  flexiones_pica: { a: 'Cuanto más alta la cadera, más se parece a un press de hombro.', p: 'Pies en un banco: más difícil.' },
  elevaciones_laterales: { a: 'Un poco inclinado adelante o recto: elige lo que no moleste.', g: 'Con el meñique muy arriba el hombro suele ir peor: deja la mano neutra.', r: 'Más arriba del hombro empieza a mandar el trapecio.' },
  elevacion_lateral_polea: { p: 'El cable por detrás o por delante del cuerpo: cambia la comodidad.', r: 'El cable tira ya desde abajo, donde la mancuerna no pesa.' },
  elevacion_lateral_maquina: { p: 'Hombros en línea con el eje: si te sientas bajo, sube el trapecio.', r: 'Para antes de que las placas se toquen.' },
  elevaciones_frontales: { r: 'Un brazo cada vez reduce el balanceo.', p: 'Pegar la espalda a la pared te obliga a no ayudarte.' },
  elevacion_lateral_tumbado: { p: 'En un banco algo inclinado cambia el punto que más cuesta.', r: 'Baja hasta delante del muslo.' },
  pajaros_tumbado: { a: 'Banco bajo, casi tumbado: cuanto más erguido, más trabaja el lado del hombro.', r: 'Hasta la altura de la espalda basta.' },
  pajaros_maquina: { g: 'Palmas enfrentadas o hacia abajo: cambia poco; usa la cómoda.', p: 'Pecho pegado al respaldo y asas a la altura del hombro.' },
  pajaros_polea: { a: 'Poleas a la altura de los ojos: más altas, tiran hacia abajo.', r: 'Cruzar las manos al volver alarga el recorrido.' },
  pajaros_sentado: { a: 'Cuanto más bajo el tronco, más trabaja la parte de atrás.', r: 'Sube hasta la altura de la espalda.' },
  aperturas_posteriores_banda: { g: 'Manos más juntas en la banda: más difícil.', r: 'Separa hasta que la banda roce el pecho.' },
  face_pull: { a: 'Polea a la altura de la cara: más baja lo acerca a un remo.', g: 'Pulgares hacia ti: así es más fácil girar el brazo hacia fuera.', r: 'Termina con las manos a los lados de la cabeza.' },
  // Bíceps y antebrazo
  curl_barra: { g: 'Muy ancho o muy estrecho cambia la muñeca más que el bíceps.', p: 'Codos a los lados: si se adelantan, ayuda el hombro.', r: 'Arriba del todo la barra casi no pesa: no hace falta descansar ahí.' },
  curl_barra_z: { g: 'Los tramos inclinados giran menos la muñeca que la barra recta.', r: 'Estira casi del todo abajo.' },
  curl_mancuernas: { g: 'Girar la palma hacia arriba al subir es parte del trabajo del bíceps.', p: 'Alternar brazos descansa un lado mientras trabaja el otro.' },
  curl_martillo: { g: 'Palmas enfrentadas todo el rato: girarlas lo convierte en un curl normal.', r: 'Baja hasta estirar el codo.' },
  curl_inclinado: { a: 'Más tumbado, más atrás queda el brazo; si molesta el hombro, sube el respaldo.', r: 'Abajo es donde más cuesta: no lo cortes.' },
  curl_polea: { p: 'Un paso atrás mantiene la tensión abajo.', g: 'Barra recta, barra Z o cuerda: elige por la muñeca.' },
  curl_banda: { r: 'Cuesta más arriba que abajo.', p: 'Pisar con los dos pies acorta la banda y lo hace más duro.' },
  curl_concentrado: { p: 'El muslo sujeta el brazo: no hay forma de balancearse.', r: 'Estira abajo sin apoyar la mancuerna.' },
  curl_predicador: { a: 'El banco inclinado hace que lo más duro sea la parte de abajo.', r: 'Baja despacio los últimos grados.' },
  curl_maquina: { p: 'El codo en línea con el eje de la máquina.', r: 'El peso se nota parecido en todo el recorrido.' },
  curl_bayesian: { a: 'Polea abajo del todo: el cable tira hacia atrás.', p: 'Tronco recto; el brazo se queda atrás, no el hombro.' },
  curl_arana: { a: 'Banco a unos 45°: los brazos tienen que colgar libres.', r: 'Arriba aprieta un instante: es donde más cuesta.' },
  curl_martillo_polea: { p: 'Los codos se quedan junto a las costillas.', r: 'Separar un poco la cuerda arriba es opcional.' },
  curl_predicador_unilateral: { p: 'Axila apoyada en el borde del banco para que el brazo no resbale.', r: 'No llegues a bloquear el codo con peso.' },
  curl_inverso: { p: 'Muñeca recta: si cae, trabaja menos el antebrazo y molesta más.', r: 'Igual que un curl, con menos peso.' },
  curl_muneca: { r: 'Dejar rodar la barra hasta los dedos alarga el recorrido.', p: 'Antebrazo entero apoyado; la muñeca, justo fuera.' },
  curl_muneca_mancuernas: { r: 'Baja hasta donde la mancuerna no se escape.', p: 'Una mano cada vez si te cuesta controlarlo.' },
  suspension_barra: { g: 'Barra más gruesa o una toalla: más difícil.', p: 'Hombros activos, no hundidos en las orejas.' },
  paseo_granjero: { p: 'Una sola mancuerna obliga a trabajar al lado contrario de la cintura.', g: 'Sin correas, porque aquí se entrena el agarre.' },
  // Tríceps
  extension_triceps_polea: { p: 'Codos quietos: si van adelante y atrás, ayuda el dorsal.', r: 'Sube hasta que el antebrazo pase la horizontal.' },
  extension_triceps_cuerda: { r: 'Separar las manos abajo añade unos centímetros.', p: 'Un poco inclinado adelante deja sitio a la cuerda.' },
  extension_triceps_sobre_cabeza: { p: 'Codos hacia delante, sin forzar que estén pegados.', r: 'Baja hasta notar estirado el tríceps.' },
  triceps_polea_sobre_cabeza: { a: 'Polea a media altura o abajo: elige la que no te empuje el cuello.', r: 'El cable tira también con el codo doblado del todo.' },
  extension_triceps_unilateral: { p: 'La otra mano sujetando el hombro ayuda a no moverlo.', r: 'Estira hasta notar el brazo duro por detrás.' },
  press_frances: { a: 'Llevar los brazos un poco hacia atrás mantiene la tensión arriba.', g: 'La barra Z suele ir mejor a la muñeca y al codo.', r: 'A la frente o detrás de la cabeza: más atrás, más estirado.' },
  press_frances_mancuernas: { a: 'Banco plano o un poco inclinado: cambia dónde cuesta más.', r: 'Baja las mancuernas junto a las orejas.' },
  patada_triceps: { p: 'Brazo paralelo al suelo; si cae, casi no hay trabajo.', r: 'Solo cuesta de verdad al final.' },
  patada_triceps_polea: { p: 'Sin asa, cogiendo la bola del cable, la muñeca va más recta.', r: 'Aguanta un instante con el codo estirado.' },
  fondos_entre_bancos: { p: 'Piernas estiradas, más difícil; dobladas, más fácil.', r: 'Si el hombro molesta por delante, baja menos o cambia a la polea.' },
  // Pierna
  sentadilla_barra: { p: 'Barra más alta, tronco más recto; más baja, más cadera. Pies y puntas, como te salga estable.', r: 'Baja lo que controles: más abajo suele pedir más tobillo y más cadera.' },
  sentadilla_frontal: { g: 'Brazos cruzados si la muñeca no llega al agarre de siempre.', p: 'La barra delante obliga a ir más recto: suele pedir menos peso.' },
  sentadilla_mancuernas: { p: 'Mancuernas a los lados: el centro de gravedad queda bajo y es fácil de equilibrar.', r: 'Las mancuernas no deben llegar al suelo antes que tú abajo.' },
  sentadilla_banco_mancuernas: { r: 'La altura del banco marca hasta dónde bajas: empieza con uno alto.', p: 'Roza el asiento; sentarte del todo quita la tensión.' },
  sentadilla_banco_barra: { r: 'Un banco más bajo es más difícil.', p: 'Suele llevar la cadera más atrás que la sentadilla libre.' },
  sentadilla_multipower: { p: 'Pies algo adelantados, tronco más recto; muy adelantados resbalan.', r: 'Al ir guiada puedes concentrarte en bajar igual siempre.' },
  sentadilla_sumo_mancuerna: { p: 'Más apertura, más aductores. Solo hasta donde las rodillas sigan a las puntas.', r: 'Subirte a dos escalones deja bajar más.' },
  sentadilla_banda: { r: 'Cuesta más arriba que abajo, al revés que con peso.', p: 'Pies más separados, más tensión de la banda.' },
  sentadilla_peso_corporal: { r: 'Más abajo o más lento: dos formas de hacerla más difícil sin peso.', p: 'Con los brazos delante es más fácil equilibrarse.' },
  sentadilla_silla: { r: 'Una silla más alta la hace más fácil.', p: 'Sin usar las manos, siempre que puedas.' },
  sentadilla_hack: { p: 'Pies más bajos, más rodilla; más altos, más cadera.', r: 'La espalda apoyada permite bajar mucho sin cargarla.' },
  sentadilla_copa: { p: 'El peso delante actúa de contrapeso y ayuda a bajar recto.', r: 'Baja hasta que los codos rocen las rodillas, si llegas cómodo.' },
  sentadilla_pendular: { r: 'El arco hace que abajo cueste más: baja despacio el último tramo.', p: 'Cadera pegada al respaldo durante toda la serie.' },
  prensa: { p: 'Pies más altos, más glúteo e isquios; más bajos, más cuádriceps.', r: 'Baja hasta justo antes de que la pelvis se despegue.' },
  prensa_sentada: { p: 'Asiento más cerca, más recorrido.', r: 'No hace falta estirar la rodilla del todo.' },
  prensa_unilateral: { r: 'La cadera gira antes que con dos piernas: baja un poco menos.' },
  extension_cuadriceps: { a: 'Respaldo más tumbado, recto femoral más estirado.', p: 'Rodilla en el eje de la máquina; el rodillo, encima del pie.', r: 'Arriba del todo es donde más cuesta: no lo sueltes de golpe.' },
  extension_cuadriceps_unilateral: { r: 'Haz las mismas repeticiones con las dos, aunque una pueda más.' },
  curl_femoral_tumbado: { p: 'Cadera pegada al banco: si sube, acorta el trabajo.', r: 'Deja que el rodillo vuelva hasta casi estirar la rodilla.' },
  curl_femoral_sentado: { p: 'Muslos bien sujetos por la almohadilla.', a: 'Inclinar el tronco adelante estira más los isquios.' },
  curl_nordico: { r: 'Baja solo hasta donde frenes; cada semana, un poco más.', p: 'Cadera estirada: doblarla lo hace más fácil.' },
  peso_muerto_rumano: { p: 'Rodillas casi fijas: doblarlas más lo acerca a un peso muerto.', r: 'Para donde la espalda siga recta, aunque sea en la rodilla.' },
  peso_muerto_rumano_mancuernas: { p: 'Mancuernas delante o a los lados: a los lados van más cerca del cuerpo.', r: 'Hasta media espinilla o donde acabe tu espalda recta.' },
  peso_muerto_rumano_unilateral: { g: 'Mancuerna en la mano contraria a la pierna que apoya: suele equilibrar mejor.', r: 'La pierna de atrás sube lo mismo que baja el tronco.' },
  peso_muerto_convencional: { p: 'Pies a la anchura de la cadera, manos por fuera.', g: 'Palmas atrás, mixto o con correas: cambia el agarre, no la espalda.', r: 'De la espinilla a estar de pie; sin echarte atrás.' },
  peso_muerto_sumo: { p: 'Más apertura, tronco más recto y menos recorrido.', g: 'Manos por dentro de las piernas.' },
  buenos_dias: { a: 'Baja hasta donde la espalda siga recta, no hasta la horizontal por obligación.', p: 'Barra algo más abajo que en la sentadilla: menos palanca.' },
  zancadas_mancuernas: { p: 'Paso largo, más glúteo; corto, más cuádriceps.', r: 'La rodilla de atrás se acerca al suelo sin golpearlo.' },
  zancadas_barra: { p: 'Cuesta más equilibrarse que con mancuernas: empieza ligero.', r: 'Baja recto, no hacia delante.' },
  zancadas_caminando: { p: 'Pies a la anchura de la cadera, no en línea.', r: 'Encadenar pasos cansa más que hacerlas en el sitio.' },
  zancada_atras_peso_corporal: { p: 'Ir atrás suele cargar menos la rodilla que ir adelante.', r: 'Más profunda si el equilibrio lo permite.' },
  zancada_apoyo: { p: 'La mano solo acompaña: si tiras de ella, trabaja el brazo.', r: 'Empieza con medio recorrido y ve bajando.' },
  zancada_multipower: { r: 'La barra sube y baja recta: el pie de delante decide el ángulo.' },
  sentadilla_bulgara: { p: 'Tronco inclinado, más glúteo; recto, más cuádriceps.', r: 'Un banco bajo para el pie de atrás suele ser más cómodo.' },
  subidas_banco: { p: 'Banco más alto, más glúteo.', r: 'Baja despacio: dejarte caer quita la mitad del trabajo.' },
  subida_escalon: { r: 'Dos escalones lo hacen más difícil.', p: 'Sin empujarte con el pie de abajo.' },
  puente_gluteo: { p: 'Talones más cerca, más glúteo; más lejos, más isquios.', r: 'Termina con la cadera estirada, sin arquear.' },
  hip_thrust_barra: { p: 'Tibias verticales arriba: esa es la distancia de los pies.', r: 'Más recorrido que en el suelo, porque el banco te eleva.' },
  hip_thrust_maquina: { p: 'El rodillo en el pliegue de la cadera, no en la barriga.', r: 'Aguanta un instante arriba.' },
  hip_thrust_multipower: { p: 'Banco sujeto para que no se deslice.', r: 'La barra guiada evita que se vaya hacia un lado.' },
  puente_talones_lejos: { r: 'Sube solo hasta alinear el cuerpo.', p: 'Rodillas casi estiradas: si las doblas, trabaja más el glúteo.' },
  curl_femoral_deslizante: { r: 'Estira hasta donde la cadera no baje.', p: 'Hombros y brazos pegados al suelo.' },
  hip_thrust_unilateral: { r: 'Si la cadera se cae de un lado, vuelve a hacerlo con dos piernas.' },
  patada_gluteo_polea: { p: 'Un poco inclinado adelante deja más sitio para ir atrás.', r: 'Hasta que la cadera se estire; más allá se arquea la espalda.' },
  abductores_maquina: { a: 'Tronco inclinado adelante o recto: cambia qué fibras del glúteo trabajan más.', r: 'Abre lo que puedas sin rebotar.' },
  aductores_maquina: { r: 'Empieza con una apertura cómoda y amplíala con las semanas.', p: 'Espalda apoyada.' },
  gemelos_maquina_pie: { p: 'Rodilla casi estirada, sin bloquear.', r: 'Baja el talón por debajo del escalón: ese tramo cuenta.' },
  gemelos_sentado_maquina: { p: 'Con la rodilla doblada el gemelo queda corto y trabaja más el sóleo.', r: 'Para un instante abajo para no rebotar.' },
  gemelos_prensa: { p: 'Solo la parte de delante del pie en la plataforma, con los seguros a mano.', r: 'Deja venir la plataforma hasta estirar.' },
  gemelos_banda: { r: 'Subirte a un escalón añade recorrido.', p: 'Rodillas estiradas.' },
  gemelos_peso_corporal: { r: 'En un escalón baja más el talón.', p: 'A una pierna es el doble de peso.' },
  tibial_anterior: { r: 'Baja las puntas del todo antes de volver a subir.' },
  // Abdomen
  plancha_frontal: { p: 'Codos más adelante, más difícil.', r: 'No hay recorrido: se progresa con el tiempo o alejando los codos.' },
  plancha_lateral: { p: 'Rodillas apoyadas, más fácil; pierna de arriba levantada, más difícil.' },
  encogimientos_abdominales: { p: 'Brazos cruzados, más fácil; detrás de la cabeza, más difícil.', r: 'Solo suben los hombros: levantarte entero lo hacen las piernas.' },
  crunch_polea: { p: 'Cadera quieta: se dobla la espalda, no las piernas.', r: 'Sube hasta estirar el abdomen.' },
  bicicleta_abdominal: { r: 'Pierna más baja, más difícil.', p: 'Gira el pecho, no solo el codo.' },
  elevacion_cadera_rodillas: { r: 'El final es lo importante: que la pelvis se despegue.' },
  elevaciones_piernas: { r: 'Baja solo hasta donde la espalda siga pegada al suelo.', p: 'Rodillas dobladas, más fácil.' },
  elevacion_rodillas_colgado: { r: 'Subir también la pelvis mete más abdomen y menos cadera.', p: 'Con correas en los codos no te limita el agarre.' },
  elevacion_piernas_colgado: { r: 'Piernas estiradas hasta la horizontal; más arriba si no te balanceas.', p: 'Hombros activos.' },
  elevacion_rodillas_paralelas: { p: 'Con la espalda apoyada es más fácil no balancearse que colgado.' },
  rueda_abdominal: { r: 'Unos centímetros más cada semana.', p: 'Una pared delante te frena donde quieras.' },
  rueda_abdominal_barra: { r: 'Igual que con la rueda: hasta donde no se arquee la espalda.', p: 'Discos redondos y barra que gire.' },
  pallof: { p: 'Más lejos de la polea o con los pies más juntos, más difícil.' },
  giro_polea: { a: 'Polea a la altura del pecho para girar en horizontal.', p: 'Deja que el talón de atrás gire.' },
  dead_bug: { r: 'Baja brazo y pierna solo hasta donde la espalda no se despegue.' },
  bird_dog: { r: 'Hasta la horizontal: más arriba se arquea la espalda.' },
}

export const CHANGES_IDS = Object.keys(CHANGES)
export function changesOf(ex: Pick<Exercise, 'id' | 'custom'>): { kind: ChangeKind; text: string }[] {
  const row = ex.custom ? undefined : CHANGES[ex.id]
  return row ? (['a', 'g', 'p', 'r'] as ChangeKind[]).filter((k) => row[k]).map((k) => ({ kind: k, text: row[k]! })) : []
}

// ───────────────────────── Alternativas ─────────────────────────

/** Para comparar basta con el nombre de siempre: «pecho» y no «parte alta del pecho». */
const BROAD: Partial<Record<Fine, string>> = { pec_clav: 'pecho', pec_stern: 'pecho', tri_long: 'tríceps', tri_lat: 'tríceps', tri_med: 'tríceps', vasti: 'cuádriceps', rectus_femoris: 'cuádriceps', trap_mid: 'centro de la espalda', rhomboids: 'centro de la espalda' }
const broad = (l: Fine[]): string[] => [...new Set(l.flatMap((f) => BROAD[f] ?? groupNames([f])))]

/** Qué comparten y en qué se diferencian dos ejercicios, según lo que mueve cada uno. No dice cuál es mejor. */
export function compareTwo(from: Exercise, to: Exercise): { same: string; differs: string[] } {
  const a = fineOf(from), b = fineOf(to)
  const main = (r: typeof a) => (Object.keys(r) as Fine[]).filter((f) => r[f] === 'primary')
  const any = (r: typeof a) => (Object.keys(r) as Fine[]).filter((f) => r[f] === 'primary' || r[f] === 'secondary')
  const both = main(a).filter((f) => main(b).includes(f))
  const near = any(a).filter((f) => any(b).includes(f))
  const same = both.length ? `Los dos trabajan sobre todo ${listText(broad(both).slice(0, 3))}.` : near.length ? `Comparten ${listText(broad(near).slice(0, 3))}, pero con otro papel.` : 'Trabajan zonas distintas.'
  const differs: string[] = []
  const gain = main(b).filter((f) => !any(a).includes(f)), lose = main(a).filter((f) => !any(b).includes(f))
  if (gain.length) differs.push(`añade ${listText(broad(gain).slice(0, 2))}`)
  if (lose.length) differs.push(`deja fuera ${listText(broad(lose).slice(0, 2))}`)
  const more = jointsOf(to).filter((j) => !jointsOf(from).includes(j)), less = jointsOf(from).filter((j) => !jointsOf(to).includes(j))
  if (more.length) differs.push(`también se mueve ${listText(more.map((j) => ART[j]))}`)
  if (less.length) differs.push(`${listText(less.map((j) => ART[j]))} no se ${less.length > 1 || less[0] === 'Muñeca y mano' ? 'mueven' : 'mueve'}`)
  if (INCLINED.has(to.id) !== INCLINED.has(from.id)) differs.push(INCLINED.has(to.id) ? 'empuja más hacia arriba' : 'empuja menos hacia arriba')
  if (DECLINED.has(to.id) !== DECLINED.has(from.id)) differs.push(DECLINED.has(to.id) ? 'empuja hacia abajo' : 'no empuja hacia abajo')
  if (to.unilateral !== from.unilateral) differs.push(to.unilateral ? 'se hace con un lado cada vez' : 'se hace con los dos lados a la vez')
  const holds = (r: typeof a, f: Fine) => r[f] === 'stabilizer'
  if (holds(a, 'erectors') && !b.erectors) differs.push('la zona lumbar no tiene que aguantar')
  if (holds(b, 'erectors') && !a.erectors) differs.push('la zona lumbar tiene que aguantar la postura')
  const [ia, ib] = [mainImplement(from), mainImplement(to)]
  if (ia !== ib) differs.push(`se hace ${ib}`)
  return { same, differs: differs.slice(0, 3) }
}
const ART: Record<string, string> = { Hombro: 'el hombro', Paletilla: 'la paletilla', Codo: 'el codo', 'Muñeca y mano': 'la muñeca', Columna: 'la columna', Cadera: 'la cadera', Rodilla: 'la rodilla', Tobillo: 'el tobillo' }
