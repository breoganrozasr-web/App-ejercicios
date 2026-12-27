/**
 * «Aprender»: textos cortos (máximo cinco frases) y biblioteca de fuentes. Viajan con la app y se leen sin conexión; los
 * enlaces externos necesitan internet. Cada fuente dice qué parte se leyó de verdad: lo que solo se conoce por su resumen se
 * dice. El detalle (población, cifras y límites) está en docs/EVIDENCIA.md.
 */

import { ARTICLES_17, GROUP_17, SOURCES_17 } from './learn17'

export interface Article {
  id: string
  title: string
  body: string
  /** Texto para menores de 18 cuando el de adultos no les sirve. */
  youth?: string
  sources: string[]
  /** Cuánta seguridad hay y de qué depende, en una o dos frases. */
  certainty?: string
}

export const ARTICLES: Article[] = [
  {
    id: 'primera-carga', title: 'Con qué peso empezar', sources: ['FORJA'],
    body: 'Empieza ligero. Elige un peso con el que llegues a la parte baja del rango y te sobren dos o tres repeticiones. Si no llegas, baja. Si te sobra mucho, sube un poco en la siguiente serie. No hace falta que pruebes tu máximo.',
  },
  {
    id: 'rir', title: 'Qué es el RIR', sources: ['E5', 'D10', 'D13', 'E4'],
    body: 'Son las repeticiones que aún podrías hacer cuando paras. Si con la misma técnica te saldrían otras dos, marca 2. Si no te saldría otra, marca 0. Si dudas, déjalo en blanco. Acercarse al límite no es lo mismo que llegar: parar a una o dos suele dar un resultado parecido y cansa menos. Al principio se falla bastante y con la práctica se acierta más.',
    certainty: 'Media en que no hace falta llegar al límite. No está demostrado que parar antes sea siempre mejor, ni cuántas dejar exactamente.',
  },
  {
    id: 'descanso', title: 'Cuánto descansar', sources: ['E6', 'D18', 'E1'],
    body: 'El temporizador es una guía. Si aún te falta aire o perderías técnica en la siguiente serie, añade 30 o 60 segundos. Más de un minuto suele ir algo mejor que menos. En los básicos pesados, dos o tres minutos ayudan a repetir igual de bien. No hay un tiempo perfecto.',
    certainty: 'Media-baja. Para la fuerza, 21 ensayos no aclaran cuál es mejor ni demuestran que dé igual.',
  },
  {
    id: 'dos-o-tres-series', title: '¿Dos o tres series?', sources: ['E1', 'E3', 'D16', 'D15'],
    body: 'Cuenta las series que recibe cada músculo en la semana. Si hoy tienes tres de banca y dos de inclinado, ya llevas cinco de pecho. Más series suelen dar algo más, pero cada vez menos. Añadir otra puede ser útil si llevas un tiempo sin mejorar y haces bien todas las demás. No hay una cantidad buena para todo el mundo: si avanzas con dos, también vale.',
    certainty: 'Media en que más series ayudan; baja en la cifra exacta. Ninguno de estos estudios compara justo dos con tres.',
  },
  {
    id: 'rangos-repeticiones', title: '¿Cuántas repeticiones?', sources: ['E1', 'E2', 'D04', 'D05', 'E15'],
    body: 'Para ganar músculo valen rangos muy distintos si la serie te cuesta. Si te gusta hacer 6–8, puedes usarlas en ejercicios que controles. El 8–12 es otra opción cómoda. En una elevación lateral, 12–20 puede facilitar el control. Para subir tu marca, practica también con mucho peso y pocas. Elige un rango que te deje progresar sin cambiar el movimiento.',
    certainty: 'Alta para la fuerza; media para el músculo. Cuántas salen con un mismo peso cambia mucho de un ejercicio a otro y de una persona a otra.',
  },
  {
    id: 'que-cuenta-mejora', title: 'Qué cuenta como mejora', sources: ['D19', 'E10', 'E1'],
    body: 'A igual peso, recorrido y esfuerzo parecido, una repetición más también cuenta. Más peso en el mismo rango, o lo mismo con más margen, también. Si has cambiado de máquina o de técnica, empieza una referencia nueva. Un día malo no significa nada. Si en tres veces parecidas no mejoras, mira primero el recorrido y el descanso; después, cambia una sola cosa.',
    certainty: 'Media en que valen las dos cosas, subir repeticiones y subir peso. La regla exacta de esta app para proponerte más no sale de un estudio: es práctica y nadie ha demostrado que sea mejor que otras.',
  },
  {
    id: 'como-crece', title: 'Cómo crece un músculo', sources: ['E1', 'F11', 'F12'],
    body: 'Cuando las fibras trabajan contra resistencia y la serie cuesta, reciben una señal para adaptarse: fabrican más proteína y engordan poco a poco. El crecimiento se acumula con el entrenamiento y la recuperación, semana tras semana. Puedes progresar aunque mañana no tengas agujetas. El sudor y la hinchazón tampoco lo miden. Al principio también ganas fuerza porque aprendes el gesto.',
    certainty: 'Alta en que entrenar con peso hace crecer; media en los detalles de por qué.',
  },
  {
    id: 'comer-dormir', title: 'Comer y dormir', sources: ['E20', 'E18', 'E19'],
    body: 'Si eres adulto, duerme siete horas o más. De proteína, alrededor de 1,6 gramos por kilo y día es la referencia de los estudios: ni un mínimo ni un máximo. Comer mucho de más para subir rápido aumenta sobre todo la grasa. Los suplementos no son necesarios. Si tienes una enfermedad o dudas, pregunta a un profesional.',
    youth: 'Con tu edad se recomienda dormir de ocho a diez horas. Para entrenar no hace falta comer nada especial: si tienes dudas, háblalo en casa o con tu médico.',
    certainty: 'Alta en el sueño como consejo general; media en la proteína; baja en cuánto comer de más.',
  },
  {
    id: 'elegir-reparto', title: 'Elegir el reparto', sources: ['E3', 'E7', 'E1'],
    body: 'Cuerpo completo, torso y pierna, PPL o por grupos son maneras de repartir el trabajo. Con las mismas series, ninguna gana claramente. Repartirlas en más días puede ayudarte a mantener la calidad: dos por músculo es un buen punto de partida. Mira cuánto trabajo juntas y cómo rindes al volver a entrenarlo. Elige la que puedas cumplir.',
    certainty: 'Media para el músculo. En fuerza, practicar el gesto más días sí ayuda.',
  },
  {
    id: 'fuerza-y-musculo-misma-rutina', title: 'Fuerza y músculo a la vez', sources: ['E1', 'E2', 'F10'],
    body: 'Para mejorar tu marca, practica ese levantamiento con un peso exigente y buena técnica. Para ganar músculo puedes usar distintos pesos si las series cuestan. Puedes juntar las dos cosas: banca de 4–6 un día y de 8–10 otro. Compara cada sesión con la anterior de su rango. Si hoy toca practicar fuerza, haz el básico al principio. No hace falta probar máximos.',
    certainty: 'Alta en que el peso alto da más fuerza; ningún estudio ha probado estas plantillas como conjunto.',
  },
  {
    id: 'recorrido-variantes', title: 'Qué ejercicios elegir', sources: ['E1', 'E8', 'E9'],
    body: 'Máquinas y pesas libres dan resultados parecidos. Elige los que puedas hacer sin molestias y en los que puedas ir subiendo. Mantén los mismos unas semanas para ver si progresas. Cambia uno si te falta el aparato, te molesta o te aburre.',
    certainty: 'Media. Para la fuerza, lo que más mejora es el ejercicio que practicas.',
  },
  {
    id: 'recorrido-velocidad', title: 'Recorrido y velocidad', sources: ['F21', 'F16', 'E16', 'F15'],
    body: 'Controla la bajada y usa un recorrido amplio que puedas repetir sin molestias. Hacer cada repetición más lenta a propósito no garantiza más crecimiento. Trabajar con el músculo estirado y con peso ayuda a menudo, pero no siempre. Si el peso te obliga a acortar, es demasiado.',
    certainty: 'Baja-media: estudios pequeños, de pocas semanas y de unos pocos músculos. Lo que vale para el brazo puede no valer para la espalda.',
  },
  {
    id: 'pierna-anterior-posterior', title: 'La pierna, por delante y por detrás', sources: ['F13', 'F14', 'F17', 'F19'],
    body: 'Sentadilla y prensa trabajan sobre todo cuádriceps y glúteos. El peso muerto rumano, isquios y glúteos. El curl femoral dobla la rodilla, justo lo que el rumano no hace. Con uno de cada, la pierna queda cubierta; los gemelos van aparte.',
    certainty: 'Media-baja: ensayos pequeños y con gente que empezaba.',
  },
  {
    id: 'superseries', title: 'Superseries', sources: ['R2', 'R3'],
    body: 'Haces dos ejercicios seguidos y descansas después de los dos. Puede ahorrar tiempo con resultados parecidos, pero se hace más duro. No todas las parejas valen igual: si los dos cansan el mismo músculo, harás menos. Mejor contrarios, como bíceps y tríceps. Si falta un aparato o te ahogas, sepáralos: no pierdes lo apuntado.',
    certainty: 'Media en que ahorra tiempo; baja a la larga: casi todos los estudios miden un solo día.',
  },
  {
    id: 'descendentes', title: 'Series descendentes', sources: ['R1', 'R3'],
    body: 'Acabas la serie, bajas el peso y sigues sin descansar. Ahorra tiempo, pero no se ha visto que dé más músculo que las series normales. La app propone una sola bajada, de alrededor del 20 %, y sin llegar al límite.',
  },
  {
    id: 'rest-pause', title: 'Rest-pause', sources: ['R4', 'R5', 'R3'],
    body: 'Acabas la serie, respiras unos 20 segundos y haces unas pocas más con el mismo peso. Sirve para hacer el trabajo en menos tiempo. No es mejor para todo el mundo ni hace falta para progresar.',
  },
  {
    id: 'tecnicas-nivel', title: 'Más técnicas no es más nivel', sources: ['R3', 'R5', 'R2'],
    body: 'Una descendente o una superserie puede ahorrarte tiempo. Úsalas si te encajan y puedes mantener el control. Seguir con series normales también sirve para avanzar, tengas la experiencia que tengas.',
  },
  {
    id: 'fases', title: 'Cómo avanza tu programa', sources: ['FORJA'],
    body: 'Al principio haces la mitad de las series y con margen, para aprender. Después mantienes tus ejercicios y subes con calma. Cuando llevas varias semanas siendo constante, la app te propone revisar la rutina; puedes seguir como estás. Son reglas de la app: ningún estudio dice en qué semana se deja de ser principiante.',
  },
  ...ARTICLES_17,
]

