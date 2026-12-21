/**
 * SOBRE MÍ — historia, mentalidad (adversidad) y hábitos.
 * Sustituye a las antiguas /habitos y /adversidad (redirigidas en netlify.toml).
 */
import { esc, boton, lineas, cabezaPagina, newsletter, marquesina } from '../templates/componentes.mjs';

const HISTORIA = [
  'A los 12 años perdí a mi madre, el pilar de mi vida. Los siete años siguientes los pasé evitando lo que sentía, porque nadie me había enseñado a sentirlo ni a afrontarlo. Primero fue con la comida, luego pasando el mayor tiempo posible fuera de casa, después el tabaco. Me apunté al gimnasio y me pasé tres años sin resultados: sin constancia, comiendo mal, fumando. Perseguía algo por fuera que no tenía resuelto por dentro.',
  'Hasta que me cansé. Empecé a mirar hacia adentro: madrugar, leer, formarme, conocerme un poco más cada día. Corté los malos hábitos de raíz. No fue fácil, al final somos personas y las cosas cuestan. Ahí entendí lo evadido y anestesiado que había vivido durante tantos años sin darme cuenta.',
  'Empecé a hacer cosas incómodas hasta que dejaron de serlo. Correr fue una de ellas. Al año y medio, corrí mi primera maratón. No lo cuento como una hazaña, sino porque fue la prueba de que sí se puede cambiar. Hoy me preparo para nuevos retos de trail, bici y maratón, documento el proceso y lo comparto en redes, compaginándolo con mi trabajo del día a día.',
];

export default function ({ site, habitos, adversidad: bloques }) {
  // La sección de adversidad repetía párrafos de la historia: los quitamos
  const yaContado = (p) => HISTORIA.some((h) => h.slice(0, 60) === p.slice(0, 60));
  const adversidad = bloques.map((b) => ({ ...b, parrafos: b.parrafos.filter((p) => !yaContado(p)) })).filter((b) => b.parrafos.length);
  const cita = 'No hace falta saber a dónde vas para dar el primer paso. Solo hace falta dar el paso.';
  const contenido = `
${cabezaPagina({
  etiqueta: 'Sobre mí',
  titulo: ['Todo camino', 'tiene un', 'kilómetro cero.'],
  entradilla: `Soy ${esc(site.autor)}. Entreno para retos de trail, bici y maratón mientras reconstruyo mi forma de pensar, y lo compagino con mi trabajo del día a día y con construir mi agencia.`,
  extra: boton({ href: '#habitos', texto: 'Mis hábitos' }),
})}

<section class="seccion" id="historia" data-tema="crema">
  <div class="contenedor historia">
    <div><span class="t-label">Mi historia</span><h2 class="t-h2" style="margin-top:16px">${lineas(['El punto', 'de partida'])}</h2></div>
    <div class="historia__texto revela">${HISTORIA.map((p) => `<p>${p}</p>`).join('')}</div>
  </div>
</section>

${marquesina(['Mentalidad', 'Hábitos', 'Deporte', 'Emprendimiento'])}

<section class="seccion" id="adversidad" data-tema="crema-apagada">
  <div class="contenedor">
    <div class="titular-seccion">
      <div><span class="t-label">Mentalidad</span>
        <h2 class="t-h1">${lineas(['Cómo afronto', 'la adversidad'])}</h2></div>
      <p class="t-lead revela" style="max-width:440px">Las adversidades que he pasado, cómo me han hecho más fuerte y cómo las afronto hoy, siendo un humano, no una versión perfecta de mí mismo.</p>
    </div>
    ${adversidad.map((b) => `
    <div class="historia">
      <h3 class="t-h3 revela">${esc(b.titulo)}</h3>
      <div class="historia__texto revela">${b.parrafos.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    </div>`).join('')}
    <figure class="cita revela" style="margin-top:clamp(64px,8vw,120px)">
      <span class="cita__comillas" aria-hidden="true">“</span>
      <blockquote>${cita}</blockquote>
    </figure>
  </div>
</section>

<section class="seccion" id="habitos" data-tema="negro">
  <div class="contenedor">
    <div class="titular-seccion">
      <div><span class="t-label acento">Hábitos y disciplina</span>
        <h2 class="t-h1">${lineas(['Lo que', 'lo sostiene todo'])}</h2></div>
      <p class="t-lead revela atenuado" style="max-width:440px">Las rutinas que sostienen todo lo demás. Qué hábitos hago y cómo los implementé en mi vida, sin postureo.</p>
    </div>
    <div class="habitos">
      ${habitos.map((h, i) => `
      <article class="habito revela" style="--retardo:${(i % 4) * 0.06}s">
        <span class="habito__num">${String(i + 1).padStart(2, '0')}</span>
        <h3 class="t-h3">${esc(h.titulo)}</h3>
        <p>${esc(h.texto)}</p>
      </article>`).join('')}
    </div>
  </div>
</section>

${newsletter(site)}`;

  return [{ ruta: '/sobre-mi/', titulo: 'Sobre mí', descripcion: 'Mi historia, cómo afronto la adversidad y los hábitos que lo sostienen todo. El proceso real, sin filtros.', contenido }];
}
