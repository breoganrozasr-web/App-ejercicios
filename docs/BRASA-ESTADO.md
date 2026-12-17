# Brasa Plus · estado y punto de continuación

Rama de trabajo: `claude/brasa` (parte de `8636d6c`, Forja 1.13.1, motor 2.6.1). Encargo: `Forja-Brasa-para-Claude.txt` (ZIP fuera del repositorio; no se publica).
Reglas del encargo: sin cambios de motor/plantillas/pesos, sin red, copia formato 4 (ampliar solo de forma aditiva), no publicar versiones a medias.

## Bloque 1 · Fase 1 (BR01–BR04)
- BR01 hecho: línea de estado `.wk-status` («Serie hecha/Guardada · Deshacer», 8 s) sobre el descanso; los avisos del entreno van encima del descanso (`--wk-low`); se retiran los avisos de otra pantalla al entrar.
- BR02 y BR03 ya estaban resueltos en 1.13.1 (pasan sin cambios).
- BR04 hecho: al entrar en la sesión se deja a la vista la serie que toca (`nextUp`, una vez, mínimo desplazamiento; si es calentamiento, también la primera serie de trabajo).
- Prueba: `tests/e2e/brasa.spec.ts` (4/4 en iphone-13).

## Pendiente (orden)
1. Diseño Brasa: tokens claro/oscuro/OLED, fuentes locales, discos (WebP), icono PWA, Hoy, Entreno (tabla, ajustes rápidos − / +), descanso, Rutinas, Ejercicios, Ficha, Progreso, Ajustes, Bienvenida.
2. Comodidad: E01–E04, H01–H02.
3. Publicar primera parte (batería completa Chromium + WebKit).
4. M01–M22.

## Archivos modificados
`src/ui/screens/Workout.tsx`, `src/ui/components/overlay.tsx`, `src/styles/global.css`, `tests/e2e/brasa.spec.ts`.

## Siguiente tarea exacta
Tokens y tipografías Brasa en `src/styles/global.css` + fuentes en `public/fonts`.
