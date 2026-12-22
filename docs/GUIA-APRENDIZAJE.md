# Guía para aprender con esta web

Cada técnica vive en un archivo concreto. Léelos en este orden: de lo simple a lo complejo.

## 1. Tokens de diseño → `src/assets/css/tokens.css`
Variables CSS (`--amarillo`, `--t-h1`…) definidas una vez y usadas en todas partes. **Por qué:** cambiar la marca es cambiar 9 líneas, no buscar colores por 30 archivos. `clamp(min, preferido, máx)` hace que los títulos escalen con la pantalla sin media queries.

## 2. Generar HTML desde datos → `scripts/build.mjs` + `src/pages/`
Cada página es una función que recibe los JSON y devuelve texto HTML (template literals de JS). El build escribe `ruta/index.html`. Es lo mismo que hace un CMS o Astro/Next, pero en 80 líneas que puedes entender enteras. **Ejercicio:** añade un campo `"lugar"` a un reto y muéstralo en `pages/retos.mjs`.

## 3. Temas de sección → `[data-tema]` en `base.css`
Cada `<section data-tema="negro|amarillo|crema">` define fondo y texto. El cursor mira el tema que tiene debajo y cambia de color solo (`cursor.js → actualizaEstado`).

## 4. Animaciones al hacer scroll → `interactions.js`
`IntersectionObserver` avisa cuando un elemento entra en pantalla y le pone `.visible`; el CSS hace la transición. Mucho más eficiente que escuchar `scroll`. La "declaración" sí usa `scroll` porque depende de cuánto has bajado, no de si se ve.

## 5. Botón con flecha rodante → `.boton` y `.flecha` en `components.css`
Dos flechas superpuestas: al hacer hover una sale por arriba a la derecha y la otra entra desde abajo a la izquierda. El texto hace lo mismo duplicándose con `::after { content: attr(data-texto) }`.

## 6. Titular sobre el personaje
El personaje calcula dónde poner los pies a partir de la posición de la línea "Salúdale…" (`getBoundingClientRect`), así nunca pisa el texto, mida lo que mida la pantalla.

## 7. Cursor personalizado → `cursor.js`
Un `div` fijo que sigue al ratón con inercia (`posición += (destino - posición) * 0.22` cada fotograma). Se estira según la velocidad (escala en la dirección del movimiento) y su estado sale de `closest()` sobre el elemento que hay debajo.

## 8. El personaje en vídeo → `character.js`
- **Transparencia "apilada":** cada mp4 tiene el doble de alto: arriba el color, abajo una máscara en blanco y negro (blanco = personaje). H.264 no guarda transparencia, pero así funciona en todos los navegadores, también Safari en iPhone.
- **WebGL:** un *shader* lee las dos mitades del mismo fotograma, usa la máscara como opacidad y pinta al personaje sobre el amarillo del héroe.
- **Dos clips y bucles:** `nacho-quieto` (respira 186→191→0→54 en bucle; 54→180 es el saludo) y `nacho-corre` (se gira de 0 a 53 y la zancada 53→87 se repite). Cambiar de clip es un fundido de 0,22 s; al correr hacia la izquierda se voltea en el shader.
- **Mirar al cursor (truco):** el vídeo no gira la cabeza, así que el shader deforma la imagen hacia el ratón con caídas suaves: la cabeza entera se inclina y se desplaza sobre el cuello (`CUELLO`, `INCLINA`, `DESPLAZA`), la cara se mueve dentro del contorno (`CABEZA`, `GIRO`) y las pupilas dentro de cada ojo (`OJOS`, `MIRADA`). Los ojos reaccionan primero, luego la cara y por último la cabeza: eso es lo que hace que parezca que mira de verdad.
- **Correr de verdad:** cada arranque garantiza `MIN_CARRERA` segundos de perfil; sale por un lado de la pantalla y entra por el otro, y luego vuelve al centro.
- **Preparar los vídeos:** `scripts/personaje/preparar-videos.py` quita el fondo de cada fotograma con un modelo de IA (rembg) y monta el vídeo apilado.
- **Rendimiento:** los vídeos pesan ~1,4 MB en total; se pausan cuando el héroe no se ve (`IntersectionObserver`) y solo se cargan en la home.

## 9. SEO y legales
`layout.mjs` genera título, descripción, canonical, Open Graph y JSON-LD por página; `build.mjs` crea `sitemap.xml` y `robots.txt`. Google Analytics solo se carga si aceptas cookies.

## Retos para practicar
1. Fácil: cambia el amarillo por otro color en `tokens.css` y mira qué pasa.
2. Medio: añade una sección "Próximo reto" a la home leyendo un nuevo `proximo.json`.
3. Difícil: añade un tercer clip (por ejemplo, "estira" antes de correr): genera el vídeo, pásalo por `preparar-videos.py` y añade un modo nuevo en `character.js` con su propio bucle.
