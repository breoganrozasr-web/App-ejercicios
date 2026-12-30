# Evidencia científica y reglas de Forja

Vigente hoy: app **1.13.1**, motor **2.6.1** (17 de diciembre de 2026, `src/domain/engine/params.ts`). La 2.6.0 y la 2.6.1 cambian las sugerencias de peso; lo que propone el generador es lo mismo que en la 2.4.0 (`PROPOSAL_VERSION`).
Las rutinas guardadas conservan la versión del motor con la que se crearon (`engineVersion` y `plan` en cada versión de rutina): las reglas nuevas solo se aplican a propuestas y versiones nuevas aceptadas; las sesiones pasadas no cambian.

## Cómo leer este documento

**Cuatro cosas que no son lo mismo.** Cada regla lleva la marca de lo que es:

| Marca | Qué es | Qué no es |
|---|---|---|
| 🔬 Observado | Lo que midió un estudio, con su muestra y sus límites | Una orden para la app |
| 🧭 Interpretación | Lo práctico que se puede sacar de varios resultados | Algo demostrado con esa cifra exacta |
| ✏️ Regla de Forja | Una decisión editorial o de producto. Se puede cambiar | Ciencia |
| ❓ Hipótesis | Algo sin resolver. Se vigila y ninguna regla depende de ello | Un hecho |

**Qué sigue en pie.** En los apartados antiguos, cada regla lleva su estado:

| Marca | Estado |
|---|---|
| ✅ | Vigente tal cual |
| 🔁 | Vigente con cambios: manda la regla RV que se indica |
| ⛔ | Sustituida o retirada: se conserva por historia y ya no se aplica |

**Confianza.** Alta, media o baja se refiere a lo que apoya la regla, no a la cifra. «Decisión» quiere decir que la cifra la puso la app y no hay un estudio que la respalde. No es un GRADE formal.

**Versión.** La de la app y la del motor desde las que la regla vale así.

**Códigos.** Las fuentes se citan con el código del apartado en el que entraron: D y V (16/12), S con un número suelto (15/12), S01 a S04 (1.5), E (motor 2) y A, G, I, K, L y N (motor 1). M1 y R1 son fuentes en unos apartados y reglas en otros: en la tabla de abajo, esas van por autor.

**Qué se ha leído.** De ningún estudio consta una lectura íntegra, línea a línea. Cada fuente dice su alcance: solo el resumen, unos apartados del texto abierto o una página consultada con una herramienta. No hay revisión por pares, ni de un entrenador, ni clínica.

## Reglas vigentes

| Regla | Qué hace hoy la app | Versión (app · motor) | Tipo | Fundamento | Confianza | Referencia |
|---|---|---|---|---|---|---|
| | **Subir, repetir o bajar el peso** | | | | | |
| RV01 | Propone el siguiente peso solo si están hechas todas las series previstas, todas llegan arriba del rango y consta el margen pedido en todas. El salto es el de tu material | 1.11 · 2.5.0 | ✏️ sobre 🔬 | Subir repeticiones y subir peso sirvieron las dos. Esta regla exacta no se ha ensayado: no se puede decir que sea mejor que otras | Media en la dirección; baja en la regla | D19, E10 |
| RV02 | Si no consta el margen, el salto pasa del 10 % o hoy llegas más justo, se queda el peso y el siguiente va en un botón aparte | 1.11 · 2.5.0 | ✏️ | El margen es una estimación con error. El 10 % es un aviso de la app, no un límite de seguridad | Decisión | D12, D13 |
| RV03 | Un margen anotado por debajo del objetivo manda sobre los vacíos. Con un 0 anotado no se sube solo | 1.11 · 2.5.0 | ✏️ sobre 🧭 | No hace falta llegar al límite para progresar | Media | D10, D11 |
| RV04 | Por debajo del rango en todas las series, se anoten kilos, lastre, ayuda o nada: un día suelto se repite y se dice qué tuvo de distinto (descanso, máquina, series, molestia o dificultad). Con dos o más seguidos comparables, se dice cuántos van y se sugiere un paso más fácil (menos peso o lastre, más ayuda u otra variante) o descansar más. Ese paso va siempre aparte: nunca se aplica solo | 1.13 · 2.6.0; completada en 1.13.1 · 2.6.1 | ✏️ | Un dato suelto no es una tendencia. El «dos o más» es de la app | Decisión | — |
| RV05 | Si molestó la última vez, o la última vez en ese rango, no se propone ningún peso. Si molesta hoy, lo que queda se vacía de kilos y el que elijas vale para las siguientes. El peso de antes se enseña como historia | 1.11 · 2.5.0; ampliada en 1.13 · 2.6.0 y en 1.13.1 · 2.6.1 | ✏️ | Prudencia, no un diagnóstico | Decisión | — |
| RV06 | Un ejercicio sin hacer 21 días o más: sin peso propuesto. Se enseña el último con su fecha | 1.11 · 2.5.0 | ✏️ | Ningún estudio da un día de corte. **No se afirma que a los 21 días se pierda una cantidad de fuerza o de músculo** | Decisión | Contexto: S02, S03, L4 |
| RV07 | Ejercicio reciente, pero ese rango lleva 21 días o más sin hacerse con esa máquina: tampoco se propone. «Usar último peso» lo pone si tú quieres, y no se sube hasta tener una vez reciente con la que comparar | 1.13 · 2.6.0 | ✏️ | La misma prudencia que RV06, rango a rango | Decisión | Contexto: D05 |
| RV08 | Otro rango u otra máquina: los kilos no se trasladan | 1.11 · 2.5.0 | 🧭 | Al mismo porcentaje del máximo salen repeticiones muy distintas según el ejercicio | Alta para no usar una tabla fija | D05 |
| RV09 | Con pesos distintos en las series, u objetivos distintos por serie, cada una lleva su cuenta | 1.5 · 2.3.0 y 1.11 · 2.5.0 | ✏️ | Comparar solo lo comparable | Decisión | — |
| RV10 | Tres veces comparables sin mejorar, en días distintos y sin 21 días de pausa por medio: invita a revisar una sola cosa | 1.11 · 2.5.0; ajustada en 1.13 · 2.6.0 | ✏️ | Es un aviso, no un diagnóstico | Decisión | — |
| RV11 | El ✓ guarda de un toque lo propuesto o lo escrito, con las repeticiones que hiciste en esa serie si el peso no cambia. Una opción no se guarda sin tocarla antes, y lo que borras se queda en blanco | 1.6 · 2.3.1; ajustada en 1.11 y 1.13 | ✏️ | Diseño | Decisión | — |
| | **Repeticiones y margen** | | | | | |
| RV12 | Para músculo, 8–12 en multiarticulares y 10–15 o 12–20 en el resto. Para fuerza, 4–6, 5–8 o 6–10 en los básicos, según la experiencia | 1.2 · 2.0.0 | ✏️ sobre 🔬 | El peso alto da más fuerza. Para músculo sirven rangos muy distintos si la serie cuesta; ninguno de estos ha ganado a otro | Alta en fuerza; media en músculo; baja para elegir la cifra | D01, D02, D06 |
| RV13 | Preferencia opcional de 6–8, 8–10 u 8–12 en multiarticulares con peso. En superserie, solo si marcas ese ejercicio; su pareja no cambia. No toca bloques, fuerza, objetivos por serie ni lo que pusiste tú. La vista previa avisa si el peso lo vas a tener que elegir tú (RV05 y RV07) | 1.12 · 2.5.1; superseries en 1.13 · 2.6.0; aviso en 1.13.1 | ✏️ | Es comodidad: no hay un rango ganador | Media | D02, D04, D07, D08 |
| RV14 | Margen pedido (RIR): 3–4 aprendiendo, 2–3 en los básicos y 1–3 en los accesorios. Nunca se pide el fallo | 1.2 · 2.0.0 | 🧭 | Acercarse al límite no es llegar. Parar antes no es siempre mejor: con el mismo volumen, su ventaja en fuerza incluye el cero | Media | D10, D11, D09, V03 |
| RV15 | Anotar el margen es opcional. Un vacío es «no se sabe»: ni se inventa ni se calcula a partir de los kilos | 1.0 · 1.0.0; ajustada en 1.11 · 2.5.0 | ✏️ sobre 🔬 | El primer día el error medio fue de 1,2 a 4,6 repeticiones | Media | D12, D13 |
| RV16 | Recorrido completo y controlado como opción general. Las parciales no se proponen | 1.2 · 2.0.0; texto matizado en 1.13 | 🧭 | Con parciales estiradas, bíceps y tríceps engordaron parecido. Pecho, espalda y pierna no se midieron en ese ensayo | Baja-media | D21, E13, S6 |
| RV17 | Velocidad controlada, sin cadencias lentas obligatorias | 1.2 · 2.0.0 | 🧭 | Entre lento y rápido, la diferencia es pequeña y dudosa, y el tiempo bajo tensión no cambió los resultados de forma clara | Media | D20, D01 |
| | **Series, días y descanso** | | | | | |
| RV18 | Series directas por semana que propone SOLA en pecho, espalda, cuádriceps e isquios: de 6 a 8 desde cero o de vuelta, de 8 a 12 con experiencia; con objetivo general, hasta 6 u 8. **No es un máximo, ni un mínimo, ni una cantidad óptima** | 1.8 · 2.4.0 | ✏️ sobre 🔬 | Más series dan más, cada vez menos. No hay una cantidad semanal que sea la mejor para todos | Media en la tendencia; baja en la cifra | D14, D01, D16 |
| RV19 | Un adulto puede poner más cuando quiera. Al guardar se ven las series por semana, los días, el reparto y los minutos, y nada lo impide. Decir que eres avanzado no suma series | 1.13 · 2.6.0 | ✏️ | Deportistas con 1,5 veces las series no mejoraron más, pero ya partían de muchas | Baja-media | D15, D24 |
| RV20 | Revisión de un músculo: junta cuatro semanas (series directas y de ayuda, días, evolución, series cumplidas, tiempo, dificultad y molestias) y dice si mantener, una más, una menos o que faltan datos. «Una más» pide que todo lo comparable esté parado, con al menos el 90 % de las series hechas y sin molestias ni días muy duros. Si un ejercicio molestó, «una menos» empieza por él y «una más», por otro. Siempre con vista previa | 1.13 · 2.6.0; por dónde empezar, en 1.13.1 | ✏️ | Las cifras (cuatro semanas, tres veces, 80 % y 90 %) son de la app. No estima fatiga, recuperación ni crecimiento, y no suma por tiempo libre, nivel ni semanas | Decisión | Contexto: D14, D24 |
| RV21 | Una serie cuenta entera para el músculo que mueve. Donde solo ayuda se enseña aparte y vale media en los cálculos | 1.2 · 2.0.0; mapa 3 desde 1.6 · 2.3.1 | 🧭 | Contarlas así fue lo que mejor ajustó. El 0,5 es un supuesto de los autores | Media | D14 |
| RV22 | Por lados: tres por lado son 3 series. Tres de un lado y dos del otro son 2 completas y 1 de un solo lado, que se enseña aparte. Los minutos calculados cuentan igual, y la sesión guardada dice de qué lado es cada una | 1.11 · 2.5.0; ajustada en 1.13 · 2.6.0 y en 1.13.1 | ✏️ | Es una manera de contar. Lo guardado por lado no se toca | Decisión | — |
| RV23 | Dos días por músculo si se puede; si solo sale uno, se dice. Propone sola 3, 4 o 5 sesiones según la experiencia; seis, solo si las eliges | 1.2 · 2.0.0 y 1.8 · 2.4.0 | 🧭 | Con las mismas series, repartir en más días cambia poco el músculo y algo más la fuerza | Media | D14, E7 |
| RV24 | Descansos de partida: 180 s en los básicos de fuerza, 120–150 en multiarticulares, 90 en accesorios y 60 en abdomen, con +30 y +60 | 1.2 · 2.0.0 y 1.4 · 2.2.0 | 🧭 | Más de un minuto parece algo mejor para el músculo. Para la fuerza no hay un ganador claro | Baja-media | D17, D18 |
| RV25 | Nada depende de cuántas series haces de un músculo EN UNA sesión. Ni el 11 ni el 2 de V01 están programados | 1.2 · 2.0.0 | ❓ | Son estimaciones de un modelo, con un criterio elegido por sus autores. Ver «Para vigilar» | Baja | V01 |
| RV26 | El día cabe en tus minutos. Si sobra tiempo se completa con básicos hasta un punto, y lo que siga sobrando se dice: no hay que llenarlo | 1.8 · 2.4.0 | ✏️ | Producto | Decisión | — |
| RV27 | Primero lo que más pide o más te interesa | 1.0 · 1.0.0 | 🧭 | El orden importa en fuerza y poco en músculo | Alta en fuerza; baja en músculo | D01 |
| | **Elegir ejercicios** | | | | | |
| RV28 | Máquinas, poleas, mancuernas y barra valen igual: se elige por material, cobertura y estabilidad | 1.0 · 1.0.0 | 🧭 | Máquinas y pesas libres dan resultados parecidos | Media | D01, E8 |
| RV29 | En la propuesta no falta un grupo grande sin decirlo, cada día lleva al menos tres ejercicios y los movimientos que piden práctica o un anclaje no salen solos | 1.8 · 2.4.0 | ✏️ | Cobertura | Decisión | — |
| RV30 | Gemelo de pie y sentado, femoral sentado y tumbado, tríceps sobre la cabeza y en polea, cuando hay sitio | 1.8 · 2.4.0 | 🧭 | Ensayos de 12 semanas con pocas personas | Baja-media | S6, S7, Maeo 2021 y 2023 |
| RV31 | Sin pesas se avanza con repeticiones y variantes más difíciles. Si no hay con qué tirar, se dice | 1.2 · 2.0.0 | 🧭 | Estudios pequeños, sobre todo con flexiones | Baja-media | I3–I6 |
| | **Aprender, volver y avanzar** | | | | | |
| RV32 | Los primeros 4 días válidos, la mitad de las series y margen 3–4 | 1.2 · 2.0.0 y 1.3 · 2.1.0 | ✏️ | Nadie ha validado ese 4 | Decisión | Contexto: D12, D13 |
| RV33 | 21 días sin entrenar: se OFRECE volver con 4 días de media dosis. Si dices que no, no cambia nada | 1.3 · 2.1.0 y 1.5 · 2.3.0 | ✏️ | Prudencia; tampoco mide ninguna pérdida | Decisión | S02, S03 |
| RV34 | Revisión de fase con 12 días válidos, 42 días y dos ejercicios de referencia. La serie de más solo se ofrece si los datos de ese músculo la apoyan, hasta cuatro por ejercicio. Si no se ofrece, se dice por qué | 1.3 · 2.1.0; ajustada en 1.13 · 2.6.0 y en 1.13.1 | ✏️ | Ni 12 días ni seis semanas convierten a nadie en intermedio | Decisión | — |
| RV35 | Tres cosas separadas: la experiencia que declaras, los días que consta que has hecho el ejercicio (cuatro son una referencia de familiaridad) y lo que confirmas tú. Ninguna certifica la técnica, y la preferencia de repeticiones no confirma nada por ti | 1.13 · 2.6.0 | ✏️ | Repetir un movimiento no demuestra que se haga bien | Decisión | — |
| | **Técnicas y superseries** | | | | | |
| RV36 | Descendentes y rest-pause, apagadas. Solo se ofrecen si las pides, en aislamientos estables que hayas confirmado | 1.3 · 2.1.0 | ✏️ sobre 🔬 | Ahorran tiempo y no está claro que den más. D25 y D26 no coinciden en la fuerza | Media | D22, D25, D26 |
| RV37 | Superseries de grupos distintos para ahorrar tiempo; las del mismo músculo, solo a mano | 1.3 · 2.1.0; texto matizado en 1.13 | 🧭 | Sesiones más cortas, con más esfuerzo percibido. **No todas las parejas valen igual**: con movimientos parecidos se hace menos trabajo | Media en el tiempo; baja a la larga | D23 |
| RV38 | Un bloque o una superserie solo se comparan con otros iguales, y un bloque no se convierte en series normales | 1.3 · 2.1.0 | ✏️ | Comparar solo lo comparable | Decisión | — |
| | **Contar y guardar** | | | | | |
| RV39 | Una sesión pasada nunca se recalcula. Rutinas y sesiones conservan la versión del motor y el mapa muscular con los que se hicieron | 1.0 · 1.0.0 | ✏️ | Respeto a los datos | Decisión | — |
| RV40 | Récords del mismo ejercicio. Máximo estimado solo en multiarticulares con barra o mancuernas, de 1 a 10 repeticiones, y nunca en menores | 1.0 · 1.0.0 | 🧭 | El cálculo empeora cuantas más repeticiones | Baja para una persona | K1, K2 |
| RV41 | Calorías: un rango aproximado, y solo si has puesto tu peso | 1.1 · 1.0.0 | 🧭 | Son medias de grupo | Baja | N1 |
| RV42 | Calentamiento de 1 a 4 series crecientes, con pocas repeticiones, que no cuentan como trabajo | 1.1 · 1.0.0 | 🧭 | Estudios pequeños que no coinciden del todo | Baja | N4 |
| RV43 | Cómo llegas hoy (opcional): con poco sueño, poca energía o muchas agujetas no se pone la subida y puedes quitar una serie | 1.1 · 1.0.0; ajustada en 1.11 · 2.5.0 | ✏️ | En deportistas, lo que uno nota refleja bien la carga. Los umbrales son de la app | Baja-media | N2, N3 |
| | **Salud, menores y lo que no existe** | | | | | |
| RV44 | Con un aviso de salud no se genera rutina ni se propone subir. Apuntar se puede siempre | 1.0 · 1.0.0 | ✏️ sobre 🧭 | Prudencia. No sustituye una revisión médica | Decisión | Riebe 2015, PAR-Q+, Mottola 2019, ACOG 2020 |
| RV45 | Menos de 14 años, sin programa automático. De 14 a 17, uno propio y supervisado, sin máximos ni fallo | 1.0 · 1.0.0 | 🧭 | Supervisión cualificada, técnica primero y progresión gradual | Media | G1–G4, E14 |
| | **Adaptación a la persona (1.20)** | | | | | |
| RV47 | «Normalmente terminas en…»: mediana y mitad central de tres a diez veces creíbles del mismo día, o tu ritmo en cinco o más. Sin él, la cuenta general | 1.20 · 2.6.1 | ✏️ | Estadística sencilla que aguanta un día raro. No es un hallazgo sobre entrenamiento | Decisión | — |
| RV48 | Tres días iguales no son un estancamiento. Se dice qué ha cambiado (peso, repeticiones, esfuerzo, técnica dicha por ti) y se dan cosas que mirar; añadir series no es una de ellas | 1.20 · 2.6.1 | ✏️ sobre 🧭 | El progreso es irregular y hay varias causas posibles; ninguna fuente leída da un número de días que lo demuestre | Baja | L1, L2, N2, N5 |
| RV49 | Cambiar de variante es lo último que se ofrece, tras seis días comparables sin mejorar | 1.20 · 2.6.1 | ✏️ sobre 🧭 | Una variación ordenada puede ayudar; cambiar mucho y sin orden puede estorbar (N5). Los seis días son decisión de la app | Baja | N5 |
| RV50 | Cómo vienes llegando: tus últimas cuatro respuestas frente a las tuyas de antes. Sin porcentajes ni diagnóstico | 1.20 · 2.6.1 | ✏️ sobre 🧭 | En deportistas, lo que uno nota siguió la carga mejor que muchas medidas objetivas (N2). Los umbrales son de la app | Baja | N2 |
| RV46 | No hay tipo de fibras, «músculo ganado», «daño», recuperación en %, «volumen inútil» ni una nota única | — | ✏️ | Nada de lo leído permite medirlo con lo que se apunta aquí | — | D03, D07, D08 |
| RV51 | Básicos repartidos por los días reales de la semana, en círculo. Ninguno cae dos días seguidos si no se ha pedido; si se pide una frecuencia que obliga, el día pegado es de técnica, se dice y se ofrecen otros repartos | 1.22 · 2.7.0 | ✏️ | Decisión de programación. **No hay ninguna separación de 48 o 72 horas programada como ley**: los ensayos no vieron diferencias | Baja-media | D28, D29 |
| RV52 | Cuántos días por básico (solos): sentadilla 1–3, press 2–3, tirón 2–3, rumano 1–2 y desde el suelo 1. Un día pesado y otro moderado; con tres, dos pesados. De bisagra, uno pesado como mucho | 1.22 · 2.7.0 | ✏️ sobre 🔬 | Alternar exigencias dio algo más de fuerza en entrenados, rozando el cero. La encuesta describe costumbres, no eficacia | Baja-media | D30, D31 |
| RV53 | Una prioridad suma como mucho 4 series sobre lo que saldría sin ella, nunca deja menos, y no se acepta si quita más de dos series ajenas por cada una que da. Si no suma, se adelanta su sitio y se explica | 1.22 · 2.7.0 | ✏️ | Son cifras de Forja. El orden favorece la fuerza de lo que va primero; en músculo, poco | Decisión | D01, D14 |
| RV54 | «Avanzado» no suma nada. Abre ajustes y, con tres semanas enteras o más, parte de la mediana de tus series y deja sitio para un 20 % más, sin pasar de 16; si vienes cansado, no sube | 1.22 · 2.7.0 | ✏️ sobre 🔬 | Un 20 % sobre lo propio fue mejor que una cifra común; mantener unas 12 series funcionó como 19 o 25 | Baja-media | D32, D33 |
| RV55 | Sin material, isquios con el puente de talones lejos y, si el suelo desliza, el curl con los talones. Cuentan como serie directa con aviso de poca carga | 1.22 · 2.7.0 | ✏️ sobre 🔬 | Activan el músculo; no se ha medido que lo hagan crecer como un curl con peso | Baja | D34 |

