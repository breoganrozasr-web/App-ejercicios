# Pulido 1.16 · estado por problema

Encargo «FORJA 1.16 — Auditoría integral». Prioridad: **A** pierde datos, engaña o bloquea · **B** molesta en el gimnasio · **C** detalle. Los commits son de la rama `claude/pulido-116`. Las pruebas e2e están en `tests/e2e/pulido116.spec.ts` y las unitarias en `tests/unit/pulido116.test.ts`, salvo que se diga otra cosa.

## Los tres fallos que vio ChatGPT

| # | Problema | Cómo reproducirlo | Prio. | Solución | Prueba | Estado |
|---|---|---|---|---|---|---|
| 3.1 | Un entrenamiento olvidado seguía contando (732:54) y «Terminar» lo guardaba con esas horas | Empezar, marcar una serie, volver a las 12 h | A | «¿Sigues entrenando?» a los 90 min sin tocar nada, a las 4 h activas o al cambiar el día con 45 min de pausa (`src/domain/stale.ts`). Enseña inicio, última serie, última actividad, total y duración hasta la última serie. Continuar, terminar en la última serie, corregir, guardar a medias o descartar. Nada se hace solo | P01 (4) y 9 unitarias; fallaban antes | Hecho |
| 3.1b | Una sesión ya guardada con una duración absurda no se distinguía | Historial con 12 h | A | Se señala, no cuenta para «lo que sueles tardar» ni se comparte, y se corrige o se da por buena desde el historial, con «Deshacer» | P01 | Hecho |
| 3.2 | En «Después», tocar un ejercicio abría la sesión por el primero (a 988 px del elegido) | Hoy → Después → Remo | A | El enlace lleva el ejercicio (`?ej=`) y manda sobre el ajuste automático | P02 | Hecho |
| 3.2b | Récords, marcas del año, objetivos e historial abrían la sesión por arriba. La tabla de récords mandaba `?serie=` y nadie lo leía | Progreso → récord | B | Se abre en su serie o su ejercicio, señalado | P02 | Hecho |
| 3.3 | Material vacío y el mismo aviso en cada ejercicio | Perfil con todo desmarcado | A | Ver causa abajo. Un solo aviso con «Elegir material» sin salir del entreno | P03 | Hecho |
| 3.3b | Cambiar de sitio en el perfil borraba el material ajustado a mano | Quitar Multipower y añadir Parque | A | Solo se suma lo del sitio nuevo | P03 | Hecho |

**Causa de 3.3.** No era una migración: ninguna toca esa lista. Había tres maneras de llegar. (1) El alta venía con todo marcado y dejaba quitarlo todo y seguir, con una nota en gris. (2) Al desmarcar el sitio, la lista se vaciaba. (3) La pantalla del gimnasio, abierta sin perfil, enseñaba todo desmarcado aunque no se hubiera elegido nada. Ahora «sin elegir», «sin material a propósito» y «no lo hay» son tres cosas distintas, y hay cinco preselecciones editables más «Personalizado». No se puede saber por cuál de las tres pasó el navegador de ChatGPT.

## Encontrado además

