# Pruebas: comandos, resultados reales y comprobaciones pendientes

## Cómo repetirlas todas

```bash
npm ci && npm test && BASE=/ npm run build
# Versión 1.5.0 original, en otra carpeta, para las pruebas de actualización
git worktree add ../forja-150 e6507b5 && (cd ../forja-150 && npm ci && BASE=/ npm run build && BASE=/App-ejercicios/ npx vite build --outDir dist-sub)
BASE=/App-ejercicios/ npx vite build --outDir /tmp/forja-sub
export FORJA_150=$PWD/../forja-150/dist FORJA_150_SUB=$PWD/../forja-150/dist-sub FORJA_SUB=/tmp/forja-sub
npx playwright test                                              # Chromium
PW_WEBKIT=1 npx playwright test --project=webkit-iphone-13       # WebKit (motor de Safari para Linux)
```

Sin esas variables, `upgrade150` y `pwa-real` se omiten (es lo que pasa en GitHub Actions, que solo ejecuta las unitarias).

## Versión 1.22.0 (30/12/2026): motores de entrenamiento

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 747/747 (40 nuevas: `motores122`, `cardio122` y `plantillas122`) |
| Las pruebas nuevas contra la 1.21.1 | Fallan 10 de las 11 de `cardio122`. Los fallos de fuerza, powerbuilding y prioridad se reprodujeron antes con `scripts/calendarios.ts`: 35, 30 y 30 de 35 calendarios |
| `npx tsc -b` y `npm run build` | ✅ |
| E2E Chromium, vuelta entera | 227 de 228. La otra esperaba el número de versión anterior del híbrido (`h1.0`): puesto `h1.1`, su archivo pasa 7 de 7 |
| E2E WebKit para Linux, vuelta entera | 216 pasan, 3 se omiten y 3 fallaron: abajo |
| Actualización real con un entrenamiento abierto | ✅ Diez versiones, de la 1.5 a la 1.21.1 → 1.22.0, en los dos motores: 20 de 20 |
| iPhone físico | No se ha probado |

**Los tres fallos de WebKit**

- `motores122`, comparar una rutina de la 1.21: **error de la prueba**. Buscaba la versión antigua por su sitio en la lista, y los identificadores son al azar. Ahora la busca por el suyo. Corregida, pasa dos de dos.
- `brasa` BR03, «Deshacer»: **sigue fallando en este ordenador**, seis de seis. También con la 1.21.1, cuatro de seis. WebKit sin tarjeta gráfica tarda casi 3 segundos en pintar dos imágenes al pasar un ejercicio a después, y la prueba solo espera 2,5. Con más margen, la función va bien: cuatro de cuatro. No se ha cambiado la prueba.
- `biblioteca118`, volver al mismo sitio tras la demostración: **intermitente**. Falla dos de seis con la 1.21.1 y ninguna de seis con la 1.22.0, aunque falló en la vuelta entera y una de dos al repetirla. Sin causa encontrada.

**«Timeout calling onTaskUpdate» de Vitest.** Una prueba de 1500 perfiles híbridos bloqueaba el proceso 63 segundos, y Vitest corta la comunicación a los 60. Ahora cede el turno entre perfiles y comprueba lo mismo. El límite por prueba pasa de 5 a 30 segundos, porque dos pruebas de la 1.21.1 lo superaban en un ordenador lento sin fallar nada.

## Versión 1.21.1 (30/12/2026): solo textos

| Comprobación | Resultado |
|---|---|
| `npm test`, `npx tsc -b` y `npm run build` | ✅ 707/707 |
| **E2E Chromium, vuelta entera con la compilación definitiva** | ✅ **220 de 220** (16,6 min, tres tamaños de iPhone), sin reintentos ni pruebas cambiadas |
| E2E WebKit para Linux, archivos que tocan esos textos, sin conexión e híbrido | 29 de 30. La que falló abrió bien las veinte pantallas con el servidor apagado, pero WebKit dejó un aviso suyo, «Context is stopped», al salir de una página a media carga. Repetida tres veces, pasa las tres. No se ha tocado la prueba ni se ha encontrado un fallo de la app |
| iPhone físico | No se ha probado |

La vuelta entera de WebKit es la de la 1.21.0: desde entonces solo han cambiado seis textos.

## Versión 1.21.0 (30/12/2026): auditoría final

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 707/707 (nuevas: `rapido121` y `copias121`) |
| `npx tsc -b` y `npm run build` | ✅ |
| E2E Chromium | Vuelta entera: 218 de 220; las 2 que fallaron se explican abajo. Corregidas, pasan 40 veces seguidas cada una. Con la compilación final se han repetido ocho archivos: 53/53. No se ha repetido la vuelta entera con esa compilación |
| E2E WebKit para Linux (iPhone 13), entero y con la compilación final | ✅ 211 pasan y 3 se omiten (105 + 1 y 106 + 2) |
| Actualización real con un entrenamiento abierto, y copia de la versión vieja en un móvil limpio | ✅ 1.5, 1.10, 1.11, 1.12, 1.13, 1.14, 1.15.1, 1.16.0 y 1.17.0 → 1.21.0, en los dos motores (18 de 18), con la compilación final |
| Trece usuarios de principio a fin (`usuarios121`) | ✅ En los dos motores: alta, propuesta, entreno a medias, hojas, resumen y 27 pantallas, sin errores, textos rotos ni controles sin nombre |
| Con el servidor apagado (`pwa-real`) | ✅ Veinte pantallas se abren a la primera en los dos motores, y se entrena, se recarga y sigue |
| iPhone físico | No se ha probado. WebKit para Linux no es Safari de iOS |

Las tres omisiones de WebKit son de siempre: Playwright corta también el service worker al simular «sin conexión» en ese motor. Ese caso lo cubre `pwa-real`, apagando el servidor.

**Rendimiento**: Chromium con el procesador frenado 4 veces, historial inventado, tres rondas alternando versiones. Mediana en milisegundos (mínimo–máximo).

| Sesiones | Acción | 1.17.0 | 1.21.0 | Lectura |
|---|---|---|---|---|
| 100 | Abrir | 363 (340–363) | 348 (344–354) | Igual |
| 100 | Progreso | 150 (133–162) | 140 (137–149) | Igual |
| 100 | Ficha | 39 (32–40) | 35 (30–35) | Igual |
| 100 | Empezar | 338 (337–357) | 243 (232–249) | Más rápido |
| 100 | Marcar serie | 77 (52–78) | 50 (44–51) | Más rápido |
| 1000 | Abrir | 530 (527–570) | 547 (539–609) | Igual o algo peor |
| 1000 | Progreso | 187 (167–195) | 176 (173–198) | Igual |
| 1000 | Ficha | 32 (31–35) | 32 (29–33) | Igual |
| 1000 | Empezar | 1005 (983–1008) | 415 (378–430) | Más rápido |
| 1000 | Marcar serie | 71 (65–86) | 59 (53–60) | Más rápido |
| 3000 | Abrir | 1231 (1160–1238) | 1177 (1161–1223) | Igual |
| 3000 | Progreso | 260 (223–380) | 261 (233–363) | Igual |
| 3000 | Ficha | 31 (30–34) | 38 (34–39) | 7 ms más lenta |
| 3000 | Empezar | 1393 (1375–1400) | 1084 (1077–1099) | Más rápido |
| 3000 | Marcar serie | 108 (101–122) | 88 (84–93) | Más rápido |

Marcar varía mucho entre toques, así que se midió aparte con doce toques seguidos por ronda (36 por versión). Mediana y mitad central:

| Sesiones | 1.17.0 | 1.21.0 |
|---|---|---|
| 100 | 95 (68–105) | 62 (53–79) |
| 1000 | 79 (66–97) | 66 (54–77) |

- **Por qué marcaba lento**: un toque volvía a dibujar todos los ejercicios de la sesión. Ahora, solo el que cambia.
- **Por qué empezaba lento**: se releía de la base todo el historial que ya estaba en pantalla.
- **Abrir la app no ha mejorado**, aunque el archivo principal pasa de 1.696 KB (464 comprimido) en la 1.20 a 600 KB (136), más 222 KB (69) de React aparte. Lo que tarda es leer y dibujar Hoy.
- Con 100 sesiones, la 1.17 marcaba aquí en 77 ms y no en los 124 del informe anterior: son medidas de otro día y otra carga de la máquina. Solo valen las comparaciones dentro de una misma tanda.
- La batería no se ha medido. Memoria tras limpiar, con 1000 sesiones: 9,7 → 10,7 MB en Hoy y 17,6 → 18,7 MB entrenando. Sube alrededor de 1 MB.

**Incidencias**

- **Unir copias perdía datos**: favoritos, opiniones, indicadores, objetivos corporales y extras de la semana. Lo encontró la auditoría de datos. Prueba nueva: `copias121`.
- **El entrenamiento seguía vivo, oculto, al ir a otra pantalla** mientras esta llegaba. Era de esta versión, no se llegó a publicar y lo vio `pulido116` en WebKit. Ahora se cierra y se guarda en el acto.
- **WebKit recuerda una precarga fallida**, incluso tras recargar: el mapa no volvía. Se han quitado esas precargas.
- **«Recargar la app» salía un instante** al pulsar «Reintentar». Lo vio `piezas120` en Chromium; arreglado.
- **La página «se movía 65 px»** al abrir la demostración en mitad del entreno (`biblioteca118`): la prueba medía con la página aún en marcha tras escribir en una casilla. Se registró cada movimiento y ninguno venía de la hoja. Ahora la prueba espera a que esté quieta.
- **`plantillas` C18 y `usuarios121`** en WebKit chocaban con el límite de Playwright de arriba. El caso real está ahora en `pwa-real`.
- **Organizar la semana**: hueco bajo «Guardar» y «+» en otra línea a 320 px. Vistos en las capturas.

## Versión 1.20.0 (30/12/2026): personalización y adaptación individual

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 700/700 (37 nuevas: `personal120`) |
| `npx tsc -b` y `npm run build` | ✅ |
| E2E Chromium | Vuelta entera: 200 de 205; las 5 que fallaron se explican abajo. Corregidas, `personal120`, `brasaplus`, `contraste` y `pantallas19` pasan enteros. Con la compilación final se han repetido `piezas120`, `biblioteca118`, `plantillas` y `personal120`: 16/16 |
| E2E WebKit para Linux (iPhone 13), en dos mitades | Primera: 90 pasan, 1 se omite, 1 falló. Segunda: 104 pasan, 2 se omiten, 1 falló (abajo). Tras el arreglo, `piezas120`, `biblioteca118` y `plantillas` cuatro veces seguidas: esos dos casos pasan siempre |
| Actualización real con un entrenamiento abierto, y copia de la versión vieja en un móvil limpio | ✅ 1.5, 1.10, 1.11, 1.12, 1.13, 1.14, 1.15.1, 1.16.0 y 1.17.0 → 1.20.0, en los dos motores (18 de 18), antes del último arreglo, que no toca datos |
| iPhone físico | No se ha probado. WebKit para Linux no es Safari de iOS |
| Rendimiento | No se ha medido en esta versión. Se mide en la 1.21 contra la 1.17.0 |

**Incidencias**

- **Pantalla en blanco sin conexión (venía de la 1.18)**: si el dibujo del cuerpo o el de una animación no llegaba a cargarse, se caía la pantalla entera. Es lo que hacía fallar a ratos el caso C18 en WebKit. Ahora se dice en su sitio, se puede reintentar y las dos piezas se traen por adelantado. Prueba nueva: `piezas120`.
- **La página se movía al abrir una hoja** en WebKit: el foco pasaba a algo que aún entraba desde abajo. Se pide el foco sin mover la página. Había salido una vez en la 1.19 y otra en esta.
- **Los avisos tapaban «Guardar»** en las pantallas con barra abajo. Ahora salen arriba.
- **«Elegir» en Rendimiento** se cortaba con letra al 200 %. Lo vio `pantallas19`.
- **Tres pruebas nuevas** buscaban un tipo de control equivocado o iban más deprisa que la protección contra dobles toques. Corregidas las pruebas.
- **`brasaplus`** encontró que «En marcha» había dejado de ser una sección en Objetivos. Restaurada, con los grupos dentro.

## Versión 1.19.0 (30/12/2026): progresión del cardio y del plan combinado

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 663/663 (33 nuevas: `cardio119` y `semana119`) |
| `npx tsc -b` y `npm run build` | ✅ |
| E2E Chromium | Vuelta entera: 198 de 201; las 3 que fallaron eran de esta versión (abajo). Corregidas, los cuatro archivos afectados pasan enteros, 25/25. No se ha repetido la vuelta entera con el último ajuste del vídeo; sí `biblioteca118` y `videos110`, 14/14 |
| E2E WebKit para Linux (iPhone 13), en dos mitades | ✅ Primera: 85 pasan, 1 se omite y 2 fallaron (abajo). Segunda: 105 pasan, 2 se omiten. Con la compilación final, `biblioteca118`, `videos110` y `tecnicas` pasan 20/20 |
| Actualización real con un entrenamiento abierto, y copia de la versión vieja en un móvil limpio | ✅ 1.5, 1.10, 1.11, 1.12, 1.13, 1.14, 1.15.1, 1.16.0, 1.17.0 → 1.19.0 en los dos motores. La de 1.5 en WebKit se cortó por tiempo a la primera, con la máquina ocupada; repetida sola, pasa |
| iPhone físico | No se ha probado. WebKit para Linux no es Safari de iOS |
| Rendimiento | No se ha medido en esta versión. Se mide en la 1.21 contra la 1.17.0 |

**Incidencias**

