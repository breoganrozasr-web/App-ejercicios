# Brasa Plus · estado y punto de continuación

Rama de trabajo: `claude/brasa` (parte de `8636d6c`, Forja 1.13.1, motor 2.6.1). Encargo: `Forja-Brasa-para-Claude.txt` (ZIP fuera del repositorio; no se publica).
Reglas del encargo: sin cambios de motor/plantillas/pesos, sin red, copia formato 4 (ampliar solo de forma aditiva), no publicar versiones a medias.

## Bloque 1 · Fase 1 (BR01–BR04)
- BR01 hecho: línea de estado `.wk-status` («Serie hecha/Guardada · Deshacer», 8 s) sobre el descanso; los avisos del entreno van encima del descanso (`--wk-low`); se retiran los avisos de otra pantalla al entrar.
- BR02 y BR03 ya estaban resueltos en 1.13.1 (pasan sin cambios).
- BR04 hecho: al entrar en la sesión se deja a la vista la serie que toca (`nextUp`, una vez, mínimo desplazamiento; si es calentamiento, también la primera serie de trabajo).
- Prueba: `tests/e2e/brasa.spec.ts` (4/4 en iphone-13).

## Bloque 2 · Sistema visual (parcial) · PUBLICADO como 1.14.0
- Hecho: `src/styles/brasa.css` (tokens claro/oscuro/sistema, Barlow Condensed + Inter locales en `src/assets/fonts`, radios, filas hecha/activa/próxima, descanso, estado), disco WebP 720 px en `src/assets/brasa/discos.webp`, tarjeta «brasa-hero» en Hoy.
- Pruebas: vitest 486/486; iphone-13: pantallas19, entreno16, repaso1131, flows, brasa en verde (tras unificar «Deshacer» en una sola zona).
- Aún no hecho: icono PWA desde SVG, cabecera F/FORJA, semana con estados (L M X J V S D) más clara, Hoy en curso (H02), cabecera/tabla E01 (progreso, «Ejercicio 1 de 7», Propuesta, calentamiento plegado), ajustes rápidos −/+ (E02), descanso/ocupado/siguiente (E03), resumen (E04), Rutinas, Ejercicios, Ficha, Progreso, Ajustes, Bienvenida, OLED y acento.

## Pendiente (orden)
1. Completar Fase 2–4 de arriba; capturas claro/oscuro; 320/375/390/430; WebKit.
2. Publicar primera parte (batería completa Chromium + WebKit, upgrade desde 1.13.0).
3. M01–M22 (ninguna empezada).

## Archivos modificados
`src/ui/screens/Workout.tsx`, `Today.tsx`, `src/ui/components/overlay.tsx`, `src/styles/global.css`, `src/styles/brasa.css`, `src/main.tsx`, `tests/e2e/brasa.spec.ts`.

## Siguiente tarea exacta
E01: cabecera de entreno con barra de progreso y «Ejercicio N de M», línea «Propuesta · kg × reps», resumen plegable de calentamiento; después E02 (fila − / +).

## Resultados 1.14.0
vitest 486/486; Chromium (iphone-13, SE, 15 Pro Max) 148/148; WebKit en dos mitades: 53+1 omitida y 84+2 omitidas, con 2 fallos que pasaron al repetirlos solos (motor2 A15 y pantallas19 a 390 px, carga de la máquina). Sin iPhone físico.
Hecho tras publicar: E01 (progreso), E02, icono, cabecera. Sigue pendiente todo lo demás de la lista anterior.
