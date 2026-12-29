import type { Exercise } from '../types'
import { ex } from './def'

/**
 * Variantes añadidas en la 1.18. Antes de añadir cada una se comprobó que no estuviera ya con otro nombre y que cambiara algo de
 * verdad: el ángulo, el apoyo, si se hace con un lado o el recorrido. Textos propios. Ninguna propuesta automática las elige sola,
 * así que las rutinas que ya sale proponiendo la app no cambian; se añaden a mano o al cambiar un ejercicio por otro.
 */
const rd = (id: string) => ({ id, media: `rd-${id}` })
/** Con vídeo propio de la app y sus dos fotogramas. */
const vf = (id: string) => ({ id, media: `vf-${id}` })
/** Con animación y dibujos hechos para Forja. */
const fj = (id: string) => ({ id, media: `fj-${id}` })

export const EXERCISES_18: Exercise[] = [
  // ───── Pecho ─────
  ex({
    ...vf('press_convergente'), name: 'Press convergente tumbado con discos', syn: ['press hammer', 'hammer strength', 'press convergente', 'press de palanca'],
    p: ['chest'], s: ['triceps', 'shoulders'], eq: ['machine'], pattern: 'push_h', cat: 'compound', load: 'machine', reps: 'moderate',
    ins: ['Carga el mismo peso en cada brazo de la máquina.', 'Túmbate con las asas a la altura de la mitad del pecho y los omóplatos juntos.', 'Empuja hacia arriba: las asas se van acercando solas.', 'Baja despacio hasta notar el pecho estirado.'],
    err: ['Cargar un lado más que el otro.', 'Quedar muy arriba o muy abajo: las asas acaban en el cuello o en el abdomen.', 'Despegar los hombros del banco al final.'],
    keys: ['Mismo peso en cada lado', 'Omóplatos juntos', 'Deja que las asas se acerquen'],
    note: 'Apunta los discos de un solo lado o de los dos, pero siempre igual. El brazo de la máquina no se suma.',
  }),
  ex({
    ...rd('press_declinado_barra'), name: 'Press declinado con barra', syn: ['banca declinada', 'decline bench press', 'press declinado'],
    p: ['chest'], s: ['triceps', 'shoulders'], eq: ['barbell', 'bench', 'rack'], pattern: 'push_h', cat: 'compound', load: 'barbell_total', reps: 'heavy', lvl: 'returning',
    ins: ['Engancha bien las piernas antes de tumbarte y pide a alguien que te ayude a sacar la barra.', 'Sujétala con los brazos estirados sobre la parte baja del pecho.', 'Baja hasta rozar la parte baja del pecho.', 'Empuja hasta estirar los brazos.'],
    err: ['Bajar la barra hacia el cuello: en este banco es peligroso.', 'Entrenar pesado sin topes ni ayuda.', 'Rebotar en las costillas.'],
    keys: ['Piernas enganchadas', 'A la parte baja del pecho', 'Con topes o ayuda'],
  }),
  ex({
    ...rd('aperturas_inclinadas'), name: 'Aperturas inclinadas con mancuernas', syn: ['aperturas en banco inclinado', 'incline fly'],
    p: ['chest'], s: ['shoulders'], eq: ['dumbbell', 'bench'], pattern: 'chest_iso', cat: 'isolation', load: 'dumbbell_each', reps: 'light',
    ins: ['Pon el banco a unos 30°.', 'Mancuernas arriba, palmas enfrentadas y codos algo doblados.', 'Abre los brazos en arco hasta un estiramiento cómodo.', 'Cierra el arco sin cambiar el ángulo del codo.'],
    err: ['Doblar cada vez más los codos y acabar haciendo un press.', 'Bajar más de lo que tolera el hombro.', 'Levantar mucho el banco: pasa al hombro.'],
    keys: ['Banco a 30°', 'Codo siempre igual', 'Abre hasta donde sea cómodo'],
  }),
  ex({
    ...vf('aperturas_polea_banco'), name: 'Aperturas en polea tumbado en banco inclinado', syn: ['cable fly inclinado', 'aperturas con cable en banco'],
    p: ['chest'], s: ['shoulders'], eq: ['cable', 'bench'], pattern: 'chest_iso', cat: 'isolation', load: 'cable', reps: 'light',
    ins: ['Pon el banco inclinado en medio de las dos poleas, con las poleas abajo.', 'Coge las asas y súbelas juntas por encima del pecho.', 'Abre los brazos con el codo algo doblado.', 'Vuelve a juntar las manos sin prisa.'],
    err: ['Banco descentrado: un cable tira más que el otro.', 'Convertirlo en un press.', 'Dejar que los cables tiren de golpe abajo.'],
    keys: ['Banco centrado', 'Codo fijo', 'Junta las manos arriba'],
  }),
  ex({
    ...vf('cruce_polea_baja'), name: 'Cruce de poleas de abajo arriba', syn: ['low to high cable fly', 'cruce polea baja', 'cruces bajos'],
    p: ['chest'], s: ['shoulders'], eq: ['cable'], pattern: 'chest_iso', cat: 'isolation', load: 'cable', reps: 'light',
    ins: ['Pon las dos poleas abajo y da un paso adelante.', 'Manos a la altura de la cadera, palmas hacia delante.', 'Sube y junta las manos delante de la cara, con el codo casi fijo.', 'Baja despacio por el mismo camino.'],
    err: ['Subir solo con los hombros, sin juntar los brazos.', 'Echar el cuerpo atrás para ayudar.', 'Doblar los codos como en un curl.'],
    keys: ['Poleas abajo', 'Sube y junta', 'Baja despacio'],
  }),

  // ───── Espalda ─────
  ex({
    ...rd('dominadas_neutras'), name: 'Dominadas con agarre neutro', syn: ['neutral grip pull-up', 'dominadas palmas enfrentadas'],
    p: ['back'], s: ['biceps'], eq: ['pullup_bar'], pattern: 'pull_v', cat: 'compound', lvl: 'intermediate', load: 'bodyweight', reps: 'moderate', easier: 'jalon_estrecho',
    ins: ['Coge las asas paralelas con las palmas enfrentadas.', 'Cuélgate con los brazos estirados.', 'Baja los hombros y tira de los codos hacia las costillas.', 'Baja con control hasta estirar los brazos.'],
    err: ['Balancearte.', 'Quedarte a medias abajo.', 'Encoger los hombros.'],
    keys: ['Palmas enfrentadas', 'Codos a las costillas', 'Baja del todo'],
    note: 'Hace falta una barra con asas paralelas.',
  }),
  ex({
    ...fj('dominadas_explosivas'), name: 'Dominadas explosivas', syn: ['dominadas al pecho', 'explosive pull-ups', 'high pull-ups', 'explosivo'],
    p: ['back'], s: ['biceps'], eq: ['pullup_bar'], pattern: 'pull_v', cat: 'compound', lvl: 'intermediate', load: 'bodyweight', reps: 'heavy', easier: 'dominadas',
    ins: ['Cuélgate con los hombros activos.', 'Tira lo más rápido que puedas hasta acercar el pecho a la barra.', 'Baja con control y para un instante antes de repetir.', 'Pocas repeticiones: acaba la serie cuando dejes de subir igual de rápido.'],
    err: ['Hacerlas antes de tener ocho o diez dominadas limpias.', 'Coger impulso con las piernas.', 'Dejarte caer al bajar.'],
    keys: ['Rápido hacia arriba', 'Control al bajar', 'Pocas repeticiones'],
  }),
  ex({
    ...rd('jalon_unilateral'), name: 'Jalón a una mano', syn: ['one arm lat pulldown', 'jalón unilateral', 'jalón con un brazo'],
    p: ['back'], s: ['biceps'], eq: ['cable'], pattern: 'pull_v', cat: 'compound', load: 'cable', uni: true, reps: 'moderate',
    ins: ['Pon un asa individual y fija los muslos.', 'Estira el brazo hacia la polea con el pecho alto.', 'Lleva el codo hacia la cadera del mismo lado.', 'Sube despacio hasta estirar el brazo. Cambia de lado.'],
    err: ['Inclinarte hacia un lado para mover más peso.', 'Doblar solo el codo sin bajar el brazo.', 'Girar el tronco.'],
    keys: ['Codo a la cadera', 'Tronco quieto', 'Estira arriba'],
  }),
  ex({
    ...vf('jalon_convergente'), name: 'Jalón en máquina de discos', syn: ['plate-loaded lat pulldown', 'jalón hammer', 'jalón convergente'],
    p: ['back'], s: ['biceps'], eq: ['machine'], pattern: 'pull_v', cat: 'compound', load: 'machine', reps: 'moderate',
    ins: ['Carga lo mismo en los dos brazos y ajusta el rodillo de los muslos.', 'Coge las asas con los brazos estirados.', 'Tira de los codos hacia abajo y hacia atrás.', 'Sube con control hasta estirar los brazos.'],
    err: ['Echarte atrás en cada repetición.', 'Cortar el estiramiento arriba.', 'Cargar un lado más que el otro.'],
    keys: ['Muslos fijos', 'Codos abajo', 'Estira arriba'],
  }),
  ex({
    ...rd('remo_polea_unilateral'), name: 'Remo en polea a una mano', syn: ['one arm cable row', 'remo unilateral en polea'],
    p: ['back'], s: ['biceps', 'shoulders'], eq: ['cable'], pattern: 'pull_h', cat: 'compound', load: 'cable', uni: true, reps: 'moderate',
    ins: ['Siéntate frente a la polea baja con un asa individual.', 'Estira el brazo y deja que el hombro vaya un poco adelante.', 'Lleva el codo atrás, pegado al costado.', 'Vuelve despacio. Cambia de lado.'],
    err: ['Girar todo el cuerpo para terminar.', 'Encoger el hombro.', 'Tirar solo con el brazo.'],
    keys: ['Deja ir el hombro adelante', 'Codo pegado', 'Sin girar el tronco'],
  }),
  ex({
    ...fj('remo_alto_maquina'), name: 'Remo alto en máquina', syn: ['high row', 'remo alto hammer', 'remo de arriba abajo'],
    p: ['back'], s: ['biceps', 'shoulders'], eq: ['machine'], pattern: 'pull_h', cat: 'compound', load: 'machine', reps: 'moderate',
    ins: ['Ajusta el asiento: el pecho en el apoyo y las asas por encima de los hombros.', 'Coge las asas con los brazos estirados.', 'Tira en diagonal, de arriba hacia las costillas.', 'Vuelve despacio hasta estirar los brazos.'],
    err: ['Separar el pecho del apoyo.', 'Encoger los hombros.', 'Soltar el peso al volver.'],
    keys: ['Pecho apoyado', 'Tira en diagonal', 'Vuelve despacio'],
  }),
  ex({
    ...rd('remo_pendlay'), name: 'Remo Pendlay', syn: ['pendlay row', 'remo desde el suelo', 'remo con barra parada'],
    p: ['back'], s: ['biceps', 'shoulders'], eq: ['barbell'], pattern: 'pull_h', cat: 'compound', lvl: 'returning', load: 'barbell_total', reps: 'heavy',
    ins: ['Barra en el suelo, sobre el mediopié.', 'Inclina el tronco casi en horizontal, con la espalda recta.', 'Sube la barra con decisión hasta tocar la parte alta del abdomen.', 'Devuélvela al suelo y vuelve a colocarte antes de la siguiente.'],
    err: ['Levantar el tronco para ayudar.', 'Redondear la espalda.', 'Rebotar en el suelo.'],
    keys: ['Cada repetición, desde parado', 'Tronco quieto', 'Barra al abdomen'],
  }),
  ex({
    ...vf('remo_mancuernas'), name: 'Remo inclinado con dos mancuernas', syn: ['bent over dumbbell row', 'remo con mancuernas a dos manos'],
    p: ['back'], s: ['biceps', 'shoulders'], eq: ['dumbbell'], pattern: 'pull_h', cat: 'compound', load: 'dumbbell_each', reps: 'moderate',
    ins: ['De pie con una mancuerna en cada mano.', 'Inclina el tronco desde la cadera, con la espalda recta y las rodillas algo dobladas.', 'Lleva los codos atrás a la vez.', 'Baja hasta estirar los brazos.'],
    err: ['Ir subiendo el tronco en cada repetición.', 'Redondear la espalda.', 'Dar tirones.'],
    keys: ['Espalda recta', 'Codos atrás', 'Tronco quieto'],
  }),
  ex({
    ...vf('remo_meadows'), name: 'Remo Meadows', syn: ['meadows row', 'remo landmine a una mano', 'remo con barra en el suelo'],
    p: ['back'], s: ['biceps', 'shoulders'], eq: ['barbell'], pattern: 'pull_h', cat: 'compound', lvl: 'returning', load: 'barbell_total', uni: true, reps: 'moderate',
    ins: ['Encaja un extremo de la barra en un soporte de suelo o en una esquina protegida y carga el otro.', 'Colócate de lado a la barra, inclínate y coge el extremo cargado por el grosor.', 'Lleva el codo atrás y algo hacia fuera.', 'Baja hasta estirar el brazo. Cambia de lado.'],
    err: ['Barra sin fijar: se desliza.', 'Girar el tronco para terminar.', 'Usar discos tan grandes que tocan el pecho.'],
    keys: ['Barra bien fijada', 'De lado a la barra', 'Estira abajo'],
  }),

  // ───── Hombro ─────
  ex({
    ...vf('press_militar_pie'), name: 'Press militar de pie con barra', syn: ['overhead press de pie', 'press de hombros de pie', 'standing press'],
    p: ['shoulders'], s: ['triceps'], eq: ['barbell', 'rack'], pattern: 'push_v', cat: 'compound', lvl: 'returning', load: 'barbell_total', reps: 'heavy',
    ins: ['Saca la barra del soporte apoyada en la parte alta del pecho, manos algo más abiertas que los hombros.', 'Aprieta glúteos y abdomen.', 'Empuja hacia arriba apartando un poco la cara y termina con la barra sobre la cabeza.', 'Baja con control hasta la clavícula.'],
    err: ['Arquear la zona lumbar.', 'Empujar con las piernas sin querer.', 'Dejar la barra por delante de la cabeza al terminar.'],
    keys: ['Glúteos y abdomen firmes', 'Barra cerca de la cara', 'Termina sobre la cabeza'],
  }),
  ex({
    ...rd('elevaciones_frontales'), name: 'Elevaciones frontales con mancuernas', syn: ['front raise', 'frontales'],
    p: ['shoulders'], eq: ['dumbbell'], pattern: 'push_v', cat: 'isolation', load: 'dumbbell_each', reps: 'light',
    ins: ['De pie, mancuernas delante de los muslos.', 'Sube los brazos al frente, casi estirados, hasta la altura del hombro.', 'Baja despacio.'],
    err: ['Balancear el tronco.', 'Subir muy por encima del hombro con tirones.', 'Encoger los hombros.'],
    keys: ['Hasta la altura del hombro', 'Sin balanceo', 'Baja despacio'],
    note: 'Si ya haces presses, el hombro de delante suele llevar bastante trabajo.',
  }),
  ex({
    ...rd('elevacion_lateral_tumbado'), name: 'Elevación lateral tumbado de lado', syn: ['side lying lateral raise', 'lateral tumbado'],
    p: ['shoulders'], eq: ['dumbbell', 'bench'], pattern: 'shoulder_lat', cat: 'isolation', load: 'dumbbell_each', uni: true, reps: 'light',
    ins: ['Túmbate de lado en un banco, con la mancuerna en la mano de arriba y delante del muslo.', 'Sube el brazo casi estirado hasta algo antes de la vertical.', 'Baja despacio. Cambia de lado.'],
    err: ['Subir hasta la vertical: arriba ya no hay trabajo.', 'Rodar hacia atrás.', 'Usar el peso que llevas de pie: aquí hace falta mucho menos.'],
    keys: ['Mancuerna ligera', 'Antes de la vertical', 'Cuerpo quieto'],
  }),
  ex({
    ...vf('pajaros_sentado'), name: 'Pájaros sentado con mancuernas', syn: ['bent over lateral raise', 'pájaros inclinado', 'elevaciones posteriores sentado'],
    p: ['shoulders'], s: ['back'], eq: ['dumbbell', 'chair'], pattern: 'shoulder_rear', cat: 'isolation', load: 'dumbbell_each', reps: 'light',
    ins: ['Siéntate en el borde del banco e inclina el tronco sobre los muslos.', 'Mancuernas colgando a los lados de las piernas.', 'Abre los brazos con el codo algo doblado.', 'Baja despacio.'],
    err: ['Levantar el tronco.', 'Doblar mucho los codos y convertirlo en un remo.', 'Dar tirones.'],
    keys: ['Pecho sobre los muslos', 'Abre hacia los lados', 'Sin tirones'],
  }),

  // ───── Bíceps y antebrazo ─────
  ex({
    ...fj('curl_bayesian'), name: 'Curl bayesian en polea', syn: ['bayesian curl', 'curl de espaldas a la polea', 'curl con el brazo atrás'],
    p: ['biceps'], eq: ['cable'], pattern: 'biceps', cat: 'isolation', load: 'cable', uni: true, reps: 'moderate',
    ins: ['Pon la polea abajo, coge el asa y da un paso adelante, de espaldas a la máquina.', 'Deja el brazo algo por detrás del cuerpo.', 'Dobla el codo sin adelantarlo.', 'Baja despacio hasta estirar el brazo. Cambia de lado.'],
    err: ['Adelantar el codo al subir.', 'Dejar que el cable te arrastre el hombro.', 'Echarte hacia delante.'],
    keys: ['De espaldas a la polea', 'Codo por detrás', 'Estira abajo'],
  }),
  ex({
    ...rd('curl_arana'), name: 'Curl araña con mancuernas', syn: ['spider curl', 'curl boca abajo'],
    p: ['biceps'], eq: ['dumbbell', 'bench'], pattern: 'biceps', cat: 'isolation', load: 'dumbbell_each', reps: 'light',
    ins: ['Apoya el pecho en un banco inclinado, con los brazos colgando.', 'Dobla los codos sin mover los brazos.', 'Baja despacio hasta casi estirarlos.'],
    err: ['Balancear los brazos.', 'Despegar el pecho.', 'Cortar abajo.'],
    keys: ['Pecho apoyado', 'Brazos verticales', 'Aprieta arriba'],
  }),
  ex({
    ...rd('curl_martillo_polea'), name: 'Curl martillo en polea con cuerda', syn: ['cable hammer curl', 'martillo con cuerda'],
    p: ['biceps'], s: ['forearms'], eq: ['cable'], pattern: 'biceps', cat: 'isolation', load: 'cable', reps: 'moderate',
    ins: ['Pon la cuerda en la polea baja y cógela con las palmas enfrentadas.', 'Dobla los codos sin moverlos del costado.', 'Baja despacio.'],
    err: ['Echarte atrás.', 'Adelantar los codos.', 'Girar las muñecas.'],
    keys: ['Palmas enfrentadas', 'Codos quietos', 'Baja despacio'],
  }),
  ex({
    ...rd('curl_predicador_unilateral'), name: 'Curl predicador a una mano', syn: ['one arm preacher curl', 'curl scott a una mano'],
    p: ['biceps'], eq: ['dumbbell', 'bench'], pattern: 'biceps', cat: 'isolation', load: 'dumbbell_each', uni: true, reps: 'light',
    ins: ['Apoya la parte de atrás del brazo en el banco predicador o en un banco inclinado.', 'Sube la mancuerna sin despegar el brazo.', 'Baja despacio hasta casi estirar el codo. Cambia de lado.'],
    err: ['Dejar caer el peso abajo.', 'Girar el hombro para ayudar.', 'Usar mucho peso al empezar: abajo es donde más cuesta.'],
    keys: ['Brazo apoyado', 'Baja lento', 'Sin girar el hombro'],
  }),
  ex({
    ...rd('curl_inverso'), name: 'Curl inverso con barra Z', syn: ['reverse curl', 'curl prono', 'curl con palmas abajo'],
    p: ['forearms'], s: ['biceps'], eq: ['ez_bar'], pattern: 'forearms', cat: 'isolation', load: 'barbell_total', reps: 'light',
    ins: ['Coge la barra con las palmas hacia abajo, a la anchura de los hombros.', 'Dobla los codos con las muñecas rectas.', 'Baja despacio.'],
    err: ['Dejar caer las muñecas.', 'Balancearte.', 'Cargar lo mismo que en un curl normal.'],
    keys: ['Palmas abajo', 'Muñecas rectas', 'Menos peso que en un curl'],
  }),

  // ───── Tríceps ─────
  ex({
    ...rd('triceps_polea_sobre_cabeza'), name: 'Extensión de tríceps en polea por encima de la cabeza', syn: ['overhead cable extension', 'tríceps trasnuca en polea', 'extensión sobre la cabeza con cuerda'],
    p: ['triceps'], eq: ['cable'], pattern: 'triceps', cat: 'isolation', load: 'cable', reps: 'moderate',
    ins: ['De espaldas a la polea, coge la cuerda por detrás de la cabeza y da un paso adelante.', 'Codos altos y brazos junto a las orejas.', 'Estira los codos hacia delante y arriba.', 'Vuelve hasta notar el tríceps estirado.'],
    err: ['Abrir mucho los codos.', 'Mover los hombros en vez del codo.', 'Arquear la espalda.'],
    keys: ['Codos altos', 'Solo se mueve el codo', 'Vuelve hasta estirar'],
  }),
  ex({
    ...fj('extension_triceps_unilateral'), name: 'Extensión de tríceps en polea a una mano', syn: ['one arm pushdown', 'jalón de tríceps a una mano', 'extensión unilateral en polea'],
    p: ['triceps'], eq: ['cable'], pattern: 'triceps', cat: 'isolation', load: 'cable', uni: true, reps: 'light',
    ins: ['Coge el asa de la polea alta con una mano y pega el codo al costado.', 'Estira el codo hasta abajo.', 'Sube despacio hasta que el antebrazo pase la horizontal. Cambia de lado.'],
    err: ['Separar el codo.', 'Inclinarte sobre el cable.', 'Girar el tronco.'],
    keys: ['Codo pegado', 'Estira del todo', 'Un lado cada vez'],
  }),
  ex({
    ...rd('patada_triceps_polea'), name: 'Patada de tríceps en polea', syn: ['cable kickback de tríceps', 'patada con cable'],
    p: ['triceps'], eq: ['cable'], pattern: 'triceps', cat: 'isolation', load: 'cable', uni: true, reps: 'light',
    ins: ['Pon la polea abajo e inclina el tronco con la otra mano apoyada.', 'Coloca el brazo pegado al costado y paralelo al suelo.', 'Estira el codo hacia atrás.', 'Vuelve despacio. Cambia de lado.'],
    err: ['Bajar el codo.', 'Balancear el brazo entero.', 'Levantar el tronco.'],
    keys: ['Brazo pegado y quieto', 'Estira atrás', 'Peso ligero'],
  }),
  ex({
    ...rd('press_frances_mancuernas'), name: 'Press francés con mancuernas', syn: ['dumbbell skull crusher', 'rompecráneos con mancuernas'],
    p: ['triceps'], eq: ['dumbbell', 'bench'], pattern: 'triceps', cat: 'isolation', load: 'dumbbell_each', reps: 'moderate',
    ins: ['Túmbate con los brazos estirados y las palmas enfrentadas.', 'Dobla los codos y baja las mancuernas a los lados de la cabeza.', 'Estira los codos sin mover los brazos.'],
    err: ['Abrir los codos.', 'Mover los hombros.', 'Bajar sin control cerca de la cara.'],
    keys: ['Palmas enfrentadas', 'Codos quietos', 'A los lados de la cabeza'],
  }),

  // ───── Pierna ─────
  ex({
    ...rd('sentadilla_copa'), name: 'Sentadilla copa', syn: ['goblet squat', 'sentadilla goblet', 'sentadilla con mancuerna al pecho'],
    p: ['quads', 'glutes'], eq: ['dumbbell'], pattern: 'squat', cat: 'compound', load: 'dumbbell_each', reps: 'moderate', harder: 'sentadilla_frontal',
    ins: ['Sujeta una mancuerna en vertical, pegada al pecho.', 'Pies a la anchura de los hombros, puntas algo hacia fuera.', 'Baja con el pecho alto y los codos por dentro de las rodillas.', 'Sube empujando el suelo.'],
    err: ['Separar la mancuerna del pecho.', 'Redondear la espalda abajo.', 'Rodillas hacia dentro.'],
    keys: ['Mancuerna pegada al pecho', 'Pecho alto', 'Codos por dentro'],
    note: 'Llevas una sola mancuerna: anota lo que pesa.',
  }),
  ex({
    ...fj('sentadilla_pendular'), name: 'Sentadilla pendular en máquina', syn: ['pendulum squat', 'sentadilla péndulo'],
    p: ['quads', 'glutes'], eq: ['machine'], pattern: 'squat', cat: 'compound', load: 'machine', reps: 'moderate',
    ins: ['Mete los hombros bajo las almohadillas y pon los pies en mitad de la plataforma.', 'Suelta el seguro con las piernas estiradas.', 'Baja doblando mucho las rodillas, con la espalda en el respaldo.', 'Sube sin bloquear las rodillas de golpe y pon el seguro al terminar.'],
    err: ['Levantar los talones.', 'Despegar la cadera del respaldo.', 'Empezar con el peso de otra máquina.'],
    keys: ['Espalda apoyada', 'Talones en el suelo', 'Seguro al terminar'],
  }),
  ex({
    ...rd('zancada_multipower'), name: 'Zancada fija en multipower', syn: ['split squat smith', 'zancada estática en multipower', 'sentadilla dividida en multipower'],
    p: ['quads', 'glutes'], eq: ['smith'], pattern: 'lunge', cat: 'compound', load: 'machine', uni: true, reps: 'moderate',
    ins: ['Barra sobre la parte alta de la espalda y topes puestos.', 'Un pie delante y otro detrás, con el talón de atrás levantado.', 'Baja recto hasta que la rodilla de atrás se acerque al suelo.', 'Sube empujando con la pierna de delante. Cambia de lado.'],
    err: ['Pies en línea, como en una cuerda: pierdes el equilibrio.', 'Empujar con la pierna de atrás.', 'Olvidar los topes.'],
    keys: ['Topes puestos', 'Baja recto', 'Empuja la de delante'],
  }),
  ex({
    ...rd('prensa_unilateral'), name: 'Prensa a una pierna', syn: ['single leg press', 'prensa unilateral'],
    p: ['quads', 'glutes'], eq: ['machine'], pattern: 'squat', cat: 'compound', load: 'machine', uni: true, reps: 'moderate',
    ins: ['Pon un pie en mitad de la plataforma y el otro en el suelo.', 'Quita los seguros con el peso controlado.', 'Baja hasta donde la pelvis siga apoyada.', 'Empuja con todo el pie. Cambia de lado.'],
    err: ['Girar la cadera al bajar.', 'Poner el pie en una esquina.', 'Cargar la mitad exacta que con dos: empieza con menos.'],
    keys: ['Pie centrado', 'Pelvis apoyada', 'Empieza ligero'],
  }),
  ex({
    ...rd('extension_cuadriceps_unilateral'), name: 'Extensión de cuádriceps a una pierna', syn: ['single leg extension', 'extensión unilateral'],
    p: ['quads'], eq: ['machine'], pattern: 'knee_ext', cat: 'isolation', load: 'machine', uni: true, reps: 'light',
    ins: ['Ajusta la máquina como con dos piernas: rodilla en el eje y rodillo sobre el tobillo.', 'Estira una sola rodilla.', 'Baja despacio. Cambia de lado.'],
    err: ['Levantar la cadera del asiento.', 'Dar patadas.', 'Empezar siempre por la pierna fuerte.'],
    keys: ['Empieza por la más floja', 'Cadera quieta', 'Baja despacio'],
  }),
  ex({
    ...rd('peso_muerto_rumano_unilateral'), name: 'Peso muerto rumano a una pierna', syn: ['single leg rdl', 'rumano unilateral'],
    p: ['hamstrings', 'glutes'], eq: ['dumbbell'], pattern: 'hinge', cat: 'compound', lvl: 'returning', load: 'dumbbell_each', uni: true, reps: 'moderate', easier: 'peso_muerto_rumano_mancuernas',
    ins: ['De pie sobre una pierna, con la rodilla algo doblada y la mancuerna en la mano contraria.', 'Lleva la otra pierna atrás mientras inclinas el tronco, en una sola línea.', 'Baja hasta notar tensión detrás del muslo.', 'Vuelve empujando la cadera adelante. Cambia de lado.'],
    err: ['Abrir la cadera hacia un lado.', 'Redondear la espalda.', 'Ir deprisa y perder el equilibrio.'],
    keys: ['Cadera recta', 'Pierna y tronco en línea', 'Apóyate si pierdes el equilibrio'],
  }),
  ex({
    ...rd('hip_thrust_unilateral'), name: 'Hip thrust a una pierna', syn: ['single leg hip thrust', 'puente a una pierna en banco'],
    p: ['glutes'], s: ['hamstrings'], eq: ['chair'], pattern: 'glute', cat: 'compound', load: 'bodyweight', uni: true, reps: 'moderate', easier: 'puente_gluteo', harder: 'hip_thrust_barra',
    ins: ['Apoya la parte alta de la espalda en un banco estable y un pie en el suelo.', 'Levanta la otra pierna.', 'Sube la cadera hasta alinear el tronco y el muslo.', 'Baja despacio. Cambia de lado.'],
    err: ['Dejar caer un lado de la cadera.', 'Arquear la zona lumbar.', 'Empujar con la punta del pie.'],
    keys: ['Cadera nivelada', 'Empuja con el talón', 'Baja despacio'],
  }),
  ex({
    ...fj('tibial_anterior'), name: 'Elevación de puntas apoyado en la pared', syn: ['tibialis raise', 'tibial anterior', 'espinilla'],
    p: ['shins'], eq: [], pattern: 'shins', cat: 'isolation', load: 'bodyweight', reps: 'light',
    ins: ['Apoya la espalda en una pared, con los pies a un par de palmos.', 'Sube las puntas de los pies hacia ti, con los talones en el suelo.', 'Baja despacio.'],
    err: ['Doblar las rodillas para ayudarte.', 'Hacerlo a tirones.', 'Separar la cadera de la pared.'],
    keys: ['Talones en el suelo', 'Puntas hacia ti', 'Más lejos de la pared, más difícil'],
    note: 'Trabaja la espinilla, no el gemelo: no cuenta como serie de gemelos.',
  }),

  // ───── Abdomen y tronco ─────
  ex({
    ...rd('pallof'), name: 'Press Pallof', syn: ['pallof press', 'antirrotación'],
    p: ['abs'], s: ['obliques'], eq: ['cable'], pattern: 'core_stab', cat: 'core', load: 'cable', uni: true, reps: 'light',
    ins: ['Colócate de lado a la polea, con el asa a la altura del pecho.', 'Sujétala con las dos manos pegada al pecho.', 'Estira los brazos al frente sin dejar que el cable te gire.', 'Vuelve al pecho. Cambia de lado.'],
    err: ['Girar hacia la polea.', 'Encoger los hombros.', 'Contener la respiración.'],
    keys: ['Que el cable no te gire', 'Brazos al frente', 'Respira'],
  }),
  ex({
    ...fj('giro_polea'), name: 'Giro de tronco en polea', syn: ['cable woodchop', 'leñador', 'rotación en polea'],
    p: ['abs'], s: ['obliques'], eq: ['cable'], pattern: 'core_flex', cat: 'core', load: 'cable', uni: true, reps: 'light',
    ins: ['De lado a la polea, con el asa a la altura del pecho y los pies separados.', 'Coge el asa con las dos manos y los brazos casi estirados.', 'Gira el tronco hacia el otro lado, dejando que la cadera acompañe un poco.', 'Vuelve despacio. Cambia de lado.'],
    err: ['Tirar solo con los brazos.', 'Girar a golpes.', 'Pies clavados con la rodilla retorcida.'],
    keys: ['Giran el pecho y la cadera', 'Brazos casi quietos', 'Vuelve despacio'],
  }),
  ex({
    ...rd('dead_bug'), name: 'Dead bug', syn: ['bicho muerto', 'insecto muerto', 'deadbug'],
    p: ['abs'], eq: [], pattern: 'core_stab', cat: 'core', load: 'bodyweight', reps: 'light',
    ins: ['Boca arriba, con los brazos al techo y las rodillas a 90°.', 'Aprieta la zona lumbar contra el suelo.', 'Baja a la vez un brazo y la pierna contraria.', 'Vuelve y cambia de lado.'],
    err: ['Despegar la zona lumbar.', 'Ir deprisa.', 'Aguantar la respiración.'],
    keys: ['Lumbar pegada al suelo', 'Brazo y pierna contrarios', 'Despacio'],
  }),
  ex({
    ...rd('bird_dog'), name: 'Bird dog', syn: ['perro de caza', 'cuadrupedia brazo y pierna'],
    p: ['abs'], s: ['lower_back', 'glutes'], eq: [], pattern: 'core_stab', cat: 'core', load: 'bodyweight', reps: 'light',
    ins: ['A cuatro patas, manos bajo los hombros y rodillas bajo la cadera.', 'Estira un brazo y la pierna contraria hasta la horizontal.', 'Aguanta un instante sin girar la cadera.', 'Vuelve y cambia de lado.'],
    err: ['Arquear la espalda al subir la pierna.', 'Girar la cadera.', 'Levantar la cabeza.'],
    keys: ['Cadera quieta', 'Hasta la horizontal', 'Aguanta un instante'],
  }),
  ex({
    ...rd('elevacion_rodillas_paralelas'), name: 'Elevación de rodillas en paralelas', syn: ['captains chair', 'silla romana', 'elevación de piernas en paralelas'],
    p: ['abs'], s: ['obliques'], eq: ['dip_bars'], pattern: 'core_flex', cat: 'core', load: 'bodyweight', reps: 'light', harder: 'elevacion_rodillas_colgado',
    ins: ['Apoya los antebrazos en las paralelas y la espalda en el respaldo, si lo tiene.', 'Sube las rodillas hacia el pecho.', 'Al final, lleva la pelvis hacia arriba.', 'Baja despacio sin balancearte.'],
    err: ['Coger impulso.', 'Dejar caer las piernas.', 'Hundir los hombros.'],
    keys: ['Hombros firmes', 'Sube también la pelvis', 'Sin balanceo'],
  }),
]
