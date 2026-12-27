import type { Exercise } from '../types'
import { ex, type Def } from './def'

/**
 * Ejercicios añadidos en la 1.17: cardio, progresiones de calistenia, potencia y movilidad. Textos propios; dibujos de RepDB, cada
 * uno mirado antes. Los que no tienen un dibujo que les corresponda van sin demostración («pendiente») y ninguna propuesta los elige
 * sola: se añaden a mano. Lo que se anota en minutos o en repeticiones de potencia no cuenta como series de ningún músculo.
 */
const rd = (id: string) => ({ id, media: `rd-${id}` })
const cardio = (d: Pick<Def, 'id' | 'name' | 'syn' | 'ins' | 'err' | 'keys'> & Partial<Def>): Exercise =>
  ex({ p: [], s: [], eq: [], pattern: 'cardio', cat: 'compound', load: 'time', reps: 'light', ...d })
const power = (d: Pick<Def, 'id' | 'name' | 'syn' | 'ins' | 'err' | 'keys'> & Partial<Def>): Exercise =>
  ex({ p: [], s: [], eq: [], pattern: 'power', cat: 'compound', load: 'bodyweight', reps: 'heavy', lvl: 'intermediate', ...d })
const mobility = (d: Pick<Def, 'id' | 'name' | 'syn' | 'ins' | 'err' | 'keys'> & Partial<Def>): Exercise =>
  ex({ p: [], s: [], eq: [], pattern: 'mobility', cat: 'isolation', load: 'time', reps: 'light', ...d })

