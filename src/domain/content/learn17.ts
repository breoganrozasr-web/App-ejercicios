import type { Article, SourceEntry } from './learn'

/** Pesas y cardio (1.17). Lo que se leyó de cada fuente y las dudas, en docs/EVIDENCIA-HIBRIDO.md. */
export const ARTICLES_17: Article[] = [
  {
    id: 'pesas-y-cardio', title: '¿El cardio quita músculo?', sources: ['H1', 'H2', 'H4', 'H5'],
    body: 'Hacer cardio además de pesas no frena casi nada. En 43 estudios, la fuerza máxima y el tamaño salieron igual con cardio que sin él. Donde sí se nota algo es en la fuerza explosiva y, a veces, en la de pierna de quien ya entrena bastante: se sigue ganando, pero algo menos. Por eso la app no te quita series para meter cardio: protege la pierna y reparte los días.',
    certainty: 'Media. Son estudios de semanas, con poca gente muy entrenada y casi nadie entrenando seis días.',
  },
  {
    id: 'orden-semana', title: 'Qué va primero y qué día', sources: ['H1', 'H3', 'H4', 'H26', 'FORJA'],
    body: 'Si juntas las dos cosas el mismo día, empieza por lo que más te importa. El orden no cambia el músculo ni la forma. En la fuerza de pierna, un análisis vio algo más de mejora empezando por las pesas, y para saltar también va mejor. Un cardio duro es mejor lejos del día de pierna pesada, y dos duros seguidos cansan más de lo que dan. La semana da la vuelta: el domingo va antes del lunes.',
    certainty: 'Media-baja en el orden: los análisis no coinciden del todo. El reparto de los días es una regla práctica: no hay estudios que comparen semanas enteras.',
  },
  {
    id: 'cardio-suave', title: 'Cuánto de suave y cuánto de fuerte', sources: ['H9', 'H10', 'H14', 'H16'],
    body: 'La mayor parte, a un ritmo en el que puedas hablar con frases enteras. Los intervalos son un añadido: suben la forma algo más o igual, y cansan más. Para medir el esfuerzo vale con fijarte en si puedes hablar. El pulso ayuda si lo conoces, pero no hace falta. Empieza por intervalos cortos con mucha recuperación.',
    certainty: 'Media. «Casi todo suave» viene de gente que solo hace resistencia, y ni los expertos se ponen de acuerdo en qué es exactamente la «zona 2».',
  },
  {
    id: 'correr-mas', title: 'Correr más sin pasarte', sources: ['H11', 'H25', 'H28', 'H7', 'FORJA'],
    body: 'En un estudio con más de 5000 corredores, salir un día bastante más de lo habitual —más de un 10 % sobre la carrera más larga del último mes— se asoció con más lesiones. En un ensayo con principiantes, subir alrededor de un 10 % por semana no redujo las lesiones. La app avisa del salto, no lo impide, y sube una cosa cada vez. Dos días de pesas con carga alta de pierna también ayudan a correr mejor.',
    certainty: 'Media-baja. El estudio grande solo observa: no prueba la causa. Ninguna cifra de subida está demostrada.',
  },
  {
    id: 'saltos-movilidad', title: 'Saltos y movilidad', sources: ['E1', 'H22', 'H23', 'H24', 'FORJA'],
    body: 'Los saltos son pocos, rápidos y descansados: cuando el salto baja, se acabó. La app solo los propone con experiencia en pesas y si no estás volviendo de una pausa. La movilidad sirve para moverte con más recorrido, aunque entrenar fuerza con recorrido amplio consigue algo parecido. No está demostrado que estirar evite lesiones.',
    certainty: 'Media en lo de ganar recorrido; baja en lo demás.',
  },
]
export const GROUP_17 = { title: 'Pesas y cardio', ids: ARTICLES_17.map((a) => a.id) }

