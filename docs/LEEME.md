# Kilómetro Cero — web con personaje animado

Web personal estática con tu personaje estilo Pixar (vídeo con transparencia) que respira, saluda si te quedas quieto 4 segundos, corre al hacer scroll y un cursor difuso con 7 estados. Sin frameworks ni dependencias en producción.

## Arrancar

```bash
npm install          # herramientas de desarrollo (esbuild para la versión en un archivo)
npm run dev          # http://localhost:4321 — se regenera al guardar
npm run revisar      # build + revisión de enlaces, alt, SEO
npm run build        # genera dist/ (lo que se publica)
```

Requisito: Node 20 o superior.

## Estructura

```
src/
  data/            ← EL CONTENIDO (edita aquí, no en el HTML)
    site.json        nombre, URL, redes, agencia, ajustes del personaje
    retos.json       los retos (cada uno genera /retos/<slug>/)
    notas.json       entradas de "Día a día" (tema "emprendimiento" → sale también en /emprendimiento/)
    pilares.json     los 5 bloques de "Qué encontrarás"
    habitos.json     hábitos de /sobre-mi/
    adversidad.json  bloques de mentalidad de /sobre-mi/
    faq.json         preguntas frecuentes de la home
  pages/           ← una función por página que devuelve su HTML
  templates/       ← layout común + componentes reutilizables
  assets/
    css/tokens.css   colores, tipografía, espaciados (la marca entera)
    css/base.css     reset, estilos de texto, temas de sección
    css/components.css  cada componente comentado
    js/character.js  el personaje: 2 vídeos con transparencia pintados con WebGL
    js/hero.js       conecta personaje + cursor + saludo + sonido
    js/cursor.js     cursor difuso de 7 estados
    js/interactions.js  scroll, contadores, FAQ, cookies
    img/ fonts/ files/ video/
scripts/
  build.mjs  dev.mjs  revisar.mjs  un-archivo.mjs
  personaje/preparar-videos.py  quita el fondo a los vídeos del personaje y los deja listos (rembg + ffmpeg)
  personaje/generar-sprites-web.py  versión anterior en pixel art (ver /cambiar-personaje)
docs/        este archivo, guía de aprendizaje y contexto de marca
.claude/skills/  "habilidades" para que Claude mantenga la web por ti
netlify.toml  build + redirecciones de las URLs antiguas
```

## Páginas

| Ruta | Qué es |
|---|---|
| `/` | Héroe con personaje, declaración, retos destacados, marquesina, pilares, cifras, cita, FAQ, newsletter |
| `/retos/` y `/retos/<slug>/` | Listado + estudio de caso de cada reto (se generan desde `retos.json`) |
| `/sobre-mi/` | Historia, mentalidad (`#adversidad`) y hábitos (`#habitos`) |
| `/dia-a-dia/` | Notas cortas |
| `/emprendimiento/` | La agencia y lo que te llevas del deporte |
| `/contacto/` → `/gracias/` | Formulario (Netlify Forms) |
| `/sistema-diseno/` | Colores, textos y componentes en vivo (noindex) |
| `/404` | Página de error |

Las URLs antiguas (`/habitos`, `/adversidad`, `/retos.html`, `/img/retos/...`, `/files/...`) redirigen con 301 a las nuevas: no pierdes SEO ni enlaces compartidos.

## Panel privado de contenido (/panel/)

