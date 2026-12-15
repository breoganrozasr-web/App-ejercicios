# Registro de cambios

## 1.6.0 · parte 2 de 5: anotar más rápido (15/12/2026)

- Cada ejercicio enseña, por este orden: foto (al tocarla, cómo se hace), nombre y dosis en una línea, «Última vez: 60×12…» y la tabla de series. Al pulsar «Empezar» la primera serie se ve sin deslizar (390 × 763).
- La sugerencia ocupa una línea («Hoy 60 kg, a por más reps · por qué»); la explicación de la primera vez sale abierta solo en el primer ejercicio nuevo de la sesión.
- «¿Cómo llegas hoy?» plegada en una línea. Las tres claves, qué aporta y qué anotar pasan a la hoja «Ver cómo se hace».
- Las series hechas se ven en verde. La barra de descanso ya no lleva texto ni botón de plegar.
- Cambiar un ejercicio en el entrenamiento: las cuatro mejores alternativas con foto y motivo, y después «Solo hoy» o «Siempre, también en mi rutina» (crea versión nueva, se puede deshacer y el historial del anterior se conserva).
- Menú del ejercicio con cinco opciones habituales; el resto, en «Más opciones». «Ver todos / Ver uno a uno» pasa al final de la lista.

## 1.6.0 · motor 2.3.1 · copia formato 4 · esquema 3 (15/12/2026) · parte 1 de 5: errores

Cada error lleva su prueba en `tests/unit/arreglos16.test.ts` o `tests/e2e/arreglos16.spec.ts`.

1. «Crear la mía» ya no sustituye la rutina actual: no guarda nada hasta pulsar «Guardar» y pregunta si quieres entrenar con ella.
2. Cada calentamiento propone su propio peso y la primera serie de trabajo no copia el del último calentamiento.
3. Una serie sin kilos no se da por hecha: los pide con el cursor en la casilla. Un peso mucho mayor que el habitual se pregunta. Los calentamientos se pueden marcar sin números.
4. Buscador por palabras sueltas, sin tildes, con sinónimos y una errata; si no hay resultados ofrece lo más parecido, quitar filtros o crearlo.
5. Fuerza con 30 minutos: la espalda ya no desaparece; se quitan series antes que un grupo y se avisa.
6. Los 18 ejercicios sin clasificar ya cuentan para su músculo (trapecio, aductores, antebrazo, lumbar, hombro concreto). El mapa 1 (motor ≤ 2.1) no cambia.
7. El resumen de la sesión no enseña los calentamientos que no se hicieron.
8. Los dibujos de la rutina actual se guardan solos para verlos sin conexión (salvo ahorro de datos o si se borraron).
9. Avisos más cortos y arriba durante el entrenamiento; «al menos 1 repetición»; «Diciembre de 2026»; botones en una línea; ejercicio propio sin músculo marcado; una casilla enseña el mismo número que guarda; «Ya tengo una copia» en la bienvenida.
10. (Encontrado al arreglar los demás.) Durante el entrenamiento no se podía escribir en el buscador ni en las notas de una hoja: el reloj repintaba la pantalla cada segundo y la hoja recuperaba el foco.

Cambio de criterio: **un toque por serie**. Pulsar ✓ confirma lo que enseña la fila, escrito o propuesto en gris (en la 1.5 hacían falta dos toques). Otro toque la desmarca. Al añadir ejercicios se pueden marcar varios a la vez.

## 1.5.0 · motor 2.3.0 · copia formato 4 · esquema 3 (15/11/2026)

Encargo 4: experiencia, mapa muscular y comodidad en el gimnasio. Detalle: [ESTADO.md](ESTADO.md), pruebas D01–D25: [PRUEBAS.md](PRUEBAS.md).

- Experiencia y situación actual separadas; «Avanzado» sin series extra; migración del perfil (también al restaurar copias antiguas).
- «Preparar mi vuelta» y pregunta «¿Has entrenado fuera de Forja?» tras 21 días sin registros; sin porcentaje de carga tras una pausa.
- Esquema muscular SVG original, ficha en capas, reparto muscular planificado y realizado.
- Registro con una mano: confirmar en dos toques, anterior por serie, «Hacer después», «Sustituir hoy», material concreto, notas para próximas veces / de hoy, favoritos y recientes, barra de descanso plegable, aviso si falla el guardado.
- Objetivos por serie con progresión por grupo.
- Catálogo compacto, Progreso en tres vistas, Ajustes agrupados, «Preparar mi rutina sin conexión».
- Enlaces externos V01–V04; fuentes S01–S04 y T01–T02.
- Copia formato 4 y columnas CSV `grupo_prescripcion`, `objetivo_serie`, `contexto_material`.
- Correcciones: «Actualizar ahora» recarga aunque la página no estuviera controlada por el service worker; etiquetas y selectores se ajustan con texto al 200 %.

## 1.4.0 · motor 2.2.0 (15/11/2026)

26 plantillas con dosis propia, catálogo, dosis explicable, fuerza + hipertrofia, correcciones de sesiones y copia formato 3.

## 1.3.0 · motor 2.1.0 (15/11/2026)

Series descendentes, rest-pause, superseries y fases del programa; copia formato 2.

## 1.2.0 · motor 2.0.0 (14/11/2026)

Motor 2 (contabilidad muscular, familiarización por sesiones, fuerza por referencias), demostraciones externas y fichas en dos niveles.

## 1.1.0 (13/11/2026)

Sonido de descanso, medidas, fotos, calorías en rango, récords en directo, calculadora de discos y sesiones pasadas.
