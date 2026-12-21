/**
 * PERSONAJE — Nacho en su versión avatar pixel art (el mismo de los reels).
 * ------------------------------------------------------------------
 * Los fotogramas salen de pixel-nacho/avatar.py (56x120 píxeles, mismos
 * colores y rasgos) y van incrustados abajo (SPRITES, ~3 KB). Ojos y boca
 * se pintan aquí encima para que mire al cursor, parpadee y hable.
 *
 * API pública (la que usa hero.js):
 *   const c = createCharacter(contenedor)
 *   c.lookAt(x, y)  → coordenadas de pantalla (px) a las que mirar
 *   c.wave()        → saluda con la mano y "habla"
 *   c.run(dir)      → corre mientras se le siga llamando (rueda / scroll).
 *                     dir: +1 = hacia la derecha, -1 = hacia la izquierda
 *   c.onWave = fn   → callback cuando empieza a saludar
 *   c.setPalette()  → sin efecto (compatibilidad)
 *   c.dispose()
 */

// Fotogramas en fila: quieto, saludo×2, carrera×4
const SPRITES = 'data:image/png;base64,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';
const FW = 56, FH = 120;
const F = { idle: 0, wave: [1, 2], run: [3, 4, 5, 6] };
const RUN_BOB = [0, -1, 0, -1];   // en los fotogramas de paso el cuerpo sube 1 píxel

// Colores del avatar (pixel-nacho/avatar.py)
const C = {
  skin: 'rgb(224,170,138)', skinSh: 'rgb(197,138,108)',
  eyeW: 'rgb(246,240,234)', iris: 'rgb(78,48,30)', pupil: 'rgb(24,14,10)', line: 'rgb(18,11,10)',
  mouth: 'rgb(92,34,32)', teeth: '#fff', tongue: 'rgb(176,82,78)',
  dust: 'rgba(255,241,214,', shadow: 'rgba(60,30,10,0.22)',
};
const EYES_X = [20, 31];          // columna izquierda de cada ojo (filas 25-27)
const HEAD = { x: 28, y: 26 };    // centro aproximado de la cara en el sprite

// Ajustes de tamaño y carrera
const ALTO = 0.88;        // el personaje ocupa este % del espacio que queda sobre los pies
const PIES = 0.97;        // pies (% del alto del lienzo) si no hay titular debajo
const SOLAPE = -4;        // px que los pies bajan sobre la línea "Salúdale…" (negativo = se quedan encima)
const VEL = 0.6;          // velocidad corriendo: anchos de lienzo por segundo
const FPS_CARRERA = 12;   // fotogramas por segundo de la zancada
const RUN_HOLD = 0.45;    // segundos que sigue corriendo tras el último giro de rueda