export const EXERCISES_17: Exercise[] = [
  // ───── Cardio ─────
  cardio({
    ...rd('carrera_exterior'), name: 'Carrera al aire libre', syn: ['correr', 'running', 'footing', 'trotar', '5 km', '10 km', 'cardio'],
    ins: ['Empieza andando o trotando muy suave cinco minutos.', 'Corre a un ritmo en el que puedas decir una frase entera.', 'Acaba andando dos o tres minutos.'],
    err: ['Salir demasiado rápido.', 'Sumar muchos kilómetros de una semana a otra.', 'Zancada muy larga, cayendo con el pie muy por delante.'],
    keys: ['Empieza más lento de lo que te pide el cuerpo', 'Que puedas hablar', 'Pasos cortos y ligeros'],
  }),
  cardio({
    ...rd('caminata'), name: 'Caminata', syn: ['andar', 'caminar', 'pasear', 'walking', 'cardio'],
    ins: ['Camina a paso vivo, con los brazos sueltos.', 'Busca un ritmo que te caliente y te deje hablar.', 'Si se queda corto, busca cuestas.'],
    err: ['Mirar al suelo todo el rato.'],
    keys: ['Paso vivo', 'Brazos sueltos', 'Que puedas hablar'],
  }),
  cardio({
    ...rd('caminata_inclinada'), name: 'Caminata inclinada en cinta', syn: ['cinta inclinada', 'andar con pendiente', '12-3-30', 'incline walk', 'cardio'], eq: ['machine'],
    ins: ['Empieza en llano dos o tres minutos.', 'Sube la inclinación poco a poco, sin agarrarte.', 'Vuelve a llano los dos últimos minutos.'],
    err: ['Colgarte de las barras: quita trabajo a las piernas.', 'Poner de golpe la pendiente máxima.'],
    keys: ['Sube la pendiente poco a poco', 'Suelta las barras', 'Pasos completos'],
  }),
  cardio({
    ...rd('bici_exterior'), name: 'Bicicleta al aire libre', syn: ['ciclismo', 'bici de carretera', 'bici de montaña', 'btt', 'cycling', 'cardio'],
    ins: ['Ajusta el sillín: con el pedal abajo, la rodilla queda casi estirada.', 'Empieza suave diez minutos.', 'Pedalea ligero y cambia de marcha antes de la cuesta.'],
    err: ['Desarrollos tan duros que la rodilla se queja.', 'Salir sin agua.'],
    keys: ['Sillín a tu altura', 'Pedaleo ligero', 'Empieza suave'],
  }),
  cardio({
    ...rd('escaleras'), name: 'Máquina de escaleras', syn: ['stairmaster', 'escaladora', 'subir escaleras', 'stair climber', 'cardio'], eq: ['machine'],
    ins: ['Empieza a velocidad baja.', 'Apoya el pie entero y sube con el tronco recto.', 'Usa las barras solo para el equilibrio.'],
    err: ['Descargar el peso en los brazos.', 'Subir solo con la punta del pie.'],
    keys: ['Pie entero en el escalón', 'Tronco recto', 'Barras solo para equilibrarte'],
  }),
  cardio({
    ...rd('comba'), name: 'Saltar a la comba', syn: ['cuerda', 'jump rope', 'saltar cuerda', 'coordinación', 'cardio'], eq: ['jump_rope'],
    ins: ['Gira la cuerda con las muñecas, no con los brazos.', 'Salta lo justo para que pase, con las rodillas sueltas.', 'Empieza por tandas cortas, de 20 a 40 segundos.'],
    err: ['Saltar muy alto.', 'Caer con los talones.', 'Hacer mucho el primer día: gemelos y tendón lo notan.'],
    keys: ['Saltos bajos', 'Gira con las muñecas', 'Tandas cortas al empezar'],
  }),
  cardio({
    id: 'natacion', name: 'Natación', syn: ['nadar', 'piscina', 'swimming', 'cardio'], demo: 'pendiente',
    ins: ['Empieza con unos largos suaves.', 'Alterna estilos si te cansas de uno.', 'Descansa en el bordillo lo que necesites.'],
    err: ['Aguantar la respiración.', 'Salir a tope en el primer largo.'],
    keys: ['Empieza suave', 'Suelta el aire bajo el agua'],
    note: 'Se anota a mano: tiempo, metros y esfuerzo.',
  }),
  cardio({
    id: 'otro_cardio', name: 'Otra actividad', syn: ['fútbol', 'pádel', 'baile', 'senderismo', 'patinar', 'otro deporte', 'cardio'], demo: 'pendiente',
    ins: ['Apunta el tiempo y cómo de duro te ha parecido.', 'En las notas puedes poner qué hiciste.'],
    err: ['Olvidar contarla: si cansa las piernas, también cuenta para organizar la semana.'],
    keys: ['Tiempo y esfuerzo bastan'],
    note: 'Para deportes que no están en la lista.',
  }),
  // ───── Calistenia y agarre ─────
  ex({
    ...rd('suspension_barra'), name: 'Suspensión en barra', syn: ['colgarse', 'dead hang', 'agarre', 'cuelgue'],
    p: ['forearms'], s: ['back'], eq: ['pullup_bar'], pattern: 'forearms', cat: 'isolation', load: 'time', reps: 'light', harder: 'dominadas_escapulares',
    ins: ['Agarra la barra con las manos a la anchura de los hombros.', 'Cuélgate con los brazos estirados y el cuerpo quieto.', 'Baja antes de que se te abran las manos.'],
    err: ['Soltarte de golpe desde arriba.', 'Balancearte.', 'Seguir si el hombro molesta.'],
    keys: ['Brazos estirados', 'Cuerpo quieto', 'Baja con control'],
  }),
  ex({
    ...rd('dominadas_escapulares'), name: 'Dominadas escapulares', syn: ['scapular pull-ups', 'retracción escapular colgado', 'progresión dominada'],
    p: ['back'], s: ['forearms'], eq: ['pullup_bar'], pattern: 'pull_v', cat: 'isolation', load: 'bodyweight', reps: 'moderate', easier: 'suspension_barra', harder: 'dominadas_negativas',
    ins: ['Cuélgate con los brazos estirados.', 'Sin doblar los codos, baja los hombros y sube el pecho unos centímetros.', 'Vuelve despacio a colgarte.'],
    err: ['Doblar los codos.', 'Ir deprisa.'],
    keys: ['Codos estirados', 'Hombros lejos de las orejas', 'Recorrido corto y lento'],
  }),
  ex({
    ...rd('dominadas_negativas'), name: 'Dominadas negativas', syn: ['negativas', 'excéntricas', 'negative pull-ups', 'primera dominada', 'progresión dominada'],
    p: ['back'], s: ['biceps', 'forearms'], eq: ['pullup_bar'], pattern: 'pull_v', cat: 'compound', load: 'bodyweight', reps: 'heavy', easier: 'dominadas_escapulares', harder: 'dominadas',
    ins: ['Sube con un salto o desde un cajón hasta pasar la barbilla de la barra.', 'Baja despacio, de tres a cinco segundos, hasta estirar los brazos.', 'Vuelve a subir con ayuda.'],
    err: ['Dejarte caer en el último tramo.', 'Hacer demasiadas el primer día: dejan muchas agujetas.'],
    keys: ['Sube con ayuda', 'Baja en 3–5 segundos', 'Controla hasta el final'],
  }),
  ex({
    ...rd('flexiones_pica'), name: 'Flexiones en pica', syn: ['pike push-ups', 'flexiones de hombro', 'pica'],
    p: ['shoulders'], s: ['triceps', 'chest'], eq: [], pattern: 'push_v', cat: 'compound', load: 'bodyweight', reps: 'moderate', lvl: 'returning', easier: 'flexiones',
    ins: ['Desde la posición de flexión, sube la cadera hasta formar una V invertida.', 'Dobla los codos y baja la cabeza hacia delante de las manos.', 'Empuja hasta estirar los brazos.'],
    err: ['Bajar la cadera y convertirla en una flexión normal.', 'Abrir mucho los codos.'],
    keys: ['Cadera alta', 'La cabeza baja por delante de las manos', 'Codos hacia atrás'],
  }),
  ex({
    ...rd('paseo_granjero'), name: 'Paseo del granjero', syn: ['farmer walk', 'farmers walk', 'transporte', 'acarreo', 'agarre', 'carry'],
    p: ['forearms'], s: ['traps'], eq: ['dumbbell'], pattern: 'forearms', cat: 'compound', load: 'time', reps: 'light',
    ins: ['Coge una mancuerna pesada en cada mano con la espalda recta.', 'Camina con pasos cortos, el pecho alto y sin inclinarte.', 'Deja las mancuernas en el suelo doblando las rodillas.'],
    err: ['Encoger los hombros.', 'Soltar el peso de golpe.', 'Dar pasos muy largos.'],
    keys: ['Pecho alto', 'Pasos cortos', 'Deja el peso con las piernas'],
    note: 'Se anota en segundos. En «Datos» puedes poner los kilos por mano y los metros.',
  }),
  // ───── Potencia ─────
  power({
    ...rd('salto_vertical'), name: 'Salto vertical', syn: ['jump squat', 'salto con contramovimiento', 'cmj', 'explosivo'],
    ins: ['Con los pies a la anchura de la cadera, baja rápido un cuarto de sentadilla.', 'Salta lo más alto que puedas.', 'Cae suave, con las rodillas dobladas, y colócate antes de repetir.'],
    err: ['Hacerlo cansado: se para cuando bajan la altura o el control.', 'Caer con las piernas rígidas.', 'Encadenar saltos sin pausa.'],
    keys: ['Cada salto, al máximo', 'Cae suave', 'Descansa de verdad entre series'],
  }),
  power({
    id: 'salto_horizontal', name: 'Salto horizontal', syn: ['broad jump', 'salto de longitud sin carrera', 'explosivo'], demo: 'pendiente',
    ins: ['Echa la cadera y los brazos atrás.', 'Salta hacia delante con los dos pies.', 'Cae con las rodillas dobladas y aguanta la posición.'],
    err: ['Caer con las piernas rígidas.', 'Medirlo cansado.'],
    keys: ['Brazos atrás y adelante', 'Cae y aguanta', 'Mide desde la punta de los pies hasta el talón'],
  }),
  power({
    ...rd('salto_cajon'), name: 'Salto al cajón', syn: ['box jump', 'cajón', 'pliometría', 'explosivo'], eq: ['plyo_box'],
    ins: ['Empieza con un cajón bajo.', 'Salta y apoya los dos pies enteros encima.', 'Baja andando, no saltando.'],
    err: ['Elegir un cajón tan alto que caes en cuclillas.', 'Bajar de un salto.', 'Repetir deprisa por hacer más.'],
    keys: ['Cajón bajo al principio', 'Pies enteros encima', 'Baja andando'],
  }),
  power({
    ...rd('balon_suelo'), name: 'Lanzamiento de balón al suelo', syn: ['medicine ball slam', 'slam', 'balón medicinal', 'explosivo'], eq: ['med_ball'], lvl: 'beginner',
    ins: ['Sube el balón por encima de la cabeza.', 'Lánzalo contra el suelo con todo el cuerpo.', 'Recógelo doblando las piernas.'],
    err: ['Un balón tan pesado que va lento.', 'Uno que rebota hacia la cara: usa uno que no bote.'],
    keys: ['Balón ligero y rápido', 'Usa todo el cuerpo', 'Recoge con las piernas'],
  }),
  power({
    ...rd('balon_lateral'), name: 'Lanzamiento lateral de balón', syn: ['side throw', 'rotacional', 'balón medicinal', 'explosivo'], eq: ['med_ball'], uni: true, lvl: 'beginner',
    ins: ['De lado a una pared resistente, lleva el balón a la cadera de fuera.', 'Gira desde la cadera y lánzalo.', 'Recógelo y colócate antes de repetir.'],
    err: ['Girar solo con la espalda.', 'Ponerte demasiado cerca de la pared.'],
    keys: ['El giro nace en la cadera', 'Pared despejada', 'Mismas repeticiones a cada lado'],
  }),
  power({
    id: 'aceleraciones', name: 'Aceleraciones cortas', syn: ['sprint', 'esprint', 'velocidad', 'series cortas', 'explosivo'], demo: 'pendiente',
    ins: ['Calienta bien: carrera suave y tres aceleraciones progresivas.', 'Corre de 10 a 30 metros acelerando, sin llegar al máximo los primeros días.', 'Vuelve andando y descansa hasta sentirte fresco.'],
    err: ['Esprintar en frío.', 'Descansar poco: deja de ser velocidad.'],
    keys: ['Calienta de verdad', 'Al 80–90 % los primeros días', 'Descanso largo'],
    note: 'Apunta 1 repetición por aceleración. En «Datos», los metros y el tiempo.',
  }),
  power({
    ...rd('trineo_empuje'), name: 'Empuje de trineo', syn: ['sled push', 'prowler', 'trineo'], eq: ['sled'], load: 'time', lvl: 'beginner',
    ins: ['Apoya las manos en los postes con los brazos firmes.', 'Inclina el cuerpo y empuja con pasos cortos.', 'Descansa hasta recuperar el aire.'],
    err: ['Redondear la espalda.', 'Cargar tanto que te paras.'],
    keys: ['Cuerpo inclinado y firme', 'Pasos cortos', 'Descanso largo'],
    note: 'Se anota en segundos. En «Datos», los kilos y los metros.',
  }),
  power({
    id: 'trineo_arrastre', name: 'Arrastre de trineo', syn: ['sled drag', 'sled pull', 'trineo'], eq: ['sled'], load: 'time', demo: 'pendiente', lvl: 'beginner',
    ins: ['Engancha la cuerda o el arnés.', 'Camina hacia delante o hacia atrás con pasos cortos.', 'Descansa hasta recuperar el aire.'],
    err: ['Tirones bruscos.', 'Cargar tanto que te paras.'],
    keys: ['Tensión constante', 'Pasos cortos'],
    note: 'Se anota en segundos. En «Datos», los kilos y los metros.',
  }),
  // ───── Movilidad y estiramientos ─────
  mobility({
    ...rd('mov_gemelo'), name: 'Estiramiento de gemelo de pie', syn: ['tobillo', 'gemelo', 'calf stretch', 'estiramiento'], uni: true,
    ins: ['Un pie delante y otro detrás, con el talón de atrás en el suelo.', 'Lleva el peso adelante hasta notar el gemelo.', 'Respira y mantén.'],
    err: ['Levantar el talón.', 'Forzar hasta que duele.'], keys: ['Talón de atrás en el suelo', 'Tensión, no dolor'],
  }),
  mobility({
    ...rd('mov_tobillo'), name: 'Rodilla adelante sobre banco', syn: ['tobillo', 'dorsiflexión', 'ankle mobility', 'movilidad'], uni: true, eq: ['bench'],
    ins: ['Pon un pie entero sobre el banco.', 'Lleva la rodilla por delante de la punta sin levantar el talón.', 'Vuelve y repite despacio.'],
    err: ['Levantar el talón.', 'Meter la rodilla hacia dentro.'], keys: ['Talón pegado', 'La rodilla sigue la punta del pie'],
  }),
  mobility({
    ...rd('mov_cadera_90'), name: 'Cambios 90/90 de cadera', syn: ['cadera', '90 90', 'rotación de cadera', 'movilidad'],
    ins: ['Sentado, con las dos rodillas dobladas a 90 grados hacia un lado.', 'Gira las rodillas al otro lado sin levantar los pies.', 'Apoya las manos detrás si lo necesitas.'],
    err: ['Ir a tirones.', 'Forzar la rodilla.'], keys: ['El giro sale de la cadera', 'Apóyate en las manos si hace falta'],
  }),
  mobility({
    ...rd('mov_flexor'), name: 'Balanceo de cadera arrodillado', syn: ['cadera', 'flexor', 'psoas', 'hip flexor', 'movilidad'], uni: true,
    ins: ['Con una rodilla en el suelo, aprieta el glúteo de esa pierna.', 'Lleva la cadera adelante unos centímetros.', 'Vuelve y repite sin arquear la espalda.'],
    err: ['Arquear la espalda baja.'], keys: ['Glúteo apretado', 'Recorrido corto'],
  }),
  mobility({
    ...rd('mov_sentadilla'), name: 'Sentadilla profunda mantenida', syn: ['cadera', 'tobillo', 'deep squat hold', 'cuclillas', 'movilidad'],
    ins: ['Baja a una sentadilla cómoda, con los talones en el suelo.', 'Si no llegas, agárrate a algo firme.', 'Respira y mantén.'],
    err: ['Levantar los talones.', 'Aguantar con dolor de rodilla.'], keys: ['Talones en el suelo', 'Agárrate si lo necesitas'],
  }),
  mobility({
    ...rd('mov_zancada_giro'), name: 'Zancada con giro de tronco', syn: ['general', 'worlds greatest stretch', 'columna torácica', 'cadera', 'movilidad'], uni: true,
    ins: ['Da un paso largo y apoya las manos a los lados del pie.', 'Sube un brazo girando el pecho hacia esa pierna.', 'Vuelve y repite.'],
    err: ['Girar solo el cuello.', 'Ir deprisa.'], keys: ['Gira el pecho', 'Sin prisa'],
  }),
  mobility({
    ...rd('mov_gato'), name: 'Gato y vaca', syn: ['columna torácica', 'espalda', 'cat cow', 'movilidad'],
    ins: ['A cuatro patas, redondea la espalda despacio.', 'Luego deja caer la barriga y sube el pecho.', 'Alterna con la respiración.'],
    err: ['Moverte a tirones.'], keys: ['Despacio', 'Acompaña con la respiración'],
  }),
  mobility({
    ...rd('mov_nino'), name: 'Postura del niño', syn: ['espalda', 'hombro', 'childs pose', 'estiramiento'],
    ins: ['De rodillas, siéntate sobre los talones.', 'Estira los brazos adelante y apoya la frente.', 'Respira y mantén.'],
    err: ['Aguantar con dolor de rodilla.'], keys: ['Brazos largos', 'Respira hondo'],
  }),
  mobility({
    ...rd('mov_hombro'), name: 'Estiramiento de hombro cruzado', syn: ['hombro', 'deltoides', 'cross body', 'estiramiento'], uni: true,
    ins: ['Cruza un brazo por delante del pecho.', 'Acércalo con el otro brazo.', 'Mantén sin subir el hombro.'],
    err: ['Encoger el hombro.'], keys: ['Hombro abajo', 'Tensión, no dolor'],
  }),
  mobility({
    ...rd('mov_muneca'), name: 'Estiramiento de muñecas de rodillas', syn: ['muñeca', 'antebrazo', 'wrist stretch', 'estiramiento'],
    ins: ['De rodillas, apoya las palmas en el suelo.', 'Echa el peso poco a poco hacia las manos.', 'Balancéate despacio adelante y atrás.'],
    err: ['Cargar todo el peso de golpe.'], keys: ['Poco peso al empezar', 'Movimiento lento'],
  }),
]
