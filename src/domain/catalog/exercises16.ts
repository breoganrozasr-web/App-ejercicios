import type { Exercise } from '../types'
import { ex } from './def'

/** Ejercicios añadidos en la 1.6: los habituales de un gimnasio que faltaban. Textos propios; dibujos de RepDB. */
const rd = (id: string) => ({ id, media: `rd-${id}` })

export const EXERCISES_16: Exercise[] = [
  // ───── Pecho ─────
  ex({
    ...rd('press_inclinado_multipower'), name: 'Press inclinado en multipower', syn: ['press inclinado smith', 'banca inclinada guiada'],
    p: ['chest'], s: ['shoulders', 'triceps'], eq: ['smith', 'bench'], pattern: 'push_h', cat: 'compound', load: 'machine', reps: 'moderate',
    ins: ['Inclina el banco unos 30° y colócalo para que la barra baje a la parte alta del pecho.', 'Baja la barra con control hasta rozar el pecho.', 'Empuja hasta casi estirar los brazos.'],
    err: ['Inclinar demasiado el banco: pasa el trabajo al hombro.', 'Rebotar en el pecho.', 'Despegar la espalda del banco.'],
    keys: ['Banco a unos 30°', 'La barra baja a la parte alta del pecho', 'Empuja sin rebotar'],
  }),
  ex({
    id: 'press_inclinado_maquina', name: 'Press inclinado en máquina', syn: ['press inclinado hammer', 'press superior en máquina', 'incline chest press'],
    p: ['chest'], s: ['shoulders', 'triceps'], eq: ['machine'], pattern: 'push_h', cat: 'compound', load: 'machine', reps: 'moderate', media: 'vf-press_inclinado_maquina',
    ins: ['Ajusta el asiento para que las empuñaduras queden a la altura de la parte alta del pecho.', 'Empuja hacia arriba y hacia delante sin despegar la espalda.', 'Vuelve despacio hasta notar el pecho estirado.'],
    err: ['Asiento demasiado bajo: carga el hombro.', 'Encoger los hombros al empujar.', 'Cortar el recorrido al volver.'],
    keys: ['Empuñaduras a la altura del pecho alto', 'Espalda apoyada', 'Vuelve despacio'],
  }),
  ex({
    ...rd('fondos_paralelas'), name: 'Fondos en paralelas', syn: ['dips', 'fondos de pecho', 'fondos de tríceps en paralelas'],
    p: ['chest', 'triceps'], s: ['shoulders'], eq: ['dip_bars'], pattern: 'push_h', cat: 'compound', load: 'bodyweight', reps: 'moderate', lvl: 'returning', easier: 'fondos_asistidos',
    ins: ['Sube a las barras con los brazos estirados y los hombros bajos.', 'Baja doblando los codos hasta que la parte de arriba del brazo quede casi horizontal.', 'Empuja hasta estirar los brazos.'],
    err: ['Bajar tanto que molesta el hombro.', 'Encoger los hombros.', 'Balancear las piernas.'],
    keys: ['Hombros lejos de las orejas', 'Baja hasta donde el hombro no moleste', 'Sube sin balanceo'],
  }),
  // ───── Espalda ─────
  ex({
    ...rd('remo_maquina'), name: 'Remo en máquina con pecho apoyado', syn: ['remo sentado en máquina', 'remo hammer', 'machine row', 'remo convergente'],
    p: ['back'], s: ['biceps', 'shoulders'], eq: ['machine'], pattern: 'pull_h', cat: 'compound', load: 'machine', reps: 'moderate',
    ins: ['Ajusta el asiento para que el apoyo quede a la altura del pecho y agarra las empuñaduras.', 'Lleva los codos hacia atrás sin despegar el pecho.', 'Vuelve despacio hasta estirar los brazos.'],
    err: ['Separar el pecho del apoyo para ayudarte.', 'Encoger los hombros.', 'Soltar el peso de golpe.'],
    keys: ['Pecho pegado al apoyo', 'Codos hacia atrás', 'Estira los brazos al volver'],
  }),
  ex({
    ...rd('remo_t'), name: 'Remo en T', syn: ['t-bar row', 'remo en punta', 'remo con barra T'],
    p: ['back'], s: ['biceps', 'shoulders', 'lower_back'], eq: ['machine'], pattern: 'pull_h', cat: 'compound', load: 'machine', reps: 'moderate', lvl: 'returning',
    note: 'Anota solo los discos que pones. La versión con apoyo de pecho cansa menos la zona lumbar.',
    ins: ['Ponte sobre la barra con las rodillas algo dobladas e inclina el tronco desde la cadera, con la espalda recta.', 'Tira de la barra hacia el abdomen llevando los codos atrás.', 'Baja con control hasta estirar los brazos.'],
    err: ['Redondear la espalda.', 'Levantar el tronco para ayudarte.', 'Cortar el recorrido abajo.'],
    keys: ['Espalda recta e inclinada', 'Tira hacia el abdomen', 'El tronco no se mueve'],
  }),
  ex({
    ...rd('remo_barra_prono'), name: 'Remo con barra', syn: ['remo con barra agarre prono', 'barbell row', 'remo inclinado'],
    p: ['back'], s: ['biceps', 'shoulders', 'lower_back'], eq: ['barbell'], pattern: 'pull_h', cat: 'compound', load: 'barbell_total', reps: 'moderate', lvl: 'returning',
    ins: ['Agarra la barra con las palmas hacia ti, un poco más abierto que los hombros.', 'Inclina el tronco desde la cadera con la espalda recta y las rodillas algo dobladas.', 'Tira de la barra hacia el ombligo y bájala con control.'],
    err: ['Redondear la espalda.', 'Ir levantando el tronco en cada repetición.', 'Usar impulso.'],
    keys: ['Cadera atrás y espalda recta', 'La barra va hacia el ombligo', 'Baja sin soltar la postura'],
  }),
  // ───── Hombro ─────
  ex({
    ...rd('face_pull'), name: 'Face pull en polea', syn: ['tirón a la cara', 'jalón a la cara', 'facepull'],
    p: ['shoulders'], s: ['traps', 'back'], eq: ['cable'], pattern: 'shoulder_rear', cat: 'isolation', load: 'cable', reps: 'light',
    ins: ['Pon la cuerda a la altura de la cara y da un paso atrás con los brazos estirados.', 'Tira hacia la cara separando las manos, con los codos altos y abiertos.', 'Vuelve despacio sin dejar que el peso te lleve.'],
    err: ['Poner tanto peso que te echas hacia atrás.', 'Bajar los codos.', 'Encoger los hombros.'],
    keys: ['Cuerda a la altura de la cara', 'Codos altos y abiertos', 'Separa las manos al final'],
  }),
  ex({
    ...rd('elevacion_lateral_polea'), name: 'Elevación lateral en polea', syn: ['laterales en polea', 'cable lateral raise', 'vuelos laterales en polea'],
    p: ['shoulders'], s: ['traps'], eq: ['cable'], pattern: 'shoulder_lat', cat: 'isolation', load: 'cable', uni: true, reps: 'light',
    ins: ['Pon la polea abajo, colócate de lado y coge el agarre con la mano más alejada.', 'Sube el brazo hacia el lado, casi estirado, hasta la altura del hombro.', 'Baja despacio. Haz todas con un brazo y cambia.'],
    err: ['Balancear el cuerpo.', 'Subir el hombro hacia la oreja.', 'Doblar mucho el codo.'],
    keys: ['El cuerpo quieto', 'Sube hasta la altura del hombro', 'Baja despacio'],
  }),
  ex({
    ...rd('elevacion_lateral_maquina'), name: 'Elevación lateral en máquina', syn: ['laterales en máquina', 'máquina de hombro lateral'],
    p: ['shoulders'], s: ['traps'], eq: ['machine'], pattern: 'shoulder_lat', cat: 'isolation', load: 'machine', reps: 'light',
    ins: ['Ajusta el asiento para que los hombros queden a la altura del eje de la máquina.', 'Empuja con los brazos hacia los lados hasta la altura del hombro.', 'Baja despacio sin llegar a apoyar el peso.'],
    err: ['Encoger los hombros.', 'Despegar la espalda del respaldo.', 'Dejar caer el peso.'],
    keys: ['Hombros a la altura del eje', 'Empuja con los brazos, no con las manos', 'Baja despacio'],
  }),
  ex({
    ...rd('pajaros_maquina'), name: 'Pájaros en máquina', syn: ['contractora inversa', 'reverse pec deck', 'máquina de hombro posterior'],
    p: ['shoulders'], s: ['traps'], eq: ['machine'], pattern: 'shoulder_rear', cat: 'isolation', load: 'machine', reps: 'light',
    ins: ['Siéntate mirando al respaldo, con el pecho apoyado y los brazos al frente.', 'Abre los brazos hacia los lados con los codos algo doblados.', 'Vuelve despacio sin juntar las placas.'],
    err: ['Separar el pecho del apoyo.', 'Doblar los codos y convertirlo en un remo.', 'Encoger los hombros.'],
    keys: ['Pecho apoyado', 'Abre hacia los lados', 'Codos siempre igual'],
  }),
  ex({
    ...rd('pajaros_polea'), name: 'Pájaros en polea', syn: ['cruce inverso en polea', 'cable reverse fly'],
    p: ['shoulders'], s: ['traps'], eq: ['cable'], pattern: 'shoulder_rear', cat: 'isolation', load: 'cable', reps: 'light',
    ins: ['Pon las dos poleas altas y coge cada cable con la mano contraria, cruzados delante de ti.', 'Abre los brazos hacia los lados con los codos casi estirados.', 'Vuelve despacio hasta cruzar las manos.'],
    err: ['Echar el cuerpo hacia atrás.', 'Doblar los codos.', 'Usar demasiado peso.'],
    keys: ['Cables cruzados', 'Abre sin doblar los codos', 'Vuelve despacio'],
  }),
  // ───── Brazo y antebrazo ─────
  ex({
    ...rd('curl_predicador'), name: 'Curl predicador con barra Z', syn: ['curl scott', 'banco scott', 'preacher curl', 'curl en banco predicador'],
    p: ['biceps'], s: ['forearms'], eq: ['ez_bar', 'bench'], pattern: 'biceps', cat: 'isolation', load: 'barbell_total', reps: 'moderate',
    ins: ['Apoya la parte de atrás de los brazos en el banco inclinado, con las axilas arriba del todo.', 'Sube la barra sin despegar los brazos.', 'Baja despacio hasta casi estirar los codos.'],
    err: ['Dejar caer la barra abajo.', 'Levantar los brazos del apoyo.', 'Echar el cuerpo hacia atrás.'],
    keys: ['Brazos apoyados', 'Baja despacio', 'Casi estira los codos abajo'],
  }),
  ex({
    ...rd('curl_maquina'), name: 'Curl de bíceps en máquina', syn: ['curl predicador en máquina', 'máquina de bíceps', 'curl scott en máquina'],
    p: ['biceps'], s: ['forearms'], eq: ['machine'], pattern: 'biceps', cat: 'isolation', load: 'machine', reps: 'moderate',
    ins: ['Ajusta el asiento para que los brazos queden bien apoyados y el codo a la altura del eje.', 'Dobla los codos hasta arriba.', 'Baja despacio hasta casi estirarlos.'],
    err: ['Levantar los codos del apoyo.', 'Dejar caer el peso.', 'Cortar el recorrido abajo.'],
    keys: ['Codo a la altura del eje', 'Brazos apoyados', 'Baja despacio'],
  }),
  ex({
    ...rd('curl_muneca_mancuernas'), name: 'Curl de muñeca con mancuernas', syn: ['antebrazo', 'wrist curl', 'flexión de muñeca'],
    p: ['forearms'], eq: ['dumbbell', 'chair'], pattern: 'forearms', cat: 'isolation', load: 'dumbbell_each', reps: 'light',
    ins: ['Siéntate y apoya los antebrazos en los muslos, con las palmas hacia arriba y las muñecas fuera.', 'Deja bajar las manos y que la mancuerna ruede un poco hacia los dedos.', 'Cierra la mano y sube las muñecas.'],
    err: ['Mover los antebrazos.', 'Poner demasiado peso.', 'Hacerlo a tirones.'],
    keys: ['Antebrazos quietos', 'Solo se mueve la muñeca', 'Poco peso y despacio'],
  }),
  ex({
    ...rd('curl_muneca'), name: 'Curl de muñeca con barra', syn: ['antebrazo con barra', 'barbell wrist curl'],
    p: ['forearms'], eq: ['barbell', 'bench'], pattern: 'forearms', cat: 'isolation', load: 'barbell_total', reps: 'light',
    ins: ['Siéntate y apoya los antebrazos en el banco o en los muslos, con las palmas hacia arriba.', 'Deja que la barra ruede hacia los dedos.', 'Cierra la mano y sube las muñecas.'],
    err: ['Mover los antebrazos.', 'Poner demasiado peso.', 'Hacerlo a tirones.'],
    keys: ['Antebrazos quietos', 'Solo se mueve la muñeca', 'Poco peso y despacio'],
  }),
  // ───── Pierna y glúteo ─────
  ex({
    ...rd('sentadilla_hack'), name: 'Sentadilla hack en máquina', syn: ['hack squat', 'sentadilla jaca', 'jaca'],
    p: ['quads', 'glutes'], s: ['adductors'], eq: ['machine'], pattern: 'squat', cat: 'compound', load: 'machine', reps: 'moderate',
    ins: ['Apoya la espalda y los hombros en el respaldo y los pies a la anchura de los hombros, en mitad de la plataforma.', 'Suelta los seguros y baja doblando las rodillas hasta donde puedas sin despegar la zona lumbar.', 'Empuja con todo el pie y sube sin bloquear las rodillas de golpe.'],
    err: ['Despegar la cadera del respaldo al bajar.', 'Levantar los talones.', 'Juntar las rodillas al subir.'],
    keys: ['Espalda pegada al respaldo', 'Baja hasta donde controles', 'Empuja con todo el pie'],
  }),
  ex({
    ...rd('sentadilla_bulgara'), name: 'Sentadilla búlgara con mancuernas', syn: ['bulgarian split squat', 'zancada búlgara', 'sentadilla a una pierna con pie elevado'],
    p: ['quads', 'glutes'], s: ['adductors'], eq: ['dumbbell', 'bench'], pattern: 'lunge', cat: 'compound', load: 'dumbbell_each', uni: true, reps: 'moderate', lvl: 'returning', easier: 'zancadas_mancuernas',
    ins: ['Apoya el empeine de un pie en un banco a tu espalda y da un paso largo con el otro.', 'Baja recto hasta que el muslo de delante quede casi horizontal.', 'Sube empujando con el pie de delante. Haz todas con una pierna y cambia.'],
    err: ['Poner el pie de delante demasiado cerca del banco.', 'Empujar con la pierna de atrás.', 'Dejar que la rodilla se vaya hacia dentro.'],
    keys: ['Casi todo el peso en la pierna de delante', 'Baja recto', 'Rodilla en la línea del pie'],
  }),
  ex({
    ...rd('peso_muerto_sumo'), name: 'Peso muerto sumo', syn: ['sumo deadlift', 'peso muerto con piernas abiertas'],
    p: ['glutes', 'quads', 'adductors'], s: ['hamstrings', 'lower_back', 'forearms'], eq: ['barbell'], pattern: 'hinge', cat: 'compound', load: 'barbell_total', reps: 'heavy', lvl: 'returning',
    ins: ['Abre bien los pies con las puntas hacia fuera y la barra pegada a las espinillas.', 'Agarra la barra por dentro de las rodillas, saca el pecho y tensa la espalda.', 'Empuja el suelo y sube la cadera y los hombros a la vez.', 'Baja la barra pegada al cuerpo.'],
    err: ['Dejar que las rodillas se cierren.', 'Levantar la cadera antes que los hombros.', 'Redondear la espalda.'],
    keys: ['Rodillas hacia fuera', 'Barra pegada al cuerpo', 'Cadera y hombros suben a la vez'],
  }),
  ex({
    ...rd('buenos_dias'), name: 'Buenos días con barra', syn: ['good morning'],
    p: ['hamstrings', 'glutes'], s: ['lower_back'], eq: ['barbell', 'rack'], pattern: 'hinge', cat: 'compound', load: 'barbell_total', reps: 'moderate', lvl: 'intermediate',
    ins: ['Apoya la barra en la parte alta de la espalda, como en una sentadilla.', 'Lleva la cadera hacia atrás con las rodillas algo dobladas hasta notar tensión detrás del muslo.', 'Vuelve empujando la cadera hacia delante.'],
    err: ['Redondear la espalda.', 'Usar el peso de la sentadilla: empieza con muy poco.', 'Doblar demasiado las rodillas.'],
    keys: ['Cadera hacia atrás', 'Espalda recta siempre', 'Empieza con muy poco peso'],
  }),
  ex({
    ...rd('curl_nordico'), name: 'Curl nórdico', syn: ['nordic curl', 'nórdicos', 'curl femoral nórdico'],
    p: ['hamstrings'], s: ['glutes', 'calves'], eq: [], pattern: 'knee_flex', cat: 'isolation', load: 'bodyweight', reps: 'moderate', lvl: 'intermediate', easier: 'curl_femoral_tumbado',
    note: 'Alguien te tiene que sujetar los pies, o un apoyo firme. Empieza con pocas: da muchas agujetas.',
    ins: ['Arrodíllate sobre algo blando con los pies bien sujetos.', 'Déjate caer hacia delante muy despacio, con el cuerpo recto de las rodillas a los hombros.', 'Frena con las manos al final y ayúdate de ellas para volver.'],
    err: ['Doblar la cadera.', 'Caer de golpe.', 'Empezar con muchas repeticiones.'],
    keys: ['Pies bien sujetos', 'Cuerpo recto', 'Baja lo más despacio que puedas'],
  }),
  ex({
    ...rd('hip_thrust_maquina'), name: 'Hip thrust en máquina', syn: ['glute drive', 'empuje de cadera en máquina', 'puente en máquina'],
    p: ['glutes'], s: ['hamstrings', 'quads'], eq: ['machine'], pattern: 'glute', cat: 'compound', load: 'machine', reps: 'moderate',
    ins: ['Apoya la espalda, pasa el rodillo o el cinturón por la cadera y pon los pies a la anchura de los hombros.', 'Sube la cadera hasta alinear el tronco y los muslos, apretando los glúteos.', 'Baja despacio sin soltar la tensión.'],
    err: ['Arquear la zona lumbar arriba.', 'Empujar con la punta de los pies.', 'Subir a tirones.'],
    keys: ['Pies firmes', 'Arriba, tronco y muslos en línea', 'Aprieta los glúteos, no arquees'],
  }),
  ex({
    ...rd('hip_thrust_multipower'), name: 'Hip thrust en multipower', syn: ['hip thrust smith', 'empuje de cadera en multipower'],
    p: ['glutes'], s: ['hamstrings', 'quads'], eq: ['smith', 'bench'], pattern: 'glute', cat: 'compound', load: 'machine', reps: 'moderate',
    ins: ['Apoya la parte alta de la espalda en un banco y la barra, con protección, sobre la cadera.', 'Suelta los seguros y sube la cadera hasta alinear el tronco y los muslos.', 'Baja despacio y engancha la barra al terminar.'],
    err: ['Arquear la zona lumbar arriba.', 'Barra sin protección.', 'Pies demasiado lejos: trabaja más la parte de atrás del muslo.'],
    keys: ['Barra con protección', 'Arriba, tronco y muslos en línea', 'Engancha los seguros al acabar'],
  }),
  // ───── Abdomen ─────
  ex({
    ...rd('elevacion_rodillas_colgado'), name: 'Elevación de rodillas colgado', syn: ['rodillas al pecho colgado', 'hanging knee raise', 'abdominales colgado'],
    p: ['abs'], s: ['forearms'], eq: ['pullup_bar'], pattern: 'core_flex', cat: 'core', load: 'bodyweight', reps: 'moderate', lvl: 'returning', easier: 'elevacion_cadera_rodillas', harder: 'elevacion_piernas_colgado',
    ins: ['Cuélgate de la barra con el cuerpo quieto.', 'Sube las rodillas hacia el pecho y, al final, la pelvis hacia arriba.', 'Baja despacio sin balancearte.'],
    err: ['Coger impulso.', 'Subir solo las piernas sin mover la pelvis.', 'Dejarte caer al bajar.'],
    keys: ['Sin balanceo', 'Termina subiendo la pelvis', 'Baja despacio'],
  }),
  ex({
    ...rd('elevacion_piernas_colgado'), name: 'Elevación de piernas colgado', syn: ['hanging leg raise', 'abdominales colgado con piernas rectas'],
    p: ['abs'], s: ['forearms'], eq: ['pullup_bar'], pattern: 'core_flex', cat: 'core', load: 'bodyweight', reps: 'moderate', lvl: 'intermediate', easier: 'elevacion_rodillas_colgado',
    ins: ['Cuélgate de la barra con el cuerpo quieto.', 'Sube las piernas casi estiradas llevando la pelvis hacia las costillas.', 'Baja despacio sin balancearte.'],
    err: ['Coger impulso.', 'Subir solo las piernas sin mover la pelvis.', 'Dejarte caer al bajar.'],
    keys: ['Sin balanceo', 'La pelvis también sube', 'Baja despacio'],
  }),
  ex({
    ...rd('rueda_abdominal'), name: 'Rueda abdominal', syn: ['ab wheel', 'rodillo abdominal'],
    p: ['abs'], s: ['back', 'shoulders'], eq: ['ab_wheel'], pattern: 'core_flex', cat: 'core', load: 'bodyweight', reps: 'moderate', lvl: 'returning', easier: 'crunch_polea',
    ins: ['De rodillas, agarra la rueda con los brazos estirados bajo los hombros.', 'Rueda hacia delante con el abdomen apretado hasta donde no se hunda la espalda.', 'Vuelve tirando con el abdomen.'],
    err: ['Dejar que se hunda la zona lumbar.', 'Ir demasiado lejos el primer día.', 'Volver sacando primero la cadera.'],
    keys: ['Abdomen apretado', 'La espalda no se hunde', 'Empieza con recorrido corto'],
  }),
  // ───── Cardio (se anota en minutos) ─────
  ex({
    ...rd('cinta'), name: 'Cinta de correr', syn: ['cardio', 'correr', 'caminar', 'andar', 'treadmill'],
    p: [], s: [], eq: ['machine'], pattern: 'cardio', cat: 'compound', load: 'time', reps: 'light',
    ins: ['Empieza andando dos o tres minutos.', 'Sube la velocidad o la inclinación hasta un ritmo en el que puedas hablar a frases cortas.', 'Baja el ritmo los dos últimos minutos.'],
    err: ['Ir agarrado a las barras todo el rato.', 'Bajarte con la cinta en marcha.'],
    keys: ['Empieza suave', 'Que puedas hablar a frases cortas', 'Baja el ritmo al final'],
  }),
  ex({
    ...rd('bici'), name: 'Bicicleta estática', syn: ['cardio', 'bici', 'spinning'],
    p: [], s: [], eq: ['machine'], pattern: 'cardio', cat: 'compound', load: 'time', reps: 'light',
    ins: ['Ajusta el sillín para que la rodilla quede casi estirada con el pedal abajo.', 'Pedalea suave dos o tres minutos y sube la resistencia.', 'Baja el ritmo los dos últimos minutos.'],
    err: ['Sillín demasiado bajo.', 'Balancear la cadera por llevarlo demasiado alto.'],
    keys: ['Rodilla casi estirada abajo', 'Sube la resistencia poco a poco', 'Baja el ritmo al final'],
  }),
  ex({
    ...rd('eliptica'), name: 'Elíptica', syn: ['cardio', 'elliptical'],
    p: [], s: [], eq: ['machine'], pattern: 'cardio', cat: 'compound', load: 'time', reps: 'light',
    ins: ['Sube con los pies en el centro de los pedales.', 'Empuja y tira también con los brazos.', 'Sube la resistencia hasta un ritmo en el que puedas hablar a frases cortas.'],
    err: ['Apoyar todo el peso en las manos.', 'Ir de puntillas.'],
    keys: ['Pies apoyados', 'Usa también los brazos', 'Ritmo constante'],
  }),
  ex({
    ...rd('remo_ergometro'), name: 'Remo de cardio', syn: ['cardio', 'ergómetro', 'concept 2', 'máquina de remo', 'remo indoor'],
    p: [], s: [], eq: ['machine'], pattern: 'cardio', cat: 'compound', load: 'time', reps: 'light',
    ins: ['Empuja primero con las piernas, con los brazos estirados.', 'Cuando las piernas estén casi estiradas, échate un poco atrás y tira hacia el abdomen.', 'Vuelve al revés: brazos, tronco y piernas.'],
    err: ['Tirar con los brazos antes que con las piernas.', 'Redondear la espalda.'],
    keys: ['Primero piernas, luego brazos', 'Espalda recta', 'Vuelve más despacio de lo que tiras'],
  }),
]