- **Los avisos de lo que se pisa** habían dejado de anunciarse a los lectores de pantalla en el plan combinado. Lo vio `hibrido117`; arreglado.
- **La semana de un programa de carrera** se salía a 320 px con letra al 200 %. Lo vio `pantallas19`; arreglado.
- **Una prueba de la revisión del cardio** miraba la pantalla equivocada. Corregida la prueba: la app hacía lo previsto.
- **WebKit quitaba el silencio al vídeo** al cambiar la velocidad. Los vídeos no llevan sonido; aun así se vuelve a poner.
- **La demostración a pantalla completa en mitad del entreno** movió la página 160 px una vez en WebKit. No ha vuelto a pasar en cinco repeticiones; causa sin confirmar.

## Versión 1.18.0 (29/12/2026): biblioteca audiovisual, anatomía y biomecánica

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 630/630 (nuevas: `motion118` y `anatomia118`) |
| `npx tsc -b` y `npm run build` | ✅ |
| E2E Chromium, entero y con la versión final | ✅ 198/198 (nueva: `biblioteca118.spec.ts`) |
| E2E WebKit para Linux (iPhone 13), en dos mitades | ✅ Primera: 83 pasan y 1 se omite. Segunda: 103 pasan, 2 se omiten y 2 fallaron (abajo); esos dos archivos, repetidos enteros y solos, pasan 9/9 |
| Actualización real con un entrenamiento abierto, y copia de la versión vieja en un móvil limpio | ✅ 1.5, 1.10, 1.11, 1.12, 1.13, 1.14, 1.15.1, 1.16.0 y 1.17.0 → 1.18.0, en los dos motores |
| iPhone físico | No se ha probado. WebKit para Linux no es Safari de iOS |
| Rendimiento | No se ha medido en esta versión. Se mide en la 1.21 contra la 1.17.0 |

**Incidencias**

- **Los dos fallos de WebKit** (`contraste` y el C18 de `plantillas`) salieron con la máquina ocupada por otro trabajo a la vez: el primero agotó el tiempo y el segundo no encontró un apartado abierto. Repetidos solos con la misma compilación, no fallan. No se ha visto otra causa.
- **Cinco fallos de la primera vuelta en Chromium**, arreglados: posición medida antes de que el botón entrara en pantalla, toque sobre las piezas del dibujo, orden de los músculos en las fichas, los datos de la ficha a 320 px con letra al 200 % y las animaciones en las pruebas sin conexión.
- **`regresion117`** compara ahora las propuestas sin los 40 ejercicios nuevos y deja una lista cerrada de los casos en los que uno nuevo entra entre las tres primeras opciones.

## Versión 1.17.0 (27/12/2026): modalidades opcionales y atleta híbrido

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 610/610 (39 nuevas: `regresion117`, `hibrido117` y `deportes117`) |
| `npx tsc -b` y `npm run build` | ✅ |
| Quien no elige modalidad recibe lo mismo que en la 1.16.0 | ✅ 648 propuestas del generador y las 38 plantillas, idénticas |
| 1500 perfiles inventados (nivel en pesas, cardio y calistenia, prioridad, días, minutos, material) | ✅ 1313 planes, 10 de ellos con aviso en la semana, y 187 respuestas que explican por qué no sale un plan. Ninguna sesión pasa del tiempo sin decirlo |
| E2E Chromium, entero y con la versión final | ✅ 193/193 (nuevas: `hibrido117.spec.ts`, 7; `pantallas19` y `contraste` miran además seis pantallas nuevas) |
| E2E WebKit para Linux (iPhone 13), en dos mitades, con la versión final | ✅ 79 y 105 pasan, 3 se omiten (las de siempre), ninguna falla |
| Actualización real con un entrenamiento abierto, y copia de la versión vieja en un móvil limpio | ✅ 1.5, 1.10, 1.11, 1.12, 1.13, 1.14, 1.15.1 y 1.16.0 → 1.17.0, en los dos motores |
| Una copia de la 1.17 (formato 6) en la 1.16.0 | ✅ La rechaza, lo explica y no cambia nada |
| iPhone físico | No se ha probado. WebKit para Linux no es Safari de iOS |

**Rendimiento.** Mismo método que en la 1.16. Milisegundos, dos rondas, 1.16.0 → 1.17.0. No hay mejora: abrir tarda en torno a un 5 % más y lo demás queda dentro de lo que varía la medida.

| Sesiones | Abrir | Progreso | Ficha con historial | Empezar | Marcar una serie |
|---|---|---|---|---|---|
| 100 | 461 / 514 → 539 / 509 | 185 / 201 → 208 / 200 | 54 / 52 → 42 / 49 | 461 / 471 → 443 / 484 | 94 / 92 → 119 / 129 |
| 1000 | 1137 / 1148 → 1209 / 1196 | 317 / 363 → 371 / 356 | 42 / 46 → 49 / 47 | 1098 / 1138 → 1092 / 1170 | 121 / 107 → 120 / 124 |
| 3000 | 1631 / 1613 → 1683 / 1682 | 645 / 794 → 584 / 676 | 75 / 46 → 59 / 47 | 2038 / 2065 → 2031 / 2199 | 170 / 193 → 194 / 196 |

**Incidencias**

- **Con la letra al 200 %** se salían «Movilidad», la semana del plan combinado y dos títulos de fuentes. Lo vio `pantallas19`; arreglado.
- **Los iconos se encogían** junto a un texto largo. Visto en capturas a 320 px; arreglado para toda la app.
- **Una actualización 1.16 → 1.17 «falló» una vez** en Chromium: las dos carpetas de prueba tenían la misma fecha al segundo y el servidor de ensayo contestaba «sin cambios». Con fechas distintas pasa dos de dos, y la web publicada no funciona así.
- **Pruebas anteriores que cambian**: 38 → 50 plantillas en `flows` y `plantillas`; `encargo4` deja sitio a los tipos de ejercicio nuevos; `arreglos16` abría una dirección fija en vez de la de la prueba.

## Versión 1.16.0 (27/12/2026): pulido integral

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 571/571 (43 nuevas: `pulido116.test.ts`) |
| `npx tsc -b` y `npm run build` | ✅ |
| E2E Chromium, entero y con la versión final | ✅ 186/186 (nuevos: `pulido116.spec.ts`, 18; `contraste`, 1; y `pantallas19` también a 402 y 440 px) |
| E2E WebKit para Linux (iPhone 13), en dos mitades | ✅ Primera mitad: 71 pasan y 1 se omite. Segunda: 102 pasan, 2 se omiten y 3 fallaban (abajo). Con la versión final se han repetido enteros `contraste`, `pantallas19`, `pulido116`, `brasaplus` y `resistencia19`: pasan los 54, uno de ellos (P11) a la segunda porque el navegador se quedó colgado (abajo) |
| Actualización real con un entrenamiento abierto, y copia de la versión vieja en un móvil limpio | ✅ 1.5, 1.10, 1.11, 1.12, 1.13, 1.14 y 1.15.1 → 1.16.0, en los dos motores |
| Una copia de la 1.16 en la 1.15.1 | ✅ La lee (mismo formato 5) |
| iPhone físico | No se ha probado. WebKit para Linux no es Safari de iOS |

**Rendimiento.** Historial inventado, procesador cuatro veces más lento, versiones alternadas en la misma máquina, dos rondas. Milisegundos, 1.15.1 → 1.16.0:

| Sesiones | Abrir | Progreso | Ficha con historial | Empezar | Marcar una serie |
|---|---|---|---|---|---|
| 100 | 426 / 389 → 424 / 375 | 244 / 200 → 182 / 176 | 48 / 39 → 43 / 45 | 587 / 430 → 427 / 350 | 124 / 109 → 73 / 82 |
| 1000 | 971 / 1108 → 879 / 747 | 455 / 421 → 338 / 251 | 98 / 87 → 43 / 33 | 1594 / 1551 → 1051 / 1018 | 283 / 201 → 101 / 108 |
| 3000 | 2959 / 2692 → 1262 / 1371 | 2076 / 2071 → 455 / 484 | 939 / 1090 → 39 / 47 | 4419 / 5841 → 1586 / 1888 | 517 / 649 → 256 / 179 |

**Incidencias**

- **WebKit daba tres fallos en la segunda mitad.** Uno era de la app: X12 en [PULIDO-ESTADO.md](PULIDO-ESTADO.md), arreglado y con prueba propia. El otro, de la prueba de contraste: medía una hoja justo al acabar su fundido, y WebKit da en ese instante una opacidad que no es la que se ve. Ahora espera a que termine.
- **P11 dejó colgado WebKit una vez**, al volver atrás desde una ficha con vídeo recién abierta. Es el mismo cuelgue de su biblioteca de vídeo en Linux que ya se vio en la 1.13; repetido el archivo entero, 18/18. En un iPhone no se ha comprobado.
- **Una preferencia cambiada justo antes de cerrar se perdía.** La destapó `brasaplus` M19 al fallar una vez.
- **Pruebas anteriores que cambian**: `extras19` espera «1 h 35 min» en vez de «95 min», y el alta tiene botones nuevos de material (`helpers.ts` los distingue por su nombre exacto).

## Versión 1.15.1 (27/12/2026)

Un arreglo en Hoy. `npm test` 528/528, Chromium 164/164 y, en WebKit, los seis archivos que miran Hoy, el contraste, las pantallas y el uso sin conexión: 27 pasan y 2 se omiten. El resto de WebKit es el de la 1.15.0.

## Versión 1.15.0 (27/12/2026): Brasa Plus

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 528/528 (42 nuevas: `brasa_sesion.test.ts` y `brasa_progreso.test.ts`) |
| `npx tsc -b` y `npm run build` | ✅ |
| E2E Chromium | ✅ 164/164 (nuevos: `brasaplus.spec.ts`, 13; `contraste.spec.ts`, 2; y `pantallas19` también a 320 × 568) |
| E2E WebKit para Linux (iPhone 13), en dos mitades | ✅ 54 y 100 pasan, 3 se omiten (las de siempre). Una más, M07, se cortó porque se cerró el navegador durante el alta; repetida seis veces, pasa. No se sabe por qué se cerró |
| Actualización real con un entrenamiento abierto | ✅ 1.5, 1.10, 1.11, 1.12, 1.13 y 1.14 → 1.15.0, en los dos motores |
| Una copia de la 1.15 en la 1.14 | ✅ La rechaza y no cambia nada |
| 1000 sesiones inventadas (5,7 MB), procesador cuatro veces más lento | Abrir 0,9 s (1.14: 0,95), Progreso 0,46 s (0,45), marcar una serie 0,19 s (0,23–0,30) |

**Los dos fallos intermitentes de la 1.14, con su causa. No era la carga de la máquina, aunque hacía que se vieran más.**

- **`motor2 · A15`**: la prueba buscaba `.hero-day`, que desde la 1.14 ya no estaba en la tarjeta de Hoy tras elegir «Repetirla otro día». Pasaba solo si llegaba a ver un instante la tarjeta anterior. Contra la 1.14 con WebKit frenado falla 23 veces de 24. Ahora mira el título que se queda (`.hero-title`).
- **`pantallas19` a 390 px**: era de la app. Al entrar en la sesión recolocaba la página hasta cuatro veces en un segundo, y pisaba un desplazamiento hecho sin tocar la pantalla. Ahora, si la página no está donde ella la dejó, no la mueve. Con tres procesos ocupando la máquina, pasa.
- Al mirarlo apareció otro: `BR03` fallaba con la máquina frenada porque el aviso con «Deshacer» duraba 6 segundos. Ahora dura 8.

**Pruebas anteriores que han cambiado, y por qué**

| Prueba | Cambio |
|---|---|
| Nueve archivos | «Otro día de la rutina» se llama «Cambiar día» |
| `flows`, `encargo4`, `plantillas18`, `repeticiones112`, `tecnicas` | A la rutina se entra por «Ver rutina», no por la tarjeta entera |
| `encargo4` (formato) y su E2E | La copia es formato 5. Los apartados de Ajustes tienen otros nombres. D16 espera a que la sesión esté guardada |
| `entreno16` | La explicación de «primera vez» va detrás de «Por qué»: se comprueba la frase corta y que se abre |
| `entreno16`, `pantallas19` | Una pausa de 0,4 s antes de tocar la primera alternativa: sale donde se acaba de tocar y la app lo toma por un doble toque |
| `motor2` | «+60» está en la hoja del descanso, y ahora se comprueba que suma 60. A15, lo de arriba |
| `mejoras` | «Registrar una sesión pasada» está en «Más formas de entrenar» |
| `catalogo17` | El botón se llama «Deshacer» |
| `flows` | «Parcial» se llama «A medias». Se comprueba que hay una sola rutina de otra forma |
| `arreglos16`, `plantillas` | El filtro de músculo se abre con su botón. «Ver las 38» |
| `pantallas19` | Más pantallas, 320 px y la franja de abajo nueva. La lista de casillas se relee, porque los calentamientos se pliegan |

## Versión 1.13.1 (17/12/2026): repaso del encargo de la 1.13

**Primero se reprodujo**, con la 1.13.0 y con datos inventados:

| Caso | 1.13.0 | 1.13.1 |
|---|---|---|
| Molestia marcada hoy, con la primera serie hecha con 40 kg | Las otras dos seguían con 40 kg y un toque los guardaba | Vacías; el ✓ pide los kilos. Con 30 escritos en la segunda, la tercera propone 30 |
| Dominadas con +10 kg, tres veces por debajo de 8 | «Llevas 3 veces igual», sin opción de bajar | «Van 3 veces sin llegar a 8» y «Bajar a +8 kg» |
| Fondos con 20 kg de ayuda, tres veces por debajo | «Bajar un poco el peso», y es ayuda | «Subir la ayuda a 25 kg» |
| Dominadas sin lastre o la barra vacía, dos veces por debajo | «Te faltó margen» | «Van 2 veces sin llegar a 8» y otra variante, con su botón si la hay |
| Tres zancadas por lado | 22 minutos, y 12 las mismas sin apuntar el lado | 12 de las dos maneras |
| 6–8 hace 60 días, al elegir 6–8 | «Sigues desde el 18/10» | «Hace tiempo, así que el peso lo eliges tú» |
| Un ejercicio que molestó dos días | «Una más» empezaba por él | «Una menos» empieza por él, y «Una más», por otro |
| Revisión de fase con 90 minutos y pecho como prioridad | En 16 de las 38 plantillas y 8 de 12 propuestas, «No cabe otra serie en tu tiempo», y sí cabía | La ofrece, o dice el motivo de verdad |

