/**
 * Páginas más pequeñas: Día a día, Emprendimiento, Contacto, Gracias, 404.
 */
import { esc, boton, lineas, cabezaPagina, newsletter, fechaLarga, etiquetas, flecha } from '../templates/componentes.mjs';

const lista = (notas) => `<div class="notas">${notas.map((n) => `
  <article class="nota revela" id="${n.fecha}">
    <div><time class="t-label" datetime="${n.fecha}">${fechaLarga(n.fecha)}</time>${n.tema ? etiquetas([n.tema]) : ''}</div>
    <div class="nota__texto">
      <h2 class="t-h3" style="margin-bottom:14px">${esc(n.titulo)}</h2>
      ${n.parrafos.map((p) => `<p>${esc(p)}</p>`).join('')}
      ${n.enlace ? boton({ href: n.enlace.url, texto: n.enlace.texto.replace(/\s*→$/, ''), s: true, externo: true }) : ''}
    </div>
  </article>`).join('')}</div>`;

export default function ({ site, notas }) {
  const ordenadas = [...notas].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const deEmprender = ordenadas.filter((n) => n.tema === 'emprendimiento');
  const ag = site.agencia || {};

  return [
    {
      ruta: '/dia-a-dia/',
      titulo: 'Día a día',
      descripcion: 'Una actualización de cómo van las semanas, los entrenos y lo que pienso ahora mismo. Notas cortas y honestas sobre el presente.',
      contenido: `
${cabezaPagina({ etiqueta: 'Notas', titulo: ['Día', 'a día'], entradilla: 'Una actualización de cómo van las semanas, los entrenos y lo que pienso ahora mismo. Notas cortas y honestas sobre el presente.' })}
<section class="seccion" data-tema="crema"><div class="contenedor">${lista(ordenadas)}</div></section>
${newsletter(site)}`,
    },
    {
      ruta: '/emprendimiento/',
      titulo: 'Emprendimiento',
      descripcion: `Construir ${ag.nombre || 'una agencia'} con la misma constancia que me llevó a la meta. Decisiones, errores y aprendizajes.`,
      contenido: `
${cabezaPagina({
  etiqueta: 'Emprendimiento',
  titulo: ['Emprender', 'es otro reto'],
  entradilla: `La misma constancia que me llevó a cruzar la meta es la que aplico construyendo ${esc(ag.nombre || 'mi agencia')}. ${esc(ag.resumen || '')}`,
  extra: ag.url ? boton({ href: ag.url, texto: `Conoce ${ag.nombre}`, externo: true }) : '',
})}
<section class="seccion" data-tema="negro">
  <div class="contenedor">
    <div class="titular-seccion"><div><span class="t-label acento">Lo que me llevo del deporte</span>
      <h2 class="t-h1">${lineas(['Mismas reglas,', 'otra carrera'])}</h2></div></div>
    <div class="habitos habitos--3">
      ${[
        ['Saber cuándo apretar', 'En el trail aprendí que no se trata de salir a tope, sino de saber cuándo apretar y cuándo reservarse, siempre siendo constante. En un negocio, igual.'],
        ['Los límites son mentales', 'En HYROX dudé si estaba preparado. Con buen trabajo y una buena estructura, se superó con creces. Cada proyecto nuevo se siente así al principio.'],
        ['Un día a la vez', 'No hace falta saber a dónde vas para dar el primer paso. Ni en una maratón ni montando una agencia.'],
      ].map(([t, p], i) => `<article class="habito revela" style="--retardo:${i * 0.08}s"><span class="habito__num">${String(i + 1).padStart(2, '0')}</span><h3 class="t-h3">${t}</h3><p>${p}</p></article>`).join('')}
    </div>
  </div>
</section>
<section class="seccion" data-tema="crema"><div class="contenedor">
  <div class="titular-seccion"><div><span class="t-label">Notas de emprendimiento</span><h2 class="t-h2">${lineas(['El proceso,', 'en directo'])}</h2></div></div>
  ${deEmprender.length ? lista(deEmprender) : '<p class="t-lead revela">Pronto, las primeras notas. Si quieres leerlas antes que nadie, suscríbete abajo.</p>'}
</div></section>
${newsletter(site)}`,
    },
    {
      ruta: '/contacto/',
      titulo: 'Contacto',
      descripcion: '¿Quieres proponerme un reto, colaborar o contarme tu kilómetro cero? Escríbeme.',
      contenido: `
${cabezaPagina({ etiqueta: 'Contacto', titulo: ['Hablemos.'], entradilla: '¿Quieres proponerme un reto, colaborar o contarme tu kilómetro cero? Escríbeme y te respondo yo, sin intermediarios.' })}
<section class="seccion" data-tema="crema" style="padding-top:0">
  <div class="contenedor" style="max-width:820px">
    <form class="formulario revela" name="contacto" method="POST" action="/gracias/" data-netlify="true" netlify-honeypot="bot-field">
      <input type="hidden" name="form-name" value="contacto">
      <p class="sr-only"><label>No rellenes esto: <input name="bot-field"></label></p>
      <div class="campo"><label class="t-label" for="c-nombre">Nombre</label><input id="c-nombre" name="nombre" autocomplete="name" required></div>
      <div class="campo"><label class="t-label" for="c-email">Email</label><input id="c-email" name="email" type="email" autocomplete="email" required></div>
      <div class="campo"><label class="t-label" for="c-msg">Mensaje</label><textarea id="c-msg" name="mensaje" required></textarea></div>
      <div><button class="boton" type="submit"><span class="boton__texto" data-texto="Enviar"><span>Enviar</span></span>${flecha()}</button></div>
    </form>
  </div>
</section>`,
    },
    {
      ruta: '/gracias/',
      titulo: 'Mensaje enviado',
      noindex: true,
      contenido: `<section class="no-encontrado" data-tema="amarillo"><div>
        <h1 class="t-display">${lineas(['Recibido.', '¡Gracias!'])}</h1>
        <p class="t-lead" style="margin:24px auto 32px;max-width:520px">Te respondo lo antes posible. Mientras, un paso cada día.</p>
        ${boton({ href: '/', texto: 'Volver al inicio' })}</div></section>`,
    },
    {
      ruta: '/404',
      archivo: '404.html',
      titulo: 'Página no encontrada',
      noindex: true,
      contenido: `<section class="no-encontrado" data-tema="amarillo"><div>
        <p class="t-mega" aria-hidden="true">404</p>
        <h1 class="t-h2" style="margin-top:12px">Te has salido del recorrido.</h1>
        <p class="t-lead" style="margin:20px auto 32px;max-width:520px">Pasa hasta en las mejores carreras. Vuelve al kilómetro cero y empieza de nuevo.</p>
        ${boton({ href: '/', texto: 'Volver al km 0' })}</div></section>`,
    },
  ];
}
