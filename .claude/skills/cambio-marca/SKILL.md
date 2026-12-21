---
name: cambio-marca
description: Cambia nombre, colores, tipografía o textos de marca de toda la web. Úsala con "cambia el color", "nueva tipografía", "cambia el nombre/eslogan".
---
- Colores: `src/assets/css/tokens.css` (9 variables) y `site.json → colores` (referencia). Revisa también `theme-color` en `layout.mjs` y el fondo del personaje si cambia el amarillo (`.funde` usa `--amarillo`: comprueba que el titular del héroe siga legible).
- Tipografía: sustituye los `@font-face` de `tokens.css` (archivos woff2 en `src/assets/fonts/`, autoalojados, nunca desde Google por RGPD) y `--fuente`.
- Nombre / eslogan / descripción: `src/data/site.json`. El nombre corto también aparece en `layout.mjs` (marca y "Km Cero" del pie).
- Logo: función `logo()` en `componentes.mjs` y `src/assets/img/favicon.png`.
- Regenera la imagen social `src/assets/img/compartir.png` (1200×630) si cambia el aspecto.
- Revisa `/sistema-diseno/` y ejecuta `npm run revisar`.
