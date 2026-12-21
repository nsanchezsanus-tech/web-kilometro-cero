/**
 * SISTEMA DE DISEÑO — muestra colores, textos y componentes en vivo.
 * Sirve de referencia para ti y para el agente (skill /sistema-diseno).
 */
import { boton, etiquetas, flecha, logo, marquesina } from '../templates/componentes.mjs';

const COLORES = [
  ['--negro', 'Negro'], ['--negro-suave', 'Negro suave'], ['--negro-linea', 'Línea'],
  ['--crema', 'Crema'], ['--crema-apagada', 'Crema apagada'], ['--amarillo', 'Amarillo'],
  ['--amarillo-profundo', 'Amarillo profundo'], ['--texto-claro', 'Texto claro'], ['--texto-oscuro', 'Texto oscuro'],
];
const TEXTOS = [
  ['t-mega', 'Km 0'], ['t-display', 'Display'], ['t-h1', 'Titular 1'], ['t-h2', 'Titular 2'], ['t-h3', 'Titular 3'],
  ['t-statement', 'Declaración grande'], ['t-lead', 'Entradilla para abrir secciones'], ['t-body', 'Texto de párrafo normal'],
  ['t-small', 'Texto pequeño y notas'], ['t-label', 'Etiqueta'], ['t-button', 'Botón'],
];

export default function () {
  const contenido = `
<section class="cabeza-pagina" data-tema="amarillo"><div class="contenedor">
  <span class="t-label">Referencia interna</span>
  <h1 class="t-display">Sistema<br>de diseño</h1>
  <p class="t-lead" style="margin-top:24px;max-width:640px">9 colores, 11 estilos de texto y los componentes de la web. Todo sale de <code>src/assets/css/tokens.css</code>: cambia un valor allí y cambia en todas partes.</p>
</div></section>

<section class="seccion" data-tema="crema"><div class="contenedor">
  <h2 class="t-label" style="margin-bottom:24px">Colores</h2>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px">
    ${COLORES.map(([v, n]) => `<div style="border-radius:var(--radio-s);overflow:hidden;box-shadow:inset 0 0 0 1px #0002">
      <div style="height:110px;background:var(${v})"></div>
      <div style="padding:12px"><strong>${n}</strong><br><code class="t-small" data-color="${v}">${v}</code></div></div>`).join('')}
  </div>

  <h2 class="t-label" style="margin:80px 0 24px">Estilos de texto</h2>
  ${TEXTOS.map(([c, t]) => `<div style="display:grid;grid-template-columns:140px 1fr;gap:20px;align-items:baseline;padding:18px 0;border-top:1px solid #0002">
    <code class="t-small">.${c}</code><span class="${c}">${t}</span></div>`).join('')}

  <h2 class="t-label" style="margin:80px 0 24px">Botones</h2>
  <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center">
    ${boton({ href: '#', texto: 'Negro' })} ${boton({ href: '#', texto: 'Amarillo', variante: 'amarillo' })}
    ${boton({ href: '#', texto: 'Borde', variante: 'borde' })} ${boton({ href: '#', texto: 'Pequeño', s: true })}
    <span class="rueda" style="display:inline-flex">${flecha()}</span>
  </div>

  <h2 class="t-label" style="margin:80px 0 24px">Etiquetas y logo</h2>
  <div style="display:flex;gap:24px;align-items:center;flex-wrap:wrap">${etiquetas(['Trail', 'Maratón', 'HYROX'])} ${logo()} ${logo('logo--negro')}</div>

  <h2 class="t-label" style="margin:80px 0 24px">Cursor (7 estados): pasa el ratón</h2>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px">
    <div style="padding:40px;border-radius:var(--radio-s);background:var(--crema-apagada)">Normal (parpadea)</div>
    <a href="#" style="padding:40px;border-radius:var(--radio-s);background:var(--crema-apagada);text-decoration:underline">Enlace (salta)</a>
    <button style="padding:40px;border-radius:var(--radio-s);background:var(--crema-apagada);text-align:left">Botón (sonríe)</button>
    <div data-cursor="ver" style="padding:40px;border-radius:var(--radio-s);background:var(--negro);color:var(--texto-claro)">Proyecto (VER)</div>
    <input placeholder="Texto (caret)" style="padding:40px 20px;border-radius:var(--radio-s);border:0;background:var(--crema-apagada)">
    <div style="padding:40px;border-radius:var(--radio-s);background:var(--crema-apagada)">Pulsado: haz clic</div>
    <div data-tema="negro" style="padding:40px;border-radius:var(--radio-s)">Sobre fondo negro</div>
  </div>
</div></section>
${marquesina(['Marquesina', 'Componente', 'Infinito'])}
<section class="seccion" data-tema="negro"><div class="contenedor">
  <p class="t-lead">Sección negra · <span class="acento">acento amarillo</span></p>
</div></section>`;
  return [{ ruta: '/sistema-diseno/', titulo: 'Sistema de diseño', noindex: true, contenido }];
}