Las pruebas nuevas, pasadas contra la 1.13.0: de las 23 unitarias **fallan 20** (15 por lo que hacía la app y 5 porque la función no existía) y 3 ya pasaban; las 7 de pantalla **fallan todas**. Con el código actual pasan todas.

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 486/486 (23 nuevas en `repaso1131.test.ts`; `masivas112` comprueba además las reglas nuevas en sus 20.000 historiales) |
| `npx tsc -b` y `npm run build` | ✅ |
| E2E Chromium | ✅ 142/142 (7 nuevas en `repaso1131.spec.ts`) |
| E2E WebKit (iPhone 13) | ✅ 133 pasan y 3 se omiten, las de siempre |
| Actualización real con un entrenamiento abierto, y copia de cada versión en un móvil limpio | ✅ 1.5.0, 1.10.0, 1.11.0, 1.12.0 y 1.13.0 → 1.13.1, en los dos motores: 100 comprobaciones, ningún fallo |
| Copia de la 1.13.1, con una molestia marcada, abierta con la 1.5.0, 1.10.0, 1.11.0, 1.12.0 y 1.13.0 | ✅ en los dos motores, con los mismos datos y sin perder el campo nuevo |
| Toques al azar en un entrenamiento, marcando y quitando molestias | ✅ 20 recorridos en los dos motores (los cinco últimos, con la versión final), 1.059 acciones y 14.384 comprobaciones: ningún peso de antes de la molestia vuelve a salir ni se guarda solo. La 1.13.0 falla en los dos que se pasaron |
| Toques al azar por toda la app | ✅ 712 acciones con cinco semillas, dos en WebKit y otra centrada en la revisión por músculo: ningún error |
| Generador | ✅ sin cambios: 180 propuestas y las 38 plantillas en los tres niveles, idénticas a las de la 1.13.0 |
| Web publicada | ✅ despliegue 49984429813 correcto; App 1.13.1, build `29d9e60`, reglas 2.6.1. En los dos motores: alta, pesos, vídeo, imágenes y ninguna petición a otros sitios; uso sin conexión, en Chromium. Además, `progresion111`, `repeticiones112`, `revision113` y `repaso1131` enteros contra la web: 34/34 en Chromium y en WebKit, después de corregir dos pruebas (abajo) |

**Incidencias**

- **Un fallo de la propia 1.13.1, encontrado antes de publicar.** Los toques al azar dieron con él: al desmarcar una serie hecha antes de la molestia volvían sus kilos, y otro toque los guardaba. Pasaba lo mismo con «Duplicar». Ahora esa serie va sin kilos, como las demás que quedan. Después se repitieron con la versión final las unitarias, los dos navegadores enteros y las actualizaciones.
- **Una actualización desde la 1.13.0 no avisó de la versión nueva, en Chromium.** No era la app. Para esta prueba la 1.13.0 se había compilado después que la 1.13.1, y el servidor de pruebas decide por la fecha del archivo: contestó que no había cambios. Con las fechas en su orden, bien todas las veces. GitHub Pages identifica cada versión por su etiqueta (ETag), no solo por la fecha.
- **Uno de los recorridos al azar no llegó a empezar en WebKit**: el navegador dio un error interno al abrir la página. Repetido, bien.
- **Dos pruebas en rojo contra la web publicada, en WebKit, por las propias pruebas.** Una leía las casillas justo después del toque, sin esperar a que la app las pintara. La otra recarga la página y no descartaba los avisos de descargas cortadas, como ya hacen las demás que recargan. Corregidas las dos y repetidos sus archivos enteros: 20 de 20 en la web y 20 de 20 en cada motor en local. La app publicada no cambia.

**Pruebas antiguas que cambian** (ninguna se ha quitado):

- `masivas112`: pedía que una racha por debajo del rango tuviera siempre un peso menor como opción, y en peso corporal, bandas o la barra vacía no lo hay. Ahora pide más: que se diga igual en cada forma de anotar, que el paso fácil vaya en el sentido que toca y que con una molestia de hoy no salga ningún peso.
- `revision113`: la lista de ejercicios que molestaron lleva también su identificador.

**No probado:** un iPhone físico. WebKit para Linux no es Safari de iOS.

## Versión 1.13.0 (16/12/2026): última revisión científica y funcional

**Primero se reprodujo**, con la 1.12.0 y con datos inventados:

| Caso | 1.12.0 | 1.13.0 |
|---|---|---|
| 8–12 hace 20 días, 4–6 hace 3 | Propone 42,5 y un toque lo guarda | Igual |
| 8–12 hace 21, 22 o 60 días, 4–6 hace 3 | Pone 40 kg, el ✓ los guarda y ofrece 42,5 | Casilla vacía, «Hace 21 días que no haces 8–12», el ✓ pide los kilos y «Usar último peso (40 kg)» va aparte |
| Molestia en 8–12 hace 5 días, 4–6 sin molestia hace 2 | «Sube a 42,5 kg» | Sin peso: «No subas: te molestó» |
| Aviso de salud y última vez con molestia | El ✓ guarda 40 | Sin peso puesto |
| Bloque descendente de hace 45 días, o con molestia | Rellena 40 | Sin rellenar: pide los kilos |
| Dos días buenos y uno malo (6/6/5 en 8–12) | «Llevas 3 veces igual», sin opción de bajar | «Un día suelto no dice mucho: repite», y «Bajar a 40 kg» aparte |
| Dos o tres seguidos por debajo | Igual que un día suelto, o estancado | «Van 2 veces sin llegar a 8» |
| Tres izquierdas y dos derechas | 3 series | 2 completas y 1 de un solo lado |
| Cuatro días hechos sin confirmar nada | «Conocido» | «4 días aquí», sin confirmar |
| Press de banca en superserie, con la preferencia 6–8 | No se puede | Se puede marcar; su pareja no cambia |

De las 52 pruebas unitarias nuevas o ampliadas, pasadas contra el código de la 1.12: **44 fallan** (25 por lo que hacía la app y 19 porque la función no existía) y 8 ya pasaban. Con el código actual pasan todas.

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 463/463 (49 nuevas en `revision113.test.ts`; las tres pruebas en masa comprueban además las reglas nuevas) |
| `npx tsc -b` y `npm run build` | ✅ |
| Rango abandonado 20, 21 y 22 días; ejercicio reciente con otro rango; peso antiguo elegido a propósito | ✅ unitarias «Decisión 2» y e2e «Rango abandonado» |
| Series por lado sin completar | ✅ «Decisión 5»; e2e «Tres de la izquierda y dos de la derecha». La sesión guardada queda idéntica |
| Preferencia en superseries | ✅ «Decisión 8», también en las 38 plantillas; e2e |
| Más series que las automáticas, sin bloqueo | ✅ guarda 20 series de un músculo y conserva la versión anterior; e2e de 12 a más |
| Familiaridad sin confirmación | ✅ «Decisión 7»; e2e «Cuatro días hechos no son un aprobado» |
| Un día flojo frente a varios | ✅ «Decisión 4»; e2e |
| Historial y copias de versiones anteriores | ✅ «Compatibilidad»; además, las actualizaciones reales de abajo |
| Registro de un toque | ✅ a los 20 días, un toque guarda 52,5 × 8; con un día flojo, el peso de siempre |
| Generador | ✅ sin cambios: mismas propuestas y mismas 38 plantillas |
| Guardar una rutina sin espacio, y con un doble toque | ✅ dos pruebas nuevas en `resistencia19`. Con la 1.12 fallan las dos: no decía nada y guardaba dos rutinas iguales |
| La casilla en la que se escribe, siempre a la vista | ✅ una prueba nueva en `pantallas19`, que con la 1.12 falla. Con el equipo muy cargado, antes quedaba tapada en 9 de 1.840 toques; ahora, en 0 de 1.840 |
| E2E Chromium | ✅ 135/135 con la versión final. Después se corrigieron tres esperas de las propias pruebas y se repitieron los cuatro archivos tocados: 35/35 |
| E2E WebKit (iPhone 13) | ✅ 126 pasan y 3 se omiten, las de siempre: simular «sin conexión» en WebKit corta también el service worker. Ese caso se prueba en `pwa-real` apagando el servidor, y pasa |
| Actualización real con un entrenamiento abierto, y copia de cada versión en un móvil limpio | ✅ 1.5.0, 1.10.0, 1.11.0 y 1.12.0 → 1.13.0, en los dos motores: 80 comprobaciones, ningún fallo |
| Copia de la 1.13 abierta con la 1.12 | ✅ en los dos motores, con los mismos datos |
| Toques al azar por toda la app | ✅ 1.114 acciones con cuatro semillas, una en WebKit y otra centrada en la revisión por músculo: ningún error |
| Web publicada | ✅ despliegue 49921062205 correcto; App 1.13.0, build `dc60507`, reglas 2.6.0. En los dos motores: alta, pesos, vídeo, imágenes y ninguna petición a otros sitios; uso sin conexión, en Chromium. Además, `progresion111`, `repeticiones112` y `revision113` enteros contra la web: 27/27 en Chromium y 27/27 en WebKit |

**Incidencias**

- **`pantallas19`, cuatro pruebas en rojo en el primer pase de Chromium.** Una clase de estilo nueva, `.facts`, se llamaba igual que otra que ya usaba la ficha del ejercicio, y partía palabras como «Pecho» en dos líneas. Lo encontró `pantallas19`, que ya existía. Se corrigió en la app cambiándole el nombre, y esa prueba mira ahora también la pantalla nueva en los tres tamaños, en claro, en oscuro y con el texto al 200 %.
- **«La primera serie de verdad», en rojo una vez en WebKit.** Tras pulsar «Usar esta plantilla», la rutina de antes seguía puesta tres minutos después. No se ha podido repetir: 12 veces esa prueba y 218 veces los mismos pasos, con el equipo muy cargado, y siempre bien. **La causa no consta.** Encaja con un guardado que falló sin avisar, pero no se ha podido comprobar. Al buscarla salieron los dos fallos de guardar una rutina, que ya existían y están corregidos. Además, cinco pruebas cambiaban de pantalla sin esperar a que la app confirmara la rutina; ahora esperan, como haría una persona.
- **«Con el teclado abierto», en rojo una vez en WebKit.** Esta vez sí se pudo repetir: con cinco navegadores a la vez, en 7 de 40 recorridos alguna casilla se quedaba debajo de la barra de descanso. El navegador movía la página a la vez que la app y pisaba su movimiento. Era un fallo de la app, ya presente en la 1.12. Corregido y medido igual: 0 de 40.
- **«Todas las pantallas», sin terminar alguna vez en WebKit con el equipo cargado.** Ya había pasado en la 1.11. Ahora consta la causa: el navegador se queda colgado dentro de GStreamer, la biblioteca de vídeo de WebKit para Linux, al salir deprisa de una ficha con vídeo. Se vio con un depurador, en 3 de 400 cambios de pantalla. No es la app, y el iPhone usa otro reproductor. En esa prueba, que mira dónde cae cada cosa, el vídeo se queda en su imagen solo en WebKit; que se reproduce lo sigue comprobando `videos110`. Repetida 39 veces con cuatro a la vez, ningún cuelgue.
- **La misma prueba, en rojo 2 veces de 66 con el equipo cargado**: «Serie», «kg» y «Rep.» debajo de la barra en Entreno. La prueba medía antes de que la página terminara de crecer. Ahora baja hasta que deja de crecer: 18 de 18.
- **Avisos en la consola de WebKit al recargar mientras se guardan dibujos o vídeos** («Context is stopped»; en la web publicada, «due to access control checks»). Son descargas cortadas por la recarga, que se retoman después, y ya se descartaban en otras pruebas. Ahora hay una sola lista para las que recargan.

**Pruebas antiguas que cambian, porque cambió la regla que comprobaban** (ninguna se ha quitado):

- `progresion111`: un rango con 25 días sin hacer ya no deja el peso puesto ni la subida como opción.
- `entreno16`: la línea corta se prueba también con los tipos nuevos, con los mismos límites de longitud.
- `tecnicas`: la familiaridad dice solo los días que constan. Sigue comprobando cuándo se puede proponer una técnica.
- `repeticiones112` (unitaria): una superserie ya no queda fuera.
- `repeticiones112` (e2e): marcar un ejercicio ya no lo da por conocido.

**No probado:** un iPhone físico. WebKit para Linux no es Safari de iOS.

