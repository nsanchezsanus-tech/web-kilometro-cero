---
name: actualizar-pilares
description: Cambia los temas/pilares de la web (Mentalidad, Hábitos, Deporte, Emprendimiento, Día a día) en todas partes a la vez. Úsala con "cambia los pilares", "añade un tema", "quita X".
---
Los pilares aparecen en: `src/data/pilares.json` (lista de la home), la columna "Temas" del pie (`src/templates/layout.mjs`), la marquesina de `/sobre-mi/` y el título "Cinco kilómetros, un mismo camino" de `src/pages/inicio.mjs` (ajusta el número).
1. Edita `pilares.json` (`slug`, `titulo`, `resumen` ≤ 170 caracteres, `enlace` a una ruta existente, `etiquetas` 2-4).
2. Actualiza los otros tres sitios para que coincidan.
3. Si el enlace apunta a una página que no existe, créala con /sistema-diseno o pregunta.
4. `npm run revisar` (detecta enlaces rotos).
