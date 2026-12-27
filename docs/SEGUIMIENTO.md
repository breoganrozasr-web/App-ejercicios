# Seguimiento del trabajo (para retomar sin perder nada)

Actualizado: 17/12/2026. Rama de trabajo: `claude/forja-1.6`. Se integra en `main` solo lo que pasa todas las pruebas.

Encargos que se están cumpliendo a la vez:
- **Encargo de Claude (chat, 15/12/2026)**: cinco partes (errores, anotar rápido, ejercicios y vídeos, investigación y rutinas, menos texto).
- **Encargo integral de ChatGPT (15/12/2026)**: documento adjunto + `Forja.patch` (cinco commits sobre `e6507b5`, árbol `5e21cc2e`). El parche se aplicó en la rama de ensayo local `ensayo/chatgpt-154`: árbol idéntico al esperado y 180/180 unitarias. Cuando llegó, `main` ya llevaba las partes 1 y 2 de Claude, así que se combina **por contenido**.

| Entrega | Estado |
|---|---|
| 1. Errores | Publicada (01d0d1d) |
| 2. Anotar más rápido | Publicada (5734557) |
| 3. Catálogo, dibujos, vídeos y unión con el parche (mapa 3, vídeo propio, fichas) | Publicada (b86e56d, 1.7.0) |
| 4. Investigación (S1–S12) en EVIDENCIA.md | Hecha (1.8.0) |
| 5. 38 plantillas, A19 v2, vista previa con cambios y generador | Hecha (1.8.0) |
| 6. Menos texto en todas las pantallas | Hecha (1.9.0) |
| 7. Añadidos 10.A–E del encargo | Hechos (1.9.0) |
| 8. Repaso final y arreglos | Hecho (1.9.1) |
| 9. Capturas, comparación de dibujos e informe | [INFORME.md](INFORME.md) |
| 10. Vídeos dentro de la app e imágenes de inicio y final | Hecho (1.10.0) |
| 11. Encargo científico del 16/12/2026, partes 1 y 2: progresión, textos, fuentes y «Por qué» | Hecho (1.11.0) |
| 12. Encargo científico, parte 3: preferencia de repeticiones, e informe | Hecho (1.12.0) |
| 13. Última revisión científica y funcional: ocho decisiones, matices, revisión por músculo y reglas vigentes | Hecho (1.13.0); repasado punto por punto y completado (1.13.1) |
| 14. Rediseño visual «Brasa Plus» | Hecho (1.14.0 y 1.15.0) |
| 15. Pulido integral | Hecho (1.16.0) |
| 16. Modalidades opcionales y atleta híbrido | Hecho (1.17.0) |

## Qué versión se queda en cada cosa repetida

| Tema | Claude (en `main`) | Parche de ChatGPT | Decisión |
|---|---|---|---|
| Rutina en blanco | Borrador en memoria; pregunta si usarla | Borrador; nunca la hace actual | Claude |
| Calentamientos y kilos | Escalón propio; pide los kilos con el cursor | Igual, confirma desde 500 kg | Claude + confirmación desde 500 kg |
| Buscador | Palabras, sinónimos, zonas, erratas, «crear» | Igual, menos sinónimos | Claude, con las consultas de aceptación del encargo |
| Mapa muscular | 18 ejercicios clasificados en el mapa 2 | Mapa 3 nuevo; 1 y 2 intactos | Parche (mapa 3) |
| Dibujos sin conexión | Automático, respeta ahorro de datos | Automático | Claude + reintento al volver la conexión |
| Un toque y deshacer | Otro toque desmarca | Aviso «Deshacer» de esa serie | Los dos |
| Catálogo | 29 altas, 35 dibujos RepDB | 24 altas, 23 con dibujo | Identificadores del parche + altas de Claude |
| Vídeos | Vídeos de NASM dentro de la app | 30 páginas de MuscleWiki | Los dos |
| Cambiar ejercicio | Solo hoy / Siempre con deshacer | Solo hoy / Siempre | Claude + conflicto si la rutina cambió |
| Vista previa de plantilla | — | Cambiar ejercicios y «Usar» fijo | Parche |
| Generador | Fuerza corta corregida | Cobertura, topes, 3 ejercicios y relleno | Reglas del parche reescritas en `balance.ts`: reparten entre días, no duplican grupos y respetan el tiempo |