Las 38 plantillas son propuestas editoriales con su propia dosis: no las recorta ninguna de estas cifras y ninguna se ha ensayado como conjunto.

### Para vigilar: hipótesis sin ninguna regla

| ❓ | Qué se sabe | Por qué no es una regla |
|---|---|---|
| Series por SESIÓN (V01) | 🔬 Más series por sesión dan algo más, cada vez menos. El modelo deja de ver una ventaja clara hacia 11 series **fraccionadas** (las de ayuda cuentan media) para músculo y hacia 2 **directas** para fuerza | Son dos maneras distintas de contar y no se pueden comparar entre sí. Dependen de un criterio elegido por los autores, que piden cautela: faltan datos con muchas series y otro valor para las de ayuda movería las cifras. No son un límite, un máximo, un mínimo ni una recomendación |
| 20–30 repeticiones para el brazo (V02) | 🔬 201 personas sin experiencia. Flexión de codo a una mano, cuatro series hasta el límite, tres días por semana y seis semanas: el brazo engordó ~0,30 cm con 20–30 y ~0,20 cm con 8–12 | Un músculo, un ejercicio, gente que no entrenaba y siempre al límite, cosa que la app no pide. No se extrapola a otros músculos ni a personas entrenadas, no coincide con otros trabajos (D02) y el generador no cambia |
| Parciales con el músculo estirado (D21) | 🔬 30 personas entrenadas, ocho semanas, un brazo con cada método: bíceps y tríceps engordaron parecido | Solo se midieron flexores y extensores del codo, en ocho ejercicios de torso llevados al límite. Los autores dicen que no está claro que valga para todos los músculos |
| La doble progresión de Forja | Las dos maneras de progresar sirvieron en D19 (piernas, ocho semanas) | Nadie ha comparado esta regla con otra |
| Dos series o tres con todo lo demás igual | D16 comparó 1, 3 y 5 por ejercicio | Falta el ensayo de justo dos frente a tres en gente entrenada |
| Agrupar técnicas y fuerza | D25 y D26 no coinciden | Agrupan los métodos de forma distinta |
| La mejor cifra para una persona concreta | Nada de lo leído la da | — |

D04, D09, D20, D27, V01, V02 y V03 no son de acceso abierto: de ellos solo se ha leído el resumen.

## Revisión del 30 de diciembre de 2026 (1.22): los motores, tras la auditoría independiente

Regla a regla. «Certeza» habla de la evidencia, no de si el código funciona: eso está en [PRUEBAS.md](PRUEBAS.md). Ninguna regla de esta tabla se ha ensayado como tal.

| Tema | Regla anterior | Problema | Regla nueva | Justificación y tipo | Fuente | Certeza | Limitaciones |
|---|---|---|---|---|---|---|---|
| Básicos de powerbuilding | Pesados alternos por el número de sesión: rodilla y empuje, cadera y tirón | En torso/pierna de 4 días, 30 de 35 calendarios sin press ni bisagra pesados, y un jalón a 5–8 en su lugar | Se eligen por semana: los que diga la persona (hasta 4) o sentadilla, press y rumano. Cada uno, un día pesado; sentadilla, press y tirón elegidos, otro moderado | 🧭 La fuerza es específica de lo que se practica. El reparto exacto es **decisión de programación** | D01, D30, D31 | Media en la especificidad; baja en el reparto | Las cifras de la encuesta describen a quien compite |
| Peso muerto convencional | Nunca salía | Quien lo quería no podía pedirlo | Solo si se pide, y con experiencia. Ese día se añade curl femoral | **Preferencia de la persona.** Trabaja sobre todo glúteo y espalda; a los isquios les falta flexión de rodilla | Mapa muscular 3 | Media | Forja no comprueba la técnica |
| Días seguidos en fuerza | Básicos en rueda, sin mirar el calendario | 35 de 35 calendarios repetían alguno pesado en días seguidos | Se busca el reparto con menos repeticiones seguidas, también de domingo a lunes | **Decisión de programación**: no llegar cansado al mismo levantamiento. **Evidencia en contra de presentarlo como ley** | D28, D29 | Baja-media | Ensayos pequeños, de 7 y 12 semanas, con cargas moderadas |
| Pesado, moderado y técnica | Todo igual de pesado | No distinguía la exigencia | Fuerza: 4–6, 6–8 y 3–5 con RIR 4–5. Fuerza y músculo: 5–8 y 8–10 | 🔬 Alternar dio algo más de fuerza en entrenados (0,61; 0,00 a 1,22) y nada en músculo | D30 | Baja-media | El margen toca el cero. Los rangos son de Forja |
| Prioridad muscular | Subía el punto de partida, pero al rellenar el tiempo todos llegaban a 12 | 30 de 35 propuestas idénticas con prioridad de espalda. Con hombro delantero y glúteos no hacía nada | Primero lo que se pide, su sitio antes en la sesión y un trabajo propio para glúteo y hombro delantero. Si ya está en el tope, se dice | 🧭 El orden y el volumen influyen; **la cifra es decisión** | D01, D14 | Baja | 12 series no es un máximo biológico: es donde se para la app sola |
| Avanzado | Lo mismo que intermedio, sin decirlo | Parecía que servía para algo | Lo dice, abre ajustes y parte de tu historial si lo hay | 🔬 Extrapolación de dos ensayos pequeños de pierna | D32, D33 | Baja-media | D32 perdió a casi la mitad; D33 se leyó en resumen |
| Isquios sin material | Puente de glúteo, sin series directas | A24, A25 y A26 con cero series | Puente con los talones lejos, dos días | 🔬 Extrapolación: se midió activación, no crecimiento | D34 | Baja | Poca carga. La espalda en casa sin material sigue sin solución segura |

### Reglas que parecían incoherentes

| Diferencia | Qué se ha decidido | Motivo |
|---|---|---|
| Descanso de 120 s a medida y 150 s en plantillas | **Se mantiene** | Los dos superan el minuto a partir del cual no se ve una ventaja clara (D17, D18). Lo hecho a medida tiene que caber en tus minutos; la plantilla trae su propia duración. En los básicos pesados son 180 s en las dos, y siempre están +30 y +60 |
| Híbrido equilibrado: lo mismo con 3 que con 4 días | **Se mantiene** | Son 2 de pesas y 2 de cardio. Con 3 días, uno lleva las dos cosas; con 4, cada una tiene el suyo. El día de más separa, no añade |
| Prioridad estética del híbrido | **Se cambia** | Solo cambiaba el motor. Ahora, si no se ha marcado ningún músculo, da prioridad a hombro lateral, bíceps y tríceps |
| Duración: a medida nunca pasa del tiempo; una plantilla puede pasar un 5 % y seguir encajando | **Se mantiene, pero se dice** | Antes, una de 62 minutos ponía «Cabe en 60 min». Ahora dice por cuánto se pasa y ofrece la versión corta |
| Rangos de 6–10 en plantillas y 8–12 a medida | **Se mantiene** | Los dos sirven si la serie cuesta (RV12). Con nivel avanzado se elige |

## Revisión del 16 de diciembre de 2026, segunda parte: las decisiones de la 1.13

**Quién hizo qué.** ChatGPT revisó la 1.12 y su informe, y la persona que encarga la app envió ocho decisiones y siete matices. Claude reprodujo cada caso en la 1.12 antes de tocar nada, lo programó y lo probó. No hay ningún artículo nuevo: son los mismos D01–D27 y V01–V03. Todas las cifras de esta tabla son ✏️ reglas de Forja.

| Decisión | Qué hacía la 1.12 | Qué hace la 1.13 | Regla | Prueba (`revision113`) |
|---|---|---|---|---|
| 1 · Tras una molestia no se propone peso | Si molestó en 8–12 y después se hizo 4–6 sin molestia, en 8–12 proponía **subir**. Con un aviso de salud, o en un bloque descendente, el ✓ guardaba el peso que molestó | Cuenta la última vez y la última vez en ese rango. Nada se rellena: el peso de entonces solo se enseña | RV05 | «Decisión 1»; e2e «Molestó en este rango» |
| 2 · Un rango con 21 días sin hacer | Si el ejercicio era reciente, proponía los kilos viejos y hasta ofrecía subir; el ✓ los guardaba aunque hiciera 60 días | Enseña el último con su fecha y deja la casilla vacía. «Usar último peso» es un toque aparte que no marca nada. Sin subida hasta tener una vez reciente | RV07 | «Decisión 2», con 20, 21 y 22 días; e2e «Rango abandonado» |
| 3 · Cada ejercicio, variante, rango y máquina llevan su propia cuenta | Ya era así | Se mantiene, también con el reloj nuevo: si la máquina de hoy lleva 21 días sin usarse, no toma los kilos de otra | RV08, RV09 | «Decisión 2», «otra máquina no presta sus kilos» |
| 4 · Por debajo del rango | Un día malo después de dos buenos salía como «Llevas 3 veces igual» y perdía la opción de bajar | Distingue un día suelto de varios comparables, dice qué cambió y ofrece bajar un paso. Nunca baja sola | RV04, RV10 | «Decisión 4»; e2e «Un día flojo suelto» |
| 5 · Series por lado | Tres izquierdas y dos derechas contaban 3 y no se decía | Cuentan 2 completas y 1 de un solo lado. El resumen y Progreso lo enseñan y explican que cambió la manera de contar; la sesión guardada no se toca | RV22 | «Decisión 5»; e2e «Tres de la izquierda» |
| 6 · 8 y 12 series | El editor dejaba poner más sin decir nada; en la propuesta, el botón de «más trabajo» se apagaba en 16 sin explicarlo | Siguen siendo lo que la app propone sola. Al editar se ve antes la semana: series, días, reparto y minutos. Se avisa al pasarlas y no se impide | RV18, RV19 | «Decisión 6»; e2e «Editar por encima de 12» |
| 7 · Cuatro días no son dominio | Con cuatro días ponía «Conocido», y marcar un ejercicio en la preferencia de repeticiones lo dejaba confirmado | Separa lo declarado, lo hecho aquí y lo confirmado. La preferencia no confirma nada. Lo que ya guardó la 1.12 se respeta | RV35 | «Decisión 7»; e2e «Cuatro días hechos» |
| 8 · Preferencia de repeticiones en superseries | No se podía | Se puede marcar uno. No sale marcado solo, y su pareja, el orden y los descansos no cambian | RV13 | «Decisión 8»; e2e «Preferencia de repeticiones en una superserie» |
| Apartado 3 · Revisar un músculo | Los datos estaban repartidos por varias pantallas | Progreso → el músculo → «semana a semana»: todo junto, con una lectura y el botón para probar una serie más o menos, siempre con vista previa y «Deshacer» | RV20, RV34 | «Apartado 3»; e2e «Pecho semana a semana» |

**Matices en los textos** (Aprender, fichas de fuentes y este documento): D14 no da una cantidad óptima; V01 habla de series por sesión y de dos maneras distintas de contar; en D10 la ventaja de no llegar al fallo incluye el cero con el volumen igualado; V02 es un solo músculo en gente sin experiencia; D21 no midió pecho, espalda ni pierna; D23 no dice que todas las parejas valgan igual; D19 no prueba la regla de Forja. **Ninguno cambia el generador.**

### Repaso del 17 de diciembre (1.13.1): lo que faltaba

Claude volvió a pasar el encargo punto por punto con la 1.13.0 delante. Reprodujo cada caso antes de tocar nada. No hay estudios nuevos ni cifras nuevas sacadas de ellos: todo es ✏️ regla de Forja.

| Decisión | Qué hacía la 1.13.0 | Qué hace la 1.13.1 | Regla | Prueba (`repaso1131`) |
|---|---|---|---|---|
| 1 · Molestia marcada HOY, a mitad del ejercicio | Las series que quedaban seguían proponiendo ese peso y un toque lo guardaba | Se vacían de kilos, el ✓ los pide y el que elijas vale para las siguientes. También en un bloque, y en una hecha que se desmarque o se duplique. Se puede deshacer | RV05 | «Decisión 1»; e2e «Molestia marcada hoy» |
| 4 · Por debajo del rango sin kilos que bajar | Con lastre, ayuda, peso corporal, bandas, la barra vacía o pesos distintos no lo decía: «te faltó margen» o «Llevas 3 veces igual» | Lo dice igual que con kilos y cuenta cuántas van. El paso fácil es menos lastre, más ayuda u otra variante | RV04 | «Decisión 4»; e2e «Por debajo del rango con lastre» |
| 5 · Cada lado | Sin kilos, la sesión guardada no decía el lado; al corregirla, nunca. Los minutos calculados contaban tres por lado como seis | Lo dice siempre, y tres por lado son tres también para el tiempo | RV22 | «Decisión 5»; e2e «De qué lado es cada serie» |
| 2 y 8 · Elegir repeticiones | La vista previa decía «Sigues desde el 18/10» y al entrenar salía «Hace 60 días» | Dice que el peso lo eliges tú si hace 21 días o si molestó | RV13 | «Decisiones 2 y 8»; e2e |
| Apartado 3 | Con un ejercicio que molestaba, «una más» empezaba por él y «una menos», por otro | Al revés, y con un enlace para cambiarlo | RV20 | «Apartado 3»; e2e |
| Apartado 3 · Revisión de fase | Con tiempo de sobra decía «No cabe otra serie en tu tiempo»: el motivo real era que cada ejercicio ya llevaba tres | La ofrece hasta cuatro por ejercicio y, si no, dice el motivo de verdad | RV34 | «Apartado 3»; e2e «Revisión de fase» |

### Los tres relojes de 21 días

Son tres preguntas distintas y por eso hay tres fechas. Cuentan días del calendario local: ni la medianoche ni el cambio de hora suman o quitan uno. **El 21 es una decisión conservadora de la app.** No quiere decir que ese día se haya perdido una cantidad de fuerza o de músculo.

