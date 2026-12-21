---
name: nueva-nota
description: Publica una nota corta en "Día a día" (y en Emprendimiento si va de la agencia). Úsala con "nueva nota", "actualización de la semana", "apunta en el día a día".
---
1. Con lo que cuente el usuario, escribe 1-3 párrafos cortos, honestos, en primera persona. Título breve. Enséñalo antes de guardar.
2. Añade al principio de `src/data/notas.json`: `{ "fecha": "AAAA-MM-DD", "titulo", "parrafos": [...] }`. Opcional: `"tema": "emprendimiento"` (aparece también en /emprendimiento/), `"enlace": { "url", "texto" }` (archivos en `src/assets/files/`).
3. `npm run revisar`.
