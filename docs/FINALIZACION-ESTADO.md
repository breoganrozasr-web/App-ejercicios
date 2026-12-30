# Finalización integral: estado (documento de continuidad)

Encargo del 29/12/2026: versiones 1.18 a 1.21. Punto de partida: 1.17.0, commit `ca32e7d`. Rama de trabajo: `claude/final-118`.
Estados: Pendiente · En desarrollo · Implementado · Verificado · Publicado · Bloqueado.

| N.º | Apartado | Versión | Estado | Qué falta, pruebas y commits |
|---|---|---|---|---|
| 1 | Inventario del catálogo (AUDITORIA-EJERCICIOS) | 1.18 | Publicado | Commit `ad88d7c`; pruebas en PRUEBAS.md |
| 2 | Demostraciones audiovisuales | 1.18 | Publicado | Commit `ad88d7c`; pruebas en PRUEBAS.md |
| 3 | Visor multimedia | 1.18 | Publicado | Commit `ad88d7c`; pruebas en PRUEBAS.md |
| 4 | Mapa anatómico interactivo | 1.18 | Publicado | Commit `ad88d7c`; pruebas en PRUEBAS.md |
| 5 | Fichas técnicas | 1.18 | Publicado | Commit `ad88d7c`; pruebas en PRUEBAS.md |
| 6 | Búsqueda anatómica | 1.18 | Publicado | Commit `ad88d7c`; pruebas en PRUEBAS.md |
| 7 | Ampliación del catálogo | 1.18 | Publicado | Commit `ad88d7c`; pruebas en PRUEBAS.md |
| 8 | Investigación pendiente | 1.19 | Publicado | Commit `4638632`; pruebas en PRUEBAS.md |
| 9 | Motor de progresión cardiovascular | 1.19 | Publicado | Commit `4638632`; pruebas en PRUEBAS.md |
| 10 | Programas de carrera | 1.19 | Publicado | Commit `4638632`; pruebas en PRUEBAS.md |
| 11 | Otras modalidades de resistencia | 1.19 | Publicado | Commit `4638632`; pruebas en PRUEBAS.md |
| 12 | Gestión conjunta de fuerza y cardio | 1.19 | Publicado | Commit `4638632`; pruebas en PRUEBAS.md |
| 13 | Revisión semanal | 1.19 | Publicado | Commit `4638632`; pruebas en PRUEBAS.md |
| 14 | Factibilidad de las plantillas | 1.19 | Publicado | Commit `4638632`; pruebas en PRUEBAS.md |
| 15 | Motor de personalización local | 1.20 | Publicado | Commit `6b8f245`; pruebas en PRUEBAS.md |
| 16 | Duración personalizada | 1.20 | Publicado | Commit `6b8f245`; pruebas en PRUEBAS.md |
| 17 | Preferencias de ejercicios | 1.20 | Publicado | Commit `6b8f245`; pruebas en PRUEBAS.md |
| 18 | Estancamiento y progresión | 1.20 | Publicado | Commit `6b8f245`; pruebas en PRUEBAS.md |
| 19 | Recuperación | 1.20 | Publicado | Commit `6b8f245`; pruebas en PRUEBAS.md |
| 20 | Progreso anatómico y semanal | 1.20 | Publicado | Commit `6b8f245`; pruebas en PRUEBAS.md |
| 21 | Panel de rendimiento | 1.20 | Publicado | Commit `6b8f245`; pruebas en PRUEBAS.md |
| 22 | Reorganización semanal | 1.20 | Publicado | Commit `6b8f245`; pruebas en PRUEBAS.md |
| 23 | Objetivos y logros | 1.20 | Publicado | Commit `6b8f245`; pruebas en PRUEBAS.md |
| 24 | Módulos de Hoy | 1.20 | Publicado | Commit `6b8f245`; pruebas en PRUEBAS.md |
| 25 | Auditoría de experiencia | 1.21 | Publicado | Trece perfiles de principio a fin (`usuarios121`), con hojas, formularios, sesión a medias y resumen |
| 26 | Rendimiento | 1.21 | Publicado | Medido con 100, 1000 y 3000 sesiones. Abrir la app no ha mejorado |
| 27 | Sin conexión | 1.21 | Publicado | Gestión de descargas y todas las pantallas con el servidor apagado (`pwa-real`) |
| 28 | Datos y copias | 1.21 | Publicado | Ida y vuelta de todas las tablas y unión de copias (`copias121`); actualizaciones reales |
| 29 | Auditoría visual | 1.21 | Publicado | Siete tamaños, tres temas, cuatro acentos y letra al 200 % (`pantallas19`, `contraste`) |
| 30 | Pruebas de regresión | 1.21 | Publicado | Resultados en PRUEBAS.md |
| 31 | Continuidad | 1.18–1.21 | Publicado | Este documento |
| 32 | Publicación | 1.18–1.21 | Publicado | Cada versión por separado, comprobada en la web |
| 33 | Entrega final | 1.21 | Publicado | Informe, matriz y capturas, fuera del repositorio |

## Pendiente de verdad

- **Probarla en un iPhone físico.** Todo se ha comprobado con Chromium y WebKit para Linux.
- **3 de 201 ejercicios sin movimiento**: cambios 90/90 de cadera (tiene láminas), natación y «otra actividad».
- **Las 124 animaciones y las fichas no las ha revisado un entrenador.** La app lo dice.
- **Abrir la app** no es más rápido que en la 1.17.
- **Hallazgos de la auditoría externa (30/12)**: resueltos en la 1.22 (banca pesada en powerbuilding, prioridades sin efecto, básicos en días seguidos y cardio distinto del aceptado).
- **Casa sin material**: la espalda sigue sin una solución segura, y la rutina a medida no elige sola los dos ejercicios nuevos de isquios: hay que ponerlos con «Cambiar».
- **H06 pasa de 60 minutos** tres días. Lo dice.
- **Más de cuatro básicos** no se pueden elegir a la vez, y quien trote más lento que 10:00 min/km sigue con el ritmo de referencia.
- **Fuentes leídas solo en parte**: señaladas una a una en EVIDENCIA.md y EVIDENCIA-HIBRIDO.md.
