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

## 6. Titular legible sobre cualquier fondo → `.funde`
`mix-blend-mode: difference` con texto amarillo: sobre fondo amarillo da negro, sobre la camiseta negra da amarillo. Para que funcione, el contenedor no puede crear su propio "stacking context" (por eso `.heroe__contenido` no lleva `z-index`).

## 7. Cursor personalizado → `cursor.js`
Un `div` fijo que sigue al ratón con inercia (`posición += (destino - posición) * 0.22` cada fotograma). Se estira según la velocidad (escala en la dirección del movimiento) y su estado sale de `closest()` sobre el elemento que hay debajo.

## 8. El personaje 3D → `character.js` (lo más avanzado)
- **Escena:** cámara + luces (principal, relleno y dos de contorno) + entorno `RoomEnvironment` para reflejos suaves.
- **Modelado con primitivas:** la cabeza es una esfera deformada (`deformHead`), el pelo son ~800 rizos con `InstancedMesh` (una sola llamada de dibujo para todos).
- **Barba:** no es geometría, se pinta en un `<canvas>` que se usa como textura. Las coordenadas UV de una esfera son longitud/latitud, por eso la función `beard(dphi, theta)` trabaja en ángulos.
- **Seguir el cursor:** se proyecta la cabeza a la pantalla, se calcula la distancia al ratón y se gira el cuello con amortiguación (`damp`). Los ojos van más rápido que la cabeza: eso es lo que lo hace parecer vivo.
- **Parpadeo y saludo:** pequeñas máquinas de estado con temporizadores dentro de `tick()`.
- **Rendimiento:** deja de renderizar cuando el héroe no se ve (`IntersectionObserver`) y three.js solo se descarga en la home (`import()` dinámico en `main.js`).

## 9. SEO y legales
`layout.mjs` genera título, descripción, canonical, Open Graph y JSON-LD por página; `build.mjs` crea `sitemap.xml` y `robots.txt`. Google Analytics solo se carga si aceptas cookies.

## Retos para practicar
1. Fácil: cambia el amarillo por otro color en `tokens.css` y mira qué pasa.
2. Medio: añade una sección "Próximo reto" a la home leyendo un nuevo `proximo.json`.
3. Difícil: añade una gorra al personaje en `character.js` (pista: `SphereGeometry` con `thetaLength` para la copa y un `CylinderGeometry` aplastado para la visera, dentro del grupo `head`).
