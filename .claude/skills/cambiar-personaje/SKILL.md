---
name: cambiar-personaje
description: Modifica el personaje 3D del héroe (pelo, ropa, colores, gestos) o lo sustituye por clips de vídeo propios. Úsala con "cambia el personaje", "ponle gafas/gorra", "usa mi vídeo".
---
**Opción A — retocar el personaje 3D** (`src/assets/js/character.js`):
- Colores de piel, pelo, ropa: objeto `LOOK` al principio.
- Rasgos: se colocan con `surf(dphi, theta, separación)` sobre la cabeza (dphi 0 = frente; theta 0 = coronilla, PI = barbilla). Añade mallas al grupo `head` para accesorios (siguen al cursor solos) o a `body` para ropa.
- Barba: función `beard()` (densidad 0-1 por zona). Pelo: `hasHair()` y los `InstancedMesh` de rizos.
- Prueba en `npm run dev` moviendo el ratón a las 4 esquinas y esperando 4 s al saludo.

**Opción B — clips de vídeo** (como la plantilla original, más realista si se renderiza en Blender o con IA):
1. Vídeo de 2-4 s: el personaje gira la cabeza de izquierda a derecha, fondo `#f0a828`, cámara fija. Versión horizontal (escritorio) y vertical (móvil).
2. Codifica con fotogramas clave en cada frame para que se pueda "rebobinar" con el cursor:
   `ffmpeg -i entrada.mov -an -c:v libx264 -g 1 -crf 23 -pix_fmt yuv420p -movflags +faststart src/assets/video/personaje-escritorio.mp4`
3. En `src/data/site.json` pon `"personaje": { "modo": "video", ... }` con las rutas.
4. Audio de saludo propio: mp3 en `src/assets/audio/` y ruta en `personaje.audioSaludo`.