| | Pausa general | Pausa de un ejercicio | Pausa de un rango (1.13) |
|---|---|---|---|
| Pregunta | ¿Llevas tiempo sin entrenar? | ¿Llevas tiempo sin hacer ESTE ejercicio? | ¿Llevas tiempo sin hacerlo con ESTAS repeticiones y esta máquina? |
| Dónde | `program.ts`, `readaptationGapDays` | `progression.ts`, `RETURN_AFTER_DAYS` | `progression.ts`, `range_idle` |
| Desde | El último día válido (al menos el 70 % de las series), de cualquier ejercicio | La última vez que se hizo, aunque la sesión quedara a medias o fuera con otro rango | La última vez que se hizo en ese rango con esa máquina |
| A partir de | 21 días | 21 días (hasta la 1.10, 22) | 21 días |
| Qué hace | Ofrece cuatro días con la mitad de las series. Solo si lo aceptas | No propone peso: enseña el último con su fecha | Lo mismo, y «Usar último peso» si lo quieres |
| Si no quieres | No insiste ni cambia las series | Sigue sin proponer peso hasta que lo hagas una vez | Igual |
| También | — | Corta la racha de días por debajo del rango y el aviso de estancamiento | Igual |
| Fundamento | ✏️ Regla de Forja | ✏️ Regla de Forja | ✏️ Regla de Forja |

## Revisión del 16 de diciembre de 2026, primera parte (1.11 y 1.12): peso, esfuerzo, series y progresión

> **Estado:** las fuentes y la matriz 🔬 siguen siendo las de referencia, con los matices de la 1.13 ya puestos. En la tabla de reglas, cada fila dice si sigue igual.

**Quién hizo qué.** La búsqueda la hizo ChatGPT el 16/12/2026 (revisión dirigida en PubMed, PMC, revistas y repositorios; no es una revisión sistemática ni un GRADE formal) y la entregó como D01–D27 y V01–V03. Claude, el mismo día: 1) buscó cada una por DOI o PMID en Europe PMC para no repetir fichas; 2) abrió el texto de las que son de acceso abierto y leyó los apartados que se indican; 3) comprobó las cifras que se citan aquí. **Lectura íntegra: no consta en ninguna.** No hay revisión por pares, ni de un entrenador, ni clínica. Las muestras de varias revisiones se solapan: no se suman.

Alcance de la consulta de Claude (16/12/2026): **TA** = texto abierto en Europe PMC, leídos los apartados que se dicen; **PÁG** = página del artículo consultada con una herramienta que la resume; **RES** = solo el resumen publicado. «ChatGPT declara» recoge lo que dice el encargo; Claude no puede comprobarlo.

### Equivalencias: ninguna ficha repetida

| Encargo | Ya estaba en la app como | Comprobado por |
|---|---|---|
| D01 | E1 (también F01, S01 de 1.5 y S1) | DOI 10.1249/MSS.0000000000003897 · PMID 41843416 |
| D02 | E2 (F04) | DOI 10.1136/bjsports-2023-106807 · PMID 37414459 |
| D03 | F11 | PMID 41276164 · PMC12927080 |
| D09 | E4 (F05) | DOI 10.1007/s40279-024-02069-2 · PMID 38970765 |
| D11 | E5 (F06, S4) | DOI 10.1080/02640414.2024.2321021 · PMID 38393985 |
| D14 | E3 (F02, S2) | DOI 10.1007/s40279-025-02344-w · PMID 41343037 |
| D17 | E6 (F07, S5) | DOI 10.3389/fspor.2024.1429789 · PMID 39205815 |
| D20 | F21 | DOI 10.1519/JSC.0000000000005302 · PMID 42709703 |
| D21 | F16 | DOI 10.7717/peerj.18904 · PMID 39959841 |
| D22 | R1 | DOI 10.1186/s40798-023-00620-5 · PMID 37523092 |
| D23 | R2 **y F20** | DOI 10.1007/s40279-025-02176-8 · PMID 39903375. Quedaba pendiente saber si R2 y F20 eran la misma: lo son, y F20 ya no se enseña aparte |
| D25 | R3 | DOI 10.1007/s40279-026-02428-1 · PMID 41951916 |
| D26 | R5 | DOI 10.3390/jfmk11010080 · PMID 41718208 |
| V01 | E17 (S12) | PMID 43155272. Ya no es solo un borrador: se publicó el 8/12/2026 |
| D04–D08, D10, D12, D13, D15, D16, D18, D19, D24, D27, V02, V03 | **Nuevas** (16) | DOI o PMID en Europe PMC, salvo D12, D15 y D18, que no están allí y se comprobaron en su página o en el repositorio de su universidad |

### 🔬 Matriz por pregunta: lo observado

