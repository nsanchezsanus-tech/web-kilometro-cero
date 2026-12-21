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

## 8. El avatar pixel art → `character.js`
- **Hoja de sprites:** 7 fotogramas de 56×120 en fila (quieto, saludo×2, carrera×4) dibujados píxel a píxel por `scripts/personaje/generar-sprites-web.py` e incrustados como PNG en base64 (~3 KB).
- **Componer y escalar:** cada fotograma se monta en un canvas pequeño a tamaño real y se pinta ampliado con `imageSmoothingEnabled = false` y escala entera: así los píxeles salen nítidos.
- **Ojos y boca encima:** se repintan cada fotograma para que mire al cursor, parpadee y "hable" al saludar. Es más barato que dibujar un fotograma por dirección de mirada.
- **Carrera:** la rueda o el scroll llaman a `run(dir)`; corre mientras sigas, levanta polvo en cada zancada y vuelve trotando al centro.
- **Rendimiento:** deja de dibujar cuando el héroe no se ve (`IntersectionObserver`) y solo se carga en la home (`import()` dinámico en `main.js`).

## 9. SEO y legales
`layout.mjs` genera título, descripción, canonical, Open Graph y JSON-LD por página; `build.mjs` crea `sitemap.xml` y `robots.txt`. Google Analytics solo se carga si aceptas cookies.

## Retos para practicar
1. Fácil: cambia el amarillo por otro color en `tokens.css` y mira qué pasa.
2. Medio: añade una sección "Próximo reto" a la home leyendo un nuevo `proximo.json`.
3. Difícil: añade una gorra al avatar (pista: una función `gorra(p)` en `generar-sprites-web.py` que pinte rectángulos sobre el pelo, llámala desde `build()`, regenera y pega el nuevo base64 en `SPRITES`).
