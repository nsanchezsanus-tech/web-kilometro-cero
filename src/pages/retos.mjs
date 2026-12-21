/**
 * RETOS — listado (/retos/) y una página por reto (/retos/<slug>/).
 * Es el "CMS": añade un objeto a src/data/retos.json y se genera solo.
 */
import { esc, boton, lineas, tarjetaReto, cabezaPagina, newsletter, etiquetas } from '../templates/componentes.mjs';

export default function ({ site, retos }) {
  const ordenados = [...retos].sort((a, b) => a.numero - b.numero);

  const listado = {
    ruta: '/retos/',
    titulo: 'Retos deportivos',
    descripcion: 'Los retos de trail, bici, maratón y HYROX que más han significado para mí: cómo los preparé, cómo me sentí y lo que aprendí.',
    contenido: `
${cabezaPagina({
  etiqueta: 'Deporte',
  titulo: ['Retos', 'deportivos'],
  entradilla: `Los ${ordenados.length} retos que más han significado para mí: cómo los preparé, cómo me sentí y lo que aprendí entrenando y compitiendo.`,
  extra: etiquetas(['Trail', 'Maratón', 'Bici', 'HYROX']),
})}
<section class="seccion" data-tema="crema" style="padding-top:0">
  <div class="contenedor">
    <div class="retos-rejilla retos-rejilla--3">${ordenados.map(tarjetaReto).join('')}</div>
  </div>
</section>
${newsletter(site)}`,
  };

  const detalles = ordenados.map((r, i) => {
    const sig = ordenados[(i + 1) % ordenados.length];
    const n = String(r.numero).padStart(2, '0');
    return {
      ruta: `/retos/${r.slug}/`,
      titulo: r.titulo,
      descripcion: r.parrafos[0].slice(0, 155),
      imagen: r.imagen,
      tipo: 'article',
      jsonld: { '@context': 'https://schema.org', '@type': 'Article', headline: r.titulo, image: site.url + r.imagen, author: { '@type': 'Person', name: site.autor }, inLanguage: 'es' },
      contenido: `
<section class="cabeza-pagina" data-tema="amarillo">
  <div class="contenedor">
    <a class="volver" href="/retos/">← Todos los retos</a>
    <span class="t-label" style="margin-top:32px">Reto ${n}</span>
    <h1 class="t-display">${lineas(partir(r.titulo))}</h1>
    <div class="cabeza-pagina__fila"><div class="revela">${etiquetas(r.etiquetas)}</div></div>
  </div>
</section>
<section class="seccion" data-tema="crema">
  <div class="contenedor caso">
    <figure class="caso__media revela"><img src="${r.imagen}" alt="${esc(r.alt)}"${r.encuadre ? ` style="object-position:${esc(r.encuadre)}"` : ''} width="900" height="1200"></figure>
    <div>
      <dl class="caso__meta revela">
        <div><dt class="t-label">Reto</dt><dd>${n} / ${String(ordenados.length).padStart(2, '0')}</dd></div>
        <div><dt class="t-label">Disciplina</dt><dd>${esc(r.etiquetas[0])}</dd></div>
        <div><dt class="t-label">Datos</dt><dd>${esc(r.etiquetas.slice(1).join(' · ') || '—')}</dd></div>
      </dl>
      <div class="caso__texto revela">${r.parrafos.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    </div>
  </div>
</section>
<section data-tema="negro">
  <a class="contenedor siguiente rueda" href="/retos/${sig.slug}/" data-cursor="ver" data-cursor-texto="SIGUE">
    <div><span class="t-label acento">Siguiente reto</span><h2 class="t-h1" style="margin-top:14px">${esc(sig.titulo)}</h2></div>
    ${boton({ href: `/retos/${sig.slug}/`, texto: 'Leer', variante: 'amarillo' }).replace(/^<a /, '<span ').replace(/<\/a>$/, '</span>').replace(/ href="[^"]*"/, '')}
  </a>
</section>
${newsletter(site)}`,
    };
  });

  return [listado, ...detalles];
}

/** Parte un título en 2 líneas equilibradas para el titular grande */
function partir(t) {
  const p = t.split(' ');
  if (p.length < 3) return [esc(t)];
  const mitad = Math.ceil(p.length / 2);
  return [esc(p.slice(0, mitad).join(' ')), esc(p.slice(mitad).join(' '))];
}