| Pregunta | Respuesta breve | Confianza | Muestra y fecha de publicación | Enlace | Sección consultada y alcance | Límites |
|---|---|---|---|---|---|---|
| ¿Qué repeticiones para ganar músculo? | Rangos muy distintos sirven si la serie cuesta. 6–8, 8–10 y 8–12 son opciones prácticas, no una ventaja demostrada de una sobre otra | Media en el principio; baja para elegir una cifra | D02: 119 estudios en la red de músculo, 6/7/2023. D04: 14 entrenados, 9 semanas, 19/8/2025. D07: 7 parejas de gemelos, 13 semanas, 14/12/2026. D08: 8 estudios y 195 personas, 6/10/2026 | [D02](https://doi.org/10.1136/bjsports-2023-106807) · [D04](https://doi.org/10.1152/japplphysiol.00353.2025) · [D07](https://doi.org/10.1186/s13102-026-02343-y) · [D08](https://doi.org/10.3389/fphys.2026.1953601) | D02 y D04: RES. D07: TA, resumen, discusión y límites. D08: TA, resumen, límites y conclusión | D07 no permite decir ni ganador ni equivalencia, no tiene grupo de control, se registró después de hacerse y el grupo de 20 movió más kilos. En D08 todos los intervalos incluyen el cero y no hay datos entre el 53 y el 70 % |
| ¿Y para subir la marca? | Practicar ese levantamiento con mucho peso | Alta | D01: 137 revisiones, 5/3/2026. D02: 178 estudios en la red de fuerza | [D01](https://doi.org/10.1249/MSS.0000000000003897) | D01: leído el 15/12/2026 (copia en PDF). D02: RES | El ejercicio importa: en D04 la ventaja del peso alto salió en el de una articulación y no en el de varias |
| ¿Se pueden pasar los kilos de un rango a otro? | No con una tabla fija: al 80 % salen de media 13,1 repeticiones en prensa (IC 95 % 9,8–17,5) y 8,8 en banca (7,7–10,1) | Alta para no usar una tabla universal | D05: 952 pruebas, 7289 personas, 269 estudios, 4/10/2023 | [D05](https://doi.org/10.1007/s40279-023-01937-7) | TA: resumen, parte de la discusión y límites | Los intervalos son de la media, no de una persona |
| ¿Hay que llegar al límite? | No hace falta. En conjunto, parar antes dio algo más de fuerza dinámica (0,24; IC 0,06 a 0,42), pero **con el volumen igualado el intervalo incluye el cero** (0,21; −0,03 a 0,45): no se puede decir que sea siempre mejor. En músculo, sin diferencia clara (−0,15; IC −0,39 a 0,09). Acercarse al límite y llegar a él son cosas distintas | Media | D10: 20 ensayos, 556 personas, 6/7/2026. D11: 18 entrenados. D09: metarregresión exploratoria, 6/7/2024. V03: 19 entrenados, 19/8/2026 | [D10](https://doi.org/10.1186/s13102-026-01861-z) · [D11](https://doi.org/10.1080/02640414.2024.2321021) · [D09](https://doi.org/10.1007/s40279-024-02069-2) · [V03](https://pubmed.ncbi.nlm.nih.gov/42617172/) | D10: TA, resultados, discusión, límites y conclusión. D11: leído el 15/12/2026. D09 y V03: RES | Son unidades estandarizadas, no porcentajes. D09 sí asocia acercarse al fallo con más músculo, con un RIR reconstruido |
| ¿Es fiable el RIR? | Es una estimación que mejora con la práctica. El primer día el error medio iba de 1,2 a 4,6 repeticiones; se acierta más con 2 que con 4 y en banca que en prensa | Media | D13: 26 personas, seis sesiones en seis semanas, 20/8/2026. D12: 31 entrenados, 10 semanas, 2025 | [D13](https://doi.org/10.1186/s13102-026-01997-y) · [D12](https://doi.org/10.1007/s42978-025-00338-8) | D13: TA, resultados, discusión y conclusión. D12: PÁG | Muestras pequeñas; en D13 la prensa siempre iba primero y todas las series llegaban al fallo, cosa que la app no pide |
| ¿Dos o tres series? ¿Cuántas a la semana? | Una más suele sumar algo, cada vez menos. D14 **no da una cantidad semanal que sea la mejor para todos**, y ninguno de estos estudios compara justo dos con tres | Media en la tendencia; baja en la cifra | D16: 34 hombres entrenados, 1, 3 o 5 series por ejercicio tres días por semana, 8 semanas, enero de 2019. D14: 67 estudios, 2058 personas, 4/12/2025 | [D16](https://pmc.ncbi.nlm.nih.gov/articles/PMC6303131/) · [D14](https://doi.org/10.1007/s40279-025-02344-w) | D16: TA, resumen y límites. D14: leído el 15/12/2026 | En D16 una serie por ejercicio no era una serie semanal por músculo |
| ¿Más series por ser avanzado? | No por defecto. Deportistas con 1,5 veces las series no mejoraron más | Baja-media | D15: 27 hombres deportistas, 10 + 7 semanas, 2026. D24: revisión narrativa, 2/11/2026 | [D15](https://doi.org/10.1007/s42978-026-00387-7) · [D24](https://doi.org/10.3390/jfmk11040454) | D15: PÁG (copia del repositorio de la universidad). D24: TA, resumen y límites | **Partían de unas 40 series semanales por músculo y subieron a unas 60**: no dice nada de pasar de 8 a 12. Potencia solo para diferencias medianas o grandes. El árbol de decisiones de D24 está sin comprobar, según sus autores |
| ¿Cuántos días por músculo? | Con las mismas series, importa poco para el músculo y algo más para la fuerza | Media | D14 | [D14](https://doi.org/10.1007/s40279-025-02344-w) | Leído el 15/12/2026 | El 0,5 de las series en las que el músculo ayuda es un supuesto del modelo |
| ¿Cuánto descanso? | Más de un minuto parece algo mejor para el músculo. Para la fuerza no hay un ganador ni se ha demostrado que dé igual | Baja-media | D17: 9 estudios, 14/8/2024. D18: 21 ensayos (10 en los cálculos), búsqueda del 8/9/2026, 1/12/2026 | [D17](https://doi.org/10.3389/fspor.2024.1429789) · [D18](https://doi.org/10.3389/fphys.2026.2032957) | D17: leído el 15/12/2026. D18: PÁG | En D18 «más» y «menos» son relativos a cada ensayo (de 20 a 300 s). Tren superior 0,12 (−0,60 a 0,85); inferior 0,23 (−0,36 a 0,81) |
| ¿Subir peso o subir repeticiones? | Las dos maneras sirvieron | Media; baja para la regla exacta de la app | D19: lo terminaron 38 personas con experiencia, 8 semanas de pierna, 30/9/2022. E10: resumen | [D19](https://doi.org/10.7717/peerj.14142) · [E10](https://doi.org/10.1055/a-2256-5857) | D19: TA, resumen, participantes y límites | No prueba que la doble progresión de Forja sea mejor que otra regla, ni mide el tren superior |
| ¿Con cuánto peso como poco? | Con poco también se progresa si la serie cuesta; el 20 % del máximo se quedó corto en un ensayo | Media; baja para un corte | D06: revisión narrativa, 12/5/2023. D27: 30 hombres, 12 semanas, 22/3/2018 | [D06](https://doi.org/10.1186/s40798-023-00578-4) · [D27](https://doi.org/10.1080/17461391.2018.1450898) | RES las dos | No hay una frontera universal |
| ¿Despacio, recorrido parcial, técnicas? | Ninguna gana por sistema: lento frente a rápido, 0,09 (−0,04 a 0,22) a favor de lo rápido. Las parciales con el músculo estirado dieron en D21 un resultado parecido al recorrido completo **en bíceps y tríceps**, lo único que midió en músculo. Las descendentes y las superseries ahorran tiempo, con más esfuerzo percibido en las superseries, y **no todas las parejas valen igual**: en D23, con músculos contrarios salieron más repeticiones (0,68; 0,20 a 1,17) y con movimientos parecidos, menos trabajo (−1,08; −1,72 a −0,44) | Media en que no hace falta imponerlas | D20: 14 estudios, 1/12/2025. D21: 30 entrenados, 8 semanas, 12/2/2025. D22: 6 estudios, 31/7/2023. D23: 19 estudios, 4/2/2025. D25: red bayesiana, 8/4/2026. D26: 23 estudios, 16/2/2026 | [D20](https://doi.org/10.1519/JSC.0000000000005302) · [D21](https://doi.org/10.7717/peerj.18904) · [D22](https://doi.org/10.1186/s40798-023-00620-5) · [D23](https://doi.org/10.1007/s40279-025-02176-8) · [D25](https://doi.org/10.1007/s40279-026-02428-1) · [D26](https://doi.org/10.3390/jfmk11010080) | D20 y D25: RES. D21 y D26: TA, resumen y límites; de D21, también el protocolo. D23: TA, resumen, resultados por tipo de pareja y discusión. D22: consulta anterior por apartados | D25 y D26 no coinciden en la fuerza: agrupan los métodos de forma distinta. D21: ocho ejercicios de torso hasta el límite; sus autores no saben si vale para todos los músculos. D23: solo 3 de los 19 estudios comparan semanas de entrenamiento |
| ¿Por qué crece? | Por la tensión repetida en las fibras; ni la congestión ni los picos de hormonas lo predicen | Media | D03: revisión de mecanismos, 21/11/2025 | [D03](https://pmc.ncbi.nlm.nih.gov/articles/PMC12927080/) | TA: puntos destacados | De un mecanismo no se deduce una dosis |
| ❓ Para vigilar, sin regla | Series POR SESIÓN (V01: el modelo deja de ver una ventaja clara hacia 11 **fraccionadas** para músculo y 2 **directas** para fuerza) y 20–30 repeticiones (V02: flexores del codo, sin experiencia, seis semanas, hasta el límite) | Baja | V01: 8/12/2026. V02: 201 personas sin experiencia, 22/6/2026 | [V01](https://pubmed.ncbi.nlm.nih.gov/43155272/) · [V02](https://pubmed.ncbi.nlm.nih.gov/42319300/) | RES | Estimaciones con incertidumbre y un criterio elegido por los autores. Ni el 2 ni el 11 están programados en ningún sitio, y V02 no cambia el generador |

### De la evidencia a la app: qué cambió en la 1.11 y la 1.12

Las cifras son decisiones de producto revisables. Los estudios apoyan la dirección, no estos números.

| Estado hoy | Regla de Forja | Antes (1.10) | Ahora (1.11 y 1.12) | Fundamento | Prueba |
|---|---|---|---|---|---|
| ✅ RV03 | Un RIR conocido por debajo del objetivo | Si faltaba otro, se perdía: con 0/vacío/2 ofrecía 42,5 | Manda sobre los vacíos: se repite y no hay opción de subir | Diseño; D10, D11 y D13 | `progresion111` 03 y 04 |
| ✅ RV03 | Un 0 anotado | Con un objetivo de mínimo 0 podía subir | Nunca sube solo | Diseño; D10 y D11 | `progresion111` 07 |
| ✅ RV02 | Rango completo sin saber el margen | Proponía 42,5 y el ✓ lo guardaba | Se queda 40. «Probar 42,5 kg» es un botón aparte que no marca ninguna serie | Diseño; D13 (es una estimación) | `progresion111` 05, 06 y 14; e2e «Sin saber el margen» |
| ✅ RV09 | Pesos distintos en las series | Subía desde el más bajo | Cada fila conserva el suyo y no hay una subida común; con grupos, cada uno decide por separado | Diseño | `progresion111` 08 |
| 🔁 RV10: ya no vale si hay 21 días de pausa por medio | Estancamiento | Comparaba sumas aunque cambiara el número de series | Tres veces comparables de verdad (series, rango, margen pedido, máquina, lados, kilos) y en días distintos. Es una invitación a revisar, con un solo cambio cada vez | Diseño; D19 y E10 | `progresion111` 11 y 12 |
| ✅ RV06; el rango tiene su propio reloj en RV07 | Pausa de un ejercicio | Más de 21 días | 21 o más, también si se rechaza la vuelta gradual | Diseño: ningún estudio da un día de corte | `progresion111` 16; e2e «A los 20 días» |
| ✅ RV11 | Repeticiones que se proponen | Las de esa serie, salvo con grupos | Las de esa serie siempre que el peso sea el mismo; con otro peso u otro rango, el principio del rango. Botones −1 y +1 | D19 | e2e «12/11/10» |
| ✅ RV08 | Otro rango u otra máquina | Salían los kilos de la última vez | No se proponen: el rango nuevo lleva su cuenta | D05 | `progresion111` 18 |
| ✅ RV02 | Día flojo | La subida seguía puesta y se avisaba dentro del «por qué» | Se repite el peso; subir es la opción | Diseño | e2e «Un día flojo» |
| 🔁 RV05: cuenta también la última vez en ese rango | Después de una molestia | Salía el mismo peso | Se enseña, pero lo eliges tú | Diseño, prudencia | `progresion111` «tras una molestia» |
| 🔁 RV04: un día suelto no es lo mismo que varios | Por debajo del rango | Repetir | Repetir o bajar un paso, a elegir | Diseño | `progresion111` 15 |
| ✅ RV11 | Un dato borrado a propósito | Volvía a salir la propuesta | Se queda en blanco, también al recargar | Diseño | `progresion111` «Filas»; e2e |
| ✅ | Una serie olvidada, corregida en Progreso | Al deshacer quedaba hecha y sin kilos | Cuenta una vez y se deshace entera | Diseño | `progresion111` 10 |
| 🔁 RV22: tres y dos son dos completas y una suelta | Tres series por lado | Anotadas por lados contaban seis | Cuentan tres | Diseño | `progresion111` 10 |
| ✅ | De dónde salen las series | En rutinas generadas y editadas no se sabía | Plantilla, reparto de la semana, adaptación o cambio tuyo; si no consta, «Tu plan tiene 2 series» | Diseño | `series111` |
| ✅ | «¿Y con una serie más?» | Un músculo y los minutos | Todos los principales, los minutos recalculados y el aviso si no conviene ahora | D14, D15 y D16 | `series111`; e2e |
| 🔁 RV13 y RV35: también en superserie, y ya no confirma nada | Repeticiones en ejercicios principales (1.12) | No existía: había que editar cada ejercicio | Opcional, en la rutina: 6–8, 8–10 u 8–12 en multiarticulares con peso. Los que aún está conociendo salen sin marcar. Con vista previa, versión nueva y sin pasar kilos entre rangos. Se dice que es por comodidad | D02, D04, D07 y D08 (no hay un rango ganador); D05 (los kilos no se trasladan); lo demás, diseño | `repeticiones112` (unitarias y e2e) |
| ✅ RV02 | Saltos de más del 10 % | Los decide la persona | **Se mantiene**; el botón ya está a la vista | Aviso de producto, no un límite de seguridad | `progresion111` 15 |
| 🔁 RV18 y RV19: no son topes tuyos, solo lo que propone sola | Topes de 8 y 12 series directas en la propuesta | — | **Se mantienen**. Llegar a 7 no es «insuficiente» | Decisión de producto | `generador18` |
| ✅ RV14 | RIR 3–4 aprendiendo, 2–3 en básicos, 1–3 en accesorios | — | **Se mantiene** | D10, D11 y D12 | existentes |
| ✅ RV24 | Descansos de partida (120–180 s en compuestos, 60–120 en el resto) | — | **Se mantienen**, con +30 y +60 | D17 y D18 | existentes |
| ✅ | Las 38 plantillas y sus rangos | — | **Se mantienen**: la matriz de arriba no justifica migrarlas | — | `plantillas18` |
| ✅ RV46 | Tipo de fibras, «músculo ganado», recuperación en % | — | **No existen ni se añaden** | D07 y D08 no lo permiten | — |

### Relojes de 21 días y dudas abiertas

En la 1.11 y la 1.12 había dos relojes (pausa general y pausa de un ejercicio). La tabla completa, con el tercero, está en «Los tres relojes de 21 días». Las dudas abiertas están en «Para vigilar».

## Revisión del 15 de diciembre de 2026 (1.6 a 1.8): cómo crece el músculo

> **Estado:** fuentes y respuestas 🔬 siguen valiendo, con los matices que se indican. Las reglas llevan su marca.

Síntesis preparada por ChatGPT (S1–S12) y contrastada por Claude el mismo día con los textos que se pudieron abrir. «Leído» quiere decir que la herramienta de lectura recorrió el texto de la página (hasta 100 000 caracteres por artículo, sin la lista final de referencias) y extrajo las cifras que se citan; **no** es una revisión sistemática propia, ni por pares, ni de un entrenador, ni clínica. La certeza es una valoración para decidir en la app, no un GRADE formal.

### Fuentes

| Código | Publicación | Acceso el 15/12/2026 | Coincide con |
|---|---|---|---|
| S1 | Currier et al., posición del ACSM. *Med Sci Sports Exerc* 2026;58(4):851–872. [10.1249/MSS.0000000000003897](https://doi.org/10.1249/MSS.0000000000003897). 137 revisiones, más de 30 000 adultos sanos | Leído (copia en PDF) | E1, F01, S01 de 1.5 |
| S2 | Pelland et al., *Sports Med* 2025. [10.1007/s40279-025-02344-w](https://doi.org/10.1007/s40279-025-02344-w). 67 estudios, 2058 personas (79 % hombres, 25 años de media) | Leído (copia en PDF) | Nueva lectura completa |
| S3 | Schoenfeld et al., *Sports* 2021;9(2):32. [10.3390/sports9020032](https://doi.org/10.3390/sports9020032). Revisión narrativa | Leído | — |
| S4 | Refalo et al., *J Sports Sci* 2024. [10.1080/02640414.2024.2321021](https://doi.org/10.1080/02640414.2024.2321021). 18 personas entrenadas (12 hombres y 6 mujeres), 8 semanas, cada pierna con un método | Leído (copia en PDF) | E5, F06 |
| S5 | Singer et al., *Front Sports Act Living* 2024. [10.3389/fspor.2024.1429789](https://doi.org/10.3389/fspor.2024.1429789). 9 estudios | Leído | E6 |
| S6 | Pedrosa, Pereira y Kassiano, *Sports Med Int Open* 2026;10:a27337605. [10.1055/a-2733-7605](https://doi.org/10.1055/a-2733-7605). Revisión narrativa | Leído (PMC12951042) | — |
| S7 | Kinoshita et al., *Front Physiol* 2023. [10.3389/fphys.2023.1272106](https://doi.org/10.3389/fphys.2023.1272106). 14 no entrenados, 12 semanas, resonancia | Leído | F19 |
| S8 | Mecanismos moleculares, *Front Physiol* 2016. [10.3389/fphys.2016.00547](https://doi.org/10.3389/fphys.2016.00547) | Leído hasta 100 000 de 140 434 caracteres. Minirrevisión con mucho trabajo en células y animales: solo contexto | — |
| S9 | Morton et al., *Br J Sports Med* 2018;52(6):376–384. [10.1136/bjsports-2017-097608](https://doi.org/10.1136/bjsports-2017-097608). 49 ensayos, 1863 personas | Leído hasta 100 000 de 124 668 caracteres (PMC5867436) | — |
| S10 | Helms et al., *Sports Med Open* 2023;9:102. [10.1186/s40798-023-00651-y](https://doi.org/10.1186/s40798-023-00651-y). 17 entrenados terminaron (15 hombres), 8 semanas | Leído (PMC10620361) | — |
| S11 | CDC, *About Sleep* (revisada el 20/11/2023) | Leído | — |
| S12 | Remmert et al. 2025, series por sesión. Figura como PubMed 43155272 | **Solo la versión previa a la revisión (SportRxiv)**; la ficha de PubMed no se pudo abrir ese día. El 16/12 se leyó el resumen publicado: es V01. Pista, sin regla en la app | V01 |
| M1 | Maeo et al., *Med Sci Sports Exerc* 2021. PMC7969179. Curl femoral sentado frente a tumbado, 20 adultos, 12 semanas | Resumen y S6 | — |
| M2 | Maeo et al., *Eur J Sport Sci* 2023. [10.1080/17461391.2022.2100279](https://doi.org/10.1080/17461391.2022.2100279). Tríceps sobre la cabeza frente a brazo abajo, 21 adultos, 12 semanas | Resumen y S6 | — |

### 🔬 Respuestas: lo observado

| Pregunta | Respuesta en una frase | Para quién | Certeza | Fuente |
|---|---|---|---|---|
| ¿Cuántas series por músculo a la semana? | Más series dan más músculo, cada vez menos: con unas 4 ya hay efecto medible, 10 o más suelen dar más y la posición del ACSM sitúa el freno hacia 18–20. **No es un máximo ni una cantidad óptima** | Adultos sanos, la mayoría jóvenes | Media para la tendencia; baja para una cifra por músculo | S1 (tabla 4), S2 (3.6.1 y tabla 3) |
| ¿Cómo se cuentan? | Contar 1 si el músculo es el que mueve y 0,5 si ayuda es el modelo que mejor ajusta, pero el 0,5 es un supuesto | Igual | Media | S2 (2.5 y 4.6) |
| ¿Cuántos días por músculo? | Con las mismas series, repartirlas en más días cambia poco el músculo; para la fuerza, repetir el gesto sí ayuda | Igual | Media | S1, S2 (3.5) |
| ¿Cuánto peso? | Para músculo sirve casi cualquier peso desde ~30 % del máximo si la serie acaba cerca del límite; para fuerza máxima, pesado (≥ 80 %) | Entrenados y no entrenados | Media en músculo, alta en fuerza | S1, S3 |
| ¿Hay que llegar al fallo? | No hace falta: en este ensayo, parar a 1–2 repeticiones del límite dio el mismo crecimiento de cuádriceps (+6,98 % frente a +6,96 %) con menos caída de repeticiones entre series (prensa −16 % frente a −20 %; extensión −21 % frente a −30 %) | 18 entrenados; prensa y extensión a 8–12, un solo punto de medida | Media | S1, S4 |
| ¿Cuánto descanso? | Más de 60 s parece algo mejor que menos; por encima de 90 s no se ve más músculo, aunque sí puede hacer falta para rendir | Casi todos jóvenes y no entrenados; nada de torso | Baja-media | S5 |
| ¿Qué ejercicios? | Máquinas y pesos libres dan resultados parecidos: manda poder progresar sin molestias | Igual | Media | S1 |
| ¿Importa entrenar estirado? | A menudo sí, cuando el músculo está largo **y** además soporta carga; no en todos los casos | Muestras pequeñas, 5–15 semanas | Baja-media | S6 |
| ¿En qué orden? | Primero lo que más te interesa mejorar, sobre todo si es fuerza; en músculo influye menos | Igual | Alta en fuerza, baja en músculo | S1 |
| ¿Un avanzado necesita otra cosa? | La experiencia cambió poco los resultados: no se le dan más series por antigüedad | La mayoría de los datos son de novatos | Media | S1 (Discusión) |
| ¿Cuándo subir peso? | Subir al completar el rango con margen es una forma práctica de sobrecarga; ningún ensayo valida este algoritmo exacto | — | Baja para la regla concreta (hoy, RV01) | S1 |
| ¿Cuántas series en una sesión? | Su modelo deja de ver una ventaja clara hacia 11 series **fraccionadas** por sesión para músculo y hacia 2 **directas** para fuerza, con un criterio elegido por los autores | El 15/12 solo se había visto la versión previa a la revisión. Se publicó el 8/12/2026 y hoy consta como V01 | ❓ Baja: no se convierte en regla (RV25) | S12, V01 |
| ¿Cuánta proteína? | Tomar más suma un poco (unos 0,3 kg de masa sin grasa) y el efecto se aplana hacia 1,6 g/kg al día, con un margen amplio (1,0–2,2) y un modelo que no llegó a ser significativo | Adultos sanos que entrenan; un autor recibe fondos del sector lácteo | Media en que ayuda; baja en la cifra exacta | S9 |
| ¿Hay que comer mucho de más? | No para crecer: ganar peso más deprisa aumentó sobre todo la grasa; los autores sugieren un 0,25–0,5 % del peso corporal por semana | 17 entrenados, 8 semanas | Baja: muestra pequeña | S10 |
| ¿Y el sueño? | 7 h o más de 18 a 60 años; 8–10 h de 13 a 17 | Población general | Alta como guía general, no como medida de músculo | S11 |

### 🔬 y 🧭 Biomecánica: qué se usa en las fichas

Medido en ensayos de 12 semanas o en S6 (muestras pequeñas, casi siempre no entrenados):

| Músculo | Comparación | Resultado | Qué hace la app |
|---|---|---|---|
| Gemelo | De pie frente a sentado | Gemelo lateral +12,4 % frente a +1,7 %; medial +9,2 % frente a +0,6 %; sóleo parecido (S7) | Las plantillas nuevas llevan siempre la elevación de pie y añaden la sentada |
| Isquios | Curl sentado frente a tumbado | +14 % frente a +9 % en conjunto (M1) | El curl sentado va primero cuando hay los dos |
| Tríceps | Sobre la cabeza frente a brazo abajo | +20 % frente a +14 %; cabeza larga +29 % frente a +20 % (M2). Otro ensayo no vio diferencia en la cabeza larga (S6) | Las plantillas con trabajo de brazo combinan los dos |
| Bíceps | Predicador frente a inclinado | Igual en conjunto y mejor el predicador cerca del codo (~10 % frente a ~3 %) (S6) | Los dos están en el catálogo; el predicador aparece en las plantillas nuevas |
| Cuádriceps | Extensión con la cadera más abierta | El recto femoral creció más (~12 % frente a ~5 %); el vasto lateral, igual (S6) | Se explica en la ficha, sin obligar a reclinar el respaldo |
| Hombro lateral | Polea frente a mancuerna | Parecido (3–5 %) (S6) | Se ofrecen como equivalentes |

La propia revisión S6 dice que pecho, dorsal y trapecio **no se han estudiado** así. El resto de las fichas (pecho, espalda, glúteo, agarres, posición de los pies) es **anatomía e inferencia práctica**, no ensayos: por eso dicen «suele» y no prometen aislar una parte.

### ✏️ Reglas de la 1.6 a la 1.8

| Estado hoy | Regla | Antes | Ahora | Por qué | Fuente | Prueba |
|---|---|---|---|---|---|---|
| ✅ RV18 | Series semanales por grupo grande | 6–8 principiante; 8–12 intermedio | **Se mantiene**, con tope de 8 y 12 en la propuesta automática | Dentro de lo que da resultado medible; más solo si se elige | S1, S2; el tope es decisión de producto | `generador18.test.ts` |
| ✅ | Plantillas de más volumen | No había | A35 y A36, hasta 12 por grupo y brazos 6–7, solo para intermedios o avanzados que las eligen | Hay margen por encima de 10, con rendimiento decreciente | S2 | `plantillas18.test.ts` |
| ✅ RV23 | Días por músculo | 2 si se puede | **Se mantiene** y se avisa una vez cuando es 1 | Reparto práctico; a igual volumen cambia poco | S1, S2 | `plantillas18.test.ts` |
| ✅ RV14 | Margen (RIR) | 3–4 aprendiendo, 2–3 básicos, 1–3 accesorios | **Se mantiene** | El fallo no aporta más y cansa más | S1, S4 | existentes |
| ✅ RV24 | Descansos | 180 s fuerza, 150 compuestos, 90 accesorios | **Se mantiene**; nunca se acortan para meter series | Por debajo de 60 s puede perderse algo | S5 | existentes |
| ⛔ La regla de entonces (subir con el rango hecho, aunque no constara el margen) la sustituyen RV01 a RV05 | Subir de peso | Doble progresión | **Se mantiene** | Sobrecarga progresiva | S1 | existentes |
| ✅ RV19 | Avanzado | Igual que intermedio | **Se mantiene**; puede elegir las plantillas de volumen y seis días | No hay base para darle más series por antigüedad | S1 | existentes |
| ✅ RV30 | Gemelos, isquios y tríceps | Una variante | De pie + sentado, sentado + tumbado, sobre la cabeza + polea cuando hay sitio | Variantes con el músculo largo y cargado | S6, S7, M1, M2 | `plantillas18.test.ts` |
| ✅ RV29 | Espalda en fuerza corta | Podía faltar | Se quita una serie antes que el único remo o jalón | Cobertura: decisión de producto | — | `arreglos16.test.ts` |
| ✅ RV29 | Mínimo de ejercicios por día | 2 posibles | 3; si el material no da para tres, se proponen menos días o se dice | Decisión de producto, no biológica | — | `generador18.test.ts` |
| ✅ RV26 | Tiempo libre en la propuesta | Se quedaba como estaba | Con más de 30 min se completa hasta el 90 % con básicos y, con experiencia, trabajo pequeño; por debajo del 80 % se dice cuánto sobra | Decisión de producto: disponer de tiempo no obliga a llenarlo | — | `generador18.test.ts` |
| ✅ RV29 | Movimientos que no se proponen solos | Podían salir | Curl nórdico, buenos días, peso muerto convencional y sumo, fondos y rueda abdominal, solo a mano o en una plantilla | Piden fuerza, práctica o un anclaje: decisión de producto | — | `generador18.test.ts` |

### Propuesta automática: medida antes y después

Con `npx vite-node scripts/medir-generador.ts` (mismos perfiles, `scripts/perfiles.ts`, en todas las versiones). Matriz: 4 objetivos × 3 niveles × 1–6 días × 7 duraciones, gimnasio con material estándar.

| 504 perfiles de gimnasio | 1.5.0 | 1.6–1.7 | Parche 1.5.4 | 1.8 |
|---|---|---|---|---|
| Falta un grupo grande | 46 | 21 | 0 | 0 |
| Algún día con menos de 3 ejercicios | 82 | 70 | 0 | 0 |
| Algún día se pasa del tiempo, aunque sea un minuto | 115 | 121 | 25 | 4 |
| Algún día se pasa más del 5 % | 98 | 104 | 8 | 0 |
| Algún día usa menos del 60 % del tiempo | 178 | 178 | 111 | 85 |
| Algún día usa menos del 80 % | 279 | 279 | 221 | 198 |
| Más de 8 o 12 series directas de un grupo | 21 | 18 | 0 | 0 |

| 196 perfiles difíciles (avanzado, vuelta, frecuencia pedida, fin de semana, 7 días, casa, parque, exclusiones, prioridades) | 1.5.0 | 1.6–1.7 | Parche 1.5.4 | 1.8 |
|---|---|---|---|---|
| Falta un grupo grande y no lo dice | 7 | 0 | 0 | 0 |
| Algún día con menos de 3 ejercicios | 31 | 30 | 0 | 0 |
| Algún día se pasa más del 5 % | 54 | 55 | 5 | 0 |
| Algún día usa menos del 60 % del tiempo | 75 | 75 | 50 | 37 |

Los que siguen por debajo del 60 % son sobre todo principiantes y objetivo general con 75–90 min: no se añade trabajo para ocupar el rato. Los cuatro que se pasan lo hacen en un minuto, con una serie por ejercicio, y se dice qué día. No son comparables con otras muestras de perfiles.

## Ampliación 1.5 (motor 2.3.0): experiencia, vuelta tras una pausa, esquema muscular y comodidad

> **Estado:** vigente salvo el registro en dos toques. Cada regla lleva su marca.

Procede del **«Prompt 4: experiencia, mapa muscular y comodidad en el gimnasio» (15/11/2026)**. Las consultas (U01–U03, S01–S04, T01–T02, V01–V04) las hizo y declaró quien redactó el encargo, con el alcance que se indica; **el entorno de desarrollo de Forja no abrió esos enlaces** (red restringida). No se afirma haber leído un texto completo ni visto un vídeo.

### Fuentes (también en la app: Aprender → Biblioteca de fuentes, salvo U01–U03)

| Código | Fuente | Alcance declarado | Uso en Forja | Límites |
|---|---|---|---|---|
| S01 | ACSM 2026, overview of reviews (PMC12965823, DOI 10.1249/MSS.0000000000003897) | Texto completo; individualización, progresión, limitaciones | **Misma publicación que F01 (y E1)**: no se cuenta como estudio nuevo. Adaptar a objetivo, experiencia y rendimiento; el fallo no es obligatorio | No valida reglas de interfaz ni un «nivel avanzado» automático |
| S02 | Does Taking a Break Matter?, 2024 (PubMed 39364857; Wiley sms.14739) | Resumen indexado y fragmentos de resultados | Apoya ofrecer una vuelta gradual prudente tras una pausa | Personas no entrenadas al inicio; no fija cuánto tarda alguien ni valida 4 días como readaptación universal; no se extrapola a avanzados |
| S03 | NSCA/CSCCa, Safe Return to Training, 2019 | Resumen oficial (excepción de antigüedad: transiciones tras inactividad) | Transición prudente | No se trasladan porcentajes, pruebas ni calendario |
| S04 | OpenStax, Anatomy and Physiology 2e, 11.5 y 11.6 | Texto de ambas secciones | Regiones y acciones del esquema muscular (principal, colabora, estabiliza) | Anatomía de referencia; sin porcentajes de activación ni mapas de recuperación |
| T01 | Screen Wake Lock (MDN, W3C) | Documentación técnica | Pedir, detectar rechazo/liberación y volver a pedir al recuperar visibilidad | Preferencia dependiente del sistema, no garantía |
| T02 | WebKit, web push en apps de la pantalla de inicio | Documentación técnica | Forja sigue local y sin push | No promete avisos exactos con la pantalla bloqueada |
| U01 | Ficha de App Store indexada como «Lifta» (Mateo Tadic) que abre como «CyberBeef» | Ficha pública con discrepancia de nombre | Patrones generales (registro con rendimiento anterior, objetivos, gráficos) | No se identifica con certeza como la app que recuerda el usuario |
| U02 | Lyfta (Lindberg Development AS): ficha y documentación de registro | Ficha pública y documentación | Continuidad plan → sesión, historial junto al registro, notas y tipos de serie a mano | Sin catálogo enorme ni funciones sociales |
| U03 | Hevy: páginas de registro, opciones de programación y gráfico | Páginas funcionales | Editar/reordenar/sustituir durante el entrenamiento, notas persistentes frente a de sesión, objetivos por serie, trabajo por grupos | — |

U01–U03 son documentación comercial de sus autores, no pruebas independientes. Se adoptan **patrones de interacción comunes con diseño y código originales**: no se ha extraído código, base de ejercicios, vídeos, imágenes, textos, marcas ni programas. Diferencia expresa de Forja: un dato anterior o sugerido **nunca** se convierte en serie hecha sin confirmación.

### ✏️ Reglas de producto 1.5 (decisiones de Forja, revisables)

- ✅ RV19, RV35 · **P24 · Experiencia y situación actual separadas.** Experiencia (principiante, intermedio, avanzado, sin confirmar) es una autodescripción: no depende de marcas, edad ni días en la app y Forja no la sube sola. Situación actual (entreno con regularidad, vuelvo tras una pausa, aún no he empezado) es independiente. «Avanzado» tiene la misma elegibilidad que intermedio, **no añade series** ni activa técnicas, y PPL 6 sigue siendo elección expresa; edad, salud y consentimiento siguen mandando.
- ✅ RV06, RV33 · **P25 · Vuelta gradual.** Dosis temporal (4 días válidos, prolongable) aceptada por la persona, también sin historial («Preparar mi vuelta», con comparación hoy frente al plan base). Tras 21 días sin registros se **pregunta** «¿Has entrenado fuera de Forja?» en lugar de asumir una pausa. Tras la pausa no se propone un porcentaje de la carga anterior: se muestra la última carga con su fecha y se pide elegir una carga actual con margen.
- 🔁 RV21: desde la 2.3.1 se usa el mapa 3; los mapas 1 y 2 quedan para lo antiguo · **P26 · Esquema muscular.** Papeles anatómicos por patrón y variante (S04), separados de los factores de cómputo 1/0,5 de los mapas históricos 1 y 2, que no cambian. Planificado (semana tipo) y realizado (semana lunes–domingo local, solo series de trabajo completadas, sin datos de ejemplo, bloques aparte) no se mezclan.
- ⛔ RV11: los dos toques del ✓ se quitaron en la 1.6 y hoy basta uno si la propuesta vale. Lo demás (hacer después, sustituir hoy, notas y material) sigue ✅ · **P27 · Registro con una mano.** Tocar ✓ con campos vacíos prepara los valores del día (no completa); otro toque confirma. «Usar valores anteriores (sin completar)». «Hacer después» conserva lo hecho y el orden planificado (una superserie se mueve como grupo). «Sustituir hoy» no cambia la rutina ni copia kg. Notas «para próximas veces» frente a «de hoy». Contexto de material: la sugerencia solo compara el mismo material.
- ✅ RV09 · **P28 · Objetivos por serie.** Grupos con id estable (p. ej. principal 1×4–6 y complementarias 2×6–8); cada grupo progresa con su propia referencia; reordenar no cambia la identidad; las series omitidas no cuentan como objetivo cumplido.

## Ampliación 1.4 (motor 2.2.0): 26 plantillas, dosis explicable y fuerza + hipertrofia

> **Estado:** vigente, con 38 plantillas en vez de 26 desde la 1.8. Cada regla lleva su marca.

Procede del **«Prompt 3: 26 plantillas, dosis explicable y fuerza + hipertrofia» (15/11/2026)**. La investigación (F01–F21) la hizo y declaró quien redactó el encargo; **el entorno de desarrollo de Forja no pudo abrir esos enlaces** (red restringida: PubMed, PMC, Springer, NASM, YouTube y PureGym respondieron sin conexión). Se conservan sus fuentes, alcance de consulta y conclusiones acotadas; no se atribuye a ninguna la validación de las recetas como conjunto. Las 26 recetas son **propuestas editoriales de Forja**, no rutinas evaluadas en ensayos.

### Tabla de equivalencias (sin duplicar fuentes)

| Nuevo | Equivale a | Nota |
|---|---|---|
| F01 ACSM / Currier 2026 | E1 | Misma publicación; F01 declara texto completo (PMC12965823). |
| F02 Pelland 2025/2026 | E3 | Misma publicación. |
| F03 Ramos-Campo 2024 | E7 | Misma publicación. |
| F04 Currier 2023 | E2 | Misma publicación. |
| F05 Robinson 2024 | E4 | Misma publicación (enlace editorial distinto). |
| F06 Refalo 2024 | E5 | Misma publicación. |
| F07 Singer 2024 | E6 | Misma publicación. |
| F20 Superset vs traditional 2025 | R2 y D23 | Comprobado el 16/12/2026: es la misma publicación (Zhang 2025). |
| F08–F19, F21 | — | Nuevas en la biblioteca. |

Los identificadores E/R/T anteriores se conservan con sus enlaces. En la app, cada F con equivalencia muestra «Misma publicación que …». Novedades exploradas que **no** se convierten en reglas: preprint de volumen por sesión (Remmert/Pelland, apertura 403), reanálisis preprint de Boutagy/McKean (oct. 2026), Pancar 2026 sobre descargas (registro parcial) y TikTok (inaccesible; no se copiaron rutinas).

### ✏️ Reglas de producto 1.4 (decisiones de Forja, revisables)

- ✅ · **P15 · Dosis propia por receta.** Series y rangos del anexo A tal cual; el perfil no los aplana (un principiante ve 3 series donde la receta dice 3). El perfil decide elegibilidad (edad, salud, material), orden del catálogo y la dosis **temporal** de aprendizaje/readaptación. Tres capas guardadas: receta base (`origin.base` con id y versión editorial), adaptaciones aceptadas (`origin.adaptations`) y dosis de hoy (en la sesión).
- ✅ RV32 · **P16 · Aprendizaje.** 4 días válidos (uno por fecha, ≥ 70 %), contados en **todas** las rutinas: cambiar de plantilla no reinicia ni acelera. Hoy: max(1, ceil(base/2)), RIR 3–4; referencias 4–6/6–8 → 6–8; demás compuestos → 8–12; planchas en segundos sin RIR. Sin test de 1RM.
- ✅ RV14, RV24 · **P17 · Valores iniciales (3.3).** Referencias de fuerza (sentadilla, banca y convencional a ≤ 8 repeticiones en A14–A18): RIR 2–3 y 180 s (convencional: se ofrece 240–300 s). Compuestos: 150 s, RIR 2–3 (desde cero) o 1–3. Accesorios: 90 s, RIR 1–3. Calistenia de tirón/empuje: 120 s. Tronco: 60 s. Editables y con +30/+60 s.
- 🔁 RV21: hoy es el mapa 3; lo contado con el 1 y el 2 no se reescribe · **P18 · Mapa muscular 2 (anexo B).** Principales 1, secundarios 0,5; nuevos: convencional (glúteo 1; cuádriceps e isquios 0,5), press vertical con deltoides lateral 0,5, contractor solo pecho, abductores aparte, tronco dinámico. **Versionado**: las rutinas y sesiones de motores ≤ 2.1 se siguen contando con el mapa 1 (no se reescribe el historial).
- 🔁 El criterio es el mismo; la lista de desempate es más larga y está en `recipes.ts` · **P19 · Selección determinista (4.3).** Orden: elegibilidad (edad/salud, material, lugar), días reales (objetivo = min(días marcados, 3/4/5 según nivel)), reparto preferido, objetivo, frecuencia pedida (se informa, no se oculta), tiempo, y desempate fijo: A01, A02, A06, A15, A14, A17, A18, A16, A11, A08, A13, A12, A09, A05, A21, A22, A20, A23, A26, A25, A24, A03, A04, A07, A19, A10. PPL 6 solo por elección explícita; A19 solo con prioridad de pierna/glúteos. Criterios de interfaz, no una clasificación científica de repartos.
- ✅ RV26 · **P20 · Modelo de tiempo (4.4).** Preparación ≈4 min; aproximaciones: primer básico pesado ≈8 min, otro ≈4, resto 2–3; ejecución 3 s por repetición del punto medio (ambos lados en unilaterales +15 s); (n−1) descansos por ejercicio; entre ejercicios max(descanso, 60 s). Intervalo ±10 % redondeado a 5 min; duración de aprendizaje aparte. Si no cabe, se comparan alternativas (más minutos, variante breve, otro reparto, edición concreta); nada se recorta sin aceptación.
- 🔁 RV07 y RV08: además, el rango lleva su propio reloj de 21 días · **P21 · Contexto de prescripción (6.3).** La sugerencia de carga usa la última exposición del **mismo rango** (banca 4–6 y banca 8–10 se siguen por separado); sin exposición del rango, se trata como cambio de esquema. No se trasladan kg entre ejercicios ni se cambia el 1RM estimado.
- ✅ RV39 · **P22 · Adopción y correcciones.** Rutinas de un motor o versión editorial anterior: tarjeta discreta «Hay nuevas opciones…», comparación y «Mantener»; aceptar crea versión o rutina nueva, nunca durante un entrenamiento. Correcciones de sesiones guardadas con vista previa y «deshacer la última», incluidos tramos de bloques (40×10 → 30×8 sigue siendo dos tramos); no cambian fechas ni decisiones de fase aceptadas.
- ✅ RV20: también cuenta en la revisión de cada músculo · **P23 · Tolerancia (6.6).** Dificultad, molestia limitante y tiempo suficiente, opcionales. Si 2 de las 3 últimas sesiones son «muy duras» o con molestia limitante, se ofrece revisar descanso, carga o dosis; nunca se añaden series ni descargas automáticas.

Tabla generada desde las recetas (series, frecuencias, duración, material, conflictos): [docs/PLANTILLAS.md](PLANTILLAS.md).

## Ampliación 1.3 (motor 2.1.0): series descendentes, rest-pause, superseries y fases

> **Estado:** vigente, con tres reglas cambiadas en la 1.13. Cada regla lleva su marca.

La investigación y las reglas de esta sección proceden del **«Prompt 2: series descendentes y progresión de nivel» (14/11/2026)** entregado por la persona usuaria. Forja **no ha hecho una revisión propia**: se conservan las fuentes, el alcance de consulta y las conclusiones tal como se declararon. No se atribuye a estos artículos la validación de las cifras ni de los algoritmos de Forja.

### Fuentes R1–R5 (también en la app: Aprender → Biblioteca de fuentes)

| Código | Fuente | Alcance de la consulta declarado | Conclusión usada | Decisión en Forja |
|---|---|---|---|---|
| R1 | Sødal et al., 2023. Revisión sistemática y metaanálisis de *drop sets*. https://link.springer.com/article/10.1186/s40798-023-00620-5 | Resumen, métodos y secciones del texto abierto | 6 estudios, 142 participantes; sin diferencia significativa de hipertrofia entre métodos; posible ahorro de tiempo | Descendentes como opción para ahorrar tiempo, desactivadas por defecto; sin prometer más crecimiento |
| R2 | Zhang et al., 2025. Revisión sistemática y metaanálisis de superseries. https://link.springer.com/article/10.1007/s40279-025-02176-8 | Resumen y secciones del texto abierto | Adaptaciones crónicas similares y sesiones más breves; más esfuerzo percibido; depende del emparejamiento | Proponer parejas de grupos distintos; las del mismo músculo, solo a mano y etiquetadas |
| R3 | Cowley et al., 2026. Revisión y metaanálisis en red de métodos avanzados. https://link.springer.com/article/10.1007/s40279-026-02428-1 | Resumen y secciones del texto abierto | Sin superioridad consistente de los métodos avanzados frente a los tradicionales en las poblaciones estudiadas | Técnicas opcionales; no son requisito para progresar; series convencionales siempre visibles |
| R4 | Enes et al., 2021. Ensayo de rest-pause y *drop sets*. https://pubmed.ncbi.nlm.nih.gov/34260860/ | Resumen | Ensayo pequeño en hombres entrenados; hipertrofia similar, alguna ventaja de fuerza para rest-pause | No extrapolar a todos los ejercicios ni personas |
| R5 | Tsartsapakis et al., 2026. https://pubmed.ncbi.nlm.nih.gov/41718208/ | Resumen | Señales favorables en métodos o subgrupos concretos, incluido rest-pause, sin ventaja global de hipertrofia | La discrepancia con R3 aconseja no prometer superioridad |

Ningún estudio valida que 12 sesiones, seis semanas o una racha conviertan a alguien en intermedio. **Los umbrales de fase y los límites de los bloques son reglas de producto de Forja** (proponer una revisión, ofrecer una opción), no equivalencias de dosis ni pruebas de dominio físico, y no están validados clínicamente.

### ✏️ Reglas de producto implementadas (P1–P14)

| Estado hoy | # | Regla | Dónde |
|---|---|---|---|
| 🔁 RV35: lo hecho aquí y lo que confirmas tú ya no se mezclan en «conocido» | P1 | **Tres conceptos separados**: experiencia declarada (perfil; nunca cambia sola), fase del programa (Aprendizaje → Consolidación → Progresión) y familiaridad con cada ejercicio (desconocido, en aprendizaje, conocido). | `src/domain/program.ts` |
| ✅ | P2 | **Día válido**: sesión terminada sin datos de ejemplo con ≥ 70 % de las series de trabajo previstas (sin calentamiento); como máximo uno por fecha local. Sustituye al recuento por sesiones de la 1.2 (prevalece esta regla). | `src/domain/sessions.ts`, `familiarizationStatus` |
| ✅ RV32 | P3 | **Aprendizaje** = las 4 sesiones de familiarización del motor 2, contadas en días válidos. Al completarlas se pasa a **Consolidación** automáticamente, con aviso y la dosis base de la propuesta aceptada; se puede prolongar a petición. Un intermedio declarado no empieza de cero: conserva su programa y la app indica que su experiencia procede de la declaración. Fuera de Aprendizaje, las propuestas nuevas no imponen otra familiarización. | `computeProgram`, generador (`learningDone`) |
| ✅ RV34 | P4 | **Revisión de fase** (Consolidación): ≥ 12 días válidos, ≥ 42 días desde la primera sesión válida, ≥ 3 sesiones completas con series normales en 2 ejercicios de referencia (las del plan o, si no hay, los multiarticulares más practicados) y sin bloqueo de salud. La fecha sola nunca basta; los datos de ejemplo y los duplicados no cuentan; el RIR no es necesario. | `computeProgram` |
| ✅ RV34 | P5 | **Tarjeta única y no intrusiva** con datos verificables (días, semanas, referencias). Revisión breve de autorregistro (control, tolerancia, tiempo). «Revisar y continuar» muestra una propuesta comparada; «Seguir como estoy» y «Más adelante» no borran nada y no vuelven a ofrecerse antes de 14 días **y** 4 días válidos más. | `Phase.tsx` |
| 🔁 RV34: la serie de más pide también que los datos la apoyen | P6 | **Propuesta comparada**: mantener la rutina siempre vale. Solo con prioridad expresa, tiempo y respuestas favorables se ofrece **como opción** +1 serie semanal de ese grupo (en un ejercicio que lo trabaje, en un día que se hace una vez por semana, dentro de la duración disponible). Fuerza: práctica de referencias, sin máximos ni todo a 4–6 repeticiones. Un cambio crea versión nueva; nunca durante una sesión de esa rutina. Aceptar no asciende a «intermedio» ni activa técnicas. | `reviewProposal`, `addOneSet` |
| ✅ RV33 | P7 | **Pausa ≥ 21 días**: se OFRECE readaptación de 4 días válidos (mitad de series, RIR 3–4); nunca se aplica en silencio y no borra fase ni historial. Pauta orientativa, no una medida de pérdida muscular. Un ejercicio nuevo conserva su propio aprendizaje. | `computeProgram`, `startSessionFromDay` |
| ✅ RV36. La preferencia de repeticiones ya no cuenta como confirmación | P8 | **Técnicas: registro ≠ recomendación.** Registrar un bloque siempre es posible (salvo ejercicios por tiempo; en superserie hay que separarla). Proponer requiere: consentimiento «Quiero usar técnicas para ahorrar tiempo o variar», adulto, sin señal de salud, fuera de familiarización y readaptación, fase Progresión o intermedio declarado; por ejercicio, 4 exposiciones ordinarias completas + confirmación, o experiencia previa declarada. Subir de fase no las activa. | `techniqueGate`, `techniqueCandidates` |
| ✅ RV36 | P9 | **Dónde se proponen**: aislamientos estables (extensión de rodilla, curl femoral, curl de bíceps con mancuernas/polea, extensión de tríceps en polea, elevaciones laterales), después de los multiarticulares del día, fuera de superseries; un bloque por sesión y como máximo 2 por semana. Nunca en sentadilla libre, peso muerto, levantamientos técnicos ni press de banca libre pesado. Sin combinaciones descendente + rest-pause ni técnicas dentro de superseries; sin repeticiones forzadas, negativas asistidas ni restricción de flujo. | `TECHNIQUE_FRIENDLY`, `techniqueCandidates` |
| 🔁 RV05 y RV06: el primer tramo no se rellena tras 21 días ni si molestó | P10 | **Descendente** (variante conservadora): tramo inicial 8–12, una bajada de 6–12 (otra solo si se elige; máximo 3 tramos), RIR orientativo 1–2 opcional (se admite 0). Carga sugerida **estrictamente menor y disponible** en la rejilla del material, la más cercana al 20 % de reducción (empate → la menor); si ninguna queda entre el 10 y el 40 %, se pide a mano. No usa el aviso de subida > 10 %. Muchos protocolos estudiados llegan al fallo: no se afirma reproducir sus resultados. | `dropSuggestion` |
| ✅ RV36 | P11 | **Rest-pause**: misma carga, inicial 10–15, pausa breve de 20 s ampliable, una miniserie de 3–5 (otra solo si se elige). Si la carga cambia, el bloque queda «modificado» y fuera de comparaciones automáticas. No se llama «myo-reps». | `blockModified`, `Workout.tsx` |
| ✅ | P12 | **Reorganizar / prolongar**: reorganizar sustituye dos series normales aún no hechas por un bloque, con antes/después y sin garantizar equivalencia; prolongar convierte una serie pendiente en bloque y se presenta como trabajo añadido. Nunca se tocan series hechas; se puede volver a series normales mientras el bloque no haya empezado. | `reorganizePending`, `extendSet`, `revertBlock` |
| ✅ RV37 | P13 | **Superseries**: A1 → transición (15 s orientativos, sin pitido) → A2 → descanso de la ronda = el mayor de los dos descansos. Separarlas conserva lo registrado; las referencias y multiarticulares quedan al principio con descansos completos. | `supersetStep`, `supersetProposals` |
| ✅ RV38 | P14 | **Métricas**: series convencionales y bloques por separado (sin convertir un bloque en N series); los bloques no entran en récords, 1RM ni doble progresión, ni activan subidas de kg; se comparan solo con bloques del mismo ejercicio, método, tramos y pausa; un cambio de contexto (bloque, superserie) inicia una referencia nueva y no se interpreta como retroceso. Tonelaje anotado por tramo, sin duplicar, y sin equipararlo a crecimiento. | `records.ts`, `progression.ts` |

## Motor 2 (14/11/2026): base consultada y decisiones adoptadas

> **Estado:** es la base del motor actual. La progresión (M8 y M9) está sustituida. Cada regla lleva su marca.

La investigación y las decisiones de entrenamiento de esta sección proceden de la **especificación de mejoras del 14/11/2026** entregada por la persona usuaria. Forja **no ha hecho una revisión bibliográfica propia** para esta versión: se conservan las referencias, el alcance de consulta y las decisiones tal como se declararon. Donde la especificación dice «resumen», no se afirma haber leído el texto completo.

**Los valores de programación son VALORES INICIALES DE FORJA, no cifras óptimas universales demostradas.** Los estudios justifican principios generales; no validan este algoritmo ni garantizan resultados individuales. Estas conclusiones no permiten diagnosticar recuperación, garantizar ausencia de lesión, estimar crecimiento individual ni certificar que una rutina sea «la mejor científicamente».

### Registro de fuentes del motor 2 (también en la app: Ajustes → Aprender y fuentes, sin conexión)

| # | Fuente | Enlace | Tipo y alcance de consulta declarado | Síntesis | Decisión en Forja |
|---|---|---|---|---|---|
| E1 | ACSM 2026. *Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults* | PubMed 41843416 · doi:10.1249/MSS.0000000000003897 | Posicionamiento. Resumen, página oficial y fragmentos indexados; acceso directo al texto de PMC interrumpido por verificación | Muchas configuraciones eficaces; cargas altas para fuerza máxima; más volumen puede favorecer hipertrofia; individualizar y sostener | Distinguir objetivos; empezar con dosis moderadas; 10 series no son un mínimo |
| E2 | Currier et al., 2023. Revisión sistemática y metaanálisis en red | PubMed 37414459 | Resumen y secciones indexadas | Toda prescripción supera a no entrenar; fuerza favorece cargas mayores; hipertrofia sin combinación única | Rangos prácticos, sin frontera mágica entre fuerza y músculo |
| E3 | Pelland et al., online 2025, impreso 2026. *The Resistance Training Dose Response* | PubMed 41343037 · doi:10.1007/s40279-025-02344-w | Resumen; texto completo restringido | Volumen y frecuencia con relaciones distintas según resultado y rendimientos decrecientes; el recuento fraccionado del trabajo indirecto ajustó mejor | Separar dosis y frecuencia; 0,5 indirecto como convención aproximada, no equivalencia biológica ni permiso para contar estabilizadores |
| E4 | Robinson et al., 2024. Proximidad al fallo | PubMed 38970765 | Resumen | Acercarse al fallo se asoció a más hipertrofia, sin RIR óptimo exacto; RIR estimado de descripciones | Margen moderado y ajustable; sin fallo impuesto; RIR no es una medición precisa |
| E5 | Refalo et al., 2024 | PubMed 38393985 | Resumen y resumen divulgativo | 1–2 RIR ≈ fallo en cuádriceps (8 semanas) con menos fatiga aguda; no generalizable a todos | Ninguna plantilla exige fallo sistemático |
| E6 | Singer et al., 2024. *Give it a rest* | frontiersin.org (fspor.2024.1429789) | Texto completo | Posible pequeña ventaja de descansos más largos; sin número universal | Descansos editables (+30/+60 s), suficientes para repetir con calidad |
| E7 | Ramos-Campo et al., 2024. Split vs full-body | PubMed 38595233 | Resumen | Sin diferencias relevantes al igualar volumen | Reparto por calendario, tiempo y preferencias; ninguno «superior» |
| E8 | Haugen et al., 2023. Máquinas vs peso libre | BMC Sports Sci Med Rehabil (s13102-023-00713-4) | Texto completo | Sin superioridad para hipertrofia; la fuerza depende de la modalidad practicada; evidencia de hipertrofia limitada | Ambas sirven; para fuerza se siguen ejercicios concretos |
| E9 | Revisión de variación de ejercicios, 2022 | PubMed 35438660 | Resumen | — | Variedad intencional con referencias estables; no rotar cada semana |
| E10 | Ensayo de progresión por carga o repeticiones, 2024 | PubMed 38286426 | Resumen | — | Subir repeticiones también es progresar; la fórmula exacta de doble progresión es una regla de producto de Forja |
| E11 | Maeo et al., 2021. Curl femoral a distinta longitud | PubMed 33009197 | Resumen | — | Curl sentado interesante si está disponible; tumbado válido; combinar rodilla y bisagra |
| E12 | Maeo et al., 2023 (online 2022). Extensión de tríceps elevada vs al costado | PubMed 35819335 | Resumen | — | Ofrecer ambas variantes; no obligar a extensiones por encima de la cabeza |
| E13 | Strey et al., 2026. Parciales largas vs cortas | doi:10.1007/s11332-025-01586-5 | Resumen | — | Recorrido controlado y adecuado; sin recomendar parciales largas de forma universal |
| E14 | AAP 2020. *Resistance Training for Children and Adolescents* | publications.aap.org (e20201011) | Recomendaciones recuperadas | — | Itinerario separado y supervisado para 14–17; las tablas adultas no se aplican a menores |

Fuentes técnicas de las fichas (T1–T9, NASM, ACE y University of Wyoming): ver `docs/CONTENIDOS_Y_LICENCIAS.md`. Las fichas usan redacción original de Forja; no se copian imágenes ni se traducen páginas.

### ✏️ Parámetros del motor 2 (valores iniciales de Forja, adultos sin señales de salud que bloqueen el generador)

| Estado hoy | Regla | Valor | Base |
|---|---|---|---|
| 🔁 RV32: cuentan días válidos, no sesiones (P2) | **M1 · Familiarización (3.1)** | Desde cero: primeras **4 sesiones completadas** (≥ 70 % de las series de trabajo; sin caducidad por ausencias). Vuelta tras pausa: 4 sesiones de adaptación, opcionales. Cada ejercicio a max(1, ⌈series/2⌉); 8–12 en dinámicos con carga, 6–12 en flexiones y calistenia (salvo rangos base más altos); RIR 3–4; sin subidas automáticas. Se ve la dosis de hoy y la posterior en la propuesta y en Hoy. Las versiones de rutina antiguas conservan la familiarización por semanas (motor 1). | Decisión práctica revisable (no umbral clínico). E4. |
| ✅ RV12, RV14, RV24 | **M2 · Repeticiones, RIR y descansos (3.2)** | Músculo: compuestos 8–12, 2–3 series, RIR 2–3 (1–3 intermedios), 120 s; aislamientos 10–15 (laterales y gemelos 12–20), RIR 1–3, 90 s. Fuerza desde cero: referencias 6–10, 2 series, RIR 2–3, 180 s. Fuerza intermedio: referencias 4–6, 3 series, RIR 2–3, 180 s; accesorios 8–12 / 10–15, 90–120 s. Vuelta tras pausa (no especificado): referencias 5–8 (decisión de Forja). Mixto: 1–2 referencias por sesión a 5–8, 3 series, RIR 2–3, 180 s (rotando pierna+empuje / cadera+tirón); resto como músculo. Condición general: compuestos 8–15, 2 series, RIR 2–3, 120 s; accesorios 90 s. Calistenia: 6–15; sentadillas y puentes sin carga 10–20; zancadas 6–12 por lado. Plancha 2×15–30 s, lateral 1×10–25 s por lado, 60 s. Descanso ampliable +30/+60 s. No se deduce %1RM ni se inventa la carga inicial. | E1, E2, E4, E5, E6. Rangos solapados a propósito. |
| 🔁 RV18 y RV19: el 16 es hasta donde suma la app si se lo pides; tú puedes poner más con vista previa | **M3 · Volumen (3.3)** | Presupuesto inicial de series DIRECTAS semanales en pecho, espalda, cuádriceps e isquios: desde cero y vuelta tras pausa 6–8 (empieza en 6; prioridad 8); intermedio 8–12 (empieza en 8; prioridad 12; 12–16 solo a petición, +1 serie cada vez, con comparación antes/después). Condición general 4–6. Glúteos se cuentan con los patrones que ya los trabajan. Hombro anterior/lateral/posterior por separado. Brazos y hombro lateral/posterior: 0–4 directas según prioridad y tiempo (sin aviso de «déficit»). Gemelos y tronco 2–4 si encajan. Fuerza: referencias primero; sin completar barras de hipertrofia. Ningún aumento por calendario o agujetas. Un solo día semanal: sesión equilibrada (máx. 3–4 series por grupo). | E1, E3, E7. Presupuestos, no mínimos. |
| ✅ RV23 | **M4 · Frecuencia (3.4)** | Se guardan por separado frecuencia deseada, directa conseguida, días solo indirectos y práctica de cada ejercicio. Directa = días con ≥ 1 serie de trabajo con contribución 1. No se suman ni se redondean medias series. Auto: reparto manejable y resultado real (sin prometer «todos 2/3»). Explícita 1/2/3: se aplica a pecho, espalda, cuádriceps, isquios y glúteos + prioridades (+ opción avanzada); si no se consigue, conflicto con tabla real; una alternativa no se llama «conseguida» si algún grupo objetivo se queda corto. Frecuencia 3 con 2 días: imposible (conflicto). Domingo→lunes cuenta como consecutivo; con días seguidos se reparten grupos (sin afirmar que sea peligroso). Mover una sesión recalcula la semana sin tocar el historial. | E3, E7. |
| 🔁 RV23 y RV29: desde la 1.8 hay un repaso final de cobertura y tiempo | **M5 · Repartos (3.5)** | Auto: cuerpo completo con 1–3 días, torso/pierna con 4, 5 días con frecuencia 3, 6 solo a petición (nunca a principiantes). Bloques: rodilla (cuádriceps/glúteos), cadera (isquios/glúteos), empuje (pecho), tirón (espalda). Selección: material y exclusiones → patrón/cobertura → tiempo → estabilidad. Desempate estable por id, sin azar. Ejercicios estables; variedad intencional moderada. Fuerza: hasta 3 referencias elegidas (o provisionales avisadas), la prioritaria del día primero, con su frecuencia real. | E7, E8, E9. |
| 🔁 RV26: las aproximaciones se cuentan como en P20 | **M6 · Tiempo (3.6)** | 3 s/repetición; segundos indicados en isométricos; +15 s por cambio de lado; 60 s de transición; entre ejercicios max(descanso previo, transición); entre series el descanso pautado; aproximaciones 1 min. Se muestra con margen y redondeo a 5 min. Si no cabe: los accesorios opcionales solo se añaden si caben; después se ofrece menos series; por último, otro reparto (más días). Nunca se acortan descansos ni se aplica nada sin aceptación. | Valores de cálculo, no tempos prescritos. |
| ⛔ Hoy es el mapa 3 (RV21). Esta tabla es el mapa 1 y sigue valiendo para lo que se contó con él | **M7 · Contabilidad muscular (4)** | Principal 1 · secundario 0,5 · estabilizador 0, por familias asignadas a mano por id (15 familias, 73 ejercicios; tabla en `src/domain/engine/contribution.ts`). Press de pecho/flexiones: pecho 1, tríceps 0,5, deltoides anterior 0,5. Press vertical: deltoides anterior 1, tríceps 0,5. Remo: espalda 1, bíceps 0,5, deltoides posterior 0,5 solo donde corresponde. Jalón/dominada: espalda 1, flexores de codo 0,5. Sentadilla/prensa/zancada: cuádriceps 1, glúteos 1 (isquios 0). Rumano: isquios 1, glúteos 1. Curl femoral: isquios 1. Puente: glúteos 1 (no cubre isquios). Extensión de rodilla, elevación lateral, pájaros, curl, extensión de tríceps, gemelos: grupo objetivo 1. Plancha: tronco por tiempo, apartado propio. Los 22 ejercicios fuera de esas familias conservan la clasificación antigua, marcada como «heredada». Unilateral: 2 series por pierna = 2 series para cada pierna; el tiempo sí cuenta ambos lados. | Política conservadora de contabilidad, no porcentajes medidos. E3. |
| ⛔ RV01 a RV05: con el margen sin anotar ya no se sube, ni con un día flojo | **M8 · Doble progresión (5.1)** | Solo series de trabajo comparables (mismo ejercicio y esquema). Todas las series previstas completadas y en el máximo del rango; si hay RIR de todas, todas ≥ RIR mínimo objetivo (12/12/12 con RIR 2/2/2 sí; 12/10/8 no; RIR 1/1/1 no); sin RIR suficiente «podrías subir si te quedó margen». Sin subidas en familiarización. Un ejercicio completo en una sesión parcial sí se evalúa; uno con series pendientes, no. Siguiente incremento real; si supera el 10 % no se preselecciona (mantener o elegir). Asistencia: reducir ayuda. Bandas: sin kilos equivalentes. Nunca se trasladan kg entre ejercicios o máquinas. | E10 (subir repeticiones también es progresar); la fórmula es regla de producto. El 10 % es un umbral de revisión de interfaz, no un límite de seguridad. |
| ⛔ RV10: comparables de verdad, en días distintos y sin pausa por medio | **M9 · Estancamiento (5.2)** | Tres exposiciones comparables sin mejora → «Llevas varias sesiones parecido» con opciones (mantener, descanso, ajuste de carga, variante). Sin descargas, series añadidas ni «sobreentrenamiento» automáticos. | Disparador de ayuda, no diagnóstico. |
| ✅ | **M10 · Isométricos (5.3)** | Unidad por tiempo; sin RIR; esfuerzo percibido 0–10 opcional (no se convierte a RIR). Progreso dentro del rango y luego variante más exigente (con confirmación), sin alargar indefinidamente. El RIR antiguo de planchas se conserva como dato legado sin usarse. | Pauta práctica editable. |
| ✅ | **M11 · Sesión parcial (5.4)** | Retomar lo pendiente (misma sesión, sin duplicar series ni récords), cerrar y pasar a la siguiente, o repetir el día otro día (sesión nueva). La parcial aparece primero en Hoy. | Decisión de producto. |
| ✅ | **M12 · Casa sin material (6)** | Principiante, músculo, L/X/V, 30 min, sin material: A sentadilla 2×10–20 · flexión adecuada 2×6–15 · puente 2×10–20 · plancha 2×15–30 s; B zancada atrás 2×6–12/lado · flexión · puente · plancha lateral 1×10–25 s/lado; C sentadilla · flexión · puente · gemelos 2×12–20. Flexión con rodillas apoyadas para principiantes (pared o manos elevadas solo con soporte confirmado). Avisos: falta tirón progresable y límites en isquios. Sin superman como sustituto, sin rellenar minutos. | Propuesta de diseño, no un programa validado en ensayo. |

Reglas del motor 1 sustituidas por el motor 2 para propuestas nuevas: R1 (frecuencia), R3 (volumen), R5 (repeticiones), R6 (RIR), R7 (descansos), R8 (familiarización por semanas → por sesiones), R10 (doble progresión), R12 (la revisión tras dos sesiones flojas → estancamiento M9), R16 (en días seguidos ya no se reduce automáticamente una serie: se reparten grupos y se avisa). Se mantienen R2 (sesiones automáticas por nivel), R9 (aproximaciones), R11 y R22 (récords), R13–R14 (alcance y menores), R15 (peso corporal), R17 (material) y R18–R21 (calorías, preparación, días por grupo, calentamiento).

---

# Registro anterior (motor 1, app 1.0 y 1.1)

> **Estado: historia.** Las reglas que siguen en pie llevan ✅; las demás se conservan para saber de dónde viene cada cosa. Ojo con los códigos: aquí R1 a R22 son reglas, y M1 a M4 son fuentes.

Fecha de consulta de estas fuentes: **13 de noviembre de 2026**. Versión del motor entonces: **1.0.0**. Reglas R18–R22 añadidas en la versión 1.1 de la app (no cambian la generación de rutinas). Se conserva para trazabilidad; las propuestas nuevas usan el motor 2.

## Cómo se ha hecho y qué límites tiene (léelo primero)

- La red de esta sesión de desarrollo **bloqueaba** pubmed.ncbi.nlm.nih.gov, pmc.ncbi.nlm.nih.gov y otras webs de revistas. **No se pudo leer ningún texto completo.** Toda la información procede de búsquedas web: resúmenes (abstracts) y páginas de editorial/repositorio tal como los devuelve el buscador, y en algunos casos fuentes secundarias.
- Cada fuente lleva un nivel de verificación:
  - **[A]** abstract o página de la editorial/repositorio (lo más fiable que se pudo obtener; no equivale a texto completo).
  - **[S]** solo fuente secundaria (nota de prensa, blog que cita). No verificado en la fuente primaria.
  - **[M]** solo metadatos (autores, revista, año, DOI).
- Los DOI se incluyen solo cuando aparecieron de forma consistente.
- **Pendiente real:** contrastar este documento con los textos completos cuando haya acceso (ver «Cómo verificar» al final).
- Los valores por defecto de la app son **decisiones prácticas de programación**: puntos de partida razonables y compatibles con la evidencia, **no** fórmulas óptimas para todo el mundo. La app no promete resultados.

## 1. Registro de fuentes

### Fuentes obligatorias

| # | Cita | URL / DOI | Tipo y población | Hallazgo relevante | Limitaciones / certeza | Reglas que sustenta |
|---|---|---|---|---|---|---|
| A | Currier BS, D'Souza AC, Fiatarone Singh MA, et al. *ACSM Position Stand. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews.* Med Sci Sports Exerc. 2026;58(4):851–872 | https://pubmed.ncbi.nlm.nih.gov/41843416/ · https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/ · doi:10.1249/MSS.0000000000003897 | Revisión de revisiones (137 revisiones sistemáticas, >30.000 adultos sanos). Revisada por pares, no preprint. | [A] Fuerza: cargas ≥80 % 1RM, rango completo, 2–3 series, ejercicio al inicio de la sesión, ≥2 sesiones/semana. Hipertrofia: asociada a volúmenes mayores (≥10 series/semana) y sobrecarga excéntrica. Fallo, tipo de equipo, tiempo bajo tensión y periodización **no** cambiaron los resultados de forma consistente. [S] Mensaje de “constancia” y trabajar grupos principales ≥2/semana. | Hereda sesgos de las revisiones incluidas. El “≥10 series” es una **asociación**, no un mínimo. No se verificaron detalles sobre descansos, principiantes ni certeza GRADE. | R1, R3, R5, R6, R9, R17 |
| B | Currier BS, McLeod JC, Banfield L, et al. *Resistance training prescription for muscle strength and hypertrophy in healthy adults: a systematic review and Bayesian network meta-analysis.* Br J Sports Med. 2023;57(18):1211–1220 | https://pubmed.ncbi.nlm.nih.gov/37414459/ · doi:10.1136/bjsports-2023-106807 | RS + metaanálisis en red bayesiano. Fuerza: 178 estudios (n=5097); hipertrofia: 119 (n=3364). Adultos sanos, mayoría no entrenados. | [A] Todas las prescripciones superan al control. Fuerza: mejor con cargas >80 % 1RM (mejor clasificada: carga alta, varias series, 3/semana). Hipertrofia: todas comparables (mejor clasificada: carga alta, varias series, 2/semana). | SUCRA no indica magnitud; comparaciones indirectas; estudios cortos. | R1, R5, R10 |
| C | Pelland JC, Remmert JF, Robinson ZP, Hinson SR, Zourdos MC. *The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains.* Sports Med. Online 4-dic-2025 (preprint previo en SportRxiv) | https://pubmed.ncbi.nlm.nih.gov/41343037/ · doi:10.1007/s40279-025-02344-w | Metarregresiones bayesianas, 67 estudios, 2058 participantes. Revisado por pares. | [A] Series directas = 1; indirectas = 0,5 (método “fraccional”, el que mejor predijo). Más volumen → más ganancia con **rendimientos decrecientes** (más marcados en fuerza). Frecuencia: efecto sobre hipertrofia compatible con despreciable; positivo para fuerza. | Clasificación directa/indirecta a posteriori; pocos datos a volúmenes altos; **no se verificaron** los umbrales numéricos citados en prensa (~31 series, etc.). | R1, R3, R4 |
| D | Robinson ZP, Pelland JC, Remmert JF, et al. *Exploring the Dose–Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy: A Series of Meta-Regressions.* Sports Med. 2024;54(9):2209–2231 | https://pubmed.ncbi.nlm.nih.gov/38970765/ · doi:10.1007/s40279-024-02069-2 | Metarregresiones exploratorias. | [A] Fuerza similar en un rango amplio de RIR. Hipertrofia aumenta algo al acercarse al fallo (efecto modesto, probablemente no lineal). | El RIR se **estimó** a partir de las descripciones, no se midió. Ajuste modesto. | R6 |
| E | Singer A, Wolf M, Generoso L, et al. *Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy.* Front Sports Act Living. 2024;6:1429789 | https://pubmed.ncbi.nlm.nih.gov/39205815/ · doi:10.3389/fspor.2024.1429789 | RS + MA bayesiano; 9 estudios, 19 mediciones; adultos sanos. | [A] Pequeño beneficio hipertrófico con descansos >60 s; sin diferencias apreciables por encima de 90 s. | Pocos estudios, intervalos que cruzan 0, heterogeneidad. **Certeza baja.** | R7 |
| F | Refalo MC, Helms ER, Robinson ZP, Hamilton DL, Fyfe JJ. *Similar muscle hypertrophy following eight weeks of resistance training to momentary muscular failure or with repetitions-in-reserve in resistance-trained individuals.* J Sports Sci. 2024;42(1):85–101 | https://pubmed.ncbi.nlm.nih.gov/38393985/ · doi:10.1080/02640414.2024.2321021 | Ensayo de 8 semanas en personas entrenadas (cuádriceps). | [A] Terminar con 1–2 RIR puede bastar para una hipertrofia similar al fallo. | Muestra pequeña, solo cuádriceps, 8 semanas. | R6 |

### Fuentes ampliadas

| # | Cita | URL / DOI | Hallazgo relevante | Limitaciones | Reglas |
|---|---|---|---|---|---|
| G1 | Faigenbaum AD, Kraemer WJ, Blimkie CJR, et al. *Youth Resistance Training: Updated Position Statement Paper From the NSCA.* J Strength Cond Res. 2009;23(Suppl 5):S60–S79 | doi:10.1519/JSC.0b013e31819df407 | [A] Seguro y eficaz con programa bien diseñado y **supervisado por adulto cualificado**; técnica primero; 2–3 sesiones/semana no consecutivas; progresión de carga del 5–10 %; sin llegar al fallo en trabajo de potencia. | Posición de expertos de 2009. No se verificó su postura sobre 1RM. | R14 |
| G2 | Lloyd RS, Faigenbaum AD, Stone MH, et al. *Position statement on youth resistance training: the 2014 International Consensus.* Br J Sports Med. 2014;48(7):498–505 | doi:10.1136/bjsports-2013-092952 | [M/S] Supervisión cualificada; competencia técnica antes que carga. | No se pudo leer el texto. | R14 |
| G3 | Bull FC, Al-Ansari SS, Biddle S, et al. *WHO 2020 guidelines on physical activity and sedentary behaviour.* Br J Sports Med. 2020;54(24):1451–1462 | doi:10.1136/bjsports-2020-102955 | [A] 5–17 años: ≥60 min/día de actividad; fortalecimiento ≥3 días/semana dentro de la actividad total. | Guía general de actividad, no de programación. | R14 |
| G4 | Stricker PR, Faigenbaum AD, McCambridge TM. *Resistance Training for Children and Adolescents.* Pediatrics. 2020;145(6):e20201011 | doi:10.1542/peds.2020-1011 | [A/S] Con supervisión y técnica correcta, lesiones poco frecuentes. | No se verificó su postura sobre 1RM. | R14 |
| H1 | Ratamess NA, et al. *ACSM position stand. Progression models in resistance training for healthy adults.* Med Sci Sports Exerc. 2009;41(3):687–708 | doi:10.1249/MSS.0b013e3181915670 | [A] Principiantes 8–12 RM; hipertrofia 1–12 RM con énfasis 6–12; 2–3 d/semana principiantes; **subir 2–10 % al superar el objetivo en 1–2 rep**. | Sustituida en parte por ACSM 2026; mucha opinión experta. | R2, R10 |
| H2 | Krieger JW. *Single versus multiple sets…: a meta-regression.* J Strength Cond Res. 2009;23:1890–1901 · *…for muscle hypertrophy: a meta-analysis.* 2010;24:1150–1159 | — | [A] 2–3 series por ejercicio > 1 serie (fuerza e hipertrofia); 2–3 vs 4–6 sin diferencia clara. | Razones de tamaño de efecto, no % de crecimiento. | R3 |
| H3 | Schoenfeld BJ, Ogborn D, Krieger JW. *Dose-response relationship between weekly resistance training volume and increases in muscle mass.* J Sports Sci. 2017;35(11):1073–1082 | doi:10.1080/02640414.2016.1210197 | [A] Relación dosis-respuesta; [S] <5 series/semana ya producen ganancia. | Pocos datos a volumen alto. | R3 |
| H4 | Androulakis-Korakakis P, Fisher JP, Steele J. *The Minimum Effective Training Dose Required to Increase 1RM Strength in Resistance-Trained Men.* Sports Med. 2020;50:751–765 | doi:10.1007/s40279-019-01236-0 | [A] Una serie 1–3 veces/semana basta para ganancias significativas de 1RM (subóptimas). | Solo hombres, 6 estudios. | R3 |
| H5 | Iversen VM, et al. *No Time to Lift? Designing Time-Efficient Training Programs for Strength and Hypertrophy.* Sports Med. 2021;51(10):2079–2095 | doi:10.1007/s40279-021-01490-1 | [A] ≥4 series semanales por grupo con 6–15 RM; multiarticulares; máquinas eficientes en tiempo para principiantes; superseries ahorran tiempo. | Revisión narrativa. | R3, R5, ajustes de tiempo |
| H6 | Remmert JF, et al. *Is There Too Much of a Good Thing? Meta-Regressions of the Effect of Per-Session Volume…* SportRxiv #537 (2025) | **Preprint** | [A del preprint] Rendimientos decrecientes por sesión; [S] ~11 series fraccionales/sesión. | **Preprint**, evidencia débil. | R4 |
| — | Schoenfeld BJ, Grgic J, Krieger J. *How many times per week should a muscle be trained to maximize muscle hypertrophy?* J Sports Sci. 2019;37(11):1286–1295 | — | [S] Con volumen igualado, la frecuencia no cambia la hipertrofia. | Críticas a la definición de volumen. | R1 |
| — | Grgic J, et al. *Effect of Resistance Training Frequency on Gains in Muscular Strength.* Sports Med. 2018;48(5):1207–1220 | — | [A] Sin efecto de la frecuencia sobre fuerza con volumen igualado. | — | R1 |
| — | Grgic J, Schoenfeld BJ, Orazem J, Sabol F. *Effects of resistance training performed to repetition failure or non-failure…* J Sport Health Sci. 2022;11(2):202–211 | doi:10.1016/j.jshs.2021.01.007 | [A] Sin diferencias significativas fallo vs no-fallo en fuerza ni hipertrofia; ligera ventaja de hipertrofia al fallo en entrenados. | — | R6 |
| — | Grgic J, et al. *Effects of Rest Interval Duration… on Measures of Muscular Strength.* Sports Med. 2018;48(1):137–151 · Schoenfeld BJ, et al. *Longer interset rest periods…* J Strength Cond Res. 2016;30(7):1805–1812 | doi:10.1519/JSC.0000000000001272 (2016) | [A] Entrenados: >2 min maximiza fuerza; no entrenados: 60–120 s bastan. 3 min > 1 min en entrenados. | Muestras pequeñas. | R7 |
| I1 | Schoenfeld BJ, Grgic J, Ogborn D, Krieger JW. *Strength and Hypertrophy Adaptations Between Low- vs. High-Load Resistance Training.* J Strength Cond Res. 2017;31(12):3508–3523 | doi:10.1519/JSC.0000000000002200 | [A] Hipertrofia similar con carga baja y alta (al fallo); 1RM mejor con carga alta. | Todas las series al fallo. | R5 |
| I2 | Lopez P, et al. *Resistance Training Load Effects on Muscle Hypertrophy and Strength Gain: Systematic Review and Network Meta-analysis.* Med Sci Sports Exerc. 2021;53(6):1206–1216 | DOI no verificado | [A] Sin diferencias de hipertrofia entre cargas bajas/moderadas/altas (al fallo); fuerza: alta y moderada > baja. | — | R5 |
| I3–I6 | Kikuchi & Nakazato 2017 (J Exerc Sci Fit 15(1):37–42); Calatayud et al. 2015 (J Strength Cond Res 29(1):246–253); Kotarsky et al. 2018 (J Strength Cond Res 32(3):651–659); Thomas et al. 2017 (Isokinetics Exerc Sci 25(3):215–222) | — | [A] Flexiones (progresivas o con banda) pueden igualar al press de banca en ganancias de fuerza/hipertrofia a cargas equivalentes; la calistenia progresiva mejora la fuerza. | Muestras pequeñas, cortas, mayormente hombres jóvenes. | R15 |
| J1 | Zourdos MC, et al. *Novel Resistance Training–Specific RPE Scale Measuring Repetitions in Reserve.* J Strength Cond Res. 2016;30(1):267–275 | — | [A] Novatos subestiman el esfuerzo cerca del máximo. | n=29. | R6, explicación de RIR |
| J2 | Halperin I, et al. *Accuracy in Predicting Repetitions to Task Failure in Resistance Exercise.* Sports Med. 2022;52:377–390 | doi:10.1007/s40279-021-01559-x | [A] Se subestiman las repeticiones hasta el fallo en ~1 rep; el nivel de entrenamiento no moderó la precisión. | Alta heterogeneidad. | R6 |
| J3 | Steele J, et al. *Ability to predict repetitions to momentary failure is not perfectly accurate…* PeerJ. 2017;5:e4105 | — | [A] Error de ~2,6–3,4 rep; mejora con la experiencia. | — | R6 |
| K1 | LeSuer DA, et al. *The accuracy of prediction equations for estimating 1-RM performance…* J Strength Cond Res. 1997;11(4):211–213 | — | [A] Correlaciones altas pero errores sistemáticos; todas las ecuaciones subestimaron el peso muerto. | Universitarios no entrenados. | R11 |
| K2 | Reynolds JM, Gordon TJ, Robergs RA. *Prediction of one repetition maximum strength from multiple repetition maximum testing and anthropometry.* J Strength Cond Res. 2006;20(3):584–592 | — | [A/S] 5RM predice mejor que 10RM y 20RM. | — | R11 |
| L1 | Bell L, et al. *Integrating Deloading into Strength and Physique Sports Training Programmes: An International Delphi Consensus Approach.* Sports Med Open. 2023;9:87 | doi:10.1186/s40798-023-00633-0 | [A] Descarga = periodo de menor estrés; lo habitual es reducir volumen. | Opinión de expertos. | R12 |
| L2 | Coleman M, et al. *Gaining more from doing less? The effects of a one-week deload period…* PeerJ. 2024;12:e16777 | — | [A] Una semana sin entrenar a mitad de programa no mejoró la hipertrofia y empeoró algo la fuerza del tren inferior. | — | R12 |
| L3 | Ogasawara R, et al. *Comparison of muscle hypertrophy following 6-month of continuous and periodic strength training.* Eur J Appl Physiol. 2013 | doi:10.1007/s00421-012-2511-9 | [A] Pausas de 3 semanas: lo perdido se recupera rápido; resultado final similar. | n=14, no entrenados. | R12 |
| L4 | Encarnação IGA, et al. *Effects of Detraining on Muscle Strength and Hypertrophy Induced by Resistance Training.* Muscles. 2022;1(1):1 | doi:10.3390/muscles1010001 | [A] El desentrenamiento reduce adaptaciones pero no se pierden del todo. | Evidencia insuficiente sobre plazos. | R12 |
| M1 | Riebe D, et al. *Updating ACSM's Recommendations for Exercise Preparticipation Health Screening.* Med Sci Sports Exerc. 2015;47(11):2473–2479 | — | [A] Cribado según actividad actual, enfermedad cardiovascular/metabólica/renal conocida o síntomas, e intensidad deseada. | No se verificaron los criterios exactos. | R13 |
| M2 | PAR-Q+ (PAR-Q+ Collaboration; Warburton et al. 2011) | — | [A] Preguntas generales sobre corazón, dolor torácico, mareos, enfermedad crónica, medicación, problemas articulares, indicación médica. Un “sí” → seguimiento o consulta. | La app **no copia** el formulario; usa preguntas propias inspiradas en esos criterios. | R13 |
| M3 | Mottola MF, et al. *2019 Canadian guideline for physical activity throughout pregnancy.* Br J Sports Med. 2018;52(21):1339–1346 | — | [A/S] Sin contraindicaciones, actividad recomendada incluyendo fuerza; contraindicaciones requieren consulta. | Listas de contraindicaciones difieren entre fuentes. | R13 |
| M4 | ACOG Committee Opinion n.º 804 (2020). *Physical Activity and Exercise During Pregnancy and the Postpartum Period.* | — | [S] Evaluación clínica antes de empezar un programa. | No verificado en primaria. | R13 |
| — | Fisher J, et al. *The Role of Supervision in Resistance Training; an Exploratory Systematic Review and Meta-Analysis.* Int J Strength Cond. 2022;2(1) | doi:10.47206/ijsc.v2i1.101 | [A] Supervisión: efecto pequeño-moderado sobre fuerza. | Sin datos de adherencia. | R14, avisos de técnica |

### Fuentes añadidas en la versión 1.1 (13 de noviembre de 2026)

| # | Cita | URL / DOI | Tipo, población y hallazgo | Limitaciones / certeza | Reglas que sustenta |
|---|---|---|---|---|---|
| N1 | Herrmann SD, et al. *2024 Adult Compendium of Physical Activities: A third update of the energy costs of human activities.* J Sport Health Sci. 2024 | PubMed 38242596 | [A] Compendio de valores MET por actividad (adultos 19–59 años). Código 02054 «ejercicios de fuerza múltiples, 8–15 repeticiones» = 3,5 MET; 02052 «sentadillas, peso muerto… lento o explosivo» = 5,0 MET. | Valores medios de grupo: no tienen en cuenta la composición corporal, el descanso entre series ni la eficiencia individual. Existe un compendio aparte para mayores de 60 años (no aplicado). | R18 |
| N2 | Saw AE, Main LC, Gastin PB. *Monitoring the athlete training response: subjective self-reported measures trump commonly used objective measures: a systematic review.* Br J Sports Med. 2016;50(5):281–291 | doi:10.1136/bjsports-2015-094758 | [A] Revisión sistemática (56 estudios, deportistas): las medidas subjetivas (bienestar, estrés percibido) reflejaron la carga de entrenamiento aguda y crónica con más sensibilidad y consistencia que las objetivas. | Deportistas, no población general; cuestionarios diversos. | R19 |
| N3 | Craven J, et al. *Effects of Acute Sleep Loss on Physical Performance: A Systematic and Meta-Analytical Review.* Sports Med. 2022;52(11):2669–2690 | doi:10.1007/s40279-022-01706-y | [A] Dormir ≤ 6 h redujo el rendimiento físico en torno a un 7–8 % de media, con heterogeneidad muy alta; efecto más claro en tareas de tarde y con privación total o restricción al final de la noche. | 89 % hombres; el efecto en fuerza parece pequeño según comentarios secundarios. | R19 |
| N4 | Ribeiro AS, et al. *Effect of Different Warm-up Procedures on the Performance of Resistance Training Exercises.* Percept Mot Skills. 2014 · Ribeiro et al. *The Role of Specific Warm-up during Bench Press and Squat Exercises: A Novel Approach.* Int J Environ Res Public Health. 2020;17(18):6882 | — | [A] 2014: el tipo de calentamiento no cambió las repeticiones hasta el fallo al 80 % 1RM. 2020: series de aproximación con cargas crecientes mejoraron la producción de fuerza; pocas repeticiones con cargas bajas no bastaron en sentadilla. | Estudios pequeños, cruzados, en hombres entrenados; resultados no del todo concordantes. | R21 |

### Fuentes añadidas en la versión 1.20 (29 de diciembre de 2026)

| # | Cita | URL / DOI | Tipo, población y hallazgo | Limitaciones / certeza | Reglas que sustenta |
|---|---|---|---|---|---|
| N5 | Kassiano W, et al. *Does Varying Resistance Exercises Promote Superior Muscle Hypertrophy and Strength Gains? A Systematic Review.* J Strength Cond Res. 2022;36(6):1753–1762 | doi:10.1519/JSC.0000000000004258 | Revisión sistemática. Algo de variación ordenada parece ayudar; cambiar en exceso y al azar podría restar | **Solo se ha leído el resumen** (PubMed 35438660). Pocos estudios | RV48, RV49 |

Buscado y no convertido en regla: revisiones sobre «romper» una meseta con métodos avanzados (resúmenes de PMC11022786 y de 10.1007/s40279-026-02428-1). No mostraron una ventaja constante frente al entrenamiento tradicional, así que la app no los propone como salida.

## 2. Síntesis

### 2.1 Conclusiones relativamente consistentes
1. Cualquier entrenamiento de fuerza progresivo supera a no entrenar; lo que más importa es empezar y mantenerse (A, B).
2. **No hay una zona mágica de 8–12 repeticiones** para la hipertrofia: resultados similares en un rango amplio de cargas si las series se acercan al fallo (I1, I2).
3. **Las cargas altas son mejores para la fuerza máxima** (1RM dinámico) (A, B, I1, I2).
4. **Más volumen da más resultado con rendimientos decrecientes**; volúmenes bajos ya producen ganancias, así que **10 series no son un mínimo** (C, H2–H5).
5. Con el volumen igualado, **frecuencia 3 no es siempre superior a 2 o 1** para hipertrofia (C, Schoenfeld 2019); para fuerza hay una señal positiva modesta.
6. **Cerca del fallo ≠ al fallo**; el fallo no es necesario (F, D, Grgic 2022, A).
7. La estimación del RIR es imperfecta: la gente suele creerse más cerca del fallo de lo que está (J1–J3).
8. La estimación del 1RM empeora con más repeticiones (K1, K2).
9. Los jóvenes pueden entrenar fuerza con **supervisión cualificada, técnica primero y progresión gradual** (G1–G4).
10. La calistenia progresiva puede igualar al press de banca a cargas equivalentes (I3–I6).

### 2.2 Evidencia limitada o incierta
- Umbrales exactos donde el volumen deja de aportar (preprints y prensa, no verificados).
- Efecto del descanso: pequeño, certeza baja (E).
- Si los principiantes estiman peor el RIR (resultados mixtos: J1/J3 frente a J2).
- Descargas: sobre todo opinión de expertos; una semana sin entrenar no mostró beneficio (L1, L2).
- Curso temporal del desentrenamiento (L4).
- Calistenia frente a pesos a largo plazo y en entrenados.
- Adherencia como variable: poca evidencia directa (supervisión: Fisher 2022).
- Detalles de ACSM 2026 sobre descanso, principiantes y certeza: **no verificados** (sin texto completo).

### ✏️ 2.3 Decisiones prácticas de la app 1.0 y 1.1 (reglas del motor 1)

Todas son **editables** por la persona y se muestran con su explicación en la app.

| Estado hoy | Regla | Valor por defecto | Respaldo y estado |
|---|---|---|---|
| ⛔ RV23 (M4) | **R1 · Frecuencia** | “Auto”: con 1–3 sesiones, cuerpo completo (frecuencia = sesiones); con 4–5, torso/pierna o combinaciones (frecuencia 2). Se puede pedir 1, 2 o 3. La frecuencia **solo reparte** el volumen. Si se pide más frecuencia que sesiones → **conflicto explicado** con alternativas; nunca se cambia en silencio. | A, B, C, Schoenfeld 2019, Grgic 2018. Decisión práctica. |
| ✅ RV23 | **R2 · Sesiones por semana** | Lo que el motor propone automáticamente: principiante 3, tras pausa 4, intermedio 5 (aunque se marquen más días; se avisa y se puede cambiar). **Empuje/tirón/pierna 6 días nunca es la recomendación automática** (solo plantilla para nivel intermedio). Días elegidos con la máxima separación posible. | H1 (2–3 d principiantes). Decisión práctica. |
| ⛔ RV18 (M3) | **R3 · Volumen semanal** | Series “fraccionales” (directa = 1, indirecta = 0,5, **estimación**). Orientativo: principiante 6–9 en grupos grandes (4–8 bíceps/tríceps, 3–6 gemelos/abdomen); tras pausa 8–12; intermedio 10–16. Condición física general: algo menos. Prioridad muscular: +1/+2. **No es un mínimo**: si no cabe en el tiempo, se avisa y se ofrece completar. | C, H2–H5. El rango 6–10 propuesto en el encargo es razonable como punto de partida, no un mínimo. |
| ⛔ Retirada en el motor 2: no hay ningún aviso por series en una sesión (RV25) | **R4 · Volumen por sesión** | Aviso si un grupo supera ~10 series fraccionales en una sesión. | H6 (preprint, débil). |
| ⛔ RV12 (M2) | **R5 · Repeticiones** | Hipertrofia: pesados 6–10 (principiante 8–12), multiarticulares 8–12, accesorios 10–15 y 12–20 en laterales/posteriores/gemelos. Fuerza: principal pesado 6–8 (principiante), 5–8 (tras pausa), 4–6 (intermedio); **nunca 1–3 repeticiones** ni máximos para principiantes. Mixta: principal 5–8 (principiante 6–10). Peso corporal 8–20 y luego variante más difícil. | I1, I2, A, B, H1, H5. Límites concretos: decisión práctica. |
| ⛔ RV14 y RV15 | **R6 · Esfuerzo (RIR)** | Principiante RIR 2–3; general 1–3; accesorios en intermedios con hipertrofia 1–2; principal de fuerza 2–3; **nunca fallo por defecto**. RIR opcional al registrar: si no se anota, no se inventa. | F, D, Grgic 2022, J1–J3. |
| ⛔ RV24 | **R7 · Descansos** | 2:30 en principal pesado (3:00 si fuerza), 2:00 en multiarticulares, 1:30 en accesorios, 1:00 en core. Aviso si se baja de 60 s. Modificables. | E, Grgic 2018, Schoenfeld 2016. |
| ⛔ RV32: por días, no por semanas | **R8 · Familiarización** | Principiante 2 semanas, tras pausa 1: una serie menos y RIR 3–4 al crear cada sesión. | Imprecisión del RIR (J) y aprendizaje técnico (consenso). Decisión práctica. |
| ✅ RV27, RV42 | **R9 · Orden y aproximaciones** | Ejercicios exigentes primero; 2–3 series de aproximación en el principal, 1 en secundarios; no cuentan como volumen. | A (ejercicio al inicio de la sesión). |
| ⛔ RV01 a RV04 | **R10 · Doble progresión** | Subir solo si **todas** las series requeridas llegan al máximo del rango con la misma carga y RIR anotado ≥1. Incremento = el menor disponible (configurable). Si el salto previsto haría caer por debajo del rango (estimación Epley), no se impone. Sin RIR → subida opcional. | H1 (2–10 %). Método de consenso; no hay ensayos que lo comparen con otros. |
| ✅ RV40 | **R11 · Récords y 1RM estimado** | Mejor carga para N repeticiones (mismo ejercicio, solo series de trabajo). 1RM estimado (Epley) **solo** en multiarticulares con peso libre, con series de 1–10 repeticiones, etiquetado como estimación y nunca en menores. | K1, K2. |
| ⛔ RV04, RV06 y RV33: ya no se calcula «un 15 % menos» ni ninguna otra rebaja | **R12 · Pausas y descargas** | Sesión floja aislada: nada. Dos seguidas por debajo del rango: sugerir revisar carga/descanso/recuperación. Tras >21 días sin un ejercicio: vuelta con ~15 % menos y más margen. Sin descargas obligatorias. | L1–L4. Cifras: heurística. |
| ✅ RV44 | **R13 · Fuera de alcance** | Dolor persistente, lesión reciente, enfermedad cardiovascular/metabólica/renal o síntomas, embarazo/posparto u otra condición → no se genera programa automático ni se sugiere subir cargas; se recomienda valoración profesional. El registro manual sigue disponible. Se puede reactivar declarando autorización profesional. Molestia marcada en un ejercicio → sin sugerencia de subida. | M1–M4. |
| ✅ RV45 | **R14 · Menores** | <14: sin programa automático (programa supervisado). 14–17: programa específico (técnica primero, 1–2 series, 8–15 repeticiones, RIR 3–4, sin fallo, sin 1RM, ≤3 días), con confirmación de supervisión adulta cualificada. **No se aplica el motor de adultos.** | G1–G4. Aplicación conservadora. |
| ✅ RV31 | **R15 · Peso corporal** | Progresión por repeticiones y variantes más difíciles; asistencia: menos = más difícil. Sin material no se simula un tirón cargado: se muestra la carencia y alternativas. | I3–I6. |
| ⛔ M4: se reparten los grupos; no se quita ninguna serie sola | **R16 · Días consecutivos** | El reparto evita repetir grupos en días naturales seguidos (incluido domingo→lunes). Si no se puede, el segundo día lleva una serie menos y +1 RIR en esos ejercicios. | Decisión práctica (no hay evidencia directa). |
| ✅ RV08, RV28 | **R17 · Material** | Máquinas, pesos libres, bandas y peso corporal se consideran válidos; se elige según disponibilidad. Los kg de máquinas/variantes distintas no se comparan ni se trasladan. | A (equipo no es factor consistente), H5. |
| ✅ RV41 | **R18 · Calorías (estimación)** | Rango = 3,5–5,0 MET × peso corporal (kg) × horas de sesión sin pausas, redondeado a 10 kcal. Solo si hay peso anotado y la sesión dura ≥ 5 min. Se muestra como «aprox.» e incluye el gasto en reposo. | N1. Es una estimación de grupo, no una medida. |
| ✅ RV43 | **R19 · Preparación del día** | Pregunta opcional al empezar: sueño, energía y agujetas (1–5). «Con menos margen» si sueño ≤ 2, energía ≤ 2 o agujetas ≥ 4: se sugiere +1 RIR, no buscar récords, mantener la carga si tocaba subir y, si se quiere, quitar una serie pendiente por ejercicio (con deshacer). Nunca bloquea el entrenamiento. | N2, N3. Umbrales: decisión práctica. |
| ✅ Es un dato, no una recuperación (RV46) | **R20 · Días desde el último entrenamiento** | Por músculo, fecha más reciente con series de trabajo completadas donde es músculo **principal**. Se muestra como dato, sin «porcentaje de recuperación». | Decisión práctica: no hay forma fiable de estimar la recuperación con estos datos. |
| ✅ RV42 | **R21 · Series de aproximación** | Con la carga de trabajo prevista: 1 serie → 60 %×6; 2 → 50 %×8 y 75 %×4; 3 → 40 %×8, 60 %×5 y 80 %×3; 4 → 30 %×10, 50 %×6, 70 %×4 y 85 %×2. Redondeado al incremento del material y nunca por debajo de la barra. Se rellena sin marcar. | N4. Convención práctica; la evidencia es limitada. |
| ✅ RV40 | **R22 · Récords en directo y en el resumen** | Solo si hay historial previo del mismo ejercicio (la primera vez no es récord). Con carga: más kg que nunca con al menos esas repeticiones, o más repeticiones que nunca con al menos esa carga. Peso corporal/banda: más repeticiones sin asistencia (y con igual o más lastre). Tiempo: más segundos. Asistida: menos asistencia con ≥ repeticiones. Un récord por ejercicio en el resumen. | Extiende R11 (mismo ejercicio, solo series de trabajo). |

### 2.4 Comprobación de los principios del encargo
- (a) Sin frontera mágica en 8–12: **se sostiene**.
- (b) Cargas altas mejores para fuerza máxima: **se sostiene** (1RM dinámico).
- (c) Volumen con rendimientos decrecientes; 10 series no es mínimo: **se sostiene**.
- (d) Frecuencia 3 no siempre superior: **se sostiene**.
- (e) Cerca del fallo ≠ fallo: **se sostiene**.
- (f) Descansos muy cortos pueden restar algo: **se sostiene con baja certeza**.
- (g) Adherencia y técnica importan: **plausible y de consenso**, evidencia directa limitada.

## 3. Cómo actualizar este documento

1. Cambia la regla en `src/domain/engine/` y sube `ENGINE_VERSION`. `PROPOSAL_VERSION` solo si cambia lo que propone el generador. Las rutinas guardadas conservan la versión con la que se crearon.
2. Corrige su fila en «Reglas vigentes»: versión, tipo, fundamento, confianza y referencia.
3. Marca la regla antigua con 🔁 o ⛔ y el código RV que manda ahora. No la borres.
4. Si entra una fuente, busca antes su DOI o PMID aquí para no repetirla, y escribe qué parte se leyó.
5. Pendiente desde el motor 1: leer los textos completos de las que solo se conocen por el resumen. La lista está en «Para vigilar».
