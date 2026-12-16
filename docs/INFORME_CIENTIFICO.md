# Forja 1.12.0: pesos, progresión y ciencia. Informe para revisar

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

## Qué conviene que revises

Son decisiones mías que el encargo no cerraba, o que van un paso más allá.

1. **Después de una molestia no hay ningún peso puesto.** La 1.10 ya no proponía subir, pero dejaba el peso anterior en gris y el ✓ lo guardaba. Ahora se enseña y lo elige la persona.
2. **Un rango antiguo.** Si el ejercicio se hizo hace poco con otro rango, pero el de hoy lleva 21 días o más sin hacerse, se queda el peso de aquel día y subir es opcional. El encargo solo hablaba de la pausa del ejercicio.
3. **Aprender con otro rango o en otra máquina tampoco hereda kilos.** La casilla sale vacía y el ✓ los pide.
4. **Por debajo del rango.** Si ninguna serie llega al mínimo, además de repetir sale la opción de bajar un paso.
5. **Tres series por lado son tres.** Antes, si se apuntaba cada lado en su fila, contaban seis. Los registros no se tocan, pero los totales de semanas pasadas que enseña Progreso bajan en esos ejercicios.
6. **«¿Y con una serie más?» avisa, no bloquea.** Si la semana pasa de 8 series directas en principiantes o de 12 en el resto, dice que son más de las que la app propone sola y que se pueden hacer igual.
7. **La preferencia de repeticiones no supone que domines un ejercicio.** Los que se han hecho menos de cuatro días salen sin marcar. Marcarlos equivale a decir que ya se conocían. Los cuatro días son la regla que Forja ya usaba para las técnicas; ningún estudio los fija.
8. **Las superseries quedan fuera de esa preferencia**, igual que los bloques especiales.

## Qué cambia al entrenar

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

## De dónde salen las series

«Por qué 3 series» se abre en la ayuda del ejercicio y en la rutina. Dice si la cifra viene de la plantilla, del reparto de la semana, de la adaptación de los primeros días o de un cambio de la persona. Si no consta, dice «Tu plan tiene 3 series» y no inventa un motivo.

«¿Y con una serie más?» compara sin guardar nada: todos los músculos principales que sumarían, los minutos del día recalculados y el motivo si ahora no conviene. En la A15, el inclinado del lunes pasa el pecho de 10 a 11 series directas en dos días, como decía el encargo.

## Repeticiones en ejercicios principales

Está plegada en la pantalla de la rutina: como está, 6–8, 8–10 u 8–12. Enseña el antes y el después, lo que se queda igual y por qué, y los minutos. Se puede quitar cualquier ejercicio de un día sin tocar el resto de la semana. «Mantener» no guarda nada. «Usar» crea una versión nueva y se puede deshacer.

- **Cambia** solo multiarticulares para ganar músculo con barra, mancuernas, máquina o polea.
- **No cambia** la práctica de fuerza, lo que va por tiempo, las bandas, la ayuda, el peso corporal, los objetivos por serie ni las repeticiones puestas a mano.
- **Los kilos no pasan de un rango a otro.** Si ya hay un día con el rango nuevo, sigue desde ese. Si no, el peso lo elige la persona.
- **No sale** a menores ni con avisos de salud. Aprendiendo, en la vuelta o con un entrenamiento abierto, dice cuándo se podrá.
- **No se presenta como mejor.** El texto es: «Elige las que te resulten más cómodas. Para ganar músculo valen todas si la serie te cuesta».
- No se guarda como gusto general: si se hace otra rutina, se elige otra vez. Así no hace falta ninguna migración.

## Textos y fuentes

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

## Pruebas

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

## Dudas científicas que siguen abiertas

- Cuál es la mejor cifra de repeticiones, RIR, series o segundos para una persona concreta. Nada de lo leído la da.
- Si subir al completar el rango es mejor que otras maneras de progresar. No se ha ensayado.
- Dos series frente a tres con el resto igual, en personas entrenadas.
- D25 y D26 no coinciden sobre si agrupar técnicas da más fuerza.
- V02 (más brazo con 20–30 repeticiones) contradice a otros trabajos. Falta leer el artículo completo.

## Comprobación rápida en el iPhone

1. **Versión.** Si sale «Hay una versión nueva de la app», pulsa «Actualizar ahora». En Ajustes → Versión y créditos debe poner 1.12.0, y tus entrenamientos tienen que seguir ahí.
2. **El peso de siempre.** Abre un ejercicio en el que la última vez llegaste arriba en todas las series sin anotar el RIR. Tiene que salir «Probar…» y el ✓ tiene que guardar el peso de siempre.
3. **La opción.** Pulsa «Probar…»: cambia el peso de las series que faltan y no marca ninguna. «Volver a…» lo quita.
4. **Las repeticiones.** Toca la casilla de repeticiones: salen − 1 y + 1 y lo que hiciste en esa serie.
5. **El RIR.** Abre «por qué» y «Qué es el RIR», y ciérralo: sigues en la misma serie.
6. **6–8.** Rutinas → tu rutina → «Repeticiones en ejercicios principales» → 6–8. Mira la lista y pulsa «Mantener»: no cambia nada.
7. **Modo avión.** Anota una serie, cierra la app y ábrela: sigue ahí.

## Qué falta

| Pendiente | Motivo |
|---|---|
| Probarla en un iPhone físico | No hay ninguno disponible para las pruebas |
| Leer enteros los artículos | De ninguno consta la lectura íntegra. D04, D09, D20, D27, V01, V02 y V03 no son de acceso abierto: solo el resumen. Ninguna regla depende solo de ellos |
| Revisión de un entrenador o de un profesional sanitario | No la ha habido |
| Importar el historial de Lyfta | Falta el archivo CSV real |
| Vídeo propio de 69 ejercicios | No se encontró uno de licencia libre de esa variante. Llevan imagen de inicio y de final |