/** Orden de la lista, por lo que se busca. */
export const ARTICLE_GROUPS: { title: string; ids: string[] }[] = [
  { title: 'Entrenar', ids: ['primera-carga', 'dos-o-tres-series', 'rangos-repeticiones', 'rir', 'descanso', 'que-cuenta-mejora'] },
  { title: 'Elegir rutina y ejercicios', ids: ['elegir-reparto', 'fuerza-y-musculo-misma-rutina', 'recorrido-variantes', 'recorrido-velocidad', 'pierna-anterior-posterior'] },
  { title: 'Crecer', ids: ['como-crece', 'comer-dormir'] },
  GROUP_17,
  { title: 'Ahorrar tiempo', ids: ['superseries', 'descendentes', 'rest-pause', 'tecnicas-nivel'] },
  { title: 'La app', ids: ['fases'] },
]

/** Textos que se juntaron con otro: los enlaces antiguos siguen funcionando. */
export const ARTICLE_ALIAS: Record<string, string> = { 'fuerza-musculo': 'fuerza-y-musculo-misma-rutina', 'volumen-frecuencia': 'elegir-reparto', progreso: 'que-cuenta-mejora' }

export interface SourceEntry {
  code: string
  title: string
  urls: string[]
  /** Tipo de fuente y alcance de la consulta, tal como se declaró. */
  scope: string
  synthesis?: string
  decision?: string
  kind: 'cientifica' | 'tecnica' | 'forja' | 'avanzada' | 'f2026' | 's2026'
  /** Misma publicación que otra entrada de la biblioteca (tabla de equivalencias; no es una fuente nueva). */
  sameAs?: string
}


