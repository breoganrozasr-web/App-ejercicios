# Forja 1.13.1: última revisión científica y funcional. Informe para revisar

16 y 17 de diciembre de 2026. Responde a la revisión que hizo ChatGPT del informe de la 1.12.0: ocho decisiones, siete matices y cuatro encargos más (personalización, documentación, pruebas y entrega). El día 17 se repasó el encargo entero, punto por punto, con la 1.13.0 delante. Lo que faltaba está en la 1.13.1.

Está hecho y publicado en la dirección de siempre, https://breoganrozasr-web.github.io/App-ejercicios/. Los datos guardados se conservan al actualizar. No se ha tocado el diseño: **Brasa Plus no está empezado**. **Nada se ha probado en un iPhone físico**: las pruebas usan los motores de Safari (WebKit) y de Chrome (Chromium) con tamaño de iPhone.

| Dato | Valor |
|---|---|
| App | 1.13.1 (antes, 1.12.0 y 1.13.0) |
| Motor | 2.6.1: cambian las sugerencias de peso. La propuesta automática de rutinas es la misma que en la 2.4.0 |
| Datos | Copia formato 4 y esquema 3, los mismos. Un campo opcional nuevo: la hora en que se marca una molestia. Ninguna migración |
| Commit con código | [`29d9e60`](https://github.com/breoganrozasr-web/App-ejercicios/commit/29d9e60) (la 1.13.0 era [`dc60507`](https://github.com/breoganrozasr-web/App-ejercicios/commit/dc60507)) |
| Despliegue | Correcto: [GitHub Actions 49984429813](https://github.com/breoganrozasr-web/App-ejercicios/actions/runs/49984429813), 17 de diciembre a las 6:33 (hora de Madrid) |
| Pruebas | 486 unitarias, 142 en Chromium y 133 en WebKit, todas en verde con la versión final |

## Lo que faltaba y añade la 1.13.1

| Punto del encargo | En la 1.13.0 | En la 1.13.1 |
|---|---|---|
| 1. Tras una molestia, sin peso | Se cumplía al volver otro día. Si la marcabas **a mitad del ejercicio**, las series que quedaban seguían proponiendo ese peso y un toque lo guardaba | Lo que queda se vacía de kilos, el ✓ los pide y el que elijas vale para las siguientes. También en un bloque a medias y en una serie hecha que desmarques o dupliques. «Deshacer», por si fue sin querer |
| 4. Un día flojo o varios | Solo se distinguía con kilos. Con lastre, ayuda, peso corporal, bandas, la barra vacía o pesos distintos decía «te faltó margen» o «Llevas 3 veces igual» | Se distingue siempre. El paso más fácil es el que toca: menos lastre, **más** ayuda u otra variante. Va aparte y nunca se aplica solo |
| 5. Datos de cada lado | La sesión guardada solo decía el lado si había kilos, y al corregirla no lo decía nunca. Los minutos calculados contaban tres por lado como seis | Lo dice siempre. Tres por lado son tres también para el tiempo |
| 2 y 8. Elegir repeticiones | La vista previa decía «Sigues desde el 18/10» y al entrenar salía «Hace 60 días que no haces 6–8» | Las dos pantallas dicen lo mismo: el peso lo eliges tú |
| 3. Revisar un músculo | Con un ejercicio que molestaba, «una más» empezaba por él y «una menos», por otro | Al revés, y con un enlace para cambiarlo en la rutina |
| 3. Revisión de fase | En 16 de las 38 plantillas, con 90 minutos y pecho como prioridad, decía «No cabe otra serie de pecho en tu tiempo». No era por el tiempo: cada ejercicio ya llevaba tres | La ofrece, hasta cuatro por ejercicio. Si no, dice el motivo de verdad |

Todo lo demás del encargo se volvió a comprobar y ya estaba bien: los siete matices, la tabla de reglas vigentes, la vista previa de la semana y el registro de un toque.

## Qué cambió en la 1.13.0

| Decisión | En la 1.12 | En la 1.13 |
|---|---|---|
| 1. Tras una molestia, sin peso | Si molestaba en 8–12 y luego se hacía 4–6 sin molestia, en 8–12 proponía **subir**. Con un aviso de salud, el ✓ guardaba el peso que molestó | Cuenta también la última vez en ese rango. El peso de entonces solo se enseña |
| 2. Un rango con 21 días sin hacer | Si el ejercicio era reciente, proponía los kilos viejos, ofrecía subir y el ✓ los guardaba, aunque hiciera 60 días | Enseña el último con su fecha y deja la casilla vacía: el ✓ pide los kilos. «Usar último peso (40 kg)» es un toque aparte que no marca nada. No se sube hasta tener una vez reciente |
| 3. Cada ejercicio, variante, rango y máquina, su cuenta | Ya era así | Se mantiene, también con el reloj nuevo |
| 4. Por debajo del rango | Un día malo después de dos buenos salía como «Llevas 3 veces igual» y perdía la opción de bajar | Distingue un día suelto de varios seguidos, dice qué tuvo de distinto ese día y ofrece bajar un paso. Nunca baja sola |
| 5. Series por lado | Tres izquierdas y dos derechas contaban 3 | Son 2 completas y 1 de un solo lado, a la vista. Progreso explica el cambio de criterio y la sesión no se toca |
| 6. 8 y 12 series | El editor dejaba poner más sin decir nada | Antes de guardar se ve la semana: series, días, reparto y minutos. Avisa al pasarlas, sin llamarlas máximo, y no lo impide |
| 7. Cuatro días no son dominio | Con cuatro días ponía «Conocido», y elegir repeticiones para un ejercicio lo dejaba confirmado | Van por separado lo declarado, los días hechos aquí y lo que confirma la persona. Elegir repeticiones ya no confirma nada |
| 8. Repeticiones en superseries | No se podía | Se puede marcar uno. No sale marcado, y su pareja, el orden, las series y los descansos no cambian |

**Aparecieron seis fallos más que no estaban en el encargo**, ya corregidos:

- Un bloque descendente rellenaba el peso de hace 45 días o el que molestó.
- En un plan con objetivos distintos por serie no se veía la molestia de ayer si se había hecho con otro reparto.
- Tres veces iguales con una pausa de semanas por medio contaban como estancamiento.
- Si el móvil no dejaba guardar la rutina elegida, la app no decía nada. Ahora lo dice y todo sigue como estaba.
- Un doble toque en «Usar esta rutina» la guardaba dos veces.
- En un móvil que va justo, la casilla en la que se iba a escribir podía quedar debajo de la barra de descanso.

### Revisar un músculo

En Progreso, toca un músculo y después «Pecho, semana a semana». Sale lo que consta de las últimas cuatro semanas: series directas, series de ayuda (que cuentan la mitad, y se dice que es una estimación), días, evolución en cada ejercicio, series hechas de las que tocaban, dificultad, molestias y tiempo. Reúne lo que la app ya calculaba; no guarda nada ni pregunta nada nuevo.

Debajo dice una de cuatro cosas: seguir igual, probar una serie más, probar una menos o que faltan días para comparar. Elegir una abre la vista previa de la semana, y aceptarla crea una versión nueva que se puede deshacer.

- **«Una más»** solo sale si todos los ejercicios comparables están parados, se ha hecho al menos el 90 % de las series y no hay molestias ni días muy duros.
- **Nunca** sale por tener tiempo libre, por declararse avanzado ni porque pasen semanas. Después de añadir una serie empieza otra comparación, así que no pide otra enseguida.
- No habla de recuperación, fatiga ni crecimiento. Lo dice en la pantalla.
- Con un aviso de salud, o en menores, enseña los datos y no ofrece cambiar nada.

### Matices en los textos

| Referencia | Qué dice ahora la app |
|---|---|
| D14 | Más series dan más, cada vez menos. No hay una cantidad semanal que sea la mejor para todos |
| V01 | Habla de series POR SESIÓN: unas 11 fraccionadas para músculo y unas 2 directas para fuerza, dos maneras distintas de contar. Son estimaciones con incertidumbre. Ninguna regla las usa |
| D10 | En conjunto, parar antes dio algo más de fuerza, pero con el mismo volumen el margen de error incluye el cero. Acercarse al límite no es llegar |
| V02 | Un solo músculo, gente sin experiencia, seis semanas y siempre al límite. No cambia el generador |
| D21 | El crecimiento solo se midió en bíceps y tríceps. El recorrido completo y controlado sigue siendo lo normal |
| D23 | Ahorran tiempo, con más esfuerzo. No todas las parejas valen igual: con movimientos parecidos se hace menos trabajo |
| D19 | Sirvieron las dos maneras de progresar. No demuestra que la regla de Forja sea mejor |

No hay artículos nuevos. Entrenando, la línea de debajo de cada ejercicio cambia de contenido, pero con el mismo límite de longitud.

### EVIDENCIA.md

[El documento](EVIDENCIA.md) empieza ahora con **46 reglas vigentes** en una tabla: qué hace la app, versión, tipo, fundamento, confianza y referencia. El tipo separa lo observado en un estudio, la interpretación práctica, la regla de Forja y la hipótesis. Cada regla antigua lleva una marca (vigente, cambiada o sustituida) y el código de la que manda hoy. No se ha borrado ninguna.

## Qué he decidido mantener y por qué

- **El registro de un toque.** Si la propuesta vale, el ✓ la guarda como siempre. Solo pide los kilos cuando no hay peso propuesto.
- **El generador y las 38 plantillas.** Ninguno de los matices da motivo para cambiarlos.
- **Las 8 y 12 series** en lo que la app propone sola, como prudencia y no como límite.
- **Los cuatro días** como referencia para ofrecer técnicas, siempre con la confirmación de la persona.
- **Lo que ya guardó la 1.12.** Si al elegir repeticiones se dio por conocido un ejercicio, sigue así: la app no puede distinguirlo de una confirmación de verdad. Se quita en su ficha, en «¿Conoces este ejercicio?».
- **Los bloqueos** por salud y por edad.

## Qué sigue siendo una decisión editorial

Son cifras de la app. Ningún estudio las fija.

- **21 días** para la pausa general, la de un ejercicio y la de un rango. Es prudencia: no se dice que ese día se haya perdido fuerza ni músculo.
- **Dos veces o más** para decir que son «varias» por debajo del rango, y **tres** para hablar de estancamiento.
- **10 %** para preguntar antes de un salto de peso.
- **8 y 12 series** que propone sola, y **16** como tope de lo que suma si se lo pides.
- **Cuatro semanas, tres veces comparables, 80 % y 90 %** en la revisión de un músculo, y **cuatro series por ejercicio** como tope de lo que ofrece la revisión de fase. A mano no hay tope.
- **Cuatro días válidos** de aprendizaje, y **12 días y 42 días** para la revisión de fase.
- **Las 38 plantillas** y los descansos de partida.

## Qué conviene que revises

Cosas que el encargo no cerraba y he decidido yo.

1. **Una pausa de 21 días corta también la racha** de días por debajo del rango y el aviso de estancamiento.
2. **En una superserie ningún ejercicio sale marcado**, ni los que ya se conocen. En los demás, siguen saliendo marcados los que se han hecho cuatro días o más.
3. **La revisión de fase pide datos.** Antes ofrecía una serie más con prioridad, tiempo y buenas respuestas. Ahora, además, los datos de ese músculo la tienen que apoyar.
4. **Las series de un solo lado se enseñan aparte** y no suman al total del músculo. En semanas pasadas con un lado sin pareja, ese total baja.
5. **Con molestias en dos días del mismo ejercicio**, la revisión sugiere primero cambiar el ejercicio y, si no, quitar una serie.
6. **Al marcar una molestia se borran también los kilos que ya habías escrito en las series que quedan** (1.13.1). Si no, un toque guardaría el peso que molesta. Lo hecho no se toca y se puede deshacer.
7. **La molestia que se apunta al terminar** («¿Alguna molestia te limitó?») no dice en qué ejercicio fue. Por eso no quita pesos: avisa en Hoy si se repite y cuenta en la revisión de cada músculo.

## Pruebas

| Comprobación | 1.13.1 | 1.13.0 |
|---|---|---|
| Unitarias | 486 de 486 (23 nuevas) | 463 de 463 (49 nuevas) |
| Las pruebas nuevas contra el código anterior | De 23, fallan 20: 15 por lo que hacía la app y 5 porque la función no existía. Las 7 de pantalla fallan todas | De 52, fallan 44: 25 y 19 |
| Tres pruebas en masa | Las mismas, con las reglas nuevas comprobadas en cada historial | 20.000 historiales, 6.000 entrenamientos con toques en cualquier orden, y las 38 plantillas con 45 propuestas |
| Tipos y compilación | Bien | Bien |
| Chromium, tamaño iPhone | 142 de 142 | 135 de 135 |
| WebKit, iPhone 13 | 133 pasan y 3 se omiten, las de siempre | 126 pasan y 3 se omiten: simular «sin conexión» no funciona en ese motor. Ese caso se prueba de otra forma y pasa |
| Actualizar con un entrenamiento abierto, en los dos motores | Desde la 1.5.0, 1.10.0, 1.11.0, 1.12.0 y 1.13.0: 100 comprobaciones, ningún fallo | Desde la 1.5.0, 1.10.0, 1.11.0 y 1.12.0: 80 comprobaciones, ningún fallo |
| Copia nueva abierta con la versión anterior | Con una molestia marcada: la abren la 1.5.0, 1.10.0, 1.11.0, 1.12.0 y 1.13.0, en los dos motores y con los mismos datos | Con la 1.12.0, bien en los dos motores |
| Toques al azar marcando y quitando molestias | 20 recorridos, 1.059 acciones: ningún peso de antes vuelve a salir. La 1.13.0 falla en los dos que se pasaron | — |
| Toques al azar por toda la app | 712 acciones, ningún error | 1.114 acciones, ningún error |
| Web publicada | Versión y commit correctos, pesos, vídeo y ninguna petición a otros sitios, en los dos motores; uso sin conexión, en Chromium. Las 34 pruebas de pantalla de la 1.11 a la 1.13.1, repetidas allí: bien en los dos, después de corregir dos pruebas que no esperaban lo suficiente | Versión y commit correctos, pesos, vídeo y ninguna petición a otros sitios, en los dos motores; uso sin conexión, en Chromium. Las 27 pruebas de pantalla de la 1.11, la 1.12 y la 1.13, repetidas allí: bien |

**Lo que falló por el camino.** Está contado entero en [PRUEBAS.md](PRUEBAS.md); esto es lo principal:

- En la 1.13.1, antes de publicar: al desmarcar una serie hecha antes de la molestia volvían sus kilos. Lo encontraron los toques al azar. Corregido, y repetidas después las unitarias, los dos navegadores enteros y las actualizaciones.
- En la 1.13.0, un estilo nuevo pisaba a otro y partía palabras en la ficha del ejercicio. Lo detectó una prueba que ya existía. Corregido.
- WebKit para Linux se cuelga alguna vez al salir deprisa de una ficha con vídeo. Se siguió con un depurador hasta GStreamer, su biblioteca de vídeo, que el iPhone no usa. Solo se ha cambiado esa prueba.
- **Una prueba falló una vez y no se sabe por qué.** Tras elegir una plantilla, seguía puesta la rutina de antes. En 230 repeticiones no ha vuelto a pasar. Encaja con un guardado que falló sin avisar, y por eso ahora la app avisa, pero no está demostrado.

**Pruebas antiguas que han cambiado, porque cambió la regla que comprobaban:**

| Prueba | Antes pedía | Ahora pide |
|---|---|---|
| `progresion111` y `entreno16`, rango con 21 días | El peso viejo puesto y la subida como opción | Sin peso puesto y «Usar último peso» |
| `tecnicas`, familiaridad | Los nombres «en aprendizaje» y «conocido» | Solo los días que constan |
| `repeticiones112`, superseries | Que quedaran fuera | Que se puedan marcar |
| `repeticiones112`, marcar un ejercicio | Que lo diera por conocido | Que no lo haga |
| `masivas112`, días por debajo del rango (1.13.1) | Siempre un peso menor como opción | Que se diga en cada forma de anotar y que el paso fácil vaya en el sentido que toca: en peso corporal, bandas o la barra vacía no hay peso que bajar |
| `revision113`, ejercicios que molestaron (1.13.1) | Su nombre | Su nombre y su identificador |

Ninguna prueba se ha quitado.

## Qué falta de verdad

| Pendiente | Motivo |
|---|---|
| Probarla en un iPhone físico | No hay ninguno disponible para las pruebas |
| Leer enteros los artículos | De ninguno consta la lectura íntegra. D04, D09, D20, D27, V01, V02 y V03 no son de acceso abierto: solo el resumen. Ninguna regla depende solo de ellos |
| Revisión de un entrenador o de un profesional sanitario | No la ha habido |
| Importar el historial de Lyfta | Falta el archivo CSV real |
| Vídeo propio de 69 ejercicios | No se encontró uno de licencia libre de esa variante. Llevan imagen de inicio y de final |
| Brasa Plus | Es el siguiente encargo. En [ESTADO.md](ESTADO.md), «Antes del rediseño», está lo que no puede perder una pantalla nueva |

## Comprobación rápida en el iPhone

1. **Versión.** Si sale «Hay una versión nueva de la app», pulsa «Actualizar ahora». En Ajustes → Versión y créditos debe poner 1.13.1, y tus entrenamientos tienen que seguir ahí.
2. **Un músculo.** Progreso → toca «Pecho» → «Pecho, semana a semana». Salen las semanas, cómo te va y «¿Cambiar las series?». Pulsa «Una más»: enseña cómo queda la semana sin guardar nada.
3. **Editar.** Rutinas → tu rutina → Editar → sube una serie → Guardar. Antes de aceptar se ve el cambio. Puedes cancelar.
4. **Una molestia.** Entrenando, haz una serie y pulsa «⋯» en ese ejercicio → «Marcar molestia o dolor». Las series que quedan se vacían de kilos y debajo pone «Te molesta: elige tú el peso». Con «Deshacer» todo vuelve como estaba.
5. **Un rango parado.** Si tienes un ejercicio con unas repeticiones que no haces desde hace tres semanas, la casilla del peso sale vacía y debajo está «Usar último peso».
6. **Lo de siempre.** Un toque en ✓ sigue guardando el peso propuesto en los demás ejercicios.

---

# Parte anterior: el encargo de la 1.11.0 y la 1.12.0

Se conserva como se entregó, salvo la lista del iPhone y los pendientes, que están al día arriba. Describe aquellas versiones: si algo no coincide con la primera parte, manda la primera parte.

## Forja 1.12.0: pesos, progresión y ciencia

16 de diciembre de 2026. Responde al encargo «Fuerza, hipertrofia, esfuerzo y progresión», del mismo día.

El encargo está hecho y publicado en la dirección de siempre, https://breoganrozasr-web.github.io/App-ejercicios/. Va en dos versiones: la 1.11.0 lleva la progresión, los textos y las fuentes, y la 1.12.0, la preferencia de repeticiones. Los datos guardados se conservan al actualizar. **Nada se ha probado en un iPhone físico**: las pruebas usan los motores de Safari (WebKit) y de Chrome (Chromium) con tamaño de iPhone.

| Dato | Valor |
|---|---|
| App | 1.12.0 (el origen era la 1.10.0, no la 1.5.4 que revisó ChatGPT) |
| Motor | 2.5.1: cambian las sugerencias de peso. La propuesta automática de rutinas es la misma que en la 2.4.0 |
| Datos | Copia formato 4 y esquema 3, los mismos. Sin migración: solo campos opcionales nuevos |
| Commits con código | 1.11.0: [`bf7fdcb`](https://github.com/breoganrozasr-web/App-ejercicios/commit/bf7fdcb) · 1.12.0: [`00178c8`](https://github.com/breoganrozasr-web/App-ejercicios/commit/00178c8) |
| Despliegues | 1.11.0: [49798783946](https://github.com/breoganrozasr-web/App-ejercicios/actions/runs/49798783946) · 1.12.0: [49841568990](https://github.com/breoganrozasr-web/App-ejercicios/actions/runs/49841568990). Los dos, correctos |
| Pruebas de la 1.12.0 | 414 unitarias, 123 en Chromium y 114 en WebKit, todas bien a la primera. 3 omitidas en WebKit |

### Las ocho decisiones, y qué se respondió

Eran decisiones mías que el encargo no cerraba, o que iban un paso más allá. Entre corchetes, lo que se decidió en la 1.13.

1. **Después de una molestia no hay ningún peso puesto.** La 1.10 ya no proponía subir, pero dejaba el peso anterior en gris y el ✓ lo guardaba. Ahora se enseña y lo elige la persona. [Aprobada. Ahora cuenta también la última vez en ese rango.]
2. **Un rango antiguo.** Si el ejercicio se hizo hace poco con otro rango, pero el de hoy lleva 21 días o más sin hacerse, se queda el peso de aquel día y subir es opcional. El encargo solo hablaba de la pausa del ejercicio. [Cambiada: ese peso ya no se pone solo.]
3. **Aprender con otro rango o en otra máquina tampoco hereda kilos.** La casilla sale vacía y el ✓ los pide. [Aprobada.]
4. **Por debajo del rango.** Si ninguna serie llega al mínimo, además de repetir sale la opción de bajar un paso. [Aprobada. Ahora distingue un día suelto de varios seguidos.]
5. **Tres series por lado son tres.** Antes, si se apuntaba cada lado en su fila, contaban seis. Los registros no se tocan, pero los totales de semanas pasadas que enseña Progreso bajan en esos ejercicios. [Aprobada. Ahora tres y dos son dos completas y una suelta.]
6. **«¿Y con una serie más?» avisa, no bloquea.** Si la semana pasa de 8 series directas en principiantes o de 12 en el resto, dice que son más de las que la app propone sola y que se pueden hacer igual. [Aprobada. Ahora se ve también al editar la rutina.]
7. **La preferencia de repeticiones no supone que domines un ejercicio.** Los que se han hecho menos de cuatro días salen sin marcar. Marcarlos equivale a decir que ya se conocían. Los cuatro días son la regla que Forja ya usaba para las técnicas; ningún estudio los fija. [Cambiada en parte: marcarlos ya no dice que se conozcan.]
8. **Las superseries quedan fuera de esa preferencia**, igual que los bloques especiales. [Cambiada: ya se pueden marcar, uno a uno.]

### Qué cambia al entrenar

Los seis hallazgos del encargo existían en la 1.10.0. Se reprodujeron antes de tocar nada, con la función real y también en la pantalla.

| Situación (banca, 3 × 8–12, 40 kg, RIR 2–3) | 1.10.0 | Ahora |
|---|---|---|
| P1. 12/12/12 con RIR 0/vacío/2 o 1/vacío/3 | Ofrecía 42,5 | Repite 40, sin opción de subir |
| P2. 12/12/12 sin ningún RIR | El ✓ guardaba 42,5 × 8 | El ✓ guarda 40 × 12. «Probar 42,5 kg» es un botón aparte |
| P2. Fondos con 30 kg de ayuda, sin RIR | El ✓ guardaba 25 kg de ayuda | El ✓ guarda 30. Quitar ayuda es la opción |
| P3. 10/10/10 → 11/11 → 12/11 con 3, 2 y 2 series | «Llevas 3 sesiones igual» | Reconoce la mejora y no habla de estancamiento |
| P4. 21 días sin hacerlo | El ✓ guardaba 42,5 × 8 | No propone peso: enseña el último con su fecha y el ✓ pide los kilos |
| P5. 12/11/10 | Bien en sus filas, salvo en los planes con objetivos por serie | Cada fila propone lo que se hizo en esa serie, en todos los planes. Botones − 1 y + 1 |
| P6. 45/42,5/40 con RIR 3 | Subía a 42,5 en las tres | Cada fila conserva su peso. Con grupos, cada uno decide por separado |

- **El botón de la opción** cambia solo las series que faltan y que enseñan el peso propuesto. No marca ninguna, no anota RIR y se puede dejar con «Volver a 40 kg». Se mantiene al recargar, y el calentamiento y los discos leen la misma decisión. Un peso escrito a mano manda siempre.
- **Un 0 anotado** nunca hace subir solo, aunque el objetivo de la rutina empiece en 0.
- **Un día flojo** repite el peso; subir pasa a ser la opción.
- **Dos días de banca, dos referencias.** La ficha dice «Última vez con 4–6» y, al tocarla, sale debajo «También a 8–10 repeticiones», con sus kilos.
- **Se anota igual de rápido:** un toque por serie. A 390 × 844, la primera fila ocupa de 612 a 660 px la primera vez y de 519 a 567 px la segunda, con los calentamientos encima.

También aparecieron y se corrigieron estos fallos, que no estaban en el encargo:

- Un peso borrado a propósito volvía a salir en gris.
- El lastre de las dominadas ni se proponía ni se guardaba con el ✓.
- Al corregir en Progreso, los kilos de ayuda y de lastre se guardaban como peso. Y al deshacer la corrección de una serie olvidada, quedaba hecha y vacía.
- Al abrir el entrenamiento salía un instante «Primera vez» con las casillas vacías.
- Un entrenamiento que pasa de medianoche, o uno antiguo que se apunta después, contaba los días desde hoy y no desde su fecha.
- Una sola serie de un ejercicio suelto, sin plan, bastaba para proponer subir en un plan de tres.
- En la pantalla de la rutina, alguna tarjeta salía un instante después que el resto y empujaba lo de debajo.

### De dónde salen las series

«Por qué 3 series» se abre en la ayuda del ejercicio y en la rutina. Dice si la cifra viene de la plantilla, del reparto de la semana, de la adaptación de los primeros días o de un cambio de la persona. Si no consta, dice «Tu plan tiene 3 series» y no inventa un motivo.

«¿Y con una serie más?» compara sin guardar nada: todos los músculos principales que sumarían, los minutos del día recalculados y el motivo si ahora no conviene. En la A15, el inclinado del lunes pasa el pecho de 10 a 11 series directas en dos días, como decía el encargo.

### Repeticiones en ejercicios principales

Está plegada en la pantalla de la rutina: como está, 6–8, 8–10 u 8–12. Enseña el antes y el después, lo que se queda igual y por qué, y los minutos. Se puede quitar cualquier ejercicio de un día sin tocar el resto de la semana. «Mantener» no guarda nada. «Usar» crea una versión nueva y se puede deshacer.

- **Cambia** solo multiarticulares para ganar músculo con barra, mancuernas, máquina o polea.
- **No cambia** la práctica de fuerza, lo que va por tiempo, las bandas, la ayuda, el peso corporal, los objetivos por serie ni las repeticiones puestas a mano.
- **Los kilos no pasan de un rango a otro.** Si ya hay un día con el rango nuevo, sigue desde ese. Si no, el peso lo elige la persona.
- **No sale** a menores ni con avisos de salud. Aprendiendo, en la vuelta o con un entrenamiento abierto, dice cuándo se podrá.
- **No se presenta como mejor.** El texto es: «Elige las que te resulten más cómodas. Para ganar músculo valen todas si la serie te cuesta».
- No se guarda como gusto general: si se hace otra rutina, se elige otra vez. Así no hace falta ninguna migración.

### Textos y fuentes

Se han revisado once textos de Aprender con las frases del encargo, sin crear uno por estudio. El RIR y el 1RM se explican encima de la serie y se cierran en el mismo sitio.

De las 30 referencias, 14 ya estaban con otro código y **16 son nuevas**: D04 a D08, D10, D12, D13, D15, D16, D18, D19, D24, D27, V02 y V03. Se buscó cada una por DOI o PMID para no repetir fichas. La tabla de equivalencias, la matriz por pregunta y la tabla de reglas están en [EVIDENCIA.md](EVIDENCIA.md).

| Qué se leyó (Claude, 15 y 16/12/2026) | Referencias |
|---|---|
| Apartados del texto abierto | D03, D05, D07, D08, D10, D13, D16, D19, D21, D24 y D26. D01, D11, D14 y D17, el día 15 |
| La página del artículo, a través de una herramienta que la resume | D12, D15 y D18 |
| Solo el resumen | D02, D04, D06, D09, D20, D25, D27, V01, V02 y V03 |
| Consulta anterior por apartados | D22 y D23 |

No consta la lectura íntegra de ninguna. Tampoco hay revisión de un entrenador ni validación clínica. El alcance que declara ChatGPT se anota como suyo, porque no puedo comprobarlo.

**Diferencias con el encargo**

- **D15 no sirve para decidir entre 8 y 12 series.** Los deportistas partían de unas 40 series semanales por músculo y subieron a unas 60. En la app queda solo como «más series por ser avanzado, no por defecto».
- **D07 es más débil de lo que parece.** El grupo de 20 repeticiones movió más kilos en total, no había grupo de control y el estudio se registró después de hacerse. Refuerza no programar un ganador.
- **Fichas repetidas en la app:** F20 era la misma que R2 (D23). Ya no se enseña dos veces.
- **V01** estaba como borrador y se ha publicado. Ni el 2 ni el 11 están programados en ningún sitio.
- **P5** ya funcionaba en el flujo normal de la 1.10. Solo fallaba en los planes con objetivos por serie.

### Pruebas

Las 56 pruebas nuevas de progresión de la 1.11 se pasaron también contra el código de la 1.10.0: 36 fallan por lo que hacía o explicaba la app, 11 no se pueden ejecutar porque la función no existía y 9 ya pasaban. Con el código actual pasan todas.

Además de los casos del encargo hay tres pruebas en masa, con datos inventados y siempre los mismos (`tests/unit/masivas112.test.ts`):

- **20.000 historiales.** La app no sube nunca sin el rango completo, el margen anotado y menos de 21 días. No propone más de lo que se hizo sin decir que sube.
- **6.000 entrenamientos con los toques en cualquier orden.** El ✓ guarda siempre lo que se ve en la fila.
- **La preferencia de repeticiones en las 38 plantillas y en 45 propuestas.** Solo cambian las repeticiones de los ejercicios que debe. Las series, los descansos, la fuerza y el volumen semanal quedan iguales.

| Caso | Con la 1.10.0 | Ahora |
|---|---|---|
| 01 y 02 | Ya pasaban | Igual |
| 03 y 04 | Ofrecía 42,5 | Repite 40, sin opción |
| 05 y 06 | El ✓ guardaba 42,5 | Guarda 40; la opción va aparte |
| 07 | 1/1/1 iba bien; con un mínimo de 0, un 0 subía | Un 0 nunca sube solo |
| 08 | Sin grupos, 42,5 en las tres; con grupos iba bien | Cada fila, su peso |
| 09 | No subía, pero la línea corta pedía más repeticiones | Dice que faltaron series y pide el dato que no está |
| 10 | Al deshacer, la serie quedaba hecha y vacía | Cuenta una vez y se deshace entera |
| 11 | «Llevas 3 sesiones igual» | Reconoce la mejora |
| 12 | La ayuda salía, pero contaba también un ejercicio a medias | Solo cuentan tres días hechos igual. Propone un cambio cada vez |
| 13 | Las dos referencias ya iban separadas | Igual, y la vista previa de 10 a 11 sin guardar |
| 14 | El ✓ guardaba 25 kg de ayuda | Guarda 30 |
| 15 | Ya lo decidía la persona | Igual, con el botón a la vista |
| 16 | A los 21 días proponía 42,5 | A los 21 y 22, ningún peso. En la vuelta aceptada no sube |
| 17 | No existía | Cancelar no cambia nada; aceptar no toca el historial ni pasa kilos |
| 18 | Con un lado sin apuntar, subía; otra máquina heredaba los kilos | Ni una cosa ni la otra |
| 19 | No se ensayó en la 1.10 | Pasa sin conexión en Chromium y con conexión en WebKit |
| 20 | No se ensayó en la 1.10 | Pasa en claro y en oscuro, a 390 × 844, en los dos motores |

- **Actualización real** desde la 1.5.0, la 1.10.0 y la 1.11.0, con un entrenamiento abierto y en los dos motores: la app no se recarga sola y los datos quedan idénticos. Una copia hecha con cada versión se restaura en un perfil limpio. Son seis recorridos, todos bien.
- **Web publicada**, en los dos motores: versión, commit, aviso «Lista sin conexión», vídeo dentro de la app y ninguna petición a otros sitios. Abrirla sin conexión, en Chromium. Además, los 36 recorridos de pesos y de repeticiones se repitieron sobre la web real y pasan.
- **Omitidas: 3 en WebKit.** Al simular «sin conexión», la herramienta corta también la parte que guarda la app. Ese caso se prueba apagando el servidor, y pasa.
- **Dos fallos de verdad que encontró WebKit:** el «Primera vez» que salía un instante al entrenar y la tarjeta de la rutina que llegaba tarde. Se corrigieron en la app, no en las pruebas.
- **Fallos que no eran de la app:** en la 1.11, una prueba larga de WebKit agotó sus 150 s con el equipo cargado; sola, pasa en 38 s. En la web real, dos recorridos de WebKit acabaron en rojo por avisos de Safari sobre dibujos que se estaban descargando al recargar. Esos avisos se descartan ahora, como ya hacía otra prueba, y los dos pasan.

### Dudas científicas que siguen abiertas

- Cuál es la mejor cifra de repeticiones, RIR, series o segundos para una persona concreta. Nada de lo leído la da.
- Si subir al completar el rango es mejor que otras maneras de progresar. No se ha ensayado.
- Dos series frente a tres con el resto igual, en personas entrenadas.
- D25 y D26 no coinciden sobre si agrupar técnicas da más fuerza.
- V02 (más brazo con 20–30 repeticiones) contradice a otros trabajos. Falta leer el artículo completo.