## Versión 1.12.0 (16/12/2026): repeticiones a tu gusto

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 414/414 (13 nuevas en `repeticiones112.test.ts`, 3 en `masivas112.test.ts` y 1 en `progresion111.test.ts`) |
| 20.000 historiales inventados, siempre los mismos | ✅ Nunca sube sin el rango completo, el margen anotado y menos de 21 días. No propone más de lo que se hizo sin decirlo, no escribe nada raro y no toca el historial |
| 6.000 entrenamientos con los toques en cualquier orden | ✅ El ✓ guarda lo que se ve. La opción solo cambia las filas que enseñan ese peso. No toca lo hecho, el calentamiento ni lo borrado |
| La preferencia en las 38 plantillas y 45 propuestas, con los tres rangos | ✅ Solo cambia las repeticiones de multiarticulares con peso. Series, descansos, fuerza y volumen semanal, iguales |
| 2.164 toques al azar por toda la app, en los dos motores | ✅ Ningún error de la app ni texto roto (guion aparte, fuera del repositorio) |
| Caso 17 del encargo (de 8–12 a 6–8) | ✅ Mirarlo y dejarlo no cambia nada; aceptarlo crea una versión nueva sin tocar el historial ni pasar kilos; los minutos se recalculan. En la pantalla: la primera vez con 6–8 no hay peso puesto y el ✓ lo pide; la banca de 4–6 del lunes sigue con su propia referencia |
| Lo que no debe cambiar | ✅ fuerza, tiempo, bandas, ayuda, peso corporal, objetivos por serie, superseries, bloques y repeticiones puestas a mano |
| Menores, avisos de salud, aprendizaje, vuelta poco a poco y entrenamiento abierto | ✅ no sale o dice cuándo se podrá |
| «Por qué 3 series» después de usarla | ✅ sigue diciendo si salen del reparto de la app o de ti. Si no consta, no inventa una razón |
| Generador | ✅ sin cambios: misma matriz |
| E2E Chromium | ✅ 123/123 a la primera |
| E2E WebKit (iPhone 13) | ✅ 114 a la primera y 3 omitidas (las mismas que en la 1.11). Un pase anterior, con la 1.12 a medio hacer, falló en «Todas las pantallas»: era la tarjeta nueva de la rutina, que salía tarde y empujaba lo de debajo. Se corrigió en la app |
| Actualización real 1.5.0, 1.10.0 y 1.11.0 → 1.12.0 con un entrenamiento abierto, y copia de cada una en un móvil limpio | ✅ en los dos motores, seis recorridos: no se recarga sola y los datos son idénticos |
| Web publicada, 1.12.0 (`03d7ded`) | ✅ en los dos motores: versión, «Lista sin conexión», vídeo, ningún error y ninguna petición a otros sitios. Los 36 recorridos de `progresion111` y `repeticiones112`, repetidos sobre la web real. Dos acabaron en rojo en WebKit por avisos de Safari sobre dibujos a medio descargar; se descartan, como en `pantallas19`, y pasan |

**No probado:** un iPhone físico.

## Versión 1.11.0 (16/12/2026): pesos y progresión

**Primero se reprodujo.** Los seis hallazgos del encargo, contra la 1.10.0, con la función real y con datos inventados:

| Caso | 1.10.0 | 1.11.0 |
|---|---|---|
| P1 · 40 kg × 12/12/12, RIR 0/vacío/2 (y 1/vacío/3) | Ofrece 42,5 | Repite 40, sin opción de subir |
| P2 · lo mismo sin ningún RIR | Propone 42,5 | Propone 40 y «Probar 42,5 kg» aparte |
| P2 · 30 kg de ayuda sin RIR | Propone 25 | Propone 30 y la opción de 25 aparte |
| P3 · 10/10/10 → 11/11 → 12/11 con 3, 2 y 2 series | «Llevas 3 sesiones igual» | Reconoce la mejora |
| P4 · 20, 21 y 22 días | Sube, sube, vuelta gradual | Sube, vuelta gradual, vuelta gradual |
| P5 · 12/11/10 a 40 kg | 12/11/10 en sus filas (bien), salvo en planes con grupos | 12/11/10 siempre |
| P6 · 45/42,5/40 × 12, RIR 3 | Sube a 42,5 en las tres | Cada fila conserva su peso |

Y en la pantalla, que es lo que cuenta (qué guarda el ✓ de un toque, sin escribir nada): banca sin RIR, 42,5 × 8 → ahora 40 × 12; fondos con 30 kg de ayuda, 25 × 8 → ahora 30 × 12; mancuernas de 20 kg con RIR 0/vacío/2, 22 × 8 → ahora 20 × 12; a los 21 días, 42,5 × 8 → ahora pide los kilos.

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 397/397 (68 nuevas: 56 en `progresion111.test.ts` y 12 en `series111.test.ts`) |
| Casos 01–16 y 18 del encargo | ✅ `progresion111.test.ts` (01–12, 14–16, 18 y los dos rangos del 13) y `series111.test.ts` (13: de 10 a 11 series de pecho sin tocar la rutina) |
| Casos 19 y 20 | ✅ `progresion111.spec.ts`: 52,5 kg, RIR 0, RIR vacío y kilos por mancuerna sin conexión, recargar, deshacer una sin tocar la otra, copia y restauración; primera serie a la vista a 390 × 844 en claro y en oscuro; tocar la opción no marca ninguna serie ni mueve la fila |
| Caso 17 (cambiar de rango) | En la 1.12, con la preferencia de repeticiones |
| Generador | ✅ sin cambios: misma matriz que en la 1.8 |
| E2E Chromium | ✅ 118/118 a la primera |
| E2E WebKit (iPhone 13) | ✅ 108 a la primera, 3 omitidas (simular «sin conexión» en WebKit corta también el service worker; ese caso se prueba en `pwa-real` apagando el servidor, y pasa) y 1 que se quedó sin tiempo: «Todas las pantallas a 430 × 932» llegó al límite de 150 s con el equipo cargado. Repetida sola, pasa en 38 s |
| Actualización real 1.5.0, 1.9.1 y 1.10.0 → 1.11.0 con un entrenamiento abierto, y copia de cada una en un móvil limpio | ✅ en los dos motores, seis recorridos: no se recarga sola y los datos son idénticos |

**Incidencia:** «Caso 10 · exportar copia» falló una vez en Chromium porque el robot pulsó dos botones en el mismo sitio en menos de 0,35 s, y la app lo ignora a propósito. La prueba espera ahora lo que tarda una persona (igual en otras tres que hacían lo mismo). La protección no se ha tocado.

**Pruebas antiguas que cambian:** en `entreno16` y `extras19` (unitarias) se añaden las sugerencias nuevas a los límites de longitud, y las tres veces iguales pasan a ser de días distintos. En `plantillas.spec` cambia el texto de «Por qué estas series».

**No probado:** un iPhone físico. WebKit para Linux no es Safari de iOS.

## Versión 1.10.0 (16/12/2026): vídeos dentro de la app

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 329/329 (10 nuevas en `videos110.test.ts`) |
| Generador | ✅ la matriz de 504 perfiles da lo mismo que en la 1.9.1: los vídeos no cambian ninguna rutina |
| E2E Chromium | ✅ 102 a la primera y 1 que falló por la prueba, no por la app (ver abajo); corregida, pasa 10 de 10 con el equipo cargado. Tras el último arreglo del vídeo se repitieron solo las pruebas de vídeo y de sin conexión |
| E2E WebKit (iPhone 13) | ✅ 93 a la primera, 3 omitidas y 1 que se quedó sin tiempo (ver abajo) |
| Los 59 vídeos se abren, arrancan solos y sin sonido, y se paran al tocarlos | ✅ en los dos motores, en claro y en oscuro |
| Modo avión (`sinconexion19`, `pwa-real`) | ✅ se ven los vídeos y las imágenes de todos los ejercicios de la rutina |
| Un vídeo que falla | ✅ se dice, quedan las imágenes de inicio y final, y «Reintentar» lo carga |
| Ninguna ficha saca a YouTube ni a un buscador de vídeos | ✅ recorrido automático de todas las fichas |
| Actualización real 1.5.0 y 1.9.1 → 1.10.0 con un entrenamiento abierto, y copia de cada una restaurada en un móvil limpio | ✅ en los dos motores: no se recarga sola y los datos son idénticos |

**Incidencias de la ejecución:**
- «Cambiar un ejercicio» (`entreno16`) falló en Chromium porque el robot tocaba dos veces el mismo punto en menos de 0,35 s. La app ignora ese segundo toque a propósito, para que un doble toque no elija nada sin querer. Ahora la prueba espera lo que tarda una persona; la protección no se ha tocado.
- «Todas las pantallas a 375 × 667» se quedó sin tiempo (150 s) en WebKit mientras el equipo compilaba otra cosa. Repetida sola, pasa en 34 s. No se ha cambiado.

- El iPhone no carga un vídeo hasta que se le pide reproducir, y con el ahorro de batería no deja que arranque solo. La primera versión esperaba a que estuviera cargado, así que ahí no habría arrancado nunca ni habría salido el botón. Se imitó ese comportamiento en dos pruebas nuevas: fallan con el código anterior y pasan con el corregido, en los dos motores.

**No probado:** nada de esto se ha visto en un iPhone físico. Imitar su comportamiento no es lo mismo: falta comprobar en él que el vídeo arranca solo y que, con el ahorro de batería puesto, sale el botón.

## Versión 1.9.1 (16/12/2026): repaso final

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 319/319 (12 nuevas: 11 en `copias19.test.ts` y 1 en `entreno17.test.ts`). Las 11 que reproducen un fallo se ejecutaron antes contra la 1.9.0: fallan las 11 |
| E2E Chromium (iPhone 13, SE, 15 Pro Max) | ✅ 96/96 (20 nuevas) |
| E2E WebKit (iPhone 13) | ✅ 88 y 2 omitidas: simular «sin conexión» en WebKit corta también el service worker. Ese caso se prueba de otra manera en `pwa-real`, apagando el servidor, y ahí sí pasa |
| Todas las pantallas (28 rutas) a 375×667, 390×844 y 430×932, en claro y en oscuro, con el texto normal y al 200 %, en los dos motores | ✅ sin desplazamiento lateral, sin nada tocable debajo de las barras, sin botones ni números cortados y sin palabras partidas. También el alta, las hojas y cada fila abierta de Ajustes |
| Primera serie de verdad a 390×844, con la página arriba del todo | ✅ la primera vez ocupa de 566 a 614 px; la segunda, con tres calentamientos encima, de 519 a 567 px. La ventana llega a 844 px. Igual en los dos motores, en claro y en oscuro |
| Teclado abierto (ventana de 508 px) y descanso en marcha | ✅ ninguna casilla del entrenamiento queda debajo de la cabecera ni del cronómetro |
| PWA real en `/App-ejercicios/` (`pwa-real`): manifiesto, alcance, iconos, rutas; servidor apagado | ✅ en los dos motores: abre, enseña los dibujos (también los de color), anota 47,5 × 9, aguanta una recarga y sigue al volver la red |
| Actualización real desde la 1.5.0 con un entrenamiento abierto (`pwa-real`) | ✅ en los dos motores: no se recarga sola, los datos son idénticos y queda una sola versión guardada |
| Datos de la 1.5.0 en uso y su copia en un móvil limpio (`upgrade150`) | ✅ en los dos motores: 52,5 × 9 |
| Actualización real 1.5, 1.7, 1.8 y 1.9.0 → 1.9.1 con un entrenamiento abierto, y copia de cada versión restaurada en un móvil limpio | ✅ en los dos motores |
| Escritura que falla, app cerrada sin haber podido guardar, móvil bloqueado 90 s y 3 min, sin sitio para los dibujos (`resistencia19`) | ✅ en los dos motores |
| Cambiar de ejercicio con 40 kg ya hechos: cancelar, solo hoy, siempre dos veces, solo hoy encima, volver al original, recargar y repetir ese día | ✅ en los dos motores |

**Incidencias de la ejecución:** en la primera pasada de WebKit falló «Caso 14 · entrenamiento» (`layout`): esperaba 0,7 s a que la página bajara con suavidad hasta la última casilla y el equipo iba cargado. Ahora espera a que llegue y comprueba que se queda; pasa 10 de 10 con el procesador ocupado. El límite no cambia.

**Aviso de tamaño:** Vite avisa de que el archivo principal pasa de 500 KB (984 KB; 261 KB comprimido). Se deja así: se descarga una vez, queda guardado y abre sin conexión. Partirlo en trozos añadiría formas de fallar sin red. La app guardada ocupa 1,2 MB y todos los dibujos 2,7 MB (solo se bajan solos los de tu rutina).

**No probado:** nada de esto se ha hecho en un iPhone físico. Falta ver en él VoiceOver, el teclado de iOS, el sonido con el móvil en silencio y la suspensión real.

Pruebas antiguas que cambian: `extras19` B (ahora mide también la primera serie, a 390×844) y `layout` «Caso 14 · entrenamiento» (ver arriba).

## Versión 1.9 (16/12/2026)

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 307/307 (18 nuevas en `extras19.test.ts`) |
| E2E Chromium (iPhone 13, SE, 15 Pro Max) | ✅ 76/76 (6 nuevas en `extras19.spec.ts`) |
| E2E WebKit (iPhone 13) | ✅ 69/69 y 1 omitida (caso 9) |
| Texto a la vista, pantalla por pantalla, con el mismo guion en la 1.5 y en la 1.9 | ✅ tabla en [CAMBIOS.md](CAMBIOS.md); ninguna de las expresiones que había que quitar queda en la app compilada |
| Zonas de toque en 30 pantallas (¿responde el control a 21 px de su centro en las cuatro direcciones?) | ✅ todas, salvo los enlaces dentro de una frase |
| Actualización real 1.5 → 1.9, 1.7 → 1.9 y 1.8 → 1.9 con un entrenamiento abierto (WebKit; 1.8 también en Chromium) | ✅ sin recarga forzada; sesiones, series, rutinas, versiones y perfil idénticos; una copia de cada versión se restaura en un móvil limpio |

**Fallo encontrado por las pruebas y corregido:** en WebKit, una de cada cinco veces, escribir un peso justo al cerrarse la hoja de la nota fija perdía lo escrito: la hoja devolvía el cursor al botón que la abrió. Ahora no lo quita si ya se está escribiendo en otra casilla. 20 de 20 repeticiones pasan.

Pruebas antiguas que han cambiado y por qué: `encargo4` D01–D03, D05, D08–D18, `arreglos16` 8, `flows` 1, 2, 3, 5 y 11, `mejoras`, `motor2` (a medias y Aprender), `offline-media` 9, `plantillas` C01, C02, C14, C16 y 6.1, `plantillas18` y `tecnicas` B04, B05, B08–B11 y B16, más siete comprobaciones unitarias de textos: los mismos comportamientos con las frases nuevas, los campos del editor dentro de su fila y los ajustes plegados. B05 comprueba ahora la experiencia declarada en Ajustes, y 9 exige además «Lista sin conexión» en Hoy.

