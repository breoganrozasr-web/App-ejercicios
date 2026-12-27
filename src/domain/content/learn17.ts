import type { Article, SourceEntry } from './learn'

/** Pesas y cardio (1.17). Lo que se leyó de cada fuente y las dudas, en docs/EVIDENCIA-HIBRIDO.md. */
export const ARTICLES_17: Article[] = [
  {
    id: 'pesas-y-cardio', title: '¿El cardio quita músculo?', sources: ['H1', 'H2', 'H4', 'H5'],
    body: 'Hacer cardio además de pesas no frena casi nada. En 43 estudios, la fuerza máxima y el tamaño salieron igual con cardio que sin él. Donde sí se nota algo es en la fuerza explosiva y, a veces, en la fuerza de pierna de quien ya entrena bastante. Por eso la app no te quita series para meter cardio: protege la pierna y reparte los días.',
    certainty: 'Media. Son estudios de semanas, con poca gente muy entrenada y casi nadie entrenando seis días.',
  },
  {
    id: 'orden-semana', title: 'Qué va primero y qué día', sources: ['H1', 'H3', 'FORJA'],
    body: 'Si juntas las dos cosas el mismo día, empieza por lo que más te importa. El orden apenas cambia la fuerza o el músculo, pero para saltar o mover rápido va mejor hacer antes las pesas. Un cardio duro es mejor lejos del día de pierna pesada, y dos duros seguidos cansan más de lo que dan. La semana da la vuelta: el domingo va antes del lunes.',
    certainty: 'Media en que el orden importa poco. El reparto de los días es una regla práctica: no hay estudios que comparen semanas enteras.',
  },
  {
    id: 'cardio-suave', title: 'Cuánto de suave y cuánto de fuerte', sources: ['H9', 'H10', 'H14', 'H16'],
    body: 'La mayor parte, a un ritmo en el que puedas hablar con frases enteras. Los intervalos son un añadido: suben la forma algo más o igual, y cansan más. Para medir el esfuerzo vale con fijarte en si puedes hablar. El pulso ayuda si lo conoces, pero no hace falta. Empieza por intervalos cortos con mucha recuperación.',
    certainty: 'Media. «Casi todo suave» viene de gente que solo hace resistencia, y ni los expertos se ponen de acuerdo en qué es exactamente la «zona 2».',
  },
  {
    id: 'correr-mas', title: 'Correr más sin pasarte', sources: ['H11', 'H7', 'FORJA'],
    body: 'En un estudio con más de 5000 corredores, salir un día bastante más de lo habitual —más de un 10 % sobre la carrera más larga del último mes— se asoció con más lesiones. Por eso la app te avisa si pasa, y no te lo impide. Sube una cosa cada vez: o el tiempo o el ritmo. Dos días de pesas con carga alta de pierna también ayudan a correr mejor.',
    certainty: 'Media-baja. Es un estudio que observa: no prueba que esa sea la causa.',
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
export const SOURCES_17: SourceEntry[] = [
  s('H1', 'Schumann et al., 2022. Entrenar fuerza y resistencia a la vez: fuerza, músculo y potencia.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC8891239/'], `43 estudios, 1090 personas. ${FULL}`, 'Con cardio añadido, la fuerza máxima y el tamaño no cambian; la fuerza explosiva baja un poco, sobre todo si se hacen en la misma sesión.', 'No quitar series de fuerza para meter cardio.'),
  s('H2', 'Huiberts et al., 2024. Entrenamiento concurrente en hombres y mujeres.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC10933151'], `59 estudios, 1346 personas. ${FULL}`, 'Los hombres ganaron algo menos de fuerza de pierna; las mujeres, no.', 'Proteger los días de pierna pesada.'),
  s('H3', 'Feng, Ying y Jun, 2026. El orden de fuerza y resistencia en la misma sesión.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC12885173/'], `42 trabajos. ${FULL}`, 'El orden no cambia de forma constante la fuerza ni el músculo. Para la potencia va mejor la fuerza primero, con pocos estudios.', 'Primero, lo que más importa ese día.'),
  s('H4', 'Petré et al., 2021. Fuerza máxima según el nivel de entrenamiento.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC8053170'], `27 estudios. ${ABS}`, 'El recorte de fuerza de pierna aparece en gente entrenada, no en principiantes.'),
  s('H5', 'Wilson et al., 2012. Interferencia del cardio con la fuerza.', ['https://pubmed.ncbi.nlm.nih.gov/22002517/'], `21 estudios. ${ABS}`, 'Encontró más recorte con carrera que con bici. Otros más nuevos no lo confirman.', 'Bici, remo o elíptica cerca de la pierna pesada, si a la persona le da igual.'),
  s('H7', 'Llanos-Lagos et al., 2024. Fuerza y rendimiento en corredores.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC11258194/'], '38 estudios, 894 corredores. Leídos los resultados el 27/12/2026; la discusión salía cortada.', 'La fuerza con cargas altas mejora el rendimiento sin cambiar el VO₂máx.', 'Quien prioriza correr conserva sus días de pesas.'),
  s('H9', 'Panorama de revisiones sobre intensidad y VO₂máx, 2024.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC11022784'], `11 revisiones, 179 estudios. ${FULL}`, 'Todas las intensidades mejoran la forma. La ventaja de los intervalos es pequeña o dudosa.', 'Los intervalos son un añadido, no la base.'),
  s('H10', 'Intervalos y forma cardiorrespiratoria, 2024.', ['https://pubmed.ncbi.nlm.nih.gov/38760916/'], `24 revisiones. ${ABS}`),
  s('H11', 'Schuster Brandt Frandsen et al., 2025. Cuánto se alarga una carrera y lesiones.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110'], `5205 corredores durante 18 meses. ${FULL}`, 'Una carrera más de un 10 % más larga que la más larga del último mes se asoció a más lesiones por sobreuso. Es observacional.', 'Avisar, sin bloquear.'),
  s('H12', 'OMS, 2020. Actividad física: recomendaciones.', ['https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7719906/'], 'Guía internacional. Leídas las recomendaciones el 27/12/2026.', 'De 150 a 300 minutos suaves o moderados por semana, o de 75 a 150 fuertes, y fuerza dos días o más.'),
  s('H13', 'ACSM, 2026. Entrenamiento de fuerza.', ['https://acsm.org/resistance-training-guidelines-update-2026/'], 'La misma publicación que «ACSM 2026».', undefined, undefined, 'E1'),
  s('H14', 'Sitko et al., 2025. Qué es la «zona 2».', ['https://pubmed.ncbi.nlm.nih.gov/40010355/'], `Opinión de 14 expertos. ${ABS}`, 'No hay una definición única.', 'No usar «zonas» como verdad: suave, moderado y exigente.'),
  s('H15', 'Meixner et al., 2025. Variabilidad de la «zona 2».', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC11986187/'], `50 ciclistas. ${ABS}`, 'Un porcentaje fijo del pulso máximo da resultados muy distintos entre personas.'),
  s('H16', 'Prueba del habla y esfuerzo percibido, 2022.', ['https://link.springer.com/article/10.1007/s40279-022-01690-3'], `Revisión. ${ABS}`, 'Poder hablar o no, y el esfuerzo que notas, marcan bien los cambios de intensidad.', 'Guiar el cardio por el habla y una escala de 1 a 10.'),
  s('H17', 'Precisión de nueve fórmulas de pulso máximo, 2020.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC7523886'], '99 pruebas de esfuerzo. Leídos el resumen y la tabla el 27/12/2026.', 'Las fórmulas por edad pueden fallar unos 21 latidos arriba o abajo.', 'Si se enseña una estimación, con su margen.'),
  s('H18', 'Tanaka et al., 2001. Pulso máximo según la edad.', ['https://pubmed.ncbi.nlm.nih.gov/11153730/'], `Metaanálisis. ${ABS}`, 'Propone 208 − 0,7 × edad.'),
  s('H19', 'Halonen et al., 2024. Diez semanas sin entrenar.', ['https://pubmed.ncbi.nlm.nih.gov/39364857/'], `42 personas. ${ABS}`, 'Fuerza y tamaño volvieron en unas cinco semanas.'),
  s('H21', 'Saw et al., 2016. Seguimiento del deportista.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC4789708'], `56 estudios. ${ABS}`, 'Lo que la persona dice de cómo está refleja mejor la carga que muchas medidas.', 'Preguntar, sin calcular un porcentaje de recuperación.'),
  s('H22', 'Pliometría en personas sin entrenar, 2024.', ['https://link.springer.com/10.1038/s41598-024-61905-7'], `Metaanálisis. ${ABS}`, 'Saltar mejora la forma física.'),
  s('H23', 'Afonso et al., 2021. Fuerza o estiramientos para ganar recorrido.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC8067745/'], `Metaanálisis. ${ABS}`, 'La fuerza con recorrido amplio lo mejora de forma parecida.'),
  s('H24', 'Behm et al., 2023. Estiramiento dinámico y lesiones.', ['https://pmc.ncbi.nlm.nih.gov/articles/PMC10289929/'], `Revisión. ${ABS}`, 'No está demostrado que por sí solo evite lesiones.', 'No presentar la movilidad como prevención.'),
]
