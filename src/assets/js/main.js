/**
 * Punto de entrada: arranca cada pieza de la web.
 * Cada módulo hace una sola cosa y vive en su archivo.
 */
import { initCursor } from './cursor.js';
import { initCabecera, initRevela, initDeclaracion, initContadores, initFaq, initCookies } from './interactions.js';

const config = JSON.parse(document.getElementById('config-sitio')?.textContent || '{}');

initCabecera();
initRevela();
initDeclaracion();
initContadores();
initFaq();
initCursor();
initCookies(config.googleAnalyticsId);

// El personaje solo se descarga en la home
if (document.querySelector('[data-heroe-lienzo]')) {
  import('./hero.js').then((m) => m.initHero());
}