## Versión 1.8 (15/12/2026)

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 289/289 (43 nuevas en `generador18.test.ts`, `plantillas18.test.ts` y `aprender18.test.ts`) |
| E2E Chromium (iPhone 13, SE, 15 Pro Max) | ✅ 70/70 (9 nuevas en `plantillas18.spec.ts`) |
| E2E WebKit (iPhone 13) | ✅ 63/63 y 1 omitida (caso 9). C18, intermitente desde la 1.4, ya pasa siempre: se encontró la causa (ver abajo) y pasó 30 de 30 repeticiones |
| Controles de las 38 plantillas (series y días de 8 músculos) | ✅ coinciden con el cálculo; las 25 antiguas que no cambian, con su huella de datos |
| Propuesta automática en 504 + 196 perfiles (`scripts/medir-generador.ts`) | ✅ tabla antes y después en [EVIDENCIA.md](EVIDENCIA.md) |
| Actualización real 1.5 → 1.8 y 1.7 → 1.8 con un entrenamiento abierto (WebKit; 1.7 también en Chromium) | ✅ sin recarga forzada; sesiones, series, rutinas, versiones y perfil idénticos; una copia 1.5 y otra 1.7 se restauran en un móvil limpio |

**Fallos encontrados y corregidos:** (1) si la dirección cambiaba justo mientras la app arrancaba, se quedaba en la pantalla anterior; la navegación vuelve a leer la dirección al suscribirse (`router.ts`). (2) En Safari, al terminar el alta, la propuesta salía a medio bajar: el navegador recordaba el desplazamiento de la pantalla sustituida. Ahora cada paso y la propuesta empiezan arriba.

Pruebas antiguas que han cambiado y por qué: `plantillas` C01, C02, C04 y C10, `engine` A02, A03, A04 y A08, `arreglos16` 5, `flows` 1, 2, 3, 11 y «Plantillas», `motor2` (casa sin material y Aprender), `encargo4` D16 y `plantillas` e2e C01, C14, 6.1 y C18: 38 plantillas en lugar de 26, textos más cortos y la propuesta nueva. A08 comprueba además que la fuerza no se rellena con brazos; `arreglos16` 5, que con 30 minutos todo cabe en 30 (antes se admitían 40).

Duración calculada frente a la prevista al diseñarlas: unos 5 minutos menos en un día de A29, A30, A31, A33 y A36 y en dos de A35, porque el remo en T y el inclinado en multipower cuentan aquí como máquina y piden menos aproximaciones.

## Versión 1.7 (15/12/2026)

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 246/246 (46 nuevas en `catalogo17.test.ts` y `entreno17.test.ts`) |
| E2E Chromium (iPhone 13, SE, 15 Pro Max) | ✅ 61/61 (5 nuevas en `catalogo17.spec.ts`) |
| E2E WebKit (iPhone 13) | ✅ 54/54 y 1 omitida (caso 9: Playwright corta también el service worker al simular «sin conexión» en WebKit) |
| Tabla de control del encargo (123 fichas) | ✅ mismos identificadores, regiones directas y enlaces |
| Búsquedas de aceptación (20) en Ejercicios, al añadir y al cambiar | ✅ el correcto sale primero en las tres pantallas |

Pruebas antiguas que han cambiado y por qué: `arreglos16` (5000 kg ya no se recorta a 1000), `encargo4` D05 y D12, `plantillas`, `motor2` A19 y `offline-media` 12 (la ficha y el vídeo tienen otros textos y otra disposición), `data` A19, A20 y caso 13 (128 fichas, licencia de RepDB y sin avisos de «demostración pendiente»), `flows` 5 y `tecnicas` B16 (esperan 0,4 s: dos toques seguidos en el mismo sitio se toman por un doble toque).

## Versión 1.6, parte 2 (15/12/2026)

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 201/201 (5 nuevas en `entreno16.test.ts`) |
| E2E Chromium | ✅ 56/56 (2 nuevas en `entreno16.spec.ts`: lo que se ve al empezar, «Solo hoy» y «Siempre» con deshacer) |
| E2E WebKit (`entreno16`, `tecnicas`, `flows`) | ✅ |

## Versión 1.6, parte 1 (15/12/2026)

| Comprobación | Resultado |
|---|---|
| `npm test` | ✅ 196/196 (28 nuevas en `arreglos16.test.ts`) |
| E2E Chromium (iPhone 13, SE, 15 Pro Max) | ✅ 54/54 (6 nuevas en `arreglos16.spec.ts`) |
| E2E WebKit (`arreglos16`, `encargo4`) | ✅ 13/13 |
| Actualización real 1.5 publicada → 1.6 con un entrenamiento abierto, en los dos motores | ✅ sesiones, series, rutina y perfil intactos |

Última ejecución: **15 de noviembre de 2026** (app 1.5.0, motor 2.3.0), en el contenedor de desarrollo (Linux, Node 22.23, Chromium 1243 y WebKit 26.6 vía Playwright 1.63). Las secciones de versiones anteriores se conservan debajo. **WebKit para Linux es el motor de Safari, no un iPhone real: no se ha probado en un iPhone físico.**

## Versión 1.5 (encargo 4: experiencia, mapa muscular y comodidad en el gimnasio): resultados y criterios D01–D25

Ejecución del 15/11/2026 en el contenedor de desarrollo con datos ficticios aislados (nunca sesiones del usuario). **No se ha probado en un iPhone físico** (ni el uso con una mano real, ni VoiceOver, ni Safari instalado como app, ni el sonido o la pantalla encendida en el dispositivo).

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | ✅ sin errores |
| `npm test` | ✅ **168/168** (7 ficheros; 14 nuevas en `encargo4.test.ts`) |
| `npm run build` | ✅ precache ≈1157 KB |
| E2E Chromium (iPhone 13, SE y 15 Pro Max) + WebKit 26.6 (`webkit-iphone-13`) | ✅ Chromium: todas. WebKit: todas salvo **C18 (sin conexión), intermitente**: en la última pasada completa 88 pasan, 1 falla (C18 en WebKit) y 1 omitida; repetida 4 veces aislada, pasa 3 de 4 (falla cuando, en la emulación de WebKit, el service worker no toma el control en 15 s antes de cortar la red). En Chromium C18 pasa siempre; la prueba sin conexión en Safari real queda para el iPhone. Incluye 7 nuevas en `encargo4.spec.ts`. Pasadas previas: en WebKit, D23 encontró desbordamientos con texto al 200 % (etiqueta de la demostración en la ficha y selector «Reparto preferido» del catálogo), corregidos; B08 falló una vez a las 00:10 de Madrid porque el ayudante de fechas de la prueba usaba la fecha UTC de Node y el navegador la de Madrid (fallo del arnés, no de la app): ahora calcula la fecha en Europe/Madrid. La expectativa no cambió |
| Actualización real **1.4 → 1.5** con datos (`scripts/upgrade-real-14-15.cjs`, builds en `/App-ejercicios/`, Chromium **y** WebKit) | ✅ **30/30 en cada motor**. Datos creados con la 1.4 publicada (build 645b4fe en la subruta): perfil intermedio, rutina antigua (motor 1.0.0 sin plan) y rutina actual (plantilla A15 · sh4), plantilla favorita, sesión completa con un bloque descendente 40×10 → 30×8 y una corrección guardada, sesión parcial con 52,5 kg y nota fija, una foto de progreso (fila sembrada en el formato 1.4, sin cámara) y un **entrenamiento en curso** con un bloque a medias (42,5 × 8). Con la 1.5 publicada y el entrenamiento abierto: aviso «Se aplicará cuando termines el entrenamiento en curso» sin botón, la página no se recarga y sigue el bloque a medias. Al terminar y «Actualizar ahora»: «App 1.5.0 · motor de rutinas 2.3.0»; sesiones, series, versiones, rutinas, nota, favorita, rutina actual, foto y tramos idénticos; la rutina antigua sigue en motor 1 sin regenerar; el tramo 42,5 × 8 se conserva; perfil migrado (intermedio → experiencia intermedia, continuidad sin confirmar). Rutas hash en la subruta (`#/progreso?vista=entreno`, ficha con `?vista=musculos`). La copia de la 1.4 se restaura en una 1.5 limpia sin pérdidas y con el perfil migrado (las fotos no viajan en la copia salvo que se pida, por diseño) |
| **Verificación en la URL publicada** (build 8bc77fd, `verify-live-15.cjs`) | ✅ Chromium **17/17** y WebKit **16/16**: commit y «App 1.5.0 · motor 2.3.0 · esquema 3» en Ajustes; alta «Avanzado» + «Vuelvo tras una pausa» con la vuelta gradual ofrecida; sh4 con «Plan base después: 16 series»; Ajustes agrupados con «Avanzado · vuelvo tras una pausa» y estado sin conexión real; esquema muscular accesible en la ficha; V01 sin iframes; un toque con campos vacíos no completa; «Hacer después» con orden planificado; reparto muscular en Progreso; S02 y S01 ≡ F01 en la biblioteca; demostración de Commons; service worker; ficha sin conexión (Chromium). Sin errores de página. (Primera pasada en WebKit: 15/16, la biblioteca no se encontró a tiempo; abierta aparte se ve bien y la repetición completa dio 16/16.) |
| Fallos encontrados por la actualización real y corregidos | (1) Restaurar una copia de la 1.4 dejaba el perfil sin experiencia ni continuidad: ahora la restauración migra el perfil igual que la actualización del esquema (prueba en `encargo4.test.ts`). (2) Si la página no estaba controlada por el service worker (primera visita), «Actualizar ahora» no recargaba: ahora recarga igualmente (solo se ofrece sin entrenamiento en curso) |
| Revisión visual con capturas | ✅ alta (experiencia y situación), entrenamiento con la barra de descanso ampliada y plegada, Ajustes agrupados (iPhone SE), ficha con esquema frontal/posterior en claro y oscuro, Progreso en tres vistas |

| # | Criterio | Dónde se prueba | Estado |
|---|---|---|---|
| D01 | Migración de los tres perfiles antiguos; «vuelvo» no inventa experiencia; aplazar la confirmación no bloquea | `encargo4.test.ts` (mapeo y base del esquema 2 → 3 sin tocar sesiones ni rutinas), `upgrade-real-14-15.cjs` (perfil real 1.4) | ✅ |
| D02 | Avanzado: misma elegibilidad que intermedio, sin series extra, PPL 6 expreso, edad/salud mandan, sesión activa intacta | `encargo4.test.ts`, `encargo4.spec.ts` (D01–D03) | ✅ |
| D03 | Persona nueva acepta vuelta gradual con plantilla intermedia; huecos ≠ pausa confirmada | `encargo4.test.ts`, `encargo4.spec.ts` («Preparar mi vuelta», pregunta «¿Has entrenado fuera de Forja?») | ✅ |
| D04 | Experiencia, fase, readaptación y familiaridad separadas; sin duplicar días válidos | `encargo4.test.ts`, `plantillas.test.ts` (días válidos por fecha) | ✅ |
| D05 | Mapas de las 99 fichas sin regiones inválidas; propios sin grupos con alternativa; revisión visual | `encargo4.test.ts`, `encargo4.spec.ts`, capturas claro/oscuro | ✅ (revisión visual en emulación) |
| D06 | Variantes con su papel; roles no cambian factores 1/0,5 ni se muestran como % | `encargo4.test.ts` | ✅ |
| D07 | Realizado semanal con parcial, unilateral, calentamientos, bloques, ejemplo y sin doble conteo | `encargo4.test.ts` (`doneByRegion`) | ✅ (superserie y corrección: por diseño, cuentan como series normales y con el valor corregido) |
| D08 | Planificado y realizado separados; semana local domingo → lunes | `encargo4.test.ts`, `encargo4.spec.ts` (Progreso) | ✅ |
| D09 | Coma decimal, RIR 0, vacíos, kg por mancuerna, asistencia, lastre, bandas, tiempo, lados | Suite previa (`flows`, `motor2`, `tecnicas`, `mejoras`) reejecutada con el nuevo toque en dos pasos | ✅ |
| D10 | Borrador tras recarga; anterior/sugerido no se completa solo; error de escritura visible | `encargo4.spec.ts` («Usar valores anteriores (sin completar)», recarga), aviso de guardado fallido en el código | ✅ (el error de cuota no se ha forzado en un navegador) |
| D11 | Doble toque y reintento sin duplicar; deshacer correcto | `tecnicas.spec.ts` (doble toque en tramos), `helpers.markDone` (dos pasos) | ✅ |
| D12 | Mapa, demostración y notas en hoja sin perder temporizador ni borrador | `encargo4.spec.ts` (hoja con «Qué trabaja» desde la sesión) | ✅ (teclado real de iOS: pendiente en iPhone) |
| D13 | «Hacer después»: conserva lo hecho, orden original y real; superserie como grupo | `encargo4.test.ts`, `encargo4.spec.ts` | ✅ |
| D14 | Sustituir hoy sin copiar kg ni cambiar la rutina | `flows.spec.ts` («Sustituir hoy (solo esta sesión)») | ✅ |
| D15 | Notas persistentes y de sesión distintas; material A/B no se mezcla | `encargo4.test.ts`, `encargo4.spec.ts`, `mejoras.spec.ts` | ✅ |
| D16 | Grupos por serie con referencia propia; reordenar no cambia identidad; omitidas no cuentan | `encargo4.test.ts`, `encargo4.spec.ts` («Personalizar series») | ✅ |
| D17 | Temporizador tras recarga; pantalla encendida no soportada no bloquea | Suite previa (`flows`, `tecnicas`) | ✅ en emulación; sonido y suspensión reales: **pendiente en iPhone** |
| D18 | Sin conexión tras preparar; contador local/externo/sin recurso; externas no bloquean | `encargo4.spec.ts` (estado en Ajustes), `offline-media.spec.ts` y C18 (Chromium) | ✅ Chromium; en WebKit emulado C18 es intermitente (3/4); **pendiente en iPhone** |
| D19 | Copias 1/2/3 se restauran; 4 ida y vuelta; app anterior rechaza 4; fallo no modifica destino | `encargo4.test.ts`, `tecnicas.test.ts`, `upgrade-real-14-15.cjs` | ✅ |
| D20 | Actualización real 1.4 → 1.5 con todos los tipos de dato | `upgrade-real-14-15.cjs` (Chromium y WebKit) | ✅ (foto sembrada en el formato 1.4, no tomada con cámara) |
| D21 | Aviso de actualización durante el entrenamiento sin recarga; al terminar se conserva todo | `upgrade-real-14-15.cjs` | ✅ |
| D22 | Catálogo con 26, favoritas, comparador, «Ver todas»; lo que no encaja se explica | `plantillas.spec.ts`, `flows.spec.ts` | ✅ |
| D23 | Claro/oscuro, 320/375/390+, horizontal, texto al 200 %, sin desplazamiento horizontal | `layout.spec.ts` (SE, 13, 15 Pro Max, WebKit), `encargo4.spec.ts` | ✅ en emulación; **VoiceOver: pendiente en iPhone** |
| D24 | Accesos a medidas, fotos, calculadora, copia, corrección y Aprender; sesión activa accesible | `encargo4.spec.ts`, `mejoras.spec.ts`, `plantillas.spec.ts` | ✅ |
| D25 | V01–V04 en su variante; apertura expresa; estados de licencia/técnica separados | `data.test.ts`, `encargo4.spec.ts` (V01 en el convencional) | ✅ |

