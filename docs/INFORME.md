# Forja 1.9.1: informe de ejecución

16 de diciembre de 2026. Responde al encargo integral del 15/12/2026 (el documento y `Forja.patch`).

El encargo está hecho y publicado en https://breoganrozasr-web.github.io/App-ejercicios/, en el repositorio y la dirección de siempre. Al actualizar desde la 1.5.0 los datos se conservan. Quedan siete cosas fuera, con su motivo, en [Qué falta](#qué-falta-y-por-qué). **Nada se ha probado en un iPhone físico**: las pruebas usan los motores de Safari (WebKit) y de Chrome (Chromium) con tamaño de iPhone.

| Dato | Valor |
|---|---|
| App | 1.9.1 (el origen era la 1.5.0) |
| Motor de rutinas | 2.4.0 |
| Mapa muscular | 3 en los planes nuevos; los planes y sesiones anteriores conservan el suyo (1 o 2) |
| Copia de seguridad | Formato 4, el mismo; esquema de datos 3 |
| Último commit con código | [`9393d5f`](https://github.com/breoganrozasr-web/App-ejercicios/commit/9393d5f) en `main` |
| Despliegue | [GitHub Actions 49748961773](https://github.com/breoganrozasr-web/App-ejercicios/actions/runs/49748961773): correcto |
| Web publicada | Comprobada con los dos motores en un perfil limpio: versión y commit correctos, sin errores y sin peticiones a otros sitios |
| Pruebas | 319 unitarias, 96 en Chromium y 88 en WebKit (2 omitidas) |

## Lista de cinco minutos para el iPhone

Ensayada en la web publicada con el motor de Safari, salvo el modo avión y el bloqueo, que se probaron aparte. Falta hacerla en el móvil.

1. **Copia antes de nada.** Ajustes → Copia de seguridad → Exportar copia completa. Guárdala en Archivos.
2. **Versión.** Si sale «Hay una versión nueva de la app», pulsa «Actualizar ahora». En Ajustes → Versión y créditos debe poner 1.9.1. Tus entrenamientos y rutinas tienen que seguir ahí.
3. **Hoy.** Sale el día que toca y, a los pocos segundos, «Lista sin conexión».
4. **Rutina en blanco.** Rutinas → Crear la mía, y vuelve atrás sin añadir nada. Hoy y tu rutina siguen igual.
5. **Primera serie.** Pulsa Empezar: la serie 1 se ve sin deslizar.
6. **Un toque y deshacer.** Toca ✓: se apunta y empieza el descanso. La flecha del descanso quita solo esa serie.
7. **Calentamientos.** La segunda vez que haces un ejercicio, cada fila «C» propone su propio peso, distinto del de trabajo.
8. **Buscador.** En Ejercicios escribe «bulgaras»: sale primero la sentadilla búlgara.
9. **Cambiar un ejercicio.** Duplica tu rutina y pulsa «Hacer actual» en la copia, para no tocar la buena. Entrenando: tres puntos → Cambiar por otro ejercicio → «Solo hoy». Repítelo con «Siempre, también en mi rutina». Al terminar, vuelve a hacer actual la tuya.
10. **Modo avión.** Actívalo, cierra la app, ábrela y mira los dibujos de tu rutina.
11. **Bloqueo.** Empieza un descanso, bloquea el móvil un minuto y vuelve: la cuenta va bien y la serie sigue apuntada. Con el móvil bloqueado no puede sonar, porque una web no tiene permiso para hacerlo.

## Qué se ha hecho, por apartado

El parche se aplicó primero en una rama de ensayo: el árbol salió idéntico al de referencia (`5e21cc2e`) y pasó 180 de 180 pruebas. `main` ya había avanzado con las partes 1 y 2 de Claude, así que se combinó por contenido, sin aplicar dos veces lo que ambos habían arreglado. La tabla de qué versión se quedó en cada caso está en [SEGUIMIENTO.md](SEGUIMIENTO.md). `Forja.patch` no se ha subido al repositorio.

### 02 · Errores

- **Ya estaba en `main`:** los nueve errores, corregidos en la 1.6, y uno más que apareció al hacerlo (no se podía escribir en las hojas del entrenamiento).
- **Del parche:** el mapa muscular 3 y la pregunta a partir de 500 kg.
- **Añadido:** ninguna cifra se recorta en silencio. 5000 kg se enseña y se pregunta; antes se quedaba en 1000.

### 03 · Registro rápido

- **Ya estaba en `main`:** foto, «Última vez», la sugerencia en una línea, un toque por serie y los cambios «Solo hoy» o «Siempre».
- **Del parche:** deshacer una serie concreta sin revertir lo posterior.
- **Añadido:** «Siempre» guarda la rutina y la sesión a la vez o no guarda ninguna. Marcar una serie no mueve la pantalla. Si el cronómetro tapa la serie siguiente, la página sube lo justo. Si el móvil no deja guardar, la app avisa y lo sigue intentando.
- **Medido a 390 × 844:** la primera serie ocupa de 566 a 614 px la primera vez, y de 519 a 567 px la segunda, con tres calentamientos encima.

### 04 · Catálogo y dibujos

- **Ya estaba:** 99 ejercicios con 91 dibujos (84 de línea de Everkinetic y 7 de Wikimedia Commons) y 8 vídeos que se abren dentro de la app.
- **Del parche:** 24 ejercicios con sus identificadores, 30 enlaces a MuscleWiki, «Buscar vídeo» y «Poner mi vídeo».
- **Añadido:** 5 ejercicios más, hasta 128. 35 dibujos en color de RepDB, con su crédito. Dos vídeos más. Las 20 búsquedas de aceptación salen las primeras en Ejercicios, al añadir y al cambiar.
- **Decisión:** «Press inclinado en máquina» y «Prensa sentada (horizontal)» van sin dibujo, porque ninguno coincidía con esa variante. La ficha lo dice.

### 05 · Investigación

- **De ChatGPT:** la síntesis S1–S12.
- **Hecho por Claude:** contrastarla con los textos. S1 a S7, S10 y S11, leídos. S8 y S9, en parte. De S12, solo el borrador público. Se añaden dos ensayos, M1 y M2, de los que se leyó el resumen.
- **Resultado:** 15 preguntas con su respuesta, población, certeza y límite, y una tabla de reglas con el antes y el ahora. La mayoría de las reglas se mantiene. S12 no cambia ninguna.

### 06 · Biomecánica

- **De ChatGPT:** los criterios por músculo y 50 explicaciones.
- **Hecho:** cada ejercicio de las plantillas y cada ficha nueva tiene su propio texto: qué músculo trabaja, cuál ayuda, un error que evitar y qué cambia con el agarre o el ángulo.
- **Límite:** lo medido en ensayos es gemelo, isquios, tríceps, bíceps, cuádriceps y hombro lateral. Pecho, dorsal y trapecio no se han estudiado así, según S6. Esos textos son anatomía e inferencia práctica, y por eso dicen «suele».

### 07 · Plantillas

- **Ya estaba:** 26.
- **Del documento:** las 12 nuevas y A19 corregida.
- **Comprobado:** las series y los días de ocho músculos en las 38 coinciden con los controles del documento. Las otras 25 antiguas no cambian.
- **Diferencia:** en A29, A30, A31, A33, A35 y A36 algún día dura unos 5 minutos menos de lo previsto, porque el remo en T y el inclinado en multipower cuentan aquí como máquina y piden menos aproximaciones.

### 08 · Selección, tiempo, cambios y generador

- **Del parche:** cambiar ejercicios en la vista previa, el botón «Usar» fijo y las reglas de cobertura, topes y relleno.
- **Añadido:** esas reglas se reescribieron para repartir entre días y respetar el tiempo. También se puede pedir otro número de días y volver a una versión guardada de la rutina.
- **Medido** con los mismos perfiles en las tres versiones:

| 504 perfiles de gimnasio | 1.5.0 | Parche | Ahora |
|---|---|---|---|
| Falta un grupo grande | 46 | 0 | 0 |
| Algún día con menos de 3 ejercicios | 82 | 0 | 0 |
| Algún día se pasa más del 5 % del tiempo | 98 | 8 | 0 |
| Algún día usa menos del 60 % del tiempo | 178 | 111 | 85 |

Otros 196 perfiles difíciles (avanzado, vuelta, fin de semana, 7 días, casa, parque, exclusiones) están en [EVIDENCIA.md](EVIDENCIA.md). Cuando el material no permite cubrir un grupo, la app lo dice.

### 09 · Claridad visual

- **Del parche:** los primeros recortes de texto.
- **Añadido:** todas las pantallas. Palabras a la vista antes y ahora: Ajustes, de 1136 a 82; primer entrenamiento, de 787 a 252; vista previa de una plantilla, de 1261 a 553; Hoy, de 130 a 83.
- **Se mantiene:** los bloqueos por edad y por salud, con menos texto.
- **Comprobado:** con el texto al doble de tamaño nada se sale ni se corta.

### 10 · Añadidos A–E

Los cinco están hechos, sin pestañas, cuestionarios ni fases nuevas.

- **A.** Botones − y + con el salto real del material: 62,5 + 2,5 da 65 sin marcar la serie.
- **B.** La serie que toca va señalada. En una superserie, primero la pareja.
- **C.** «Última vez» despliega las tres últimas comparables y aparta las de otra máquina o unidad.
- **D.** «Lista sin conexión» solo si es verdad. El recordatorio de copia se puede quitar dos semanas.
- **E.** El resumen compara el tiempo real con el previsto. Con tres días parecidos ofrece acortar el día; nunca cambia series por su cuenta.

### 11 · Datos y calidad

- **Copia:** formato 4. Solo se añade un campo opcional a la sesión (`plannedId`), que las versiones anteriores ignoran.
- **Actualización real** con un entrenamiento abierto desde la 1.5, 1.7, 1.8 y 1.9.0, en los dos motores: no se recarga sola y los datos quedan idénticos. La copia de cada versión se restaura en un móvil limpio.
- **Lyfta:** no hay importador, porque falta el archivo real.

## Fallos que no estaban en el encargo

Aparecieron al probar y están corregidos.

1. **Los dibujos en color no se veían sin conexión.** Lo introdujo Claude en la 1.7: se guardaban, pero la app no los buscaba en su carpeta. Corregido en la 1.9.1.
2. **«Siempre», luego «Solo hoy» y otra vez «Siempre»** perdía el hueco de la rutina.
3. **Una copia dañada por dentro** pasaba la vista previa. Ahora se rechaza entera antes de escribir nada.
4. **En Safari, un peso escrito justo al cerrarse una hoja** se perdía una de cada cinco veces.
5. **Marcar la primera serie** subía toda la pantalla bajo el dedo.
6. **Una pregunta abierta** se quedaba encima de otra pantalla al volver atrás con el gesto.

## Decisiones que conviene revisar con ChatGPT

Son decisiones de producto, no resultados de estudios.

1. **Topes de la propuesta automática:** 8 series directas por grupo para principiantes y 12 para el resto, tres ejercicios o más por día y relleno hasta el 90 % del tiempo.
2. **Movimientos que no se proponen solos:** curl nórdico, buenos días, peso muerto convencional y sumo, fondos y rueda abdominal. Solo salen a mano o en las plantillas que ya los llevan.
3. **Avanzado recibe las mismas series que intermedio.** Puede elegir las plantillas de más volumen y la de seis días.
4. **Al usar una plantilla mandan tus días**, no los de la receta.
5. **El archivo principal no se parte:** pesa 984 KB (261 KB comprimido) y la compilación avisa de su tamaño. Se descarga una vez y luego abre sin conexión.

## Pruebas

Todas pasan. El detalle, los comandos para repetirlas y las incidencias están en [PRUEBAS.md](PRUEBAS.md).

| Qué | Resultado |
|---|---|
| Unitarias | 319 de 319 |
| Chromium (iPhone 13, SE y 15 Pro Max) | 96 de 96 |
| WebKit (iPhone 13) | 88, y 2 omitidas: simular «sin conexión» corta ahí también la parte que sirve la app guardada. Se prueba de otra manera, apagando el servidor, y pasa |
| 28 pantallas a 375×667, 390×844 y 430×932, en claro y en oscuro, con texto normal y al 200 % | Sin desplazamiento lateral ni nada tapado, en los dos motores |
| Móvil lleno, bloqueado, app cerrada sin guardar, sin sitio para dibujos | Correcto en los dos motores |

En la primera pasada de WebKit falló una prueba que esperaba 0,7 segundos a que la página terminara de bajar. Se cambió para esperar a que llegue, sin tocar el límite, y pasa 10 de 10. GitHub Actions ejecuta solo las unitarias y la compilación; las demás se pasaron antes de publicar.

## Qué falta y por qué

| Pendiente | Motivo |
|---|---|
| Probarla en un iPhone físico: una mano, teclado de iOS, VoiceOver, sonido en silencio y suspensión | Claude no tiene un iPhone disponible |
| Importar el historial de Lyfta | Falta el archivo CSV real. Sin él no se inventan columnas |
| Pasar o no los 91 dibujos antiguos al estilo en color | Lo decide Breogán con la comparación de estilos |
| Dibujo exacto de «Prensa sentada (horizontal)» y «Press inclinado en máquina» | No hay uno de esa variante con licencia |
| Terminar de leer S8 y S9, y la versión final de S12 | No se pudieron abrir enteras. Ninguna regla depende solo de ellas |
| Volver a abrir las 30 páginas de MuscleWiki | Las abrió ChatGPT; a Claude no le cargan. En la app son enlaces externos |
| Revisión de un entrenador o un sanitario | No la ha habido |

## Entregas y documentos

| Versión | Commit | Contenido |
|---|---|---|
| 1.9.1 | `9393d5f` | Repaso final |
| 1.9.0 | `0648091` | Menos texto y añadidos A–E |
| 1.8.0 | `fac6f03` | Investigación, 38 plantillas y generador |
| 1.7.0 | `b86e56d` | Catálogo, vídeos y unión con el parche |
| 1.6.0 | `01d0d1d`, `5734557` | Errores y registro rápido |

La rama `claude/forja-1.6` del repositorio tiene los mismos commits que `main`. No se ha borrado ninguna rama, forzado el historial ni cambiado permisos.

Documentos actualizados: [CAMBIOS](CAMBIOS.md), [PRUEBAS](PRUEBAS.md), [ESTADO](ESTADO.md), [SEGUIMIENTO](SEGUIMIENTO.md), [EVIDENCIA](EVIDENCIA.md), [PLANTILLAS](PLANTILLAS.md), [CONTENIDOS_Y_LICENCIAS](CONTENIDOS_Y_LICENCIAS.md), [FORMATO_COPIA](FORMATO_COPIA.md) y [README](../README.md).