const s = (code: string, title: string, urls: string[], scope: string, synthesis?: string, decision?: string, sameAs?: string): SourceEntry => ({ code, kind: 's2026', title, urls, scope, synthesis, decision, ...(sameAs ? { sameAs } : {}) })
const FULL = 'Texto completo, leído el 27/12/2026.'
const ABS = 'Solo el resumen, leído el 27/12/2026.'
const FULL19 = 'Texto completo, leído el 29/12/2026.'
const ABS19 = 'Solo el resumen, leído el 29/12/2026.'
export const SOURCES_17: SourceEntry[] = [
  s('H1', 'Schumann et al., 2022. Entrenar fuerza y resistencia a la vez: fuerza, músculo y potencia.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC8891239/'], `43 estudios, 1090 personas. ${FULL}`, 'Con cardio añadido, la fuerza máxima y el tamaño no cambian; la fuerza explosiva mejora algo menos, sobre todo si se hacen en la misma sesión.', 'No quitar series de fuerza para meter cardio.'),
  s('H2', 'Huiberts et al., 2024. Entrenamiento concurrente en hombres y mujeres.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC10933151'], `59 estudios, 1346 personas. ${FULL}`, 'Los hombres ganaron algo menos de fuerza de pierna; las mujeres, no.', 'Proteger los días de pierna pesada.'),
  s('H3', 'Feng, Ying y Jun, 2026. El orden de fuerza y resistencia en la misma sesión.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC12885173/'], `42 trabajos. ${FULL}`, 'El orden no cambia de forma constante la fuerza ni el músculo. Para la potencia va mejor la fuerza primero, con pocos estudios.', 'Primero, lo que más importa ese día.'),
  s('H4', 'Petré et al., 2021. Fuerza máxima según el nivel de entrenamiento.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC8053170'], `27 estudios, 750 personas. Leído el 29/12/2026, salvo el final de las limitaciones, que salía cortado.`, 'Quien ya entrena gana menos fuerza de pierna si lo hace todo en la misma sesión; con más de dos horas por medio no se ve. Es ganar menos, no perder fuerza. Pesan mucho dos grupos de un solo estudio.', 'Con experiencia y pierna pesada, el cardio exigente va en otro día.'),
  s('H5', 'Wilson et al., 2012. Interferencia del cardio con la fuerza.', ['https://pubmed.ncbi.nlm.nih.gov/22002517/'], `21 estudios. ${ABS}`, 'Encontró menos ganancia de fuerza y músculo con carrera que con bici. Otros más nuevos no lo confirman.', 'Bici, remo o elíptica cerca de la pierna pesada, si a la persona le da igual.'),
  s('H7', 'Llanos-Lagos et al., 2024. Fuerza y rendimiento en corredores.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC11258194/'], '38 estudios, 894 corredores. Leídos los resultados el 27/12/2026; la discusión salía cortada.', 'La fuerza con cargas altas mejora el rendimiento sin cambiar el VO₂máx.', 'Quien prioriza correr conserva sus días de pesas.'),
  s('H9', 'Panorama de revisiones sobre intensidad y VO₂máx, 2024.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC11022784'], `11 revisiones, 179 estudios. ${FULL}`, 'Todas las intensidades mejoran la forma. La ventaja de los intervalos es pequeña o dudosa.', 'Los intervalos son un añadido, no la base.'),
  s('H10', 'Intervalos y forma cardiorrespiratoria, 2024.', ['https://pubmed.ncbi.nlm.nih.gov/38760916/'], `24 revisiones. ${ABS}`),
  s('H11', 'Schuster Brandt Frandsen et al., 2025. Cuánto se alarga una carrera y lesiones.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110'], `5205 corredores durante 18 meses. ${FULL}`, 'Una carrera más de un 10 % más larga que la más larga del último mes se asoció a más lesiones por sobreuso. Es observacional.', 'Avisar, sin bloquear.'),
  s('H12', 'OMS, 2020. Actividad física: recomendaciones.', ['https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7719906/'], 'Guía internacional. Leídas las recomendaciones el 27/12/2026.', 'De 150 a 300 minutos suaves o moderados por semana, o de 75 a 150 fuertes, y fuerza dos días o más.'),
  s('H13', 'ACSM, 2026. Entrenamiento de fuerza.', ['https://acsm.org/resistance-training-guidelines-update-2026/'], 'La misma publicación que «ACSM 2026».', undefined, undefined, 'E1'),
  s('H14', 'Sitko et al., 2025. Qué es la «zona 2».', ['https://pubmed.ncbi.nlm.nih.gov/40010355/'], `Opinión de 14 expertos. ${ABS}`, 'No hay una definición única.', 'No usar «zonas» como verdad: suave, moderado y exigente.'),
  s('H15', 'Meixner et al., 2025. Variabilidad de la «zona 2».', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC11986187/'], `50 ciclistas con experiencia. ${FULL19}`, 'Un mismo porcentaje del pulso máximo da pulsos parecidos, pero corresponde a esfuerzos muy distintos según la persona.', 'El pulso orienta; no mide el esfuerzo de cada uno.'),
  s('H16', 'Prueba del habla y esfuerzo percibido, 2022.', ['https://link.springer.com/article/10.1007/s40279-022-01690-3'], `Revisión. ${ABS}`, 'Poder hablar o no, y el esfuerzo que notas, marcan bien los cambios de intensidad.', 'Guiar el cardio por el habla y una escala de 1 a 10.'),
  s('H17', 'Precisión de nueve fórmulas de pulso máximo, 2020.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC7523886'], `99 pruebas de esfuerzo. ${FULL19}`, 'De media aciertan casi del todo, pero en una persona concreta el error va de unos 21 latidos menos a unos 22 más.', 'No calcular el pulso máximo por la edad: acertar de media no sirve para una persona.'),
  s('H18', 'Tanaka et al., 2001. Pulso máximo según la edad.', ['https://pubmed.ncbi.nlm.nih.gov/11153730/'], `Metaanálisis. ${ABS}`, 'Propone 208 − 0,7 × edad.'),
  s('H19', 'Halonen et al., 2024. Diez semanas sin entrenar.', ['https://pubmed.ncbi.nlm.nih.gov/39364857/'], `42 personas. ${ABS}`, 'Fuerza y tamaño volvieron en unas cinco semanas.'),
  s('H21', 'Saw et al., 2016. Seguimiento del deportista.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC4789708'], `56 estudios. Leído el 29/12/2026, sin las tablas anexas.`, 'Lo que la persona dice de cómo está refleja mejor la carga que muchas medidas.', 'Preguntar, sin calcular un porcentaje de recuperación.'),
  s('H22', 'Pliometría en personas sin entrenar, 2024.', ['https://link.springer.com/10.1038/s41598-024-61905-7'], `Metaanálisis. ${ABS}`, 'Saltar mejora la forma física.'),
  s('H23', 'Afonso et al., 2021. Fuerza o estiramientos para ganar recorrido.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC8067745/'], '11 ensayos, 452 personas. Leídos los resultados el 29/12/2026; la discusión salía cortada.', 'No se vio diferencia entre fuerza y estiramientos, con estudios muy distintos entre sí.'),
  s('H24', 'Behm et al., 2023. Estiramiento dinámico y lesiones.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC10289929/'], `Revisión narrativa. ${FULL19}`, 'Solo dos estudios miraron si por sí solo evita lesiones. No está demostrado.', 'No presentar la movilidad como prevención.'),
  s('H25', 'Nielsen et al., 2012. Errores de entrenamiento y lesiones al correr.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC3290924/'], `Revisión sistemática; incluye el ensayo de Buist et al., 2008. ${FULL19}`, 'No se puede decir qué error causa lesiones. En principiantes, subir alrededor de un 10 % o de un 24 % por semana dio lesiones parecidas: 20,8 % y 20,3 % de lesionados.', 'No imponer un porcentaje semanal.'),
  s('H26', 'Eddens et al., 2018. Pesas o cardio primero en la misma sesión.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC5752732/'], `10 estudios, 245 personas. ${FULL19}`, 'Con las pesas primero, la fuerza de pierna mejoró casi un 7 % más. Músculo y forma cardiorrespiratoria, igual.', 'En el mismo día, las pesas delante, salvo que mande la resistencia.'),
  s('H27', 'Entrenamiento concurrente en mujeres, 2026.', ['https://www.mdpi.com/2075-1729/16/12/2054'], `10 ensayos, 450 mujeres. ${ABS19}`, 'Sin diferencia clara en fuerza de pierna frente a hacer solo pesas, pero con solo tres ensayos no se puede descartar.', 'Las mismas reglas para todo el mundo.'),
  s('H28', 'Relph et al., 2023. Programas «del sofá a 5 km».', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC10487403/'], `110 personas. ${FULL19}`, 'Acabó una de cada cuatro. Muchos lo encontraron demasiado rápido cuando pasaba de 5 y 8 a 20 minutos seguidos.', 'Etapas que se pueden repetir y sin ese salto.'),
  s('H29', 'Held et al., 2026. Revisión de revisiones sobre entrenamiento concurrente.', ['https://doi.org/10.1007/s40279-026-02401-y'], `17 metaanálisis, 144 estudios. ${ABS19}`, 'Combinar da resultados de fuerza y músculo parecidos a hacer solo pesas, y mejora más la forma.'),
  // 1.22: reparto de los básicos, volumen de quien ya entrena e isquios sin material.
  s('D28', 'Yang et al., 2018. Entrenar fuerza en días seguidos o alternos.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC6015912'], '30 hombres activos, 12 semanas. Leídos método y resultados el 30/12/2026; el final salía cortado.', 'Tres días seguidos y tres alternos dieron la misma mejora de fuerza y masa magra. Con máquinas y mancuernas, no con básicos pesados.', 'No tratar 48 o 72 horas como una ley. Separar los básicos es una decisión de la app.'),
  s('D29', 'Días seguidos o alternos en gente que ya entrenaba, 2018.', ['https://pubmed.ncbi.nlm.nih.gov/27682004/'], '21 hombres, 7 semanas. Solo parte del resumen, leído el 30/12/2026.', 'Resultados parecidos, según el estudio de Yang, que lo cita.'),
  s('D30', 'Periodizar con el mismo volumen, 2022.', ['https://pubmed.ncbi.nlm.nih.gov/35044672/'], '35 estudios. Solo el resumen, leído el 30/12/2026.', 'Alternar días pesados y ligeros dio algo más de fuerza en quien ya entrena, con un margen que roza el cero. En músculo, ninguna diferencia.', 'Un día pesado y otro moderado por básico.'),
  s('D31', 'Amdi et al., 2026. Cómo entrena quien compite en powerlifting.', ['https://pubmed.ncbi.nlm.nih.gov/41166696/'], 'Encuesta a 548 personas. Solo el resumen, leído el 30/12/2026.', 'De media, sentadilla 1,6 días por semana, banca 2,5 y peso muerto 1,4. Dice lo que hacen, no lo que funciona mejor.', 'Más días de banca que de peso muerto.'),
  s('D32', 'Barsuhn et al., 2025. Subir las series o mantenerlas.', ['https://openrepository.aut.ac.nz/server/api/core/bitstreams/4f83ffc5-1aad-4dc8-92fb-1c28156b3211/content'], '29 hombres con más de tres años de entrenamiento, 8 semanas; lo dejó casi la mitad. Artículo leído el 30/12/2026.', 'Con unas 12, 19 o 25 series de cuádriceps por semana engordaron igual.', 'Decir «avanzado» no suma series.'),
  s('D33', 'Scarpelli et al., 2022. Partir de lo que hacía cada uno.', ['https://pubmed.ncbi.nlm.nih.gov/32108724/'], '16 personas entrenadas, 8 semanas. Solo el resumen, a trozos, leído el 30/12/2026.', 'Un 20 % más sobre lo suyo hizo crecer el muslo más que una cifra igual para todos.', 'Con nivel avanzado, partir de tus series.'),
  s('D34', 'Activación de los isquios en diez ejercicios, 2015.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC4492645'], '20 atletas de élite, todas mujeres. Leído el 30/12/2026, salvo una figura con las cifras de cada músculo.', 'Deslizar los talones activó mucho los isquios; los puentes, entre poco y bastante. Activar no es lo mismo que crecer.', 'Puente con los talones lejos y curl deslizante cuando no hay material.'),
]