### Expectativas de pruebas anteriores que cambian (y por qué)

- Marcar una serie: un toque con campos vacíos **prepara** los valores y otro confirma (el encargo exige que un anterior o sugerido nunca pase a serie hecha sin confirmación). Las E2E usan `markDone` (toca, y si no quedó hecha, vuelve a tocar). No se cambió ningún valor esperado.
- La sugerencia tras una pausa ya no propone un porcentaje de la carga anterior (`progression.test.ts`): el encargo lo prohíbe.
- Versiones: esquema 3, copia formato 4, motor 2.3.0, 13 demostraciones externas (V01–V04 añadidas), columnas nuevas al final del CSV.
- Textos de la interfaz renombrados: «Sustituir hoy (solo esta sesión)», «Nota de hoy», «Nota para próximas veces», nivel → experiencia («principiante»), Progreso en tres vistas (`?vista=cuerpo`), pregunta tras 21 días («¿Has entrenado fuera de Forja?»).

## Versión 1.4 (encargo 3: 26 plantillas, dosis explicable, fuerza + hipertrofia): resultados y criterios C01–C22

Ejecución del 15/11/2026 en el contenedor de desarrollo. **WebKit para Linux no es un iPhone: no se ha probado en un iPhone físico** (ni el uso con una mano, ni VoiceOver real, ni Safari instalado como app).

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | ✅ sin errores |
| `npm test` | ✅ **154/154** (6 ficheros; 24 nuevas en `plantillas.test.ts`; 4 anteriores ajustadas a decisiones nuevas: mapa muscular 2, formato de copia 3, 99 ejercicios, días válidos contados en todas las rutinas) |
| `npm run build` | ✅ precache ≈1117 KB |
| E2E Chromium (iPhone 13, SE y 15 Pro Max) + WebKit 26.6 (`webkit-iphone-13`) | ✅ **75 pasan, 1 omitida** (la de sin conexión en WebKit, limitación de Playwright). Incluye 6 nuevas en `plantillas.spec.ts` y la prueba de diseño ampliada al catálogo, la vista previa, el comparador y la ficha del convencional en claro y oscuro |
| Actualización real **1.3 → 1.4** con datos (builds en `/App-ejercicios/`, Chromium **y** WebKit, `upgrade14.cjs`) | ✅ 7/7 en cada motor: con la 1.3, una sesión completa, una parcial con 52,5 kg y la rutina marcada como del motor 1.0.0; copia exportada. Tras «Actualizar ahora»: «App 1.4.0 · motor de rutinas 2.2.0»; sesiones y versiones intactas y la rutina **sin migrar** (sigue en 1.0.0); Hoy muestra «Hay nuevas opciones para revisar tu rutina»; la parcial se retoma con 52,5; el catálogo abre. La copia de la 1.3 se restaura en una 1.4 limpia sin pérdidas. Sin errores |
| **Verificación en la URL publicada** (build fe98133, `verify-live-14.cjs`) | ✅ Chromium **15/15** y WebKit **14/14**: commit y «App 1.4.0 · motor 2.2.0» en Ajustes; plantillas que encajan en la propuesta; búsqueda «push pull legs» → 3; 26 en «Ver todas»; comparador con «Peso muerto convencional 1»; «Por qué estas series» de A15 (10 directas de pecho); Hoy con la línea de adaptación (10 → 16 series, 4 días válidos); ficha del convencional con «Qué aporta» y demostración pendiente; artículo con certeza; F01 ≡ E1; demostración de Commons; service worker; vista previa de plantilla sin conexión (Chromium). Sin errores de página. (Primera pasada en Chromium: 14/15 porque la comprobación del service worker se hizo antes de activarse; se cambió a esperar `serviceWorker.ready` y se repitió.) |
| Controles editoriales del anexo A | ✅ las 26 recetas reproducen exactamente las series directas y los días de pecho, espalda, cuádriceps, isquios y glúteos, las series por sesión y la contribución secundaria del convencional (1 y 1,5) — calculado, no copiado |
| Revisión visual | ✅ catálogo, comparador y vista previa (iPhone SE), Hoy con la línea de adaptación y el entrenamiento con la etiqueta «Adaptación» (iPhone SE, oscuro). Ajustados: selector de reparto a ancho completo, recetas de otro lugar fuera de «Encajan», duración de hoy frente al plan base en Hoy y «aprendizaje» en la cabecera del entrenamiento |

| # | Criterio | Dónde se prueba | Estado |
|---|---|---|---|
| C01 | 26 recetas completas; búsqueda por PPL, powerbuilding, anterior/posterior, SBD; sin duplicados | `plantillas.test.ts`, `plantillas.spec.ts`, `flows.spec.ts` (las 26 abren y una se activa) | ✅ |
| C02 | Estándar conserva 3 series con perfil principiante; hoy reduce solo por adaptación y lo explica | `plantillas.test.ts`, `plantillas.spec.ts` («Hoy: adaptación · 10 series… Plan base después: 16… Te quedan 4 días válidos») | ✅ |
| C03 | Días válidos, sesiones el mismo día, pausa y cambio de plantilla no reinician ni aceleran | `plantillas.test.ts` (los días válidos se cuentan en todas las rutinas) | ✅ |
| C04 | PPL 3 frecuencia 1; PPL 6 y PPL+torso/pierna calculan la suya; pedir frecuencia 2 muestra el conflicto sin ocultar PPL | `plantillas.test.ts`, `plantillas.spec.ts` | ✅ |
| C05 | A15: pecho 10, espalda 10, cuádriceps 10, isquios 7; convencional +1 secundaria a cuádriceps e isquios; calentamientos y bloques aparte | `plantillas.test.ts` | ✅ |
| C06 | A15: banca 2 días, sentadilla 1, convencional 1; el rumano no cuenta como convencional | `plantillas.test.ts`, comparador en `plantillas.spec.ts` | ✅ |
| C07 | A16 redistribuye brazos/hombros | `plantillas.test.ts` | ✅ |
| C08 | Unilateral: tiempo con los dos lados, series no duplicadas por músculo; aprendizaje ≠ base | `plantillas.test.ts`, vista previa en `plantillas.spec.ts` | ✅ |
| C09 | 30 min frente a receta larga: conflicto y alternativas sin quitar series | `plantillas.test.ts` | ✅ |
| C10 | Sin banco/anclaje no se proponen recetas que los requieren; casa sin material no anuncia espalda ni isquios | `plantillas.test.ts` | ✅ |
| C11 | Domingo→lunes, días seguidos y anterior/posterior con músculos reales | `plantillas.test.ts` (L-M comparten glúteos; con L X V D queda el domingo→lunes) | ✅ |
| C12 | Banca 4–6 y 8–10 con sugerencias separadas; los ejercicios nuevos no heredan kg | `plantillas.test.ts`; «Última vez con 4–6» y «Ver también 8–10» en el entrenamiento | ✅ |
| C13 | Misma entrada → misma propuesta; la preferencia de reparto cambia el orden de forma explicable | `plantillas.test.ts` | ✅ |
| C14 | Ver, comparar y cancelar no cambia nada; aceptar guarda; no durante un entrenamiento | `plantillas.spec.ts`, `plantillas.test.ts` | ✅ |
| C15 | Copia anterior y actualización desde 1.3 con sesiones, rutina del motor 1.0, bloques y parciales | `upgrade14.cjs` (Chromium y WebKit), `plantillas.spec.ts` (tarjeta y «Mantener»), `tecnicas.test.ts` (copias 1 y 2) | ✅ |
| C16 | Corrección guardada incluidos dos tramos 40×10→30×8; CSV/JSON/progreso coherentes; deshacer | `plantillas.test.ts`, `plantillas.spec.ts` (vista previa «40 → 42,5 kg», deshacer) | ✅ |
| C17 | Una corrección que cambia el 70 % no duplica días válidos ni borra decisiones de fase | `plantillas.test.ts` (una fecha = un día); las decisiones aceptadas viven en `program` y no se tocan | ✅ |
| C18 | Catálogo, artículos y fichas sin conexión; externos marcados; un fallo de vídeo no impide registrar | `plantillas.spec.ts` (Chromium; en WebKit Playwright no emula bien sin conexión), `offline-media.spec.ts` | ✅ Chromium |
| C19 | Actualización disponible durante una sesión: no recarga ni pierde filas | Banner existente: «Se aplicará cuando termines el entrenamiento en curso» (sin botón); `upgrade14.cjs` actualiza fuera de sesión | ✅ (lógica previa, sin cambios) |
| C20 | iPhone pequeño sin desplazamiento horizontal; táctiles ≥ 44 px; nombres accesibles | `layout.spec.ts` (SE, 13, 15 Pro Max, claro/oscuro), `plantillas.spec.ts` | ✅ emulado; VoiceOver real pendiente |
| C21 | Copia transaccional con propiedades nuevas; versión 3; una app anterior no la malinterpreta | `plantillas.test.ts`, `tecnicas.test.ts` | ✅ |
| C22 | Menores y señales de salud: las recetas adultas no se saltan protecciones | `plantillas.test.ts` | ✅ |

**Qué no prueban estas pruebas:** que una receta maximice la hipertrofia de una persona, que los textos de las fichas estén revisados por un profesional (no lo están) ni el funcionamiento en un iPhone físico.

## Versión 1.3 (ampliación: técnicas y fases): resultados y criterios B01–B22

Ejecución del 15/11/2026 en el contenedor de desarrollo (mismas herramientas que abajo). **WebKit para Linux no es un iPhone: no se ha probado en un iPhone físico.**

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | ✅ sin errores |
| `npm test` | ✅ **130/130** (5 ficheros; 30 nuevas en `tecnicas.test.ts`) |
| `npm run build` | ✅ precache ≈1009 KB |
| `npm run e2e` (Chromium: iPhone 13, iPhone SE, iPhone 15 Pro Max) | ✅ **35/35** (28 anteriores + 7 nuevas en `tecnicas.spec.ts`) |
| WebKit 26.6 (`webkit-iphone-13`) | ✅ **28/29** (1 omitida: la prueba sin conexión, por la misma limitación de Playwright) |
| Actualización **1.2 publicada → 1.3** con datos (builds reales en `/App-ejercicios/`, Chromium **y** WebKit) | ✅ Con la 1.2: rutina de principiante, una sesión completa y una parcial con 52,5 kg. Tras «Actualizar ahora»: «App 1.3.0 · motor de rutinas 2.1.0»; las sesiones se conservan; Progreso muestra «Aprendizaje · 1 de 4 días válidos»; la parcial aparece en Hoy y se retoma con 52,5 kg; en esa sesión antigua se registra un bloque rest-pause (pausa breve en marcha); al terminar, el bloque se cierra «antes de tiempo» con su tramo; la sesión siguiente es «familiarización 2/4». Sin errores |
| Revisión visual (iPhone 13 claro, iPhone SE oscuro) | ✅ Hoy con la tarjeta de revisión, pantalla de fase con la revisión breve, sección de técnicas de la rutina, bloque descendente en sus dos estados. Ajustados: lista de referencias de la tarjeta (máx. 3), redacción de los hitos y contraste del botón «Terminar bloque» |

**Fallo encontrado y corregido durante las pruebas:** un doble toque en «Registrar tramo» podía pulsar el botón que aparece en ese mismo sitio («Deshacer último tramo» o «Terminar bloque») y perder el tramo recién registrado o cerrar el bloque. Ahora cada bloque admite una acción cada 0,7 s; la prueba B14 hace el doble toque y comprueba que el tramo se conserva. También se evitó que «Copiar lo de la última vez» y «Usar X kg» escriban en filas de bloque.