export function createCharacter(container) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.style.imageRendering = 'pixelated';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  // Lienzo pequeño a tamaño real del sprite: aquí se compone cada fotograma
  const buf = document.createElement('canvas');
  buf.width = FW; buf.height = FH;
  const b = buf.getContext('2d');
  const px = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(x, y, w, h); };

  const sheet = new Image();
  let ready = false;
  sheet.onload = () => { ready = true; };
  sheet.src = SPRITES;

  // ---------- Tamaño ----------
  let W = 1, H = 1, s = 4, dpr = 1, feetY = 1;
  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(container.clientWidth * dpr));
    H = Math.max(1, Math.round(container.clientHeight * dpr));
    canvas.width = W; canvas.height = H;
    // Pies justo encima del titular del héroe, para que se le vea correr entero
    feetY = H * PIES;
    const titulo = container.closest('section')?.querySelector('.heroe__estado, h1');
    if (titulo) {
      const t = (titulo.getBoundingClientRect().top - container.getBoundingClientRect().top + SOLAPE) * dpr;
      if (t > H * 0.5 && t < feetY) feetY = t;
    }
    // escala entera = píxeles nítidos
    s = Math.max(2, Math.floor((feetY * ALTO) / FH));
    if (FW * s > W * 0.9) s = Math.max(2, Math.floor((W * 0.9) / FW));
  }
  const ro = new ResizeObserver(layout);
  ro.observe(container);
  layout();

  // ---------- Estado ----------
  const api = { onWave: null };
  let elapsed = 0, last = performance.now();
  let look = { x: 0, y: 0 };                 // -1..1
  let blinkT = 2 + Math.random() * 2, blink = 0;
  let waveT = -1; const WAVE_DUR = 2.4;
  let runDir = 1, lastRun = -1e9;
  let x = 0;                                  // desplazamiento horizontal (px de dispositivo)
  let moving = 0, stepT = 0, frame = 0;       // moving: 0 parado, 1 corriendo, 0.6 volviendo
  let goingDir = 0;
  const dust = [];

  function headScreen() {
    const r = container.getBoundingClientRect();
    const left = (W - FW * s) / 2 + x;
    const top = feetY - FH * s;
    return { x: r.left + (left + HEAD.x * s) / dpr, y: r.top + (top + HEAD.y * s) / dpr };
  }

  api.lookAt = (sx, sy) => {
    const c = headScreen();
    look.x = Math.max(-1, Math.min(1, (sx - c.x) / (innerWidth * 0.25)));
    look.y = Math.max(-1, Math.min(1, (sy - c.y) / (innerHeight * 0.3)));
  };

  api.wave = () => {
    if (waveT >= 0 || moving) return;
    waveT = 0;
    api.onWave && api.onWave();
  };

  api.run = (dir = 1) => {
    if (reduceMotion) return;
    runDir = dir < 0 ? -1 : 1;
    lastRun = elapsed;
    waveT = -1;
  };

  api.setPalette = () => {};

  // ---------- Ojos y boca encima del sprite ----------
  function drawEyes(dx, dy, closed) {
    for (const x0 of EYES_X) {
      if (closed) { px(x0, 25, 5, 3, C.skin); continue; }
      px(x0, 25, 5, 3, C.eyeW);
      const ix = Math.max(x0, x0 + 1 + dx), ix2 = Math.min(x0 + 4, x0 + 3 + dx);
      px(ix, 25, ix2 - ix + 1, 3, C.iris);
      px(x0 + 2 + dx, 26 + dy, 1, 1, C.pupil);
      if (dy >= 0) px(x0 + 1 + dx, 25, 1, 1, C.eyeW); // brillo
    }
  }
  function drawMouth(kind) {
    if (kind === 'half') { px(25, 37, 7, 2, C.mouth); px(26, 37, 5, 1, C.teeth); }
    else if (kind === 'open') { px(24, 37, 9, 4, C.mouth); px(25, 37, 7, 1, C.teeth); px(26, 39, 5, 2, C.tongue); }
  }

  // ---------- Bucle ----------
  let running = true, raf = 0;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!running || !ready) return;
    elapsed += dt;

    // Carrera: corre mientras haya scroll; al parar vuelve trotando al centro
    const scrolling = elapsed - lastRun < RUN_HOLD;
    const speedPx = W * VEL;
    if (scrolling) { moving = 1; goingDir = runDir; }
    else if (Math.abs(x) > s) { moving = 0.6; goingDir = -Math.sign(x); }
    else { moving = 0; goingDir = 0; x = 0; }
    if (moving) {
      const nx = x + goingDir * speedPx * moving * dt;
      x = (!scrolling && Math.sign(nx) !== Math.sign(x)) ? 0 : nx;
      const wrap = W / 2 + FW * s * 0.6;   // sale por un lado y entra por el otro
      if (Math.abs(x) > wrap) x = -Math.sign(x) * wrap;
      stepT += dt * FPS_CARRERA * (0.6 + 0.4 * moving);
      const nf = Math.floor(stepT) % 4;
      if (nf !== frame && (nf === 0 || nf === 2)) spawnDust();
      frame = nf;
    } else { stepT = 0; frame = 0; }

    // Parpadeo
    blinkT -= dt;
    if (blinkT <= 0) { blink = 0.14; blinkT = 2.5 + Math.random() * 3; }
    if (blink > 0) blink -= dt;

    // ---- Componer el fotograma a tamaño real ----
    b.clearRect(0, 0, FW, FH);
    let fi = F.idle, mouth = 'closed';
    if (moving) {
      fi = F.run[frame];
      mouth = Math.floor(elapsed * 4) % 2 ? 'half' : 'closed'; // jadeo
    } else if (waveT >= 0) {
      waveT += dt;
      fi = F.wave[Math.floor(waveT / 0.2) % 2];
      mouth = ['open', 'half', 'open', 'closed'][Math.floor(waveT / 0.13) % 4]; // "¡ho-la!"
      if (waveT > WAVE_DUR) waveT = -1;
    }
    b.drawImage(sheet, fi * FW, 0, FW, FH, 0, 0, FW, FH);
    const dx = moving ? goingDir : Math.round(look.x);
    const dy = moving ? 0 : Math.round(look.y);
    drawEyes(dx, dy, blink > 0);
    drawMouth(mouth);

    // ---- Pintar escalado (píxel a píxel, sin suavizar) ----
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;
    const left = Math.round(((W - FW * s) / 2 + x) / s) * s;
    const bob = moving ? RUN_BOB[frame] * s : 0;
    const top = Math.round(feetY - FH * s);
    // sombra pixelada bajo los pies
    ctx.fillStyle = C.shadow;
    const sy = top + (FH - 1) * s;
    ctx.fillRect(left + 12 * s, sy, 32 * s, s);
    ctx.fillRect(left + 15 * s, sy + s, 26 * s, s);
    ctx.drawImage(buf, 0, 0, FW, FH, left, top + bob, FW * s, FH * s);
    // polvo
    for (let i = dust.length - 1; i >= 0; i--) {
      const d = dust[i];
      d.life -= dt / 0.5;
      if (d.life <= 0) { dust.splice(i, 1); continue; }
      d.x += d.vx * dt; d.y -= s * 6 * dt;
      const size = Math.round(s * (1 + (1 - d.life) * 2));
      ctx.fillStyle = C.dust + (0.75 * d.life).toFixed(2) + ')';
      ctx.fillRect(Math.round(d.x / s) * s, Math.round(d.y / s) * s, size, size);
    }
  }
  function spawnDust() {
    const left = (W - FW * s) / 2 + x;
    const feet = feetY - 2 * s;
    for (let i = 0; i < 2; i++) {
      dust.push({
        x: left + FW * s * (0.35 + Math.random() * 0.3) - goingDir * s * 6,
        y: feet - Math.random() * s * 2,
        vx: -goingDir * s * (8 + Math.random() * 10),
        life: 1,
      });
    }
  }
  raf = requestAnimationFrame(tick);

  // Pausa cuando el héroe no se ve (ahorra batería)
  const io = new IntersectionObserver(([en]) => { running = en.isIntersecting; last = performance.now(); });
  io.observe(container);

  api.dispose = () => {
    cancelAnimationFrame(raf);
    ro.disconnect(); io.disconnect();
    container.removeChild(canvas);
  };
  api.headScreen = headScreen;
  return api;
}
