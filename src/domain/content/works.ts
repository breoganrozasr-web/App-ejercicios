import type { Exercise, Pattern } from '../types'

/**
 * «Qué trabaja»: qué articulación se mueve y quién la mueve, dónde se suele notar y qué cambia con el agarre o el ángulo.
 * Textos de Forja a partir de los 50 de la revisión de ChatGPT. Solo las comparaciones de curl femoral, gemelo, tríceps,
 * bíceps, recto femoral y lateral en polea salen de ensayos (docs/EVIDENCIA.md, RV30); lo demás es anatomía e
 * inferencia práctica y por eso dice «suele». No notar quemazón no significa hacerlo mal.
 */
type Row = [move: string, feel: string, change?: string]

const ROWS: Record<string, Row> = {
  // ───── Pecho ─────
  press_banca_barra: ['El pecho acerca los brazos al centro y el tríceps estira los codos; el hombro anterior ayuda.', 'En el pecho y en la parte de atrás del brazo.', 'Con el agarre más cerrado trabaja más el tríceps.'],
  press_banca_mancuernas: ['Como la banca con barra, pero cada brazo lleva su peso.', 'En el pecho, sobre todo abajo.', 'Con las palmas enfrentadas los codos van más pegados y el hombro suele ir más cómodo.'],
  press_inclinado_barra: ['El pecho empuja hacia arriba; la parte alta del pecho y el hombro anterior participan más que en plano.', 'En la parte alta del pecho.', 'Unos 30° bastan: cuanto más levantas el banco, más pasa al hombro.'],
  press_inclinado_mancuernas: ['El pecho empuja arriba y hacia dentro, con más ayuda del hombro anterior que en plano.', 'En la parte alta del pecho.', 'Unos 30° bastan: cuanto más levantas el banco, más pasa al hombro.'],
  press_inclinado_multipower: ['El pecho empuja hacia arriba con la barra guiada, así que no tienes que equilibrarla.', 'En la parte alta del pecho.', 'Mueve el banco hasta que la barra baje a la parte alta del pecho.'],
  press_inclinado_maquina: ['El pecho empuja hacia arriba y delante; la máquina lleva el camino.', 'En la parte alta del pecho.', 'El asiento cambia la altura del empuje: más bajo, más hombro.'],
  press_pecho_maquina: ['El pecho empuja las asas hacia delante y el tríceps estira los codos.', 'En el pecho.', 'El asiento cambia la altura del empuje: busca las asas a mitad del pecho.'],
  press_banca_multipower: ['Pecho y tríceps, con la barra guiada.', 'En el pecho.', 'La barra sube recta: coloca el banco para que baje a mitad del pecho.'],
  flexiones: ['Pecho y tríceps empujan tu peso, y el abdomen mantiene el cuerpo recto.', 'En el pecho y los tríceps.', 'Manos más juntas, más tríceps. Pies en alto, más difícil.'],
  flexiones_pies_elevados: ['El pecho empuja y el tríceps estira los codos, con más peso en los brazos.', 'En la parte alta del pecho y el tríceps.', 'Cuanto más altos los pies, más cuesta y más hombro entra.'],
  flexiones_inclinadas: ['Pecho y tríceps empujan el cuerpo lejos del apoyo.', 'En el pecho.', 'Cuanto más altas las manos, más fácil.'],
  flexiones_rodillas: ['Pecho y tríceps, con menos peso porque apoyas las rodillas.', 'En el pecho.', 'Cuando hagas 12 cómodas, prueba con las manos en un banco y las piernas estiradas.'],
  contractor_pecho: ['El pecho junta los brazos por delante; el codo no se mueve, así que el tríceps apenas trabaja.', 'En el centro del pecho.', 'Con el asiento muy bajo se suben los hombros.'],
  aperturas_mancuernas: ['El pecho junta los brazos con el codo siempre igual.', 'En el pecho, sobre todo abajo.', 'Arriba casi no hay tensión: no hace falta chocar las mancuernas.'],
  cruce_poleas: ['El pecho cruza los brazos por delante contra el cable.', 'En el pecho durante todo el recorrido.', 'Polea alta hacia abajo suele pedir más parte baja; polea baja hacia arriba, más parte alta.'],
  fondos_paralelas: ['Pecho y tríceps suben tu cuerpo; el hombro anterior ayuda.', 'En la parte baja del pecho y en el tríceps.', 'Inclinado hacia delante, más pecho; recto, más tríceps.'],
  fondos_asistidos: ['Pecho y tríceps suben tu cuerpo con ayuda de la máquina.', 'En el pecho y el tríceps.', 'Más ayuda es más fácil: progresar es quitarla.'],
  press_banca_cerrado: ['El tríceps estira los codos y el pecho ayuda.', 'En la parte de atrás del brazo.', 'Manos a la anchura de los hombros: más juntas molestan a las muñecas.'],

  // ───── Espalda ─────
  jalon_pecho: ['El dorsal baja los brazos hacia los costados y el bíceps dobla los codos.', 'A los lados de la espalda, bajo las axilas.', 'Un agarre muy ancho acorta el recorrido.'],
  jalon_estrecho: ['El dorsal lleva los codos hacia las costillas en un recorrido largo, con ayuda del bíceps.', 'A los lados de la espalda y en el bíceps.', 'Con las palmas enfrentadas el bíceps ayuda más.'],
  jalon_supino: ['El dorsal baja los brazos y el bíceps ayuda mucho por tener las palmas hacia ti.', 'En la espalda y en el bíceps.'],
  dominadas: ['El dorsal acerca el cuerpo a la barra y el bíceps dobla los codos.', 'A los lados de la espalda.', 'Con las palmas hacia ti el bíceps ayuda más y suelen salir más repeticiones.'],
  dominadas_supinas: ['Dorsal y bíceps suben el cuerpo, con las palmas hacia ti.', 'En la espalda y en el bíceps.'],
  remo_polea_baja: ['La espalda lleva los codos atrás y junta las paletillas; el bíceps ayuda.', 'En el centro de la espalda.', 'Codos pegados, más dorsal; codos abiertos, más espalda alta.'],
  remo_maquina: ['La espalda lleva los codos atrás; con el pecho apoyado la zona lumbar descansa.', 'En el centro de la espalda.', 'Codos pegados, más dorsal; codos abiertos, más espalda alta y hombro de atrás.'],
  remo_t: ['La espalda lleva los codos atrás y la zona lumbar aguanta la postura.', 'En el centro de la espalda.', 'Si tu gimnasio la tiene con apoyo de pecho, la zona lumbar se cansa menos.'],
  remo_barra_prono: ['La espalda lleva los codos atrás; isquios y zona lumbar aguantan el tronco inclinado.', 'En el centro de la espalda.', 'Con el agarre más ancho y los codos abiertos trabaja más la espalda alta.'],
  remo_barra_supino: ['La espalda lleva los codos atrás, pegados al cuerpo, y el bíceps ayuda más.', 'En la espalda baja y media y en el bíceps.'],
  remo_mancuerna: ['El dorsal lleva el brazo atrás, un lado cada vez.', 'A un lado de la espalda.', 'Dirige el codo a la cadera para que trabaje más el dorsal.'],
  remo_pecho_apoyado: ['La espalda lleva los codos atrás y el banco evita que ayudes con el cuerpo.', 'En el centro de la espalda.', 'Codos abiertos, más espalda alta y hombro de atrás.'],
  remo_invertido: ['La espalda lleva el pecho hacia la barra; el abdomen y los glúteos mantienen el cuerpo recto.', 'En el centro de la espalda.', 'Cuanto más tumbado, más difícil.'],
  remo_banda_anclaje: ['La espalda lleva los codos atrás contra la banda.', 'En el centro de la espalda.', 'Aléjate del anclaje para que cueste más.'],
  pullover_polea: ['El dorsal baja los brazos estirados; el codo no se mueve, así que el bíceps no ayuda.', 'A los lados de la espalda, bajo las axilas.', 'Inclinarte un poco alarga el recorrido.'],
  encogimientos_mancuernas: ['El trapecio sube los hombros hacia las orejas.', 'Entre el cuello y el hombro.', 'Sube recto: girar los hombros no añade nada.'],
  hiperextensiones: ['Glúteos e isquios estiran la cadera; la zona lumbar mantiene la espalda recta.', 'En el glúteo y detrás del muslo.', 'Si redondeas la espalda, el trabajo pasa a la zona lumbar.'],

  // ───── Hombro ─────
  press_hombro_mancuernas: ['El hombro sube los brazos y el tríceps estira los codos.', 'En la parte de delante y de lado del hombro.', 'Codos un poco por delante del cuerpo: suele ser más cómodo.'],
  press_hombro_maquina: ['El hombro sube los brazos por un camino fijo y el tríceps estira los codos.', 'En la parte de delante del hombro.', 'Pon el asiento para empezar con las asas a la altura del hombro o algo más arriba.'],
  press_militar_barra_sentado: ['El hombro sube la barra y el tríceps estira los codos.', 'En la parte de delante del hombro.'],
  press_arnold: ['El hombro sube los brazos mientras giras las palmas.', 'En la parte de delante del hombro.'],
  press_hombro_unilateral: ['El hombro sube un brazo y el abdomen evita que te inclines.', 'En el hombro y al lado contrario de la cintura.', 'Separa los pies para tener más equilibrio.'],
  elevaciones_laterales: ['El lado del hombro separa el brazo del cuerpo.', 'En el lado del hombro.', 'Doblar más los codos lo hace más fácil.'],
  elevacion_lateral_polea: ['El lado del hombro separa el brazo del cuerpo contra el cable.', 'En el lado del hombro, también abajo.', 'Da un resultado parecido a las mancuernas: elige la que te vaya mejor.'],
  elevacion_lateral_maquina: ['El lado del hombro separa los brazos; la máquina evita el balanceo.', 'En el lado del hombro.', 'Empuja con el codo, no con la mano.'],
  pajaros_tumbado: ['La parte de atrás del hombro abre los brazos.', 'Detrás del hombro.', 'Si doblas mucho los codos se convierte en un remo.'],
  pajaros_maquina: ['La parte de atrás del hombro abre los brazos con el pecho apoyado.', 'Detrás del hombro.', 'Agarra a la altura del hombro: más abajo entra más la espalda.'],
  pajaros_polea: ['La parte de atrás del hombro abre los brazos contra los cables cruzados.', 'Detrás del hombro.'],
  aperturas_posteriores_banda: ['La parte de atrás del hombro y la espalda alta abren la banda.', 'Detrás del hombro y entre las paletillas.', 'Cuanto más juntas las manos al empezar, más cuesta.'],
  face_pull: ['La parte de atrás del hombro abre los codos y gira el brazo hacia fuera; la espalda alta ayuda.', 'Detrás del hombro y en la espalda alta.', 'Con la polea muy baja cambia el recorrido: ponla a la altura de la cara.'],

  // ───── Brazo ─────
  curl_mancuernas: ['El bíceps dobla el codo y gira la palma hacia arriba.', 'En la parte de delante del brazo.', 'Girar la palma al subir le da más trabajo al bíceps.'],
  curl_barra: ['El bíceps dobla los codos con las palmas hacia arriba.', 'En la parte de delante del brazo.', 'Si molestan las muñecas, usa la barra Z.'],
  curl_barra_z: ['El bíceps dobla los codos con las muñecas a medio girar.', 'En la parte de delante del brazo.', 'La barra Z suele ser más cómoda para las muñecas que la recta.'],
  curl_predicador: ['El bíceps dobla el codo con el brazo apoyado delante, sin ayuda del cuerpo.', 'En el bíceps, cerca del codo.', 'En un ensayo creció más cerca del codo que el curl inclinado.'],
  curl_maquina: ['El bíceps dobla el codo con el brazo apoyado y el camino guiado.', 'En el bíceps, cerca del codo.'],
  curl_inclinado: ['El bíceps dobla el codo con el brazo por detrás del cuerpo, así que empieza estirado.', 'En el bíceps.', 'Cuanto más tumbado el banco, más estirado empieza.'],
  curl_polea: ['El bíceps dobla el codo contra el cable.', 'En el bíceps durante todo el recorrido.'],
  curl_martillo: ['Doblan el codo el bíceps y el antebrazo, con las palmas enfrentadas.', 'En el brazo y la parte de arriba del antebrazo.', 'Con la palma neutra trabaja más el antebrazo que en un curl normal.'],
  curl_banda: ['El bíceps dobla el codo; la banda cuesta más cuanto más la estiras.', 'En el bíceps, sobre todo arriba.', 'Pisa más corta la banda para que cueste más.'],
  curl_concentrado: ['El bíceps dobla el codo con el brazo apoyado en el muslo.', 'En el bíceps.'],
  curl_muneca: ['El antebrazo dobla la muñeca hacia arriba.', 'En la cara interior del antebrazo.', 'Con las palmas hacia abajo trabaja la otra cara.'],
  curl_muneca_mancuernas: ['El antebrazo dobla la muñeca hacia arriba.', 'En la cara interior del antebrazo.', 'Con las palmas hacia abajo trabaja la otra cara.'],
  extension_triceps_cuerda: ['El tríceps estira el codo con el brazo pegado al cuerpo.', 'En la parte de atrás del brazo.', 'Separar la cuerda abajo es cuestión de comodidad.'],
  extension_triceps_polea: ['El tríceps estira el codo con el brazo pegado al cuerpo.', 'En la parte de atrás del brazo.', 'Da igual barra o cuerda: usa la que no moleste a las muñecas.'],
  extension_triceps_sobre_cabeza: ['El tríceps estira el codo con el brazo en alto, donde su parte larga está más estirada.', 'En la parte de atrás del brazo, cerca de la axila.', 'En un ensayo de 12 semanas creció más que con el brazo abajo; en otro, igual.'],
  press_frances: ['El tríceps estira el codo con el brazo por delante de la cara.', 'En la parte de atrás del brazo.', 'Llevar la barra un poco por detrás de la cabeza lo estira más.'],
  patada_triceps: ['El tríceps estira el codo con el brazo pegado al costado.', 'En la parte de atrás del brazo, al estirar del todo.'],

  // ───── Pierna ─────
  sentadilla_barra: ['Cuádriceps y glúteos estiran rodillas y cadera; la espalda y el abdomen aguantan la barra.', 'En los muslos y los glúteos.', 'Cuanto más inclinas el tronco, más trabaja la cadera.'],
  sentadilla_frontal: ['Cuádriceps y glúteos, con el tronco más recto por llevar la barra delante.', 'En la parte de delante del muslo.'],
  sentadilla_mancuernas: ['Cuádriceps y glúteos estiran rodillas y cadera.', 'En los muslos y los glúteos.', 'Una sola mancuerna delante del pecho ayuda a ir más recto.'],
  sentadilla_multipower: ['Cuádriceps y glúteos, con la barra guiada.', 'En los muslos y los glúteos.', 'Pies algo adelantados, más glúteo; debajo del cuerpo, más cuádriceps.'],
  sentadilla_hack: ['El cuádriceps estira las rodillas con la espalda apoyada; el glúteo ayuda.', 'En la parte de delante del muslo.', 'Pies más abajo, más cuádriceps; más arriba, más glúteo.'],
  sentadilla_bulgara: ['Cuádriceps y glúteo de la pierna de delante suben el cuerpo.', 'En el muslo y el glúteo de delante.', 'Paso más largo y tronco algo inclinado, más glúteo.'],
  sentadilla_peso_corporal: ['Cuádriceps y glúteos estiran rodillas y cadera.', 'En los muslos y los glúteos.', 'Los brazos al frente ayudan a no irte hacia atrás.'],
  prensa: ['Cuádriceps y glúteos empujan la plataforma.', 'En los muslos.', 'Pies más altos, más glúteo; más bajos, más cuádriceps.'],
  prensa_sentada: ['Cuádriceps y glúteos empujan la plataforma.', 'En los muslos.', 'Acerca el asiento para doblar más las rodillas.'],
  extension_cuadriceps: ['El cuádriceps estira la rodilla; no trabaja nada más.', 'En la parte de delante del muslo.', 'Con el respaldo más reclinado trabaja más la parte central del muslo.'],
  zancadas_mancuernas: ['Cuádriceps y glúteo de la pierna de delante.', 'En el muslo y el glúteo de delante.', 'Paso más largo, más glúteo.'],
  zancada_atras_peso_corporal: ['Cuádriceps y glúteo de la pierna que se queda quieta.', 'En el muslo y el glúteo de delante.', 'Inclina un poco el tronco para que trabaje más el glúteo.'],
  subidas_banco: ['Cuádriceps y glúteo de la pierna de arriba suben el cuerpo.', 'En el muslo y el glúteo de la pierna apoyada.', 'Cuanto más alto el banco, más glúteo.'],
  subida_escalon: ['Cuádriceps y glúteo de la pierna de arriba suben el cuerpo.', 'En el muslo de la pierna apoyada.', 'Cuanto más alto el escalón, más difícil.'],
  curl_femoral_sentado: ['Los isquios doblan la rodilla; sentado empiezan más estirados.', 'Detrás del muslo.', 'En un ensayo de 12 semanas creció más que tumbado.'],
  curl_femoral_tumbado: ['Los isquios doblan la rodilla.', 'Detrás del muslo.', 'Si tienes la máquina sentada, suele dar algo más; los dos valen.'],
  curl_nordico: ['Los isquios frenan la caída del cuerpo.', 'Detrás del muslo, cerca de la rodilla.', 'Ayúdate con las manos o una banda mientras coges fuerza.'],
  peso_muerto_rumano: ['Glúteos e isquios estiran la cadera; la espalda aguanta recta.', 'Detrás del muslo, al bajar.', 'Con las rodillas muy dobladas pierdes tensión detrás.'],
  peso_muerto_rumano_mancuernas: ['Glúteos e isquios estiran la cadera; la espalda aguanta recta.', 'Detrás del muslo, al bajar.', 'Lleva las mancuernas pegadas a las piernas.'],
  peso_muerto_convencional: ['Glúteos, isquios y cuádriceps levantan la barra del suelo; la espalda aguanta.', 'En glúteos, piernas y espalda baja.', 'Cuanto más lejos va la barra de las piernas, más sufre la zona lumbar.'],
  peso_muerto_sumo: ['Glúteos, cuádriceps y aductores levantan la barra con las piernas abiertas.', 'En glúteos, muslos y cara interior de la pierna.', 'El tronco va más recto que en el convencional.'],
  buenos_dias: ['Isquios y glúteos estiran la cadera con la barra en la espalda.', 'Detrás del muslo y en el glúteo.', 'La barra está lejos de la cadera: con poco peso ya cuesta.'],
  hip_thrust_barra: ['El glúteo estira la cadera con la espalda apoyada.', 'En el glúteo, sobre todo arriba.', 'Si lo notas detrás del muslo, acerca los pies.'],
  hip_thrust_maquina: ['El glúteo estira la cadera con la espalda apoyada.', 'En el glúteo, sobre todo arriba.', 'Si lo notas detrás del muslo, acerca los pies.'],
  hip_thrust_multipower: ['El glúteo estira la cadera con la barra guiada.', 'En el glúteo, sobre todo arriba.', 'Si lo notas detrás del muslo, acerca los pies.'],
  puente_gluteo: ['El glúteo sube la cadera desde el suelo.', 'En el glúteo.', 'Pies más lejos, más isquios. A una pierna, más difícil.'],
  patada_gluteo_polea: ['El glúteo lleva la pierna hacia atrás.', 'En el glúteo.', 'No subas tanto que se arquee la espalda.'],
  abductores_maquina: ['El lado del glúteo separa los muslos.', 'En el lado de la cadera.', 'Inclinar el tronco cambia qué parte del glúteo trabaja más.'],
  aductores_maquina: ['La cara interior del muslo junta las piernas.', 'En la cara interior del muslo.'],
  gemelos_maquina_pie: ['El gemelo sube el talón con la rodilla estirada.', 'En la parte alta de la pantorrilla.', 'De pie el gemelo crece más que sentado.'],
  gemelos_sentado_maquina: ['El sóleo sube el talón; con la rodilla doblada el gemelo ayuda menos.', 'En la parte baja de la pantorrilla.', 'Complementa la elevación de pie, no la sustituye.'],
  gemelos_prensa: ['El gemelo empuja la plataforma con las rodillas casi estiradas.', 'En la pantorrilla.'],
  gemelos_peso_corporal: ['El gemelo sube el talón con tu peso.', 'En la pantorrilla.', 'A una pierna cuesta el doble.'],

  // ───── Abdomen ─────
  crunch_polea: ['El abdomen dobla el tronco acercando las costillas a la pelvis.', 'En el abdomen.', 'Si solo doblas la cadera, el abdomen trabaja poco.'],
  elevacion_cadera_rodillas: ['El abdomen enrolla la pelvis hacia las costillas.', 'En la parte baja del abdomen.', 'Cuanto más estiradas las piernas, más difícil.'],
  elevacion_rodillas_colgado: ['El abdomen sube la pelvis; la cadera sube los muslos.', 'En la parte baja del abdomen.', 'Con las piernas estiradas cuesta más.'],
  elevacion_piernas_colgado: ['El abdomen sube la pelvis; la cadera sube las piernas.', 'En la parte baja del abdomen y delante de la cadera.', 'Si solo suben las piernas, dobla las rodillas.'],
  rueda_abdominal: ['El abdomen evita que la espalda se arquee mientras te estiras.', 'En todo el abdomen.', 'Cuanto más lejos llegas, más difícil.'],
  plancha_frontal: ['El abdomen evita que la espalda se arquee.', 'En el abdomen.', 'Codos más adelantados, más difícil.'],
  plancha_lateral: ['El lado de la cintura evita que la cadera caiga.', 'En el lado de la cintura.', 'Con las rodillas apoyadas es más fácil.'],

  // ───── Agarre, dominada y hombro (1.17) ─────
  suspension_barra: ['Las manos y el antebrazo sostienen el cuerpo; la espalda se mantiene firme.', 'En las manos y el antebrazo.', 'Con una mano más separada cuesta más.'],
  dominadas_escapulares: ['La espalda baja los hombros con los codos estirados.', 'Entre las paletillas y a los lados de la espalda.', 'Sirve para aprender a empezar una dominada: no es una serie dura de espalda.'],
  dominadas_negativas: ['La espalda y el bíceps frenan el cuerpo al bajar.', 'A los lados de la espalda y en el brazo.', 'Cuanto más despacio bajas, más cuesta.'],
  flexiones_pica: ['El hombro y el tríceps empujan el cuerpo hacia arriba con la cadera alta.', 'En la parte de delante del hombro.', 'Con los pies en alto cuesta más.'],
  paseo_granjero: ['El antebrazo sostiene el peso; el trapecio, el abdomen y las piernas te mantienen recto al andar.', 'En las manos y el antebrazo.', 'Más peso y menos metros, más fuerza de agarre.'],

  // ───── Potencia (1.17) ─────
  salto_vertical: ['Las piernas empujan el suelo lo más rápido que pueden.', 'Un impulso corto, sin quemazón.', 'Si el salto baja, descansa más o para.'],
  salto_horizontal: ['Cadera y piernas empujan hacia delante.', 'Un impulso corto, sin quemazón.', 'Medir siempre igual importa más que el número.'],
  salto_cajon: ['Las piernas empujan rápido y el cajón suaviza la caída.', 'Un impulso corto, sin quemazón.', 'Un cajón más alto no es saltar más: suele ser doblar más las rodillas.'],
  balon_suelo: ['La espalda, el abdomen y los brazos lanzan el balón.', 'En todo el cuerpo, muy corto.', 'Un balón más ligero sale más rápido.'],
  balon_lateral: ['La cadera gira y el tronco pasa la fuerza a los brazos.', 'En la cadera y los lados de la cintura.', 'Más lejos de la pared, más impulso hace falta.'],
  aceleraciones: ['Las piernas aceleran el cuerpo en pocos metros.', 'En los muslos y los gemelos.', 'En cuesta suave el impacto es menor.'],
  trineo_empuje: ['Cuádriceps, glúteos y gemelos empujan el trineo paso a paso.', 'En los muslos y la respiración.', 'Con mucho peso es fuerza; con poco y rápido, potencia.'],
  trineo_arrastre: ['Las piernas tiran del trineo mientras andas.', 'En los muslos.', 'Hacia atrás trabaja más la parte de delante del muslo.'],

  // ───── Movilidad (1.17) ─────
  mov_gemelo: ['Estira el gemelo de la pierna de atrás.', 'En la pantorrilla.', 'Con la rodilla algo doblada se nota más abajo.'],
  mov_tobillo: ['La rodilla pasa por delante del pie y el tobillo se dobla.', 'Delante del tobillo o en la pantorrilla.', 'Un banco más bajo es más fácil.'],
  mov_cadera_90: ['La cadera gira hacia dentro y hacia fuera.', 'En la cadera y el glúteo.', 'Sin manos, más difícil.'],
  mov_flexor: ['Estira la parte de delante de la cadera que está atrás.', 'Delante de la cadera.', 'Aprieta el glúteo antes de moverte: se nota más.'],
  mov_sentadilla: ['Cadera, rodillas y tobillos se doblan a la vez.', 'En la ingle y los tobillos.', 'Con los talones sobre un disco es más fácil.'],
  mov_zancada_giro: ['Estira la cadera de atrás y gira la espalda alta.', 'En la cadera y entre las paletillas.', 'Con la rodilla de atrás apoyada es más fácil.'],
  mov_gato: ['La espalda se dobla y se estira despacio.', 'A lo largo de la espalda.'],
  mov_nino: ['Estira la espalda y la parte de atrás del hombro.', 'En la espalda y las axilas.', 'Lleva las manos a un lado para notar más el otro.'],
  mov_hombro: ['Estira la parte de atrás del hombro.', 'Detrás del hombro.'],
  mov_muneca: ['Estira el antebrazo con la muñeca doblada hacia atrás.', 'En la cara interior del antebrazo.', 'Con los dedos hacia las rodillas estira más.'],
}