| # | Criterio | Dónde se prueba | Estado |
|---|---|---|---|
| B01 | Las mejoras del primer encargo siguen pasando | Toda la batería anterior (100 unitarias, 28 e2e) sigue en verde | ✅ |
| B02 | 4 días válidos terminan la familiarización; 4 días de calendario sin entrenar, no | `tecnicas.test.ts` (dos sesiones el mismo día cuentan una; 50 % no es válida; el calentamiento no cuenta; paso automático a Consolidación) | ✅ |
| B03 | 12 sesiones en menos de 42 días no disparan la revisión | `tecnicas.test.ts` | ✅ |
| B04 | 42 días sin constancia tampoco; ejemplo y duplicados no adelantan fase | `tecnicas.test.ts` | ✅ |
| B05 | Cumplir hitos propone revisión; no certifica intermedio ni activa técnicas | `tecnicas.test.ts`, `tecnicas.spec.ts` | ✅ |
| B06 | Posponer conserva la rutina y respeta el plazo (14 días y 4 días válidos) | `tecnicas.test.ts`, `tecnicas.spec.ts` | ✅ |
| B07 | Aceptar crea versión solo si cambia el plan y conserva las sesiones | `tecnicas.test.ts` (+1 serie → versión 2; sesiones intactas), `tecnicas.spec.ts` (aceptar sin cambios → sigue 1 versión) | ✅ |
| B08 | Pausa larga ofrece readaptación sin borrar nivel; ejercicio nuevo no hereda dominio | `tecnicas.test.ts`, `tecnicas.spec.ts` («Llevas 30 días sin entrenar» → «readaptación 1/4») | ✅ |
| B09 | Principiante, familiarización, menor o salud: sin propuestas de técnicas | `tecnicas.test.ts`, `tecnicas.spec.ts` | ✅ |
| B10 | Nueva fase sin consentimiento mantiene técnicas desactivadas | `tecnicas.test.ts`, `tecnicas.spec.ts` | ✅ |
| B11 | 40×10 + 30×8 = dos tramos; nunca 40×18 ni un 1RM | `tecnicas.test.ts`, `tecnicas.spec.ts` (IndexedDB: tramos [[40,10],[30,8]], peso/reps de la serie vacíos) | ✅ |
| B12 | Bajadas disponibles y estrictamente menores; sin aviso del 10 % | `tecnicas.test.ts` (máquina, polea, mancuernas, barra, empate → la menor, sin reducción razonable → a mano) | ✅ |
| B13 | Rest-pause conserva carga y pausas; cambio de carga identificado | `tecnicas.test.ts`, `tecnicas.spec.ts` | ✅ |
| B14 | Guardado tras cada tramo, recarga en pausa, doble toque y deshacer | `tecnicas.spec.ts` (recarga a mitad de bloque y durante la pausa breve; doble toque; deshacer conserva el tramo anterior), `tecnicas.test.ts` | ✅ (fallo del doble toque encontrado y corregido) |
| B15 | Terminar antes conserva lo hecho y el estado parcial | `tecnicas.test.ts`, `tecnicas.spec.ts`, prueba de actualización | ✅ |
| B16 | Reorganizar no toca lo hecho; prolongar avisa de trabajo añadido | `tecnicas.test.ts`, `tecnicas.spec.ts` (antes/después, vuelta a series normales) | ✅ |
| B17 | Métricas separadas sin conversión fisiológica | `tecnicas.test.ts` (semana, rutina, tonelaje por tramo, estimación de duración) | ✅ |
| B18 | A1/A2: pausas, orden y carga independiente; separar conserva registros | `tecnicas.test.ts`, `tecnicas.spec.ts` (transición «Ahora: …», descanso de la ronda, separar) | ✅ |
| B19 | No comparar contextos incompatibles | `tecnicas.test.ts` (bloque o superserie → nueva referencia; bloques solo con bloques iguales) | ✅ |
| B20 | JSON conserva bloques y fases; CSV tramos y métodos; copias antiguas valen | `tecnicas.test.ts` (exportar → restaurar en base nueva; CSV con una fila por tramo; copia de formato 1) | ✅ |
| B21 | Una propuesta no se registra como entrenamiento | `tecnicas.test.ts` | ✅ |
| B22 | PWA, rutas, sin conexión, actualización y URL pública tras desplegar | Actualización con builds reales (arriba) y «Web publicada, versión 1.3» | ✅ |

### Web publicada, versión 1.3

15-11-2026, https://breoganrozasr-web.github.io/App-ejercicios/ · workflow «Publicar en GitHub Pages» ejecución 9 (pruebas, build y despliegue correctos) · script principal servido `index-C62D1TWZ.js`. La app publicada corresponde al commit **31025e8**; el commit posterior que añade este registro solo cambia documentación y no se despliega.

Comprobado sobre la URL real con un iPhone 13 emulado y perfil intermedio (no es un iPhone físico):

| Comprobación | Chromium | WebKit |
|---|---|---|
| Ajustes: «App 1.3.0 · motor de rutinas 2.1.0 · build 31025e8» = commit subido | ✅ | ✅ |
| Progreso: «Tu programa» en Consolidación; pantalla de fase con el texto literal y «tu programa parte de esa declaración» | ✅ | ✅ |
| Bloque descendente: 40 kg × 10 con doble toque en «Registrar tramo» → recarga → «Continuar bajada» → 30 kg × 8. IndexedDB: tramos [[40,10],[30,8]], peso y repeticiones de la serie vacíos; descanso habitual al terminar el bloque (B11, B14) | ✅ | ✅ |
| Rest-pause: tramo inicial → «Pausa breve» → recarga → la pausa sigue (B13) | ✅ | ✅ |
| Superserie: A1 → «Transición de superserie» → A2 → «Descanso de la ronda» (B18) | ✅ | ✅ |
| Aprender «Series descendentes» con el texto de ayuda literal; fuente R1 con su alcance de consulta | ✅ | ✅ |
| Demostración local de Wikimedia Commons cargada; service worker activo | ✅ | ✅ |
| Sin conexión: la app y la pantalla de fase abren desde la caché | ✅ | no probado (limitación de Playwright con WebKit) |
| Sin errores de página ni recursos propios fallidos | ✅ | ✅ |

La primera pasada de Chromium marcó dos comprobaciones como fallidas porque el script las evaluaba al instante, antes de que terminara la carga tras navegar o recargar; con espera, ambas pasan (16/16). El tramo 2 registró una pausa de 0 s porque el script pulsa «Continuar bajada» menos de un segundo después de recargar.

## Versión 1.2 (motor 2): resultados y criterios de aceptación A01–A24

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | ✅ sin errores |
| `npm test` | ✅ **100/100** (4 ficheros) |
| `npm run build` | ✅ precache ≈934 KB; demos aparte, bajo demanda |
| `npm run e2e` (Chromium: iPhone 13, iPhone SE, iPhone 15 Pro Max) | ✅ **28/28** |
| WebKit 26.6 (`webkit-iphone-13`) | ✅ **21/22** (1 omitida: la prueba sin conexión, por la limitación de Playwright descrita abajo) |
| Actualización **1.1 publicada → 1.2** con datos (builds reales en `/App-ejercicios/`, Chromium y WebKit) | ✅ con la 1.1: rutina del motor 1 (familiarización por semanas), sesión parcial «52,5 kg × 10». Tras «Actualizar ahora»: la parcial aparece primero en Hoy, «Retomar lo pendiente» reabre la MISMA sesión con 52,5 kg, «Cerrar y pasar a la siguiente» funciona, la rutina antigua conserva su regla de semanas y la propuesta del motor 2 se genera. Sin errores |

**Reproducción previa de los fallos de la revisión (antes de corregir):** F1 (L/X/V principiante: la explicación decía «unas 3 veces» y hombros e isquios tenían 1 día directo), F2 (casa sin material: el día B solo tenía zancadas atrás), F3 (planchas con «RIR 2–3»), F4 (isquios 6,5 series con 3 directas), F5 (fuerza intermedia ofrecía alargar a ~81 min para completar dianas) se reprodujeron con un script sobre el motor 1. **F8 se reprodujo** con una prueba de navegador: tras marcar, escribir una nota con pulsaciones rápidas y recargar al instante, la nota perdía los últimos caracteres («agarre neutro» → «agarre neu»; peso, repeticiones, RIR y serie sí se conservaban). Causa: escrituras encadenadas a IndexedDB que la recarga cortaba. Corrección: diario síncrono en `localStorage` + escrituras coalescentes + recuperación al arrancar; además, marcar una serie usa los valores recién escritos y un doble toque no la marca y desmarca. F6 y F7 se comprobaron en la interfaz.

| # | Criterio | Dónde se prueba | Estado |
|---|---|---|---|
| A01 | Mismo perfil, catálogo y reglas → mismo resultado | `engine.test.ts` (5 perfiles + 10 plantillas, JSON idéntico; versión del motor guardada en la propuesta) | ✅ |
| A02 | La explicación de frecuencia coincide con días y series | `engine.test.ts` (recuento independiente día a día en 5 perfiles; nunca «unas N veces»; F1 corregido: 3 días directos en pecho, espalda, cuádriceps, isquios y glúteos) | ✅ |
| A03 | 2 días + frecuencia 3 → conflicto; la alternativa se recalcula sin promesas falsas | `engine.test.ts` (tabla real en cada alternativa; sin material de tirón la alternativa no se llama «conseguida»; frecuencia no conseguible → conflicto con tabla), `flows.spec.ts` | ✅ |
| A04 | Casa sin material, 3 días, 30 min → apartado 6 | `engine.test.ts` (ejercicios, series, rangos y descansos exactos de A/B/C; ≤30 min; ningún día solo de zancadas ni «cuerpo completo»; avisos de tirón e isquios; plantilla equivalente), `motor2.spec.ts` | ✅ |
| A05 | Material desmarcado o excluido jamás aparece, tampoco en una regresión | `engine.test.ts` (4 objetivos sin máquinas + exclusiones; casa sin pared), `progression.test.ts` (la variante más difícil no se ofrece sin su material) y el menú de variantes filtra por material | ✅ |
| A06 | Domingo/lunes cuenta como consecutivo | `engine.test.ts` | ✅ |
| A07 | Familiarización visible antes de empezar; 1/7 series no cuenta | `engine.test.ts` (dosis de hoy y posterior), `data.test.ts` (parcial 1/7 no cuenta; ≥70 % sí; versiones antiguas por semanas), `flows.spec.ts` (se ve en la propuesta) | ✅ |
| A08 | Fuerza prioriza referencias; no alarga para dianas de hipertrofia | `engine.test.ts` | ✅ |
| A09 | Cada cifra de volumen muestra origen; la estabilización no suma | `engine.test.ts` (directas = suma de fuentes con peso 1; secundarias con 0,5; estabilizador 0) y panel con desglose por ejercicio | ✅ |
| A10 | 2 series por pierna no duplican el total semanal, sí el tiempo | `engine.test.ts` | ✅ |
| A11 | Plancha: segundos y esfuerzo opcional, sin RIR ni kg | `progression.test.ts`, `engine.test.ts`, `motor2.spec.ts` (columna «Esf.», sin botón RIR) | ✅ |
| A12 | 12/12/12 con margen cumple; 12/10/8 no; RIR bajo no; RIR ausente = incertidumbre | `progression.test.ts` | ✅ |
| A13 | Ejercicio incompleto no sube; completo dentro de una parcial sí se evalúa | `progression.test.ts` | ✅ |
| A14 | Incrementos reales, asistencia, bandas y máquina respetan su significado | `progression.test.ts` (rejilla, 10 % de revisión, asistencia, banda sin kg; historial por ejercicio) | ✅ |
| A15 | Retomar parcial no duplica; repetir genera otra sesión | `data.test.ts`, `motor2.spec.ts` (desde Hoy) | ✅ |
| A16 | 20,5 + repeticiones/RIR + marcar + nota + recarga rápida conserva datos | `motor2.spec.ts` (3 rondas con recarga inmediata), `data.test.ts` (diario) | ✅ (fallo F8 reproducido y corregido) |
| A17 | Copias anteriores restauran; editar/migrar no cambia historial | `features.test.ts` (copias de esquema 1 y 2), `data.test.ts`, prueba de actualización 1.1 → 1.2 | ✅ |
| A18 | Fichas abren arriba y vuelven a la lista | `motor2.spec.ts` (posición de la lista recuperada al volver) | ✅ |
| A19 | Cada enlace de demostración corresponde al id exacto; online/offline y créditos honestos | `data.test.ts` (T1–T9 ↔ ids y vídeos), `motor2.spec.ts` | ✅ en la app · ⚠️ los enlaces no se pudieron abrir desde aquí (ver abajo) |
| A20 | Catálogo mantiene sus IDs | `data.test.ts` (93 anteriores intactos + 2 nuevos = 95) | ✅ |
| A21 | Salud y menores conservan restricciones; menores sin tabla adulta | `engine.test.ts` | ✅ |
| A22 | Chromium móvil y WebKit | arriba (no es un iPhone real) | ✅ |
| A23 | Build en `/App-ejercicios/`, rutas hash, offline y actualización controlada | prueba de actualización con builds reales; `offline-media.spec.ts` (Chromium) | ✅ |
| A24 | URL pública verificada tras el despliegue, con versión y commit | ver «Web publicada, versión 1.2» | ✅ |

### Web publicada, versión 1.2

14-11-2026, https://breoganrozasr-web.github.io/App-ejercicios/ · workflow «Publicar en GitHub Pages» ejecución 8 (pruebas, build y despliegue correctos) · script principal servido `index-B2JYHWfj.js`. La app publicada corresponde al commit **995ce67**; el commit posterior que añade este registro solo cambia documentación y no se despliega (la app no cambia).

Comprobado sobre la URL real con un iPhone 13 emulado (no es un iPhone físico):