export const SOURCES: SourceEntry[] = [
  {
    code: 'E1', kind: 'cientifica',
    title: 'ACSM 2026. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults.',
    urls: ['https://pubmed.ncbi.nlm.nih.gov/41843416/', 'https://doi.org/10.1249/MSS.0000000000003897'],
    scope: 'Revisión de 137 revisiones, más de 30 000 adultos sanos. Texto completo, leído el 15/12/2026.',
    synthesis: 'Funcionan muchas maneras de entrenar si se va subiendo. El peso alto da más fuerza; más series semanales, más músculo, cada vez menos (sitúa ese freno hacia 18–20: no es un máximo). No hace falta llegar al fallo, y máquinas y pesas libres dan resultados parecidos.',
    decision: 'Distinguir objetivos y permitir empezar con dosis moderadas; no exigir 10 series como mínimo para que «cuente».',
  },
  {
    code: 'E2', kind: 'cientifica',
    title: 'Currier et al., 2023. Revisión sistemática y metaanálisis en red.',
    urls: ['https://pubmed.ncbi.nlm.nih.gov/37414459/'],
    scope: 'Revisión sistemática y metaanálisis en red. Consulta: resumen y secciones indexadas.',
    synthesis: 'Las distintas prescripciones superaron no entrenar; la fuerza favoreció cargas mayores y la hipertrofia no quedó limitada a una única combinación.',
    decision: 'Intervalos de repeticiones prácticos, sin una frontera mágica entre fuerza y músculo.',
  },
  {
    code: 'E3', kind: 'cientifica',
    title: 'Pelland et al., publicación online 2025, volumen impreso 2026. The Resistance Training Dose Response.',
    urls: ['https://pubmed.ncbi.nlm.nih.gov/41343037/', 'https://doi.org/10.1007/s40279-025-02344-w'],
    scope: '67 estudios, 2058 personas, la mayoría hombres jóvenes. Texto completo, leído el 15/12/2026.',
    synthesis: 'Más series dan más músculo, cada vez menos: con unas 4 ya hay efecto medible. Contar media serie cuando el músculo ayuda es lo que mejor ajusta. Repartir en más días cambia poco el músculo y algo más la fuerza. No señala una cantidad semanal que sea la mejor para todos.',
    decision: 'Separar dosis y frecuencia; mostrar el 0,5 indirecto como convención aproximada, no equivalencia biológica exacta ni permiso para contar cualquier estabilizador.',
  },
  {
    code: 'E4', kind: 'cientifica',
    title: 'Robinson et al., 2024. Proximidad al fallo.',
    urls: ['https://pubmed.ncbi.nlm.nih.gov/38970765/', 'https://doi.org/10.1007/s40279-024-02069-2'],
    scope: 'Metarregresión. Consulta: resumen.',
    synthesis: 'El análisis exploratorio asoció acercarse al fallo con mayor hipertrofia, sin identificar un RIR óptimo exacto; el RIR se estimó a partir de descripciones.',
    decision: 'Margen moderado y ajustable, sin imponer fallo ni interpretar RIR como medición precisa.',
  },
  {
    code: 'E5', kind: 'cientifica',
    title: 'Refalo et al., 2024. Fallo o repeticiones en reserva.',
    urls: ['https://pubmed.ncbi.nlm.nih.gov/38393985/', 'https://doi.org/10.1080/02640414.2024.2321021'],
    scope: 'Ensayo: 18 personas entrenadas, 8 semanas, una pierna con cada método. Texto completo, leído el 15/12/2026.',
    synthesis: 'El cuádriceps creció igual parando a una o dos del límite (+7,0 %) que llegando al fallo (+7,0 %), y con menos caída de repeticiones entre series. Solo se midió ese músculo.',
    decision: 'Ninguna plantilla exige fallo sistemático.',
  },
  {
    code: 'E6', kind: 'cientifica',
    title: 'Singer et al., 2024. Give it a rest.',
    urls: ['https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2024.1429789/full'],
    scope: '9 estudios. Texto completo, leído el 15/12/2026.',
    synthesis: 'Descansar más de un minuto parece algo mejor que menos; por encima de 90 segundos no se vio más músculo. Casi nadie tenía experiencia y no se midió el torso.',
    decision: 'Descansos editables, suficientemente largos para repetir trabajo de calidad.',
  },
  {
    code: 'E7', kind: 'cientifica',
    title: 'Ramos-Campo et al., 2024. Split versus full-body.',
    urls: ['https://pubmed.ncbi.nlm.nih.gov/38595233/'],
    scope: 'Revisión y metaanálisis. Consulta: resumen.',
    synthesis: 'No se detectaron diferencias relevantes entre ambos repartos al igualar volumen.',
    decision: 'Elegir reparto por calendario, tiempo y preferencias; ninguno lleva la etiqueta «científicamente superior».',
  },
  {
    code: 'E8', kind: 'cientifica',
    title: 'Haugen et al., 2023. Máquinas frente a peso libre.',
    urls: ['https://link.springer.com/article/10.1186/s13102-023-00713-4'],
    scope: 'Revisión sistemática y metaanálisis. Consulta: texto completo.',
    synthesis: 'No se detectó superioridad de una modalidad para hipertrofia; las ganancias de fuerza dependen de la modalidad practicada. La evidencia de hipertrofia era limitada.',
    decision: 'Ambas sirven; para fuerza se siguen ejercicios concretos, no solo músculos.',
  },
  {
    code: 'E9', kind: 'cientifica',
    title: 'Revisión de variación de ejercicios, 2022.',
    urls: ['https://pubmed.ncbi.nlm.nih.gov/35438660/'],
    scope: 'Revisión. Consulta: resumen.',
    decision: 'Variedad intencional, manteniendo referencias estables; no cambiar ejercicios aleatoriamente cada semana.',
  },
  {
    code: 'E10', kind: 'cientifica',
    title: 'Ensayo de progresión por carga o repeticiones, 2024.',
    urls: ['https://pubmed.ncbi.nlm.nih.gov/38286426/'],
    scope: 'Ensayo. Consulta: resumen.',
    decision: 'Subir repeticiones también es progresar. El ensayo no valida la fórmula exacta de doble progresión de Forja; esa fórmula es una regla de producto.',
  },
  {
    code: 'E11', kind: 'cientifica',
    title: 'Maeo et al., 2021. Curl femoral a distinta longitud muscular.',
    urls: ['https://pubmed.ncbi.nlm.nih.gov/33009197/'],
    scope: 'Ensayo. Consulta: resumen.',
    decision: 'El curl sentado es una opción interesante cuando está disponible; tumbado sigue siendo válido. Combinar flexión de rodilla y bisagra permite cubrir funciones diferentes.',
  },
  {
    code: 'E12', kind: 'cientifica',
    title: 'Maeo et al., 2023, online 2022. Extensión de tríceps con brazo elevado o al costado.',
    urls: ['https://pubmed.ncbi.nlm.nih.gov/35819335/'],
    scope: 'Ensayo. Consulta: resumen.',
    decision: 'Ofrecer ambas variantes y explicar sus diferencias; no convertir un ensayo en obligación de hacer extensiones por encima de la cabeza.',
  },
  {
    code: 'E13', kind: 'cientifica',
    title: 'Strey et al., 2026. Parciales a longitud muscular larga frente a corta.',
    urls: ['https://doi.org/10.1007/s11332-025-01586-5'],
    scope: 'Ensayo. Consulta: resumen.',
    decision: 'Recorrido controlado y adecuado como opción inicial; no recomendar parciales largas de forma universal ni afirmar superioridad sobre recorrido completo basándose en esta comparación.',
  },
  {
    code: 'E14', kind: 'cientifica',
    title: 'AAP, Resistance Training for Children and Adolescents, 2020.',
    urls: ['https://publications.aap.org/pediatrics/article/145/6/e20201011/76942/'],
    scope: 'Informe clínico. Consulta: recomendaciones recuperadas.',
    decision: 'Preservar el itinerario separado y supervisado para 14–17 años; las tablas adultas no se aplican a menores.',
  },
  {
    code: 'E15', kind: 'cientifica',
    title: 'Schoenfeld et al., 2021. Cargas para fuerza, músculo y resistencia.',
    urls: ['https://doi.org/10.3390/sports9020032'],
    scope: 'Revisión narrativa. Texto completo, leído el 15/12/2026.',
    synthesis: 'Para ganar músculo sirven cargas desde alrededor del 30 % del máximo si la serie acaba cerca del límite. Para la fuerza máxima, mejor pesadas.',
    decision: 'Rangos cómodos y editables, sin una frontera entre fuerza y músculo.',
  },
  {
    code: 'E16', kind: 'cientifica',
    title: 'Pedrosa, Pereira y Kassiano, 2026. Longitud del músculo, recorrido y elección de ejercicios.',
    urls: ['https://doi.org/10.1055/a-2733-7605'],
    scope: 'Revisión narrativa. Texto completo, leído el 15/12/2026.',
    synthesis: 'Trabajar con el músculo largo y con peso a menudo ayuda, sobre todo cerca de donde se estira, pero no siempre. Pecho, dorsal y trapecio no se han estudiado así.',
    decision: 'Combinar variantes (curl sentado y tumbado, gemelo de pie y sentado, tríceps arriba y abajo) sin prometer aislar una zona.',
  },
  {
    code: 'E17', kind: 'cientifica',
    title: 'Remmert et al., 2026. Series por sesión.',
    urls: ['https://pubmed.ncbi.nlm.nih.gov/43155272/', 'https://doi.org/10.1007/s40279-026-02590-6'],
    scope: 'Metarregresión publicada el 8/12/2026. Leídos el resumen de la versión publicada (16/12/2026) y la versión previa a la revisión por pares; el artículo completo, no.',
    synthesis: 'Habla de series POR SESIÓN: más dan algo más, cada vez menos. Su modelo deja de ver una ventaja clara hacia 11 series fraccionadas (las de ayuda cuentan media) para músculo y hacia 2 directas para fuerza. Son estimaciones con incertidumbre y un criterio elegido por los autores, que piden cautela: no saben si más allá sobra o sigue sumando.',
    decision: 'Para vigilar. Esas cifras no son un límite, un máximo, un mínimo ni una recomendación en ningún sitio de la app.',
  },
  {
    code: 'E18', kind: 'cientifica',
    title: 'Morton et al., 2018. Proteína y entrenamiento de fuerza.',
    urls: ['https://doi.org/10.1136/bjsports-2017-097608'],
    scope: '49 ensayos, 1863 adultos sanos. Texto leído casi entero el 15/12/2026. Un autor recibe fondos del sector lácteo.',
    synthesis: 'Tomar más proteína suma un poco y el efecto se aplana hacia 1,6 gramos por kilo y día, con mucho margen (de 1,0 a 2,2).',
    decision: 'Solo información general para adultos: sin cálculos ni dietas.',
  },
  {
    code: 'E19', kind: 'cientifica',
    title: 'Helms et al., 2023. Comer más para crecer.',
    urls: ['https://doi.org/10.1186/s40798-023-00651-y'],
    scope: 'Ensayo: 17 personas entrenadas, 8 semanas. Texto completo, leído el 15/12/2026.',
    synthesis: 'Subir de peso más deprisa aumentó sobre todo la grasa, sin una diferencia clara de músculo. Muestra muy pequeña.',
    decision: 'No se proponen calorías ni ritmos de subida.',
  },
  {
    code: 'E20', kind: 'cientifica',
    title: 'CDC. About Sleep.',
    urls: ['https://www.cdc.gov/sleep/about/'],
    scope: 'Página oficial, leída el 15/12/2026.',
    synthesis: 'Siete horas o más para adultos; de 8 a 10 entre los 13 y los 17 años.',
    decision: 'Consejo general, sin avisos ni puntuaciones.',
  },
  // ───── Revisión del 16/12/2026. Las que ya estaban no se repiten: las equivalencias D01–D27 y V01–V03 están en
  // docs/EVIDENCIA.md. El texto abierto se leyó por apartados en Europe PMC; nadie declara aquí una lectura línea a línea.
  {
    code: 'D04', kind: 'cientifica',
    title: 'Cumming et al., 2025. De 3 a 5 repeticiones frente a 20–25 en personas entrenadas.',
    urls: ['https://doi.org/10.1152/japplphysiol.00353.2025', 'https://pubmed.ncbi.nlm.nih.gov/40827709/'],
    scope: 'Ensayo: 14 personas entrenadas, 9 semanas, una pierna con cada método y siempre hasta el límite. Consulta: resumen, 16/12/2026.',
    synthesis: 'El muslo creció parecido con los dos. En el ejercicio de una sola articulación, la fuerza subió solo con el peso alto; en el de varias, con ambos.',
    decision: 'Dejar elegir el rango en los ejercicios que se controlan.',
  },
  {
    code: 'D05', kind: 'cientifica',
    title: 'Nuzzo et al., 2023. Cuántas repeticiones salen con cada porcentaje del máximo.',
    urls: ['https://doi.org/10.1007/s40279-023-01937-7', 'https://pubmed.ncbi.nlm.nih.gov/37792272/'],
    scope: '952 pruebas hasta el límite en 269 estudios. Texto abierto: leídos el resumen, parte de la discusión y los límites, 16/12/2026.',
    synthesis: 'Al 80 % del máximo salen de media unas 13 repeticiones en prensa y unas 9 en banca, con mucha diferencia entre personas.',
    decision: 'Sin tabla de porcentajes: no se calculan los kilos de un rango a partir de los de otro.',
  },
  {
    code: 'D06', kind: 'cientifica',
    title: 'Weakley et al., 2023. Entrenar con poco peso.',
    urls: ['https://doi.org/10.1186/s40798-023-00578-4', 'https://pubmed.ncbi.nlm.nih.gov/37171517/'],
    scope: 'Revisión narrativa. Consulta: resumen, 16/12/2026.',
    synthesis: 'Con poco peso también se progresa si la serie acaba cerca del límite. Los autores sitúan el suelo hacia el 30 % del máximo.',
    decision: 'En casa, primero una variante más difícil; nunca series interminables.',
  },
  {
    code: 'D07', kind: 'cientifica',
    title: 'Gavanda et al., 14/12/2026. Diez o veinte repeticiones en gemelos idénticos.',
    urls: ['https://doi.org/10.1186/s13102-026-02343-y', 'https://pubmed.ncbi.nlm.nih.gov/43188244/'],
    scope: 'Ensayo: 7 parejas de gemelos, 13 semanas. Texto abierto: leídos el resumen, la discusión y los límites, 16/12/2026.',
    synthesis: 'Los datos no permiten decir cuál es mejor ni que sean iguales. Muestra muy pequeña, sin grupo de control y registrado después de hacerlo.',
    decision: 'Ninguna regla sale de él: no se anuncia un ganador.',
  },
  {
    code: 'D08', kind: 'cientifica',
    title: 'Varovic, Larsen y Grgic, 2026. ¿Depende del peso cómo crece cada tipo de fibra?',
    urls: ['https://doi.org/10.3389/fphys.2026.1953601', 'https://pubmed.ncbi.nlm.nih.gov/42903128/'],
    scope: 'Revisión: 8 estudios, 195 personas. Texto abierto: leídos el resumen, los límites y la conclusión, 16/12/2026.',
    synthesis: 'Apunta a una diferencia por tipo de fibra, pero todos los intervalos incluyen el cero y casi nadie tenía experiencia.',
    decision: 'La app no adivina ni pregunta tu tipo de fibras.',
  },
  {
    code: 'D10', kind: 'cientifica',
    title: 'Wu et al., 2026. Parar antes del límite o llegar a él.',
    urls: ['https://doi.org/10.1186/s13102-026-01861-z', 'https://pubmed.ncbi.nlm.nih.gov/42410632/'],
    scope: 'Revisión con metaanálisis: 20 ensayos, 556 adultos sanos. Texto abierto: leídos resultados, discusión y límites, 16/12/2026.',
    synthesis: 'En conjunto, parar antes dio algo más de fuerza; con el mismo volumen, el margen de error incluye el cero, así que no se puede decir que sea siempre mejor. En músculo no hubo una diferencia clara. Muestras pequeñas.',
    decision: 'Ninguna serie pide llegar al límite, que no es lo mismo que acercarse, y un 0 anotado no hace subir el peso.',
  },
  {
    code: 'D12', kind: 'cientifica',
    title: 'Martikainen et al., 2025. Dejar siempre una o ir de cuatro a una.',
    urls: ['https://doi.org/10.1007/s42978-025-00338-8'],
    scope: 'Ensayo: 31 personas entrenadas, 10 semanas. Consultada la página del artículo con una herramienta que la resume, 16/12/2026.',
    synthesis: 'Sin diferencias claras de fuerza ni de tamaño. Variar el margen se hizo más llevadero. No compara dejar siempre cuatro.',
    decision: 'El margen es un intervalo, no una cifra.',
  },
  {
    code: 'D13', kind: 'cientifica',
    title: 'Wiedenmann et al., 2026. Se aprende a estimar el RIR.',
    urls: ['https://doi.org/10.1186/s13102-026-01997-y', 'https://pubmed.ncbi.nlm.nih.gov/42632893/'],
    scope: 'Ensayo: 26 personas, seis sesiones en seis semanas. Texto abierto: leídos resultados, discusión y conclusión, 16/12/2026.',
    synthesis: 'Se acierta más cerca del límite y en banca que en prensa, y el error baja con la práctica. El primer día fallaban, de media, entre una y casi cinco repeticiones.',
    decision: 'El RIR es opcional y aproximado. La app no pide pruebas al límite ni te da por «calibrado».',
  },
  {
    code: 'D15', kind: 'cientifica',
    title: 'Räntilä y Ahtiainen, 2026. Muchas series en deportistas.',
    urls: ['https://doi.org/10.1007/s42978-026-00387-7', 'https://jyx.jyu.fi/handle/123456789/112971'],
    scope: 'Ensayo: 27 hombres deportistas, 10 semanas y 7 más. Consultado el artículo abierto con una herramienta que lo resume, 16/12/2026.',
    synthesis: 'Hacer vez y media de series no dio una ventaja clara. Partían de unas 40 a la semana: no dice nada de pasar de 8 a 12.',
    decision: 'Más nivel no significa más series por defecto.',
  },
  {
    code: 'D16', kind: 'cientifica',
    title: 'Schoenfeld et al., 2019. Una, tres o cinco series por ejercicio.',
    urls: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC6303131/', 'https://doi.org/10.1249/MSS.0000000000001764'],
    scope: 'Ensayo: 34 hombres entrenados, 8 semanas. Texto abierto: leídos el resumen y los límites, 16/12/2026.',
    synthesis: 'La fuerza subió igual con las tres dosis; el músculo creció más con más series en varias medidas. No compara dos con tres.',
    decision: 'Dos series accesorias valen; una más es una opción, no una obligación.',
  },
  {
    code: 'D18', kind: 'cientifica',
    title: 'Men et al., 1/12/2026. Descansar más o menos y la fuerza.',
    urls: ['https://doi.org/10.3389/fphys.2026.2032957'],
    scope: 'Revisión con metaanálisis: 21 ensayos, 10 en los cálculos. Consultado el artículo abierto con una herramienta que lo resume, 16/12/2026.',
    synthesis: 'Ni descansar más ni descansar menos ganó con claridad, y tampoco se demostró que dé igual. Certeza baja.',
    decision: 'El descanso orienta y se alarga con +30 y +60.',
  },
  {
    code: 'D19', kind: 'cientifica',
    title: 'Plotkin et al., 2022. Progresar subiendo peso o subiendo repeticiones.',
    urls: ['https://doi.org/10.7717/peerj.14142', 'https://pubmed.ncbi.nlm.nih.gov/36199287/'],
    scope: 'Ensayo: lo terminaron 38 personas con experiencia, 8 semanas, solo pierna. Texto abierto: leídos el resumen y los límites, 16/12/2026.',
    synthesis: 'Las dos maneras sirvieron, con diferencias pequeñas y dudosas.',
    decision: 'Sumar repeticiones cuenta como mejora. No demuestra que la regla exacta de la app sea mejor que otras.',
  },
  {
    code: 'D24', kind: 'cientifica',
    title: 'Tsartsapakis et al., noviembre de 2026. Entrenar para crecer con experiencia.',
    urls: ['https://doi.org/10.3390/jfmk11040454', 'https://pubmed.ncbi.nlm.nih.gov/43081354/'],
    scope: 'Revisión narrativa, 2020–2026. Texto abierto: leídos el resumen y los límites, 16/12/2026.',
    synthesis: 'Propone de 12 a 20 series por músculo y un árbol de decisiones que, según sus autores, aún hay que comprobar.',
    decision: 'Ideas para revisar, no reglas automáticas.',
  },
  {
    code: 'D27', kind: 'cientifica',
    title: 'Lasevicius et al., 2018. Del 20 al 80 % del máximo.',
    urls: ['https://doi.org/10.1080/17461391.2018.1450898', 'https://pubmed.ncbi.nlm.nih.gov/29564973/'],
    scope: 'Ensayo: 30 hombres, 12 semanas. Consulta: resumen, 16/12/2026.',
    synthesis: 'Con el 20 % creció bastante menos que con el 40, el 60 o el 80 %. No marca una frontera para todo el mundo.',
    decision: 'No prometer que cualquier resistencia da lo mismo.',
  },
  {
    code: 'V02', kind: 'cientifica',
    title: 'Hammert et al., 2026. Bíceps con mucho o poco peso.',
    urls: ['https://doi.org/10.1249/MSS.0000000000004052', 'https://pubmed.ncbi.nlm.nih.gov/42319300/'],
    scope: 'Ensayo: 201 personas sin experiencia en cuatro grupos, 6 semanas. Solo se ha leído el resumen, 16/12/2026.',
    synthesis: 'En la parte de delante del brazo, seis semanas y siempre hasta el límite, de 20 a 30 repeticiones engordaron algo más que de 8 a 12. No dice nada de otros músculos, de otros ejercicios ni de quien ya entrena.',
    decision: 'Para vigilar: un solo ensayo no cambia lo que propone la app.',
  },
  {
    code: 'V03', kind: 'cientifica',
    title: 'Vasconcelos et al., 2026. Extensión de rodilla al límite o dejando de una a tres.',
    urls: ['https://doi.org/10.1519/JSC.0000000000005494', 'https://pubmed.ncbi.nlm.nih.gov/42617172/'],
    scope: 'Ensayo: 19 personas entrenadas, 8 semanas, una pierna con cada método. Solo se ha leído el resumen, 16/12/2026.',
    synthesis: 'Diferencias insignificantes de tamaño y de fuerza.',
    decision: 'Para vigilar: ninguna regla depende de él.',
  },
  { code: 'T1', kind: 'tecnica', title: 'NASM · Chest Press Machine (y vídeo enlazado por esa página).', urls: ['https://www.nasm.org/resource-center/exercise-library/chest-press-machine', 'https://www.youtube.com/watch?v=lRo9zZ7EwpM'], scope: 'Página oficial consultada por quien redactó la especificación; texto de Forja original (no traducido).' },
  { code: 'T2', kind: 'tecnica', title: 'NASM · Dumbbell Romanian Deadlift (y vídeo).', urls: ['https://www.nasm.org/resource-center/exercise-library/dumbbell-romanian-deadlift', 'https://www.youtube.com/watch?v=V8Hdl1FiNt4'], scope: 'Página oficial; texto de Forja original.' },
  { code: 'T3', kind: 'tecnica', title: 'NASM · Seated Leg Curl (y vídeo).', urls: ['https://www.nasm.org/resource-center/exercise-library/seated-leg-curl', 'https://www.youtube.com/watch?v=_2Kd0d-JEUM'], scope: 'Página oficial; texto de Forja original.' },
  { code: 'T4', kind: 'tecnica', title: 'ACE · Seated Leg Press.', urls: ['https://www.acefitness.org/resources/everyone/exercise-library/154/seated-leg-press/'], scope: 'Página oficial; texto de Forja original.' },
  { code: 'T5', kind: 'tecnica', title: 'NASM · Incline Push-up (y vídeo).', urls: ['https://www.nasm.org/resource-center/exercise-library/incline-push-up', 'https://www.youtube.com/watch?v=0JUrOH--Kdk'], scope: 'Página oficial; texto de Forja original.' },
  { code: 'T6', kind: 'tecnica', title: 'ACE · Bent-knee Push-up.', urls: ['https://www.acefitness.org/resources/everyone/exercise-library/13/bent-knee-push-up/'], scope: 'Página oficial; texto de Forja original.' },
  { code: 'T7', kind: 'tecnica', title: 'NASM · Floor Bridge (y vídeo).', urls: ['https://www.nasm.org/resource-center/exercise-library/floor-bridge', 'https://www.youtube.com/watch?v=Z3cY3d3BBo4'], scope: 'Página oficial; texto de Forja original.' },
  { code: 'T8', kind: 'tecnica', title: 'ACE · Front Plank.', urls: ['https://www.acefitness.org/resources/everyone/exercise-library/32/front-plank/'], scope: 'Página oficial; texto de Forja original.' },
  { code: 'T9', kind: 'tecnica', title: 'University of Wyoming Campus Recreation · Exercise Video Library («Backward Lunge»).', urls: ['https://www.uwyo.edu/rec/group-fitness/exercise-video-library.html', 'https://www.youtube.com/watch?v=gd1a7i7-CMY'], scope: 'Página oficial; texto de Forja original.' },
  {
    code: 'R1', kind: 'avanzada',
    title: 'Sødal et al., 2023. Revisión sistemática y metaanálisis sobre series descendentes (drop sets).',
    urls: ['https://link.springer.com/article/10.1186/s40798-023-00620-5'],
    scope: 'Revisión sistemática y metaanálisis. Consulta: resumen, métodos y secciones del texto abierto.',
    synthesis: 'Seis estudios, 142 participantes; sin diferencia significativa de hipertrofia entre métodos y posible ahorro de tiempo.',
    decision: 'Ofrecer las series descendentes como opción para ahorrar tiempo, sin prometer más crecimiento; desactivadas por defecto en el generador.',
  },
  {
    code: 'R2', kind: 'avanzada',
    title: 'Zhang et al., 2025. Superseries frente a series normales.',
    urls: ['https://doi.org/10.1007/s40279-025-02176-8', 'https://pubmed.ncbi.nlm.nih.gov/39903375/'],
    scope: 'Revisión sistemática con metaanálisis: 19 estudios, 313 personas; solo 3 comparan semanas de entrenamiento. Consulta: resumen y secciones del texto abierto, 16/12/2026.',
    synthesis: 'En conjunto, sesiones más cortas con las mismas repeticiones y más esfuerzo percibido. Depende de la pareja: con músculos contrarios salieron más repeticiones y con movimientos parecidos, menos trabajo. En las pocas semanas medidas, resultados parecidos.',
    decision: 'Proponer parejas de grupos distintos para ahorrar tiempo; las del mismo músculo, solo por elección manual. No se dice que todas valgan igual.',
  },
  {
    code: 'R3', kind: 'avanzada',
    title: 'Cowley et al., 2026. Revisión y metaanálisis en red de métodos avanzados de entrenamiento.',
    urls: ['https://link.springer.com/article/10.1007/s40279-026-02428-1'],
    scope: 'Revisión y metaanálisis en red. Consulta: resumen y secciones del texto abierto.',
    synthesis: 'No identificó una superioridad consistente para fuerza o hipertrofia de los métodos avanzados frente a los tradicionales en las poblaciones estudiadas.',
    decision: 'Las técnicas son opcionales y no son un requisito para progresar; las series convencionales siguen siendo la alternativa visible.',
  },
  {
    code: 'R4', kind: 'avanzada',
    title: 'Enes et al., 2021. Ensayo de rest-pause y series descendentes.',
    urls: ['https://pubmed.ncbi.nlm.nih.gov/34260860/'],
    scope: 'Ensayo controlado. Consulta: resumen.',
    synthesis: 'Ensayo pequeño en hombres entrenados; hipertrofia similar, con alguna ventaja de fuerza para rest-pause.',
    decision: 'No extrapolarlo a todos los ejercicios ni a todas las personas: rest-pause como opción, no como recomendación general.',
  },
  {
    code: 'R5', kind: 'avanzada',
    title: 'Tsartsapakis et al., febrero de 2026. Sistemas avanzados en personas con experiencia.',
    urls: ['https://doi.org/10.3390/jfmk11010080', 'https://pubmed.ncbi.nlm.nih.gov/41718208/'],
    scope: 'Revisión con metaanálisis: 23 estudios. Texto abierto el 16/12/2026; leídos el resumen y los límites.',
    synthesis: 'Juntando métodos distintos sale una ventaja media de fuerza y ninguna clara de músculo. Hay pocos ensayos de cada método.',
    decision: 'La diferencia con R3 aconseja no prometer superioridad de ninguna técnica.',
  },

  // ───── Investigación entregada con el encargo del 15/11/2026 (F01–F21). La consulta la hizo esa investigación
  // externa; el entorno de desarrollo de Forja no pudo abrir estos enlaces (red restringida). Alcance tal como se declaró.
  { code: 'F01', kind: 'f2026', sameAs: 'E1', title: 'ACSM / Currier et al., 2026. Resistance Training Prescription… An Overview of Reviews.', urls: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/', 'https://doi.org/10.1249/MSS.0000000000003897'], scope: 'Revisión de revisiones (137 revisiones; búsqueda hasta octubre de 2024). Consulta declarada: texto completo; resumen, resultados y discusión.', synthesis: 'Múltiples prescripciones funcionan; las cargas altas favorecen la fuerza máxima y el volumen influye en la hipertrofia. No hay un número óptimo universal por ejercicio; ≥10 series semanales no es un umbral por debajo del cual no haya crecimiento.', decision: 'Dosis propia por receta, sin mínimo obligatorio de diez series.' },
  { code: 'F02', kind: 'f2026', sameAs: 'E3', title: 'Pelland et al., 2025/2026. The Resistance Training Dose Response.', urls: ['https://pubmed.ncbi.nlm.nih.gov/41343037/'], scope: '67 estudios, 2058 participantes, principalmente hombres jóvenes. Consulta declarada: resumen completo.', synthesis: 'Más volumen, más adaptación con rendimientos decrecientes; efecto independiente de la frecuencia sobre hipertrofia pequeño/incierto; la fuerza puede beneficiarse de más práctica. El cómputo fraccional de indirectas encajó mejor en el modelo.', decision: 'Directas e indirectas por separado; el 0,5 es una convención, no una equivalencia individual.' },
  { code: 'F03', kind: 'f2026', sameAs: 'E7', title: 'Ramos-Campo et al., 2024. Split versus full-body.', urls: ['https://pubmed.ncbi.nlm.nih.gov/38595233/'], scope: '14 estudios, 392 participantes. Consulta declarada: resumen.', synthesis: 'Con volumen equiparado, sin diferencias relevantes entre repartos.', decision: 'Elegir reparto por calendario, adherencia y dosis real.' },
  { code: 'F04', kind: 'f2026', sameAs: 'E2', title: 'Currier et al., 2023. Metaanálisis bayesiano en red.', urls: ['https://pubmed.ncbi.nlm.nih.gov/37414459/'], scope: '178 estudios (fuerza) y 119 (hipertrofia). Consulta declarada: resumen.', synthesis: 'Distintas combinaciones producen hipertrofia; las cargas mayores favorecen la fuerza máxima; los rangos se solapan.', decision: 'Rangos concretos por receta sin etiquetar «más de ocho = hipertrofia».' },
  { code: 'F05', kind: 'f2026', sameAs: 'E4', title: 'Robinson et al., 2024. Proximity to Failure.', urls: ['https://link.springer.com/article/10.1007/s40279-024-02069-2'], scope: 'Metarregresiones exploratorias. Consulta declarada: resumen editorial.', synthesis: 'Más proximidad al fallo se relacionó con hipertrofia, con RIR estimado y ajuste modesto; no hay un RIR óptimo exacto.', decision: 'RIR 1–3 o 2–3 como margen inicial; sin fallo por defecto.' },
  { code: 'F06', kind: 'f2026', sameAs: 'E5', title: 'Refalo et al., 2024. Similar muscle hypertrophy… failure or RIR.', urls: ['https://pubmed.ncbi.nlm.nih.gov/38393985/'], scope: '18 personas entrenadas, 8 semanas. Consulta declarada: resumen recuperado por índice.', synthesis: 'Crecimiento de cuádriceps similar a 1–2 RIR y al fallo; el fallo dio más fatiga aguda.', decision: 'Ninguna receta exige fallo.' },
  { code: 'F07', kind: 'f2026', sameAs: 'E6', title: 'Singer et al., 2024. Give it a rest.', urls: ['https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2024.1429789/full'], scope: 'Nueve estudios. Consulta declarada: texto completo.', synthesis: 'Ligera señal a favor de descansos superiores a 60 s; por encima de 90 s, incierto.', decision: 'Descansos iniciales 90/150/180 s editables (+30/+60 s), no un techo universal.' },
  { code: 'F08', kind: 'f2026', title: 'Without Fail: single-set training to failure or with RIR, 2025.', urls: ['https://pubmed.ncbi.nlm.nih.gov/40249908/'], scope: '42 adultos entrenados, una serie de nueve ejercicios dos veces por semana, 8 semanas. Consulta declarada: resumen.', synthesis: 'Poca dosis puede funcionar; no compara una frente a tres series ni demuestra que la dosis baja maximice ganancias.', decision: 'Las variantes breves existen y se explican como dosis reducida, no como equivalentes.' },
  { code: 'F09', kind: 'f2026', title: 'Moesgaard et al., 2022. Periodization in volume-equated programs.', urls: ['https://pubmed.ncbi.nlm.nih.gov/35044672/'], scope: 'Metaanálisis. Consulta declarada: resumen (excepción de 2022 por pertinencia).', synthesis: 'Beneficio medio de periodizar para 1RM; sin ventaja clara para hipertrofia. Contrasta con F01.', decision: 'Días con distinto énfasis como organización útil, sin venderlos como superiores.' },
  { code: 'F10', kind: 'f2026', title: 'Silverthorne et al., 2025. Applied Sport Science and Medicine of Powerlifting.', urls: ['https://link.springer.com/article/10.1007/s40279-025-02305-3'], scope: 'Revisión de alcance, 218 estudios (hasta junio de 2025). Consulta declarada: introducción y sección de entrenamiento.', synthesis: 'El deporte comprende sentadilla, banca y peso muerto; persisten lagunas, también en la representación de mujeres.', decision: 'No obliga a probar máximos; no valida las plantillas de Forja.' },
  { code: 'F11', kind: 'f2026', title: 'Van Every et al., 2025. Load-induced hypertrophy: mechanisms, myths, misconceptions.', urls: ['https://pubmed.ncbi.nlm.nih.gov/41276164/'], scope: 'Revisión mecanística. Consulta declarada: resumen y fragmentos indexados.', synthesis: 'Tensión mecánica y señalización son centrales; congestión y picos hormonales agudos no prueban crecimiento.', decision: 'No usar agujetas ni congestión como medida de progreso.' },
  { code: 'F12', kind: 'f2026', title: 'Greyvenstein et al., 2026. Tension to Translation.', urls: ['https://pubmed.ncbi.nlm.nih.gov/41324917/'], scope: 'Revisión. Consulta declarada: resumen.', synthesis: 'La acumulación de proteína depende del balance sostenido entre síntesis y degradación.', decision: 'Sin calculadoras de frecuencia por picos de síntesis ni pautas de dieta.' },
  { code: 'F13', kind: 'f2026', title: 'Kassiano et al., 2026. Back Squat and Leg Extension.', urls: ['https://pubmed.ncbi.nlm.nih.gov/41379528/'], scope: '63 mujeres jóvenes no entrenadas, 8 semanas (sentadilla en Smith frente a extensión). Consulta declarada: resumen.', synthesis: 'Diferencias regionales: más recto femoral con extensión; ventaja de sentadilla en una región del vasto lateral.', decision: 'La extensión complementa a sentadilla o prensa, sin ser obligatoria.' },
  { code: 'F14', kind: 'f2026', title: 'Kinoshita et al., 2026. Single- vs multi-joint: knee extension and leg press.', urls: ['https://pubmed.ncbi.nlm.nih.gov/41630124/'], scope: '17 adultos no entrenados, 12 semanas, resonancia. Consulta declarada: resumen indexado.', synthesis: 'Prensa y extensión no son idénticas en respuesta regional.', decision: 'No contar prensa como sustituto completo de la extensión ni del curl.' },
  { code: 'F15', kind: 'f2026', title: 'Varovic et al., 2025. Muscle length and regional hypertrophy.', urls: ['https://pubmed.ncbi.nlm.nih.gov/40570881/'], scope: 'Doce estudios. Consulta declarada: resumen completo.', synthesis: 'Diferencias medias pequeñas, con limitaciones.', decision: 'Evitar «más estiramiento siempre gana».' },
  { code: 'F16', kind: 'f2026', title: 'Wolf et al., 2025. Lengthened partials vs full range of motion.', urls: ['https://pubmed.ncbi.nlm.nih.gov/39959841/', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11829627/'], scope: 'Ensayo: 30 personas entrenadas, 8 semanas, un brazo con cada método, ocho ejercicios de torso y siempre hasta el límite. Texto abierto: leídos el resumen, el protocolo y los límites, 16/12/2026.', synthesis: 'Bíceps y tríceps engordaron parecido con el recorrido completo y quedándose en la mitad estirada. No se midieron pecho, espalda ni pierna.', decision: 'El recorrido completo y controlado sigue siendo lo normal: no se cambia por parciales ni se dice que den igual en cualquier ejercicio.' },
  { code: 'F17', kind: 'f2026', title: 'Plotkin et al., 2023. Hip thrust and back squat… gluteus hypertrophy.', urls: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC10593473/'], scope: 'Ensayo en principiantes. Consulta declarada: resumen, resultados y discusión.', synthesis: 'Crecimiento glúteo parecido; la mayor señal EMG del hip thrust no predijo más crecimiento. Ninguno cubre por sí solo el trabajo específico de isquios.', decision: 'Hip thrust opcional; curl femoral aparte.' },
  { code: 'F18', kind: 'f2026', title: 'Krause Neto et al., 2025. Resistance training and gluteus maximus hypertrophy.', urls: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC12018462/'], scope: 'Revisión. Consulta declarada: resumen y fragmentos.', synthesis: 'Varias extensiones de cadera pueden desarrollar el glúteo mayor.', decision: 'Sin ejercicio obligatorio ni dosis redundantes.' },
  { code: 'F19', kind: 'f2026', title: 'Triceps surae hypertrophy: standing vs seated calf raise, 2023.', urls: ['https://pubmed.ncbi.nlm.nih.gov/38156065/'], scope: '14 adultos no entrenados, 12 semanas, resonancia. Texto completo, leído el 15/12/2026.', synthesis: 'De pie, el gemelo creció mucho más (+12 % la parte de fuera, frente a +2 % sentado); el sóleo, parecido.', decision: 'Mantener elevación de talones de pie y sentado.' },
  { code: 'F20', kind: 'f2026', sameAs: 'R2', title: 'Superset Versus Traditional Resistance Training Prescriptions, 2025.', urls: ['https://pubmed.ncbi.nlm.nih.gov/39903375/'], scope: '19 estudios, muchos de efectos agudos. Consulta declarada: resumen. Comprobado el 16/12/2026 por su DOI: es la misma publicación que R2.', synthesis: 'Posible ahorro de tiempo con más esfuerzo percibido; evidencia longitudinal limitada.', decision: 'Superseries opcionales con los controles de la 1.3.' },
  { code: 'F21', kind: 'f2026', title: 'Enes et al., 2025. How Slow Should You Go? Repetition tempo.', urls: ['https://pubmed.ncbi.nlm.nih.gov/42709703/'], scope: '14 estudios. Consulta declarada: resumen.', synthesis: 'Diferencias globales pequeñas entre tempos.', decision: 'No imponer excéntricas lentas; el tiempo por repetición solo se usa para estimar la duración.' },
  // ───── Encargo 4 (15/11/2026): experiencia, vuelta tras pausa, anatomía y plataforma. Consulta declarada por la
  // investigación del encargo; el entorno de desarrollo de Forja no abrió estos textos.
  { code: 'S01', kind: 's2026', sameAs: 'F01', title: 'ACSM 2026. Resistance Training Prescription… An Overview of Reviews (misma publicación que F01 y E1).', urls: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/', 'https://doi.org/10.1249/MSS.0000000000003897'], scope: 'Consulta declarada: texto completo; apartados de individualización, progresión y limitaciones.', synthesis: 'Adaptar a objetivos, experiencia y rendimiento; ningún número de series ni etiqueta garantiza la mejor rutina individual; el fallo no es obligatorio.', decision: 'La experiencia es una autodescripción que no añade series ni sube de nivel sola; elegir «Avanzado» no cambia la dosis.' },
  { code: 'S02', kind: 's2026', title: 'Does Taking a Break Matter? Continuous vs periodic resistance training, 2024.', urls: ['https://pubmed.ncbi.nlm.nih.gov/39364857/', 'https://onlinelibrary.wiley.com/doi/10.1111/sms.14739'], scope: 'Consulta declarada: resumen indexado y fragmentos de resultados (no el artículo completo). Personas inicialmente no entrenadas.', synthesis: 'Un periodo sin entrenar redujo adaptaciones y al reanudar se recuperaron con rapidez. No permite asegurar cuánto tardará una persona concreta.', decision: 'La vuelta gradual es una propuesta prudente y aceptable (4 días válidos, prolongable), no una regla validada; sin porcentaje de carga tras la pausa.' },
  { code: 'S03', kind: 's2026', title: 'NSCA/CSCCa, Safe Return to Training, consenso de 2019.', urls: ['https://www.nsca.com/about-us/position-statements/safe-return-to-training/'], scope: 'Consulta declarada: resumen oficial. Excepción de antigüedad: trata transiciones tras inactividad en deportistas universitarios.', synthesis: 'Apoya una transición prudente tras la inactividad.', decision: 'No se trasladan sus porcentajes, pruebas ni calendario como receta general.' },
  { code: 'S04', kind: 's2026', title: 'OpenStax, Anatomy and Physiology 2e (11.5 y 11.6), anatomía funcional.', urls: ['https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs', 'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs'], scope: 'Consulta declarada: texto de ambas secciones. Anatomía de referencia, no un estudio sobre qué ejercicio hace crecer más.', synthesis: 'Orienta regiones y acciones musculares.', decision: 'El esquema muscular muestra papeles (principal, colabora, estabiliza) sin porcentajes de activación ni mapas de recuperación.' },
  { code: 'T01', kind: 's2026', title: 'Screen Wake Lock API (MDN y W3C).', urls: ['https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API', 'https://www.w3.org/TR/screen-wake-lock/'], scope: 'Documentación técnica.', synthesis: 'Detectar disponibilidad, gestionar rechazo y liberación y volver a pedirlo al recuperar visibilidad.', decision: '«Pantalla encendida» es una preferencia que depende del navegador y del sistema, no una garantía.' },
  { code: 'T02', kind: 's2026', title: 'WebKit: web push para apps añadidas a la pantalla de inicio (iOS/iPadOS).', urls: ['https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/'], scope: 'Documentación técnica.', synthesis: 'El soporte de push no equivale a un temporizador local preciso mientras iOS suspende una PWA.', decision: 'Forja sigue siendo local, sin push; no promete avisos exactos con la pantalla bloqueada.' },
  { code: 'FORJA', kind: 'forja', title: 'Decisión práctica de Forja.', urls: [], scope: 'No es una fuente externa: valor inicial de la app, revisable.' },
  ...SOURCES_17,
]

export const SOURCE_BY_CODE: Record<string, SourceEntry> = Object.fromEntries(SOURCES.map((s) => [s.code, s]))

export const SCOPE_NOTE = 'Son principios generales: no dicen cuánto vas a crecer tú ni certifican que una rutina sea la mejor.'

/** Dos siglas que salen al entrenar o en Progreso, para explicarlas en el sitio. */
export const TERMS = {
  rir: 'Si con la misma técnica te saldrían otras dos, marca 2. Si no te saldría otra, marca 0. Si dudas, déjalo en blanco.',
  rm: '1RM es el peso con el que te sale una repetición y ninguna más. La app no te pide probarlo: lo calcula a partir de tus series y puede fallar varios kilos.',
} as const
