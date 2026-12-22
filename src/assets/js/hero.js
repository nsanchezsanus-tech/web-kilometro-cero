/**
 * HÉROE: conecta el personaje con el cursor, el saludo y el sonido.
 * Dos modos (se elige en src/data/site.json → personaje.modo):
 *   "animado" → personaje estilo Pixar en vídeo con transparencia (character.js). Por defecto.
 *   "video"   → vídeo de un giro de cabeza que se "rebobina" según el cursor
 *             (como la plantilla original). Útil si un día generas tu
 *             personaje con IA o en Blender: ver skill /cambiar-personaje.
 */
export async function initHero() {
  const lienzo = document.querySelector('[data-heroe-lienzo]');
  if (!lienzo) return;
  const cfg = JSON.parse(lienzo.dataset.config || '{}');
  const bocadillo = document.querySelector('[data-bocadillo]');
  const botonSonido = document.querySelector('[data-sonido]');
  const IDLE_MS = (cfg.segundosParaSaludar || 4) * 1000;

  // ---------- Personaje ----------
  let personaje;
  if (cfg.modo === 'video') {
    personaje = createVideoCharacter(lienzo, cfg.video || {});
  } else {
    try {
      const { createCharacter } = await import('./character.js');
      personaje = createCharacter(lienzo, { palette: { rim: '#fff1d6' } });
    } catch (err) {
      console.warn('No se pudo cargar el personaje, se oculta', err);
      lienzo.remove();
      return;
    }
  }

  // ---------- Sonido (apagado por defecto: los navegadores lo exigen) ----------
  let sonidoOn = localStorage.getItem('km0_sonido') === 'on';
  let audioCtx;
  const pintaSonido = () => {
    if (!botonSonido) return;
    botonSonido.setAttribute('aria-pressed', String(sonidoOn));
    botonSonido.querySelector('[data-sonido-texto]').textContent = sonidoOn ? 'Sonido on' : 'Sonido off';
  };
  pintaSonido();
  botonSonido?.addEventListener('click', () => {
    sonidoOn = !sonidoOn;
    localStorage.setItem('km0_sonido', sonidoOn ? 'on' : 'off');
    pintaSonido();
    if (sonidoOn) suenaHola();
  });

  const audioHola = cfg.audioSaludo ? new Audio(cfg.audioSaludo) : null;
  function suenaHola() {
    if (!sonidoOn) return;
    if (audioHola) { audioHola.currentTime = 0; audioHola.play().catch(() => {}); return; }
    // Sin audio grabado: "¡ho-la!" sintetizado (dos notas alegres)
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audioCtx.currentTime;
    [[392, 0, 0.13], [587, 0.15, 0.22]].forEach(([f, d, dur]) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f * 0.9, t0 + d);
      o.frequency.exponentialRampToValueAtTime(f, t0 + d + 0.05);
      g.gain.setValueAtTime(0.0001, t0 + d);
      g.gain.exponentialRampToValueAtTime(0.22, t0 + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + dur);
      o.connect(g).connect(audioCtx.destination);
      o.start(t0 + d); o.stop(t0 + d + dur + 0.05);
    });
  }

  // ---------- Saludo tras X segundos quieto ----------
  let idle;
  let haSaludado = false;
  const programaSaludo = () => {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (haSaludado || document.hidden) return;
      haSaludado = true;
      personaje.wave();
    }, IDLE_MS);
  };
  personaje.onWave = () => {
    suenaHola();
    bocadillo?.classList.add('visible');
    setTimeout(() => bocadillo?.classList.remove('visible'), 2400);
  };

  const mueve = (x, y) => {
    personaje.lookAt(x, y);
    haSaludado = false; // al volver a moverse puede saludar otra vez
    programaSaludo();
  };
  addEventListener('pointermove', (e) => mueve(e.clientX, e.clientY), { passive: true });
  addEventListener('touchmove', (e) => { const t = e.touches[0]; t && mueve(t.clientX, t.clientY); }, { passive: true });
  lienzo.addEventListener('click', () => personaje.wave());

  // ---------- Rueda del ratón / scroll: sale corriendo ----------
  // Hacia abajo corre a la derecha, hacia arriba a la izquierda.
  // Al parar vuelve trotando al centro.
  const corre = (dir) => { personaje.run?.(dir); haSaludado = false; programaSaludo(); };
  addEventListener('wheel', (e) => { if (e.deltaY) corre(Math.sign(e.deltaY)); }, { passive: true });
  let ultimoY = scrollY;
  addEventListener('scroll', () => {
    const d = scrollY - ultimoY;
    ultimoY = scrollY;
    if (d) corre(Math.sign(d));
  }, { passive: true });

  programaSaludo();
}

/** Modo vídeo: el cursor (eje X) decide el fotograma. El vídeo debe ser
 *  un giro de cabeza de izquierda a derecha, codificado con keyframes
 *  frecuentes (ffmpeg -g 1) para que el "scrub" sea fluido. */
function createVideoCharacter(contenedor, video) {
  const movil = window.matchMedia('(max-width: 760px)').matches;
  const v = document.createElement('video');
  v.src = movil && video.movil ? video.movil : video.escritorio;
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  contenedor.appendChild(v);
  let objetivo = 0.5, actual = 0.5;
  const api = { onWave: null };
  api.lookAt = (x) => { objetivo = Math.min(1, Math.max(0, x / innerWidth)); };
  api.wave = () => { api.onWave && api.onWave(); };
  api.run = () => {}; // en modo vídeo no corre
  (function bucle() {
    actual += (objetivo - actual) * 0.12;
    if (v.duration && Math.abs(v.currentTime - actual * v.duration) > 0.02) v.currentTime = actual * v.duration;
    requestAnimationFrame(bucle);
  })();
  return api;
}