| Comprobación | Chromium | WebKit |
|---|---|---|
| Ajustes muestra «App 1.2.0 · motor de rutinas 2.0.0 · build 995ce67» = commit subido (A24) | ✅ | ✅ |
| Propuesta con «Frecuencia real de esta propuesta», sin «unas N veces» (A02) y con «Hoy (familiarización)» visible antes de empezar (A07) | ✅ | ✅ |
| 20,5 kg + repeticiones 9→11 + RIR 2 + marcar + nota tecleada deprisa + **recarga inmediata**: todo conservado (A16/F8) | ✅ | ✅ |
| Plancha con segundos y sin RIR (A11) | ✅ | ✅ |
| Guardar como parcial → aparece primero en Hoy → «Retomar lo pendiente» reabre la misma sesión con 20,5 kg (1 sesión, 1 activa) (A15) | ✅ | ✅ |
| Zancada atrás: «Demostración local pendiente» + página oficial de University of Wyoming; press de pecho: «Dos posiciones ilustradas · se alternan» + demostración externa con crédito NASM (A19) | ✅ | ✅ |
| Demostración local de Wikimedia Commons (sentadilla) cargada | ✅ | ✅ |
| Biblioteca de fuentes con alcance de consulta y artículo «RIR» | ✅ | ✅ |
| Service worker activo en `/App-ejercicios/sw.js` | ✅ | ✅ |
| Sin conexión: la app abre desde la caché (A23) | ✅ | no probado (limitación de Playwright con WebKit) |
| Casa sin material: día A con sentadilla, día B con zancada atrás, aviso de isquiosurales (A04) | ✅ | ✅ |
| Sin errores de página ni recursos propios fallidos | ✅ | ✅ |

En la primera pasada de Chromium hubo dos avisos de la comprobación, no de la app: la imagen de Commons se evaluó antes de terminar de cargar (con espera, carga en ~0,3 s) y una miniatura (`media/ek/sentadilla_barra-2.webp`) dio `net::ERR_FAILED` durante un cambio de pantalla; el archivo responde 200 (10,8 KB) y en la repetición completa no hubo ningún fallo (18/18).

**Enlaces externos (T1–T9):** desde esta sesión de desarrollo no se pudo abrir nasm.org, acefitness.org, uwyo.edu ni youtube.com (red no permitida; también con la herramienta de lectura web). Los enlaces se usan tal como los da la especificación y la app ofrece la página oficial y «anotar enlace caído» si alguno no abre.

---

# Registro anterior (versión 1.1)

Ejecución del **13 de noviembre de 2026** (versión 1.1).

## Comandos

```bash
npm run typecheck    # tsc -b --noEmit (app, tests y configuración)
npm test             # Vitest 3.2 + fake-indexeddb: motor, progresión, datos, copias, catálogo/medios
npm run build        # tipos + build de producción (Vite 7) + service worker (Workbox)
npm run e2e          # Playwright: levanta `npm run preview` y prueba la app construida
```

## Resultados

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | ✅ sin errores |
| `npm run build` | ✅ (JS principal ≈163 KB gzip + Dexie 36 KB + iconos 7 KB; precache de la app ≈868 KB; demos aparte, bajo demanda) |
| `npm test` | ✅ **73/73** (4 ficheros; `features.test.ts` cubre la versión 1.1: calorías, discos, calentamiento, preparación, días por músculo, récords, sesión pasada y cambio de fecha, **actualización de una base v1 a v2 sin pérdida**, copias con y sin fotos) |
| `npm run e2e` | ✅ **22/22** (iPhone 13; además iPhone SE y iPhone 15 Pro Max en las pruebas de diseño). `mejoras.spec.ts`: preparación baja → quitar series con deshacer, nota fija, récord en directo, resumen con récords y comparación, sesión pasada con calorías (240–340 kcal con 75 kg y 55 min) y cambio de fecha con registro, discos (62,5 kg = 20 + 1,25 por lado) y calentamiento, medidas, modo de sonido guardado tras recargar |
| **WebKit 26.6, versión 1.1** | ✅ **15/16** en `webkit-iphone-13` (1 omitida: la prueba sin conexión, ver abajo) |
| **Actualización 1.0 → 1.1 con datos** (servidor local en la subruta `/App-ejercicios/`) | ✅ En **Chromium y WebKit**: con la build de la 1.0 se crea perfil, rutina, sesión parcial («52,5 kg × 10») y peso (74,5 kg); se sustituye por la build 1.1, aparece «Hay una versión nueva de la app» → «Actualizar ahora» → la base pasa a la versión 20 de IndexedDB (esquema 2, 13 tablas), la sesión y el peso siguen ahí, el resumen se muestra y se puede anotar una medida. Sin errores |
| **Web publicada, versión 1.1** (13-11-2026, workflow ejecución 6) | ✅ En **Chromium y WebKit** (iPhone 13 emulado): script nuevo servido, «¿Cómo llegas hoy?», serie con «52,5» conservada tras recargar, descanso, resumen de sesión, ajustes de sonido y «Probar sonido» sin errores, medida guardada, «Último entrenamiento por músculo», demostraciones de Wikimedia Commons cargadas (24 archivos, todos 200), service worker activo, sin errores ni recursos fallidos |
| Build bajo subruta `/App-ejercicios/` (como en GitHub Pages) | ✅ comprobado a mano con servidor estático: service worker, manifiesto y demos cargan sin errores |
| GitHub Actions (`main`, ejecución 1) | ✅ job `build` en los servidores de GitHub: `npm ci`, 52 pruebas y build con `BASE=/App-ejercicios/`. ❌ job `deploy`: «Get Pages site failed» porque GitHub Pages aún no está activado (repositorio privado) |
| **WebKit 26.6** (Playwright, Linux) | ✅ **12/13** E2E en `webkit-iphone-13`. La prueba del caso 9 se omite en WebKit porque `context.setOffline()` de Playwright corta también las respuestas del service worker («internal error»). Sustituida por una comprobación con **desconexión real** (servidor apagado): la app recarga desde el service worker, se empieza una sesión, se escribe «40,5» y se conserva tras recargar ✅ |
| **Web publicada** (13-11-2026, https://breoganrozasr-web.github.io/App-ejercicios/) | ✅ Workflow «Publicar en GitHub Pages» (ejecución 3): build y deploy correctos. ✅ En **Chromium y WebKit** (iPhone 13 emulado): HTTP 200, manifiesto con `start_url` correcto, 3 iconos y `apple-touch-icon` 200, service worker activo en `/App-ejercicios/sw.js`, demostración animada cargada, perfil → rutina → sesión → «52,5» y serie hecha conservados tras recargar, sesión parcial guardada visible tras recargar, Progreso con 1 sesión, sin errores ni recursos fallidos. ✅ Sin conexión (Chromium): la app recarga desde el service worker y permite empezar una sesión |

### Casos obligatorios del encargo

| # | Caso | Dónde se prueba | Estado |
|---|---|---|---|
| 1 | Principiante, 3 días, gimnasio: rutina coherente, tiempo y frecuencia reales | `engine.test.ts` (Caso 1: patrones cubiertos, nivel, RIR ≥2, sin 1–5 rep, duración ≤ tiempo, frecuencia recalculada a mano desde el calendario), `flows.spec.ts` | ✅ |
| 2 | Casa sin material: nada de máquinas ni material oculto | `engine.test.ts` (generador y plantilla), `flows.spec.ts` | ✅ |
| 3 | Dos días y frecuencia 3: conflicto y alternativas | `engine.test.ts`, `flows.spec.ts` (interfaz) | ✅ |
| 4 | Sesiones consecutivas y domingo/lunes | `engine.test.ts` (solapamiento detectado, reducción de dosis, alternancia torso/pierna en L-M-J-V, elección de días espaciados) | ✅ |
| 5 | Cambiar ejercicio sin borrar historia ni copiar kg | `data.test.ts` (versión nueva, sesión intacta, sugerencia “primera vez” sin kg), `flows.spec.ts` (sustituir en sesión conserva lo hecho, deshacer) | ✅ |
| 6 | 3×8–12: 12/12/12 vs 12/10/8, progresión y redondeo | `progression.test.ts` (subida a 42,5 kg y vuelta a 8; 12/10/8 repite; sin RIR = opcional; fallo; rejilla de barra/mancuerna/máquina/polea; salto demasiado grande; incremento por ejercicio; sesión floja; vuelta tras pausa; molestia) | ✅ |
| 7 | Asistencia, unilateral, mancuernas por unidad, carga cero y coma decimal | `progression.test.ts` (parseo “12,5”, “0”, “1.234,5”; menos asistencia = progreso; récord = menor asistencia; mancuerna no duplicada; CSV con coma y lado), `flows.spec.ts` (escribir “52,5” en la interfaz) | ✅ |
| 8 | Empezar, registrar, cerrar/recargar y reanudar sin pérdida ni duplicados | `data.test.ts` (doble inicio concurrente → 1 sesión; reabrir base), `flows.spec.ts` (doble toque, recarga real, valores y descanso conservados, terminar parcial) | ✅ |
| 9 | Offline tras la primera carga; medios diferenciados | `offline-media.spec.ts` (service worker, modo sin conexión, empezar sesión, demo descargada visible, no descargada con aviso) | ✅ (Chromium) |
| 10 | Exportar/restaurar; archivo corrupto o incompatible no daña la base | `data.test.ts` (fusionar sin duplicar, reemplazar exacto, JSON roto, otra app, versión futura, fecha inválida, fallo a mitad → transacción deshecha, limpieza de texto, demo no exportada), `flows.spec.ts` (descarga real, archivo roto rechazado, fusión) | ✅ |
| 11 | Editar rutina, archivar, actualizar: sesiones pasadas intactas | `data.test.ts`, `flows.spec.ts` | ✅ (la actualización del service worker se ha revisado por diseño: `registerType: 'prompt'`, no recarga durante un entrenamiento y no toca IndexedDB; no hay prueba automática de una actualización real) |
| 12 | Reproductor fallido, URL rota, proveedor caído | `offline-media.spec.ts` (404 de medios → aviso y registro usable; YouTube solo online con enlace alternativo; enlace no https rechazado) | ✅ |
| 13 | Rutinas precargadas con medios de su variante y atribuciones | `data.test.ts` (91 ejercicios verificados con archivos existentes, licencia, atribución y origen; **todas las plantillas usan solo ejercicios con demostración verificada**) + revisión visual manual de cada demostración | ✅ |
| 14 | Navegación, teclado y barras en tamaños de iPhone, orientación y tema oscuro | `layout.spec.ts` en 3 tamaños: sin desbordes en 6 pantallas × claro/oscuro, objetivos táctiles ≥44 px, `inputmode` decimal/numérico, el campo enfocado queda por encima de la barra de descanso, horizontal | ✅ (emulación Chromium) |
| 15 | Generación repetida sin duplicados ni cambios aleatorios | `engine.test.ts` (perfiles y plantillas idénticos al regenerar; sin ejercicios repetidos en un día) | ✅ |

## Qué se ha comprobado y qué no

- **Emulación, no iPhone real.** Las pruebas de navegador usan **Chromium** y **WebKit 26.6 para Linux** (el motor de Safari, pero no Safari de iOS) con viewport, escala y agente de usuario de iPhone. **No se ha probado en un iPhone físico.** Para repetir con WebKit: `npx playwright install webkit && npx playwright install-deps webkit` y `PW_WEBKIT=1 npm run e2e -- --project=webkit-iphone-13`.
- Revisión visual: capturas reales de las pantallas (claro/oscuro, SE/13/15 Pro Max, horizontal) revisadas a mano; se corrigieron fallos detectados (fechas, textos duplicados, insignias recortadas, enlaces partidos, sugerencias demasiado largas). En la v1.1 se revisaron además «¿Cómo llegas hoy?», el resumen de sesión, la hoja de sesión pasada, Progreso (medidas, fotos, músculos) y los ajustes de sonido, en claro y oscuro (se acortó una etiqueta recortada y se ensanchó el campo de hora).
- **Sonido:** el código y la interfaz se prueban (el botón «Probar sonido» no da errores y el modo se guarda), pero **que suene con el iPhone en silencio no se puede comprobar en emulación**: depende de `navigator.audioSession` en Safari de iOS (17+).
- Contenido de la evidencia: verificado solo a nivel de resumen/buscador (ver docs/EVIDENCIA.md).

## Lista breve para verificar en tu iPhone (pendiente)

1. Abrir la URL en Safari → Compartir → Añadir a pantalla de inicio. Abrir desde el icono: a pantalla completa, sin barras de Safari, notch y barra inferior respetados.
2. Completar el perfil y empezar la sesión. Al tocar un campo de peso aparece el teclado **con coma**; escribir `12,5` y comprobar que se guarda como 12,5.
3. Marcar una serie: aparece el descanso. Bloquear el iPhone 1 minuto y volver: el tiempo restante es correcto (no se pausó). El sonido solo suena con la app abierta (es lo esperado).
4. Cerrar la app desde el multitarea a mitad de sesión y volver a abrir: “Continuar” con los datos intactos.
5. Ajustes → Demostraciones → Descargar las de mi rutina. Activar modo avión, cerrar y abrir la app: funciona; las demos descargadas se ven.
6. Ajustes → Exportar copia: se abre el menú Compartir; guardar en Archivos. Restaurar ese archivo con «Fusionar»: no duplica.
7. Ajustes → Almacenamiento: anotar si dice “persistente concedido” (Safari puede no concederlo; por eso las copias).
8. Girar a horizontal en el entrenamiento y en una demostración.
9. Activar Ajustes de iOS → Accesibilidad → Reducir movimiento: la demostración muestra las posiciones fijas con botón «Animar».
10. VoiceOver: recorrer una serie (debe leer “kg de la máquina, serie 1”, “Marcar serie 1 como hecha”).
11. **Sonido del descanso (v1.1):** con el interruptor de silencio activado y los cascos puestos, Ajustes → «Aviso al terminar el descanso: Siempre» → «Probar sonido»: deben oírse tres pitidos. Repetir con música sonando (puede pausarla) y probar «Con música» (no la para, pero en silencio no suena).
12. **Pantalla encendida (v1.1):** durante un entrenamiento, dejar el iPhone quieto más tiempo que el bloqueo automático: no debe apagarse. Al terminar o pausar, vuelve a bloquearse con normalidad.
13. **Fotos (v1.1):** Progreso → Activar fotos → Añadir foto: elegir cámara o fototeca; la foto aparece bien orientada y ocupa poco.
