/**
 * COMPONENTES reutilizables (devuelven HTML como texto).
 * Si cambias uno aquí, cambia en todas las páginas.
 */

/** Escapa texto que viene de los JSON para que no rompa el HTML */
export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const svgFlecha = '<svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 12 12 2M4.5 2H12v7.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** Círculo con flecha que "rueda" al pasar el ratón (dos flechas apiladas) */
export const flecha = () => `<span class="flecha" aria-hidden="true">${svgFlecha}${svgFlecha}</span>`;

/** Logo de Kilómetro Cero (el mismo símbolo de la web actual) */
export const logo = (clase = '') =>
  `<svg class="logo ${clase}" viewBox="0 0 124 124" aria-hidden="true"><ellipse cx="50" cy="64" rx="32" ry="38" fill="none" stroke="currentColor" stroke-width="9"/><circle cx="50" cy="103" r="6.5" fill="currentColor"/><path d="M76,38 Q94,24 108,12" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>`;

/** Botón pill con texto rodante */
export function boton({ href, texto, variante = '', s = false, externo = false, atributos = '' }) {
  const clases = ['boton', variante && `boton--${variante}`, s && 'boton--s'].filter(Boolean).join(' ');
  const ext = externo ? ' target="_blank" rel="noopener"' : '';
  return `<a class="${clases}" href="${href}"${ext} ${atributos}><span class="boton__texto" data-texto="${esc(texto)}"><span>${esc(texto)}</span></span>${flecha()}</a>`;
}

/** Titular partido en líneas que suben al aparecer */
export const lineas = (arr, retardo = 0.08) =>
  arr.map((l, i) => `<span class="revela-linea" style="--retardo:${i * retardo}s"><span>${l}</span></span>`).join('');

export const etiquetas = (arr = []) =>
  `<div class="etiquetas">${arr.map((e) => `<span class="etiqueta">${esc(e)}</span>`).join('')}</div>`;

/** Tarjeta de reto (proyecto). El cursor se convierte en "VER" encima. */
export function tarjetaReto(r, i = 0) {
  const n = String(r.numero).padStart(2, '0');
  return `<a class="tarjeta-reto revela" style="--retardo:${(i % 3) * 0.08}s" href="/retos/${r.slug}/" data-cursor="ver" data-cursor-texto="VER">
    <div class="tarjeta-reto__media">
      <img src="${r.imagen}" alt="${esc(r.alt)}"${r.encuadre ? ` style="object-position:${esc(r.encuadre)}"` : ''} loading="lazy" decoding="async" width="900" height="1125">
      <span class="tarjeta-reto__num t-label">Reto ${n}</span>
    </div>
    <div class="tarjeta-reto__info">
      <div><h3 class="t-h3">${esc(r.titulo)}</h3>${etiquetas(r.etiquetas)}</div>
    </div>
  </a>`;
}

/** Cabecera de página interior */
export function cabezaPagina({ etiqueta, titulo, entradilla, tema = 'amarillo', extra = '' }) {
  return `<section class="cabeza-pagina" data-tema="${tema}">
    <div class="contenedor">
      <span class="t-label">${etiqueta}</span>
      <h1 class="t-display">${lineas(titulo)}</h1>
      <div class="cabeza-pagina__fila">
        <p class="t-lead revela">${entradilla}</p>
        <div class="revela" style="--retardo:.15s">${extra}</div>
      </div>
    </div>
  </section>`;
}

/** Marquesina infinita (se duplica el contenido para el bucle) */
export function marquesina(frases, { tema = 'amarillo', girada = false } = {}) {
  const item = `<div class="marquesina__item">${frases.map((f) => `<span>${esc(f)}</span>${logo('logo--negro')}`).join('')}</div>`;
  return `<div class="marquesina${girada ? ' marquesina--girada' : ''}" data-tema="${tema}" aria-label="${esc(frases.join(' · '))}">
    <div class="marquesina__pista" aria-hidden="true">${item}${item}</div>
  </div>`;
}

/** Bloque de suscripción (Buttondown, el mismo formulario que ya usas) */
export function newsletter(site) {
  const u = esc(site.buttondownUsuario);
  return `<section class="seccion" id="newsletter" data-tema="amarillo">
    <div class="contenedor newsletter">
      ${logo('logo--negro')}
      <h2 class="t-display">${lineas(['Empieza tu', 'kilómetro cero'])}</h2>
      <p class="t-lead revela">Suscríbete y recibe correos varias veces por semana con reflexiones, hábitos y retos que me han cambiado la vida. Directo a tu bandeja de entrada, sin ruido.</p>
      <form class="formulario-pill revela" action="https://buttondown.com/api/emails/embed-subscribe/${u}" method="post" target="popupwindow" onsubmit="window.open('https://buttondown.com/${u}','popupwindow')">
        <label for="email-news" class="sr-only">Correo electrónico</label>
        <input id="email-news" type="email" name="email" placeholder="tu@email.com" autocomplete="email" required>
        <input type="hidden" name="embed" value="1">
        <button class="boton" type="submit"><span class="boton__texto" data-texto="Suscribirme"><span>Suscribirme</span></span>${flecha()}</button>
      </form>
      <p class="t-small atenuado">Sin spam. Cancela tu suscripción cuando quieras.</p>
    </div>
  </section>`;
}

/** Fechas ISO → "8 de septiembre de 2026" */
export const fechaLarga = (iso) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
