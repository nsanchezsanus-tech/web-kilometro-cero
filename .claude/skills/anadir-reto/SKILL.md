---
name: anadir-reto
description: Añade un reto deportivo (estudio de caso) a partir de unas notas y una foto. Úsala cuando digan "añade un reto", "nueva carrera" o "he corrido X".
---
1. Pide (si faltan): título, notas de cómo lo preparó / cómo se sintió / qué aprendió, una foto y datos (distancia, desnivel, disciplina). No inventes nada que no esté en las notas.
2. Redacta 2-4 párrafos en primera persona con el tono de `docs/contexto.md`, usando sus frases. Enséñaselos antes de guardar.
3. Foto: guárdala en `src/assets/img/retos/reto-NN-slug.jpg`, máx. 1200 px de lado y calidad 80 (`python3 -c "from PIL import Image, ImageOps; ..."`). Escribe un `alt` que describa la imagen.
4. Añade el objeto a `src/data/retos.json`: `numero` (siguiente), `slug` (sin tildes, con guiones), `titulo`, `etiquetas` ([disciplina, datos...]), `imagen`, `alt`, `destacado` (true solo si debe salir en la home; máx. 4 en total), `parrafos`. Opcional: `encuadre` (CSS `object-position`, p. ej. `"88% 50%"`) si en una foto horizontal la persona no está en el centro: las tarjetas recortan a 4:5.
5. `npm run revisar` y comprueba `/retos/<slug>/` en `npm run dev`.
