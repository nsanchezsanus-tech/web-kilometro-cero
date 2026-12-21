/**
 * LAYOUT común a todas las páginas: <head>, cabecera, pie, cookies.
 * Las páginas solo devuelven su contenido central.
 */
import { esc, flecha, boton, logo } from './componentes.mjs';

const NAV = [
  { href: '/retos/', texto: 'Retos' },
  { href: '/sobre-mi/', texto: 'Sobre mí' },
  { href: '/dia-a-dia/', texto: 'Día a día' },
  { href: '/emprendimiento/', texto: 'Emprendimiento' },
];

export function layout({ site, ruta, titulo, descripcion, contenido, imagen, temaCabecera = 'amarillo', tipo = 'website', jsonld }) {
  const url = site.url + ruta;
  const tituloCompleto = ruta === '/' ? `${site.nombre}: ${site.tagline.replace(/\.$/, '')}` : `${titulo} · ${site.nombre}`;
  const og = site.url + (imagen || '/assets/img/compartir.png');
  const actual = (href) => (ruta === href || (href !== '/' && ruta.startsWith(href)) ? ' aria-current="page"' : '');
  const redes = Object.entries(site.redes || {}).filter(([, v]) => v);
  const configPublica = { googleAnalyticsId: site.googleAnalyticsId };

  return `<!doctype html>
<html lang="${site.idioma}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(tituloCompleto)}</title>
<meta name="description" content="${esc(descripcion || site.descripcion)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="${tipo}">
<meta property="og:site_name" content="${esc(site.nombre)}">
<meta property="og:title" content="${esc(titulo || site.nombre)}">
<meta property="og:description" content="${esc(descripcion || site.descripcion)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f0a828">
<link rel="icon" type="image/png" href="/assets/img/favicon.png">
<link rel="preload" href="/assets/fonts/montserrat-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/tokens.css">
<link rel="stylesheet" href="/assets/css/base.css">
<link rel="stylesheet" href="/assets/css/components.css">
<script type="importmap">{"imports":{"three":"/assets/vendor/three.module.min.js"}}</script>
<script type="module" src="/assets/js/main.js"></script>
<script type="application/json" id="config-sitio">${JSON.stringify(configPublica)}</script>
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
</head>
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>

<header class="cabecera" data-tema-inicial="${temaCabecera}">
  <div class="contenedor cabecera__fila">
    <a class="marca" href="/" aria-label="${esc(site.nombre)}, inicio">${logo()}<span class="marca__nombre">Kilómetro&nbsp;Cero</span></a>
    <nav class="nav" aria-label="Principal">
      ${NAV.map((n) => `<a href="${n.href}"${actual(n.href)}>${n.texto}</a>`).join('')}
    </nav>
    <div class="cabecera__cta">${boton({ href: '/#newsletter', texto: 'Suscríbete', s: true })}</div>
    <button class="menu-boton" aria-label="Abrir menú" aria-expanded="false" aria-controls="menu-movil"><span></span><span></span></button>
  </div>
</header>
<nav class="menu-movil" id="menu-movil" aria-label="Menú móvil" inert>
  <a href="/"${ruta === '/' ? ' aria-current="page"' : ''}>Inicio</a>
  ${NAV.map((n) => `<a href="${n.href}"${actual(n.href)}>${n.texto}</a>`).join('')}
  <a href="/contacto/"${actual('/contacto/')}>Contacto</a>
</nav>

<main id="contenido">
${contenido}
</main>

<footer class="pie" data-tema="negro">
  <div class="contenedor">
    <div class="pie__arriba">
      <div>
        <h2 class="t-h2">¿Damos el<br>primer paso?</h2>
        <div style="margin-top:28px">${boton({ href: '/contacto/', texto: 'Escríbeme', variante: 'amarillo' })}</div>
      </div>
      <div><span class="t-label acento">Web</span>
        <ul>
          <li><a href="/">Inicio</a></li>
          ${NAV.map((n) => `<li><a href="${n.href}">${n.texto}</a></li>`).join('')}
          <li><a href="/contacto/">Contacto</a></li>
        </ul>
      </div>
      <div><span class="t-label acento">Temas</span>
        <ul>
          <li><a href="/sobre-mi/#adversidad">Mentalidad</a></li>
          <li><a href="/sobre-mi/#habitos">Hábitos</a></li>
          <li><a href="/retos/">Deporte</a></li>
          <li><a href="/emprendimiento/">Emprendimiento</a></li>
        </ul>
      </div>
      <div><span class="t-label acento">${redes.length ? 'Redes' : 'Newsletter'}</span>
        <ul>
          ${redes.length
            ? redes.map(([k, v]) => `<li><a href="${esc(v)}" target="_blank" rel="noopener">${k[0].toUpperCase() + k.slice(1)}</a></li>`).join('')
            : '<li><a href="/#newsletter">Suscríbete</a></li>'}
        </ul>
      </div>
    </div>
    <div class="pie__gigante" aria-hidden="true">${logo()}<span>Km Cero</span></div>
    <div class="pie__abajo">
      <span>© ${new Date().getFullYear()} ${esc(site.nombre)}. ${esc(site.tagline)}</span>
      <span><a href="/sistema-diseno/">Sistema de diseño</a></span>
    </div>
  </div>
</footer>

<div class="cookies" role="dialog" aria-live="polite" aria-label="Aviso de cookies">
  <p>Uso cookies de analítica para saber cuánta gente visita la web. Puedes aceptarlas o rechazarlas.</p>
  <div class="cookies__acciones">
    <button class="boton boton--claro boton--s" data-aceptar type="button"><span class="boton__texto" data-texto="Aceptar"><span>Aceptar</span></span>${flecha()}</button>
    <button class="boton boton--borde boton--s" data-rechazar type="button" style="color:var(--texto-claro)"><span class="boton__texto" data-texto="Rechazar"><span>Rechazar</span></span>${flecha()}</button>
  </div>
</div>
</body>
</html>`;
}
