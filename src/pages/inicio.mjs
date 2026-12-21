/**
 * INICIO — héroe con personaje, declaración, retos, marquesina,
 * pilares, cifras, cita, preguntas frecuentes y newsletter.
 */
import { esc, boton, lineas, tarjetaReto, marquesina, newsletter, flecha, etiquetas, logo } from '../templates/componentes.mjs';

export default function ({ site, retos, pilares, faq }) {
  const destacados = retos.filter((r) => r.destacado).slice(0, 4);
  const cfgPersonaje = esc(JSON.stringify(site.personaje));

  const contenido = `
<section class="heroe" data-tema="amarillo">
  <div class="heroe__brillo" aria-hidden="true"></div>
  <div class="heroe__lienzo" data-heroe-lienzo data-config="${cfgPersonaje}" role="img" aria-label="Nacho en versión dibujo animado, siguiéndote con la mirada"></div>
  <div class="bocadillo" data-bocadillo aria-hidden="true">¡Hola!</div>
  <div class="heroe__contenido">
    <div class="contenedor heroe__rejilla">
      <div>
        <div class="heroe__estado t-label funde">
          <span class="punto-vivo">Salúdale. Te está mirando.</span>
          <button class="sonido t-label" type="button" data-sonido aria-pressed="false">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 6h3l4-3v10L5 10H2z" fill="currentColor"/><path class="onda" d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.6a6 6 0 0 1 0 8.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            <span data-sonido-texto>Sonido off</span>
          </button>
        </div>
        <h1 class="t-h1 heroe__titulo funde">${lineas(['El punto de partida', 'que lo cambió todo.'], 0.1)}</h1>
      </div>
      <div class="heroe__lado revela" style="--retardo:.3s">
        <p class="funde">Retos de trail, bici y maratón, hábitos, mentalidad y emprendimiento. El proceso real, contado sin filtros.</p>
        ${boton({ href: '#newsletter', texto: 'Empieza tu km 0' })}
      </div>
    </div>
  </div>
</section>

<section class="seccion" data-tema="crema">
  <div class="contenedor">
    <span class="t-label revela" style="display:block;margin-bottom:32px">Quién soy</span>
    <p class="t-statement declaracion__texto" data-declaracion>
      A los 12 años perdí a mi madre y pasé siete años huyendo de lo que sentía. Hasta que me cansé.
      Empecé a hacer cosas incómodas hasta que dejaron de serlo. <span class="acento-oscuro">Correr fue una de ellas.</span>
    </p>
    <div class="declaracion__pie">
      <p class="t-lead revela" style="max-width:560px">Al año y medio corrí mi primera maratón. No lo cuento como una hazaña, sino como la prueba de que sí se puede cambiar.</p>
      <div class="revela">${boton({ href: '/sobre-mi/', texto: 'Mi historia' })}</div>
    </div>
  </div>
</section>

<section class="seccion" data-tema="negro">
  <div class="contenedor">
    <div class="titular-seccion">
      <div><span class="t-label acento">Retos destacados</span>
        <h2 class="t-h1">${lineas(['Retos que', 'me cambiaron'])}</h2></div>
      <div class="revela">${boton({ href: '/retos/', texto: `Ver los ${retos.length} retos`, variante: 'amarillo' })}</div>
    </div>
    <div class="retos-rejilla">${destacados.map(tarjetaReto).join('')}</div>
  </div>
</section>

${marquesina(['Hacer lo incómodo', 'Un día a la vez', 'Los límites son mentales', 'Dar el paso'], { girada: true })}

<section class="seccion" data-tema="crema">
  <div class="contenedor">
    <div class="titular-seccion">
      <div><span class="t-label">Qué encontrarás</span>
        <h2 class="t-h1">${lineas(['Cinco kilómetros,', 'un mismo camino'])}</h2></div>
    </div>
    <div class="pilares">
      ${pilares.map((p, i) => `
      <a class="pilar rueda" href="${p.enlace}">
        <span class="t-label">${String(i + 1).padStart(2, '0')}</span>
        <span class="pilar__titulo">${esc(p.titulo)}</span>
        <span class="pilar__resumen">${esc(p.resumen)}${etiquetas(p.etiquetas)}</span>
        ${flecha()}
      </a>`).join('')}
    </div>
  </div>
</section>

<section class="seccion" data-tema="negro">
  <div class="contenedor">
    <div class="titular-seccion">
      <div><span class="t-label acento">En números</span>
        <h2 class="t-h1">${lineas(['Kilómetro a', 'kilómetro'])}</h2></div>
      <p class="t-lead revela atenuado" style="max-width:420px">De tres años de gimnasio sin resultados a cruzar la meta de una maratón. Esto es lo que ha pasado desde el kilómetro cero.</p>
    </div>
    <div class="cifras revela">
      <div class="cifra"><span class="cifra__num"><span data-contar="${retos.length}">0</span></span><span>retos que me han marcado, contados uno a uno</span></div>
      <div class="cifra"><span class="cifra__num"><span data-contar="42.195" data-decimales="3">0</span><small>km</small></span><span>mi primera maratón, al año y medio de empezar a correr</span></div>
      <div class="cifra"><span class="cifra__num"><span data-contar="2200">0</span><small>m+</small></span><span>de desnivel en la HOKA Val d'Aran, mi carrera más dura</span></div>
      <div class="cifra"><span class="cifra__num"><span data-contar="30">0</span><small>días</small></span><span>de reto de hábitos: un día a la vez</span></div>
    </div>
  </div>
</section>

<section class="seccion" data-tema="crema-apagada">
  <div class="contenedor">
    <figure class="cita revela">
      <span class="cita__comillas" aria-hidden="true">“</span>
      <blockquote>No hace falta saber a dónde vas para dar el primer paso. Solo hace falta dar el paso.</blockquote>
      <figcaption><span class="avatar">${logo()}</span>
        <span><strong>${esc(site.autor)}</strong><br><span class="t-small atenuado">Kilómetro Cero</span></span></figcaption>
    </figure>
  </div>
</section>

<section class="seccion" data-tema="crema">
  <div class="contenedor faq">
    <div>
      <span class="t-label">Preguntas frecuentes</span>
      <h2 class="t-h2" style="margin:16px 0 28px">${lineas(['Lo que', 'me suelen', 'preguntar'])}</h2>
      ${boton({ href: '/contacto/', texto: 'Otra pregunta' })}
    </div>
    <div class="faq__lista">
      ${faq.map((f, i) => `
      <div class="faq__item">
        <button class="faq__pregunta" type="button" aria-expanded="false" aria-controls="faq-${i}" data-cursor="boton">${esc(f.pregunta)}<span class="mas" aria-hidden="true"></span></button>
        <div class="faq__respuesta" id="faq-${i}" role="region"><div><p>${esc(f.respuesta)}</p></div></div>
      </div>`).join('')}
    </div>
  </div>
</section>

${newsletter(site)}`;

  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', name: site.nombre, url: site.url, inLanguage: 'es' },
      { '@type': 'Person', name: site.autor, url: site.url, description: site.descripcion },
      { '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.pregunta, acceptedAnswer: { '@type': 'Answer', text: f.respuesta } })) },
    ],
  };

  return [{ ruta: '/', titulo: site.nombre, descripcion: site.descripcion, contenido, jsonld }];
}
