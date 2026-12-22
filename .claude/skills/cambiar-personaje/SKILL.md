---
name: cambiar-personaje
description: Cambia el personaje del héroe: nuevos vídeos (ropa, gestos, poses), ajustes de tamaño o velocidad, o volver al pixel art. Úsala con "cambia el personaje", "nuevo vídeo del personaje", "ponle gorra", "vuelve al pixel art".
---
El personaje activo son 3 vídeos estilo Pixar con transparencia apilada (`src/assets/video/nacho-mira.mp4`, `nacho-quieto.mp4` y `nacho-corre.mp4`) que pinta `src/assets/js/character.js` con WebGL.

**Nuevos vídeos** (generados con IA a partir de la imagen de Nacho, fondo liso, cámara fija, personaje de cuerpo entero y centrado, 24 fps):
- `quieto`: 8 s (192 fotogramas). Reposo en 0-54 y 186-191 (debe enlazar 191→0 sin salto); saludo entre 54 y 180.
- `mira`: giro de cabeza que se rebobina con la X del ratón. Solo hace falta **una toma**: de mirar a la izquierda (fotograma 0) a mirar de frente (`MIRA.centro`); la web la pinta en espejo para la derecha, así el centro no salta. Si generas dos tomas (izquierda y derecha), usa solo una: salen con caras distintas y se nota justo en el centro. Prepárala desde el vídeo ya apilado con `python3 scripts/personaje/preparar-mira.py apilado.mp4 src/assets/video/nacho-mira.mp4 --centro 23 --referencia src/assets/video/nacho-quieto.mp4`: recorta hasta el centro, limpia el halo gris del pelo, iguala el tono con `quieto` y codifica con un keyframe por fotograma (`-g 1`). `CAJA_MIRA` es su encuadre.
- `corre`: se gira de perfil (hacia la derecha) de 0 a ~24 y corre en el sitio; la zancada 53→87 tiene que enlazar sin salto.
1. Prepara cada uno (quita el fondo y apila la máscara): `python3 scripts/personaje/preparar-videos.py entrada.mp4 src/assets/video/nacho-quieto.mp4` y para correr añade `--fotogramas 100` (el bucle acaba en el 87: deja margen). Necesita `pip install "rembg[cpu]"` y ffmpeg.
2. Si los fotogramas clave cambian, ajusta `QUIETO` y `CORRE` en `character.js`. Mide dónde está el personaje (coronilla y pies, 0-1) y ajusta `CAJA` si cambia el encuadre.
3. Prueba en `npm run dev`: reposo sin saltos, saludo a los 4 s, scroll → corre y vuelve al centro; mira también el móvil (los pies no deben pisar "Salúdale…"). Peso: < 2 MB por vídeo.

**Ajustes rápidos** (arriba de `character.js`): `ALCANCE` (a qué distancia del ratón gira del todo), `SUAVE`, `CURIOSO` (segundos sin ratón hasta que mira solo a los lados), `TAMANO`, `VEL` (velocidad), `RUN_HOLD`, `FUNDIDO`, `SOLAPE`.

**Volver al pixel art:** recupera `character.js` del commit `3364caf` (`git show 3364caf:src/assets/js/character.js > src/assets/js/character.js`). Su dibujo sale de `scripts/personaje/generar-sprites-web.py`.

**Modo "video" de `site.json`** (vídeo de giro de cabeza que se rebobina con el cursor, sin transparencia): codifica con `ffmpeg -i entrada.mov -an -c:v libx264 -g 1 -crf 23 -pix_fmt yuv420p -movflags +faststart src/assets/video/personaje-escritorio.mp4` y pon `"modo": "video"`.
