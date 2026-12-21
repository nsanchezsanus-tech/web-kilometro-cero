---
name: cambiar-personaje
description: Modifica el avatar pixel art del héroe (pelo, ropa, accesorios, poses, gestos) o lo sustituye por clips de vídeo propios. Úsala con "cambia el personaje", "ponle gafas/gorra", "nueva pose", "usa mi vídeo".
---
**Opción A — retocar el avatar pixel art**
El dibujo sale de `scripts/personaje/generar-sprites-web.py` (Python + Pillow). Es el mismo avatar de los reels (`pixel-nacho/avatar.py`): mantén colores (`C`) y proporciones (56×120).
1. Edita el script: ropa en `torso()`/`legs()`, brazos y poses en `arms()`, cabeza en `head()`. Accesorios = función nueva llamada desde `build()` (después de `head()` si va encima del pelo).
2. Pose nueva: añádela a `POSES` y su índice a `F` en `src/assets/js/character.js`.
3. Genera: `python3 -I scripts/personaje/generar-sprites-web.py /tmp/sprites` y revisa `nacho-sprites-preview.png`.
4. Incrusta: `base64 -w0 /tmp/sprites/nacho-sprites.png` y sustituye el valor de `SPRITES` en `character.js` (después de `data:image/png;base64,`).
5. Si mueves los ojos o la boca, actualiza `EYES_X`, `HEAD` y `drawEyes()`/`drawMouth()` en `character.js`: se repintan encima del sprite.
6. Prueba en `npm run dev`: ratón a las 4 esquinas, espera 4 s al saludo, gira la rueda para que corra. Mira también en móvil (los pies no deben pisar "Salúdale…").

Ajustes rápidos sin redibujar (arriba de `character.js`): `ALTO` (tamaño), `VEL` (velocidad), `FPS_CARRERA`, `RUN_HOLD`, `SOLAPE`.

**Opción B — clips de vídeo** (más realista si se renderiza en Blender o con IA):
1. Vídeo de 2-4 s: el personaje gira la cabeza de izquierda a derecha, fondo `#f0a828`, cámara fija. Versión horizontal (escritorio) y vertical (móvil).
2. Codifica con fotogramas clave en cada frame para que se pueda "rebobinar" con el cursor:
   `ffmpeg -i entrada.mov -an -c:v libx264 -g 1 -crf 23 -pix_fmt yuv420p -movflags +faststart src/assets/video/personaje-escritorio.mp4`
3. En `src/data/site.json` pon `"personaje": { "modo": "video", ... }` con las rutas.
4. Audio de saludo propio: mp3 en `src/assets/audio/` y ruta en `personaje.audioSaludo`.