Tu zona privada en **kilometrocero.online/panel/** para el contenido de 2027:
- **Resumen**: piezas publicadas esta semana frente a tu objetivo, lo que espera sus números, lo próximo y lo que mejor ha funcionado.
- **Producción**: tablero idea → guion → grabado → editado → programado → publicado.
- **Calendario**: lo planificado (○) y lo publicado (● con el color de la plataforma).
- **Publicado**: todo lo que está fuera, en qué plataforma, con sus números.
- **Qué funciona**: compara cada publicación con **tu normal** en esa plataforma (100 = tu mediana) y la marca como *Repetir* (≥130), *Normal* o *Dejar* (≤70). No opina hasta tener 5 publicaciones medidas en esa plataforma.

**Rutina:** al publicar, añade la plataforma y el enlace. A los 7 días, el resumen te avisa: apunta vistas, guardados, compartidos y comentarios (20 segundos) y escribe "qué aprendí".

**Cómo funciona por dentro:** `src/panel/` es la página (HTML, CSS y JS sin dependencias). `netlify/functions/panel.mjs` es la API: comprueba la contraseña, guarda los datos en **Netlify Blobs** y hace una copia diaria (Ajustes → Copias). La página es pública pero está vacía; los datos solo salen con sesión.

**Contraseña:** en Netlify solo hay su huella (`PANEL_CLAVE_HASH`) y la firma de sesión (`PANEL_SECRETO`). Para cambiarla:
`npm run panel:clave -- "tu contraseña nueva larga"`, copia las dos líneas en Netlify → Site configuration → Environment variables y vuelve a publicar (Deploys → Trigger deploy). Las sesiones abiertas se cierran si cambias `PANEL_SECRETO`.

**En local:** `npm run dev` y abre http://localhost:4321/panel/ (contraseña `km0-local`; los datos van a `.panel-local/`, que no se sube).

### Importar los números de Instagram (una vez al mes, 1 minuto)

1. **Meta Business Suite → Insights → Contenido.** Arriba: Instagram y "Este año".
2. **Exportar datos** → espera el aviso "Se ha completado la exportación" → **Descargar datos de exportación** (un .csv).
3. Panel → **⚙ Ajustes → Instagram → Importar exportación (.csv)**. Te dice cuántas se actualizan y cuántas son nuevas antes de guardar.

Reimportar el mismo periodo no duplica nada: actualiza los números. Las publicaciones nuevas entran como piezas **sin pilar** (el Resumen te las pide). Si pasan más de 30 días sin importar, el Resumen te avisa.
Notas: Business Suite exporta la hora en horario del Pacífico (el panel suma 9 h). Solo se importa la cuenta principal (las colaboraciones de otras cuentas se ignoran). Un reel con 0 vistas (archivado) cuenta como medido.

**Puntuación:** 100 = tu normal. Es la media geométrica de alcance (vistas ÷ tu mediana) e interacción valiosa por vista (guardados + compartidos + comentarios ÷ vistas, frente a tu mediana), con la interacción "encogida" hacia tu normal cuando hay pocas vistas. Solo puntúa alto lo que tiene las dos cosas. ≥130 Repetir · ≤70 Dejar.

### Conectar Instagram de forma automática (opcional, requiere Facebook)

Una vez conectado, cada noche (≈5:15) el panel trae tus **últimas 50 publicaciones** con vistas, me gusta, comentarios, guardados, compartidos y seguidores. Las que ya tenías apuntadas (mismo enlace) se actualizan; las nuevas aparecen como piezas en *Publicado*, **sin pilar**: el Resumen te pide clasificarlas (sin pilar no hay análisis por tema). Si borras una pieza importada, no vuelve.

Una sola vez (unos 15 minutos):
1. **Instagram → Configuración → Tipo de cuenta y herramientas → Cambiar a cuenta profesional → Creador.** Gratis y reversible; no hace falta página de Facebook.
2. Entra en **developers.facebook.com** con tu Facebook → *Mis apps* → *Crear app*. Caso de uso: gestionar contenido/mensajes de Instagram (tipo *Empresa*). Nombre: por ejemplo "Panel Km0".
3. En la app: **Instagram → Configuración de la API con inicio de sesión de Instagram → Generar token** → entra con tu cuenta de Instagram y acepta los permisos (incluido el de **estadísticas**).
   Si te pide que la cuenta tenga un rol: *Roles de la app → Añadir personas → Evaluador de Instagram*, y acepta la invitación en Instagram (*Configuración → Permisos de sitios web → Apps y sitios web → Invitaciones de evaluador*).
4. Copia el token y pégalo en el panel: **⚙ Ajustes → Instagram → Conectar**. No lo pegues en chats ni correos.

No hace falta la revisión de Meta: la app solo lee tu propia cuenta. El token dura 60 días y el panel lo renueva solo; si un día sale "Revisa la conexión", genera otro y pégalo.

Dentro: `netlify/lib/instagram.mjs` (lectura de Instagram), `netlify/functions/instagram-diario.mjs` (tarea nocturna) y `fusionaInstagram()` en `src/panel/panel.js` (mezcla con tus piezas). *Vistas* = `views` de Meta; si Meta no lo da para una foto, se usa el alcance.

## Publicar en Netlify (tu web actual ya está allí)

1. Sube esta carpeta a un repositorio de GitHub.
2. En Netlify → tu sitio → *Site configuration → Build & deploy → Link repository*.
3. Netlify lee `netlify.toml`: build `node scripts/build.mjs`, publica `dist`.
4. En *Forms* activa la detección de formularios para que funcione el de contacto.

Antes de cambiar el dominio de producción, prueba la vista previa de despliegue (deploy preview).

## Pendiente de rellenar (no lo he inventado)

- `site.json → redes`: tus perfiles (Instagram, Strava…). Los vacíos no se muestran.
- `site.json → agencia.url`: la web de la agencia.
- `site.json → personaje.audioSaludo`: si grabas un "¡Hola!" con tu voz (mp3 en `src/assets/audio/`), sonará en vez del sintetizado.
- `faq.json`: respuestas redactadas a partir de tus textos: revísalas con tu voz.

## Versión en un solo archivo

`npm run un-archivo` genera `dist-un-archivo/kilometro-cero.html`: la home completa (CSS, fuentes, fotos y los vídeos del personaje; ~2,8 MB) en un único .html que se abre con doble clic. Los enlaces a otras páginas apuntan a la web publicada. No se edita a mano: se regenera desde `src/`.