| # | Problema | Prio. | Solución | Prueba | Estado |
|---|---|---|---|---|---|
| X1 | Un color o el negro puro elegidos justo antes de cerrar la app se perdían | A | Lo último queda marcado como pendiente hasta que la base confirma | `brasaplus` M19 (falló una vez en la batería) | Hecho |
| X2 | «Repetir» y «Lo que tengo» miraban el material del gimnasio de siempre, no el de ahora | A | Usan el sitio actual | P12 | Hecho |
| X3 | Miniaturas verticales cortadas: de «Sentadilla con peso corporal» o «Jalón supino» casi no se veía nada | B | Dibujo entero, centrado y con más contraste | Hoja con las 114 miniaturas, en claro y oscuro | Hecho |
| X4 | Deshacer una serie dejaba sin descanso el que ya corría | B | Vuelve el anterior con su hora de inicio | P05 y unitaria | Hecho |
| X5 | Al volver de una ficha se perdían la búsqueda y los filtros (Ejercicios y Plantillas) | B | Se conservan | P11 | Hecho |
| X6 | El gesto de volver en el editor de rutinas tiraba los cambios sin preguntar | B | Queda un borrador que se puede seguir o descartar | P11 | Hecho |
| X7 | Con miles de sesiones, abrir y empezar tardaba segundos | B | Ver rendimiento | `scripts` de medida, fuera del repositorio | Hecho |
| X8 | Las gráficas espaciaban los días por igual y un cambio de 1 kg llenaba el alto | B | Eje por fechas y escala mínima, con aviso de que no empieza en 0 | Captura | Hecho |
| X9 | Una sesión a medias se comparaba con una entera («series −17») | C | No se compara | Captura | Hecho |
| X10 | «1 series», «1 repeticiones», «1 de 1 series» | C | Corregido | P16 recorre 27 pantallas | Hecho |
| X11 | Exportar podía fallar sin decirlo si no había memoria | B | Se avisa, y la copia se relee antes de entregarla | P15 | Hecho |
| X12 | Con el descanso en marcha y la página abajo del todo, cada segundo subía sola y tapaba «Descartar entrenamiento» | B | La medida de la barra de abajo ya no se quita entre un segundo y el siguiente | P17, que falla con el código anterior. Se vio porque `pantallas19` fallaba a veces en WebKit | Hecho |

## Por bloques

- **5 · Entrenamiento.** Series pendientes con borde y texto legible; número activo más grande y negrita; propuesto, escrito y confirmado se distinguen por peso, borde y color. «kg cada una» en la columna de mancuernas. Hoja de peso: número grande y debajo «kg por mancuerna», «kg en total, con la barra», «kg que marca la máquina»… Al tocar una casilla el valor sale seleccionado; Intro y «Rep. →» pasan a repeticiones. Cabecera con el nombre sin «Día B ·» y el reloj en horas (1:12:05). «↑ Serie 3» cuando lo que toca no se ve.
- **6 · Hoy.** «Semana completa · toca el lunes», y dice que entrenar hoy adelanta el siguiente. En curso: ejercicio, serie, tiempo que queda y descanso.
- **7 · Calendario.** El mapa de 26 semanas se mira y se toca entero; debajo, cinco semanas ampliadas con días de 44 px, flechas y seis estados: hecho, a medias, previsto, descanso, sin registro y futuro. Lo previsto solo se dice desde que existe la rutina de ahora.
- **8 · Gráficas.** 4 y 8 semanas, 3 y 6 meses, 1 año o todo. Antes, ahora y diferencia solo entre días comparables (mismo material, rango y forma). El valor elegido se lee debajo, con flechas.
- **9 · Miniaturas.** X3. El botón de vídeo sale de la esquina del dibujo. Los 69 ejercicios sin vídeo propio siguen identificados.
- **10 · Buscador.** Los 22 ejemplos del encargo y nombres en inglés, con prueba uno a uno. «Mancuernas pecho» ya no enseña un remo.
- **11 · Rutinas.** X5 y X6.
- **12 · M01–M22.** X2 y X4. El resto de cruces pedidos ya tenía prueba en `brasa_sesion`, `brasa_progreso` y `brasaplus`.
- **15 · Copias.** Qué lleva la próxima, qué llevaba la última, fotos y tamaño aproximado. Aviso si queda poco sitio, y la persistencia se pide cuando ya hay algo que perder.
- **16 · Textos.** X10.

## Rendimiento

Mismo guion, mismo equipo y procesador cuatro veces más lento. Milisegundos; mediana de tres. Los números finales están en [PRUEBAS.md](PRUEBAS.md).

Cambios: Dexie copiaba enteras las consultas cada vez que se leían (`cache: 'disabled'`); las piezas de una misma pantalla leían el historial por separado (`sessionsStore.ts`); el historial de cada ejercicio se buscaba recorriendo todas las sesiones (`sessionIndex.ts`), y empezar a entrenar lo leía dos veces.

## Se deja como propuesta

- Partir el historial por años para no leerlo entero: cambia el modelo de datos.
- Vídeo propio de los 69 ejercicios: otro encargo.