/** Para ejercicios sin texto propio: lo que hace ese tipo de movimiento. */
const BY_PATTERN: Partial<Record<Pattern, Row>> = {
  push_h: ['El pecho empuja y el tríceps estira los codos, con ayuda del hombro anterior.', 'En el pecho.'],
  push_v: ['El hombro sube los brazos y el tríceps estira los codos.', 'En el hombro.'],
  chest_iso: ['El pecho junta los brazos; el codo no se mueve.', 'En el pecho.'],
  pull_v: ['El dorsal baja los brazos y el bíceps ayuda.', 'A los lados de la espalda.'],
  pull_h: ['La espalda lleva los codos atrás y el bíceps ayuda.', 'En el centro de la espalda.'],
  lats_iso: ['El dorsal baja los brazos casi estirados.', 'A los lados de la espalda.'],
  shoulder_lat: ['El lado del hombro separa el brazo del cuerpo.', 'En el lado del hombro.'],
  shoulder_rear: ['La parte de atrás del hombro abre los brazos.', 'Detrás del hombro.'],
  traps: ['El trapecio sube los hombros.', 'Entre el cuello y el hombro.'],
  biceps: ['El bíceps dobla el codo.', 'En la parte de delante del brazo.'],
  triceps: ['El tríceps estira el codo.', 'En la parte de atrás del brazo.'],
  forearms: ['El antebrazo mueve la muñeca.', 'En el antebrazo.'],
  squat: ['Cuádriceps y glúteos estiran rodillas y cadera.', 'En los muslos y los glúteos.'],
  lunge: ['Cuádriceps y glúteo, una pierna cada vez.', 'En el muslo y el glúteo de la pierna que carga.'],
  hinge: ['Glúteos e isquios estiran la cadera.', 'Detrás del muslo y en el glúteo.'],
  glute: ['El glúteo estira la cadera.', 'En el glúteo.'],
  back_ext: ['Glúteos y zona lumbar levantan el tronco.', 'En la zona lumbar y el glúteo.'],
  knee_flex: ['Los isquios doblan la rodilla.', 'Detrás del muslo.'],
  knee_ext: ['El cuádriceps estira la rodilla.', 'En la parte de delante del muslo.'],
  hip_abd: ['El lado del glúteo separa la pierna.', 'En el lado de la cadera.'],
  hip_add: ['La cara interior del muslo junta las piernas.', 'En la cara interior del muslo.'],
  calves: ['El gemelo sube el talón.', 'En la pantorrilla.'],
  core_flex: ['El abdomen dobla el tronco.', 'En el abdomen.'],
  core_stab: ['El abdomen evita que el cuerpo se mueva.', 'En el abdomen.'],
  power: ['Todo el cuerpo se mueve lo más rápido que puede.', 'Un impulso corto, sin quemazón.'],
  mobility: ['Lleva la articulación a un recorrido amplio, sin prisa.', 'Tensión suave, nunca dolor.'],
  cardio: ['Corazón y pulmones, con trabajo suave de las piernas.', 'En la respiración: deberías poder hablar a frases cortas.', 'Se anota en minutos y no cuenta como series de ningún músculo.'],
}

export interface Works {
  move: string
  feel: string
  change?: string
  /** true si el texto es de este ejercicio y no del tipo de movimiento. */
  own: boolean
}

export function worksOf(ex: Pick<Exercise, 'id' | 'pattern' | 'custom'>): Works | null {
  const row = ROWS[ex.id] ?? (ex.custom ? undefined : BY_PATTERN[ex.pattern])
  return row ? { move: row[0], feel: row[1], change: row[2], own: ex.id in ROWS } : null
}

export const WORKS_IDS = Object.keys(ROWS)
