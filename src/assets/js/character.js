/**
 * PERSONAJE (vídeo estilo Pixar con fondo transparente)
 * ------------------------------------------------------
 * Tres vídeos generados con IA a partir de la imagen de Nacho:
 *   nacho-mira.mp4   → gira la cabeza de la izquierda al frente (el ratón elige el fotograma;
 *                      para la derecha se refleja la misma toma)
 *   nacho-quieto.mp4 → saluda con la mano y vuelve a la pose
 *   nacho-corre.mp4  → se gira de perfil y corre en el sitio
 *
 * Cada mp4 lleva la transparencia "apilada": mitad de arriba = color,
 * mitad de abajo = máscara (blanco = personaje). Así funciona con H.264
 * en todos los navegadores (Safari/iPhone incluidos). Un shader WebGL
 * junta las dos mitades y pinta al personaje sobre el amarillo del héroe.
 *
 * Mirar al cursor: cuando está quieto se ve "mira", un giro de cabeza real
 * (cara, pelo y ojos a la vez) que se rebobina según la X del ratón, como
 * en la plantilla original. Solo hay una toma (izquierda → frente): para
 * mirar a la derecha se pinta en espejo, así el centro no salta. Va con un
 * keyframe por fotograma (-g 1) para saltar a cualquiera al instante; se
 * prepara con scripts/personaje/preparar-mira.py. Si nadie mueve el ratón
 * (o en el móvil), mira a un lado y a otro de vez en cuando. Para saludar
 * vuelve primero la cara al frente y funde con "quieto".
 *
 * Misma API que antes: lookAt(x,y) · wave() · run(dir) · onWave · dispose()
 */

const FPS = 24;

// ---- Ajustes fáciles ----
const VIDEOS = {
  mira: '/assets/video/nacho-mira.mp4',
  quieto: '/assets/video/nacho-quieto.mp4',
  corre: '/assets/video/nacho-corre.mp4',
};
// Fotogramas clave (a 24 fps) de cada vídeo
const QUIETO = { bucleIni: 186, bucleFin: 54, saludoFin: 180 }; // 186→191→0→54 se repite; 54→186 es el saludo
const CORRE = { arranque: 10, bucleIni: 53, bucleFin: 87, perfil: 24 }; // empieza en el 10 (ya medio girado); 53→87 zancada en bucle
// "mira": 0 = mira del todo a la izquierda, CENTRO = de frente (la derecha es el espejo)
const MIRA = { centro: 23 };
const ALCANCE = 0.4;     // fracción del ancho de pantalla (desde la cara) en la que gira del todo
const SUAVE = 7;         // rapidez con la que la cabeza alcanza al ratón (más = más rápido)
const CURIOSO = 3;       // s sin mover el ratón (o en el móvil) hasta que mira solo a los lados
// Dónde está el personaje dentro del fotograma (proporción 0–1), medido en cada vídeo
const CAJA = { arriba: 0.055, pies: 0.95 };
const CAJA_MIRA = { arriba: 0.062, pies: 0.934 };
const TAMANO = 1.3;      // 1 = cabe justo encima de "Salúdale…"; más = más grande y los pies pasan por detrás del titular
const SOLAPE = -4;       // px que los pies bajan sobre la línea "Salúdale…" (negativo = se quedan encima)
const VEL = 0.55;        // velocidad al correr, en "alturas del personaje" por segundo (en móvil, anchos de pantalla)
const RUN_HOLD = 0.45;   // s que sigue corriendo tras el último giro de rueda
const MIN_CARRERA = 2;   // s mínimos corriendo de perfil cada vez que arranca
const FUNDIDO = 0.22;    // s del fundido entre "corre" y "quieto"

export function createCharacter(container) {
  const canvas = document.createElement('canvas');
  container.appendChild(canvas);
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) { canvas.remove(); throw new Error('WebGL no disponible'); }

  // ---------- Vídeos (en el DOM pero invisibles: iOS los necesita ahí) ----------
  const caja = document.createElement('div');
  caja.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
  container.appendChild(caja);
  const nuevoVideo = (src) => {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.loop = true;
    v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.src = src;
    caja.appendChild(v);
    return v;
  };
  const vQ = nuevoVideo(VIDEOS.quieto);
  const vM = nuevoVideo(VIDEOS.mira);
  vM.loop = false;
  const vC = nuevoVideo(VIDEOS.corre);
  // "corre" nunca vuelve al fotograma 0 (sería repetir el giro): si se acaba, sigue la zancada
  vC.loop = false;
  vC.addEventListener('ended', () => { vC.currentTime = f(CORRE.bucleIni); play(vC); });
  const f = (n) => n / FPS;
  const fotograma = (v) => Math.round(v.currentTime * FPS);
  const play = (v) => v.play().catch(() => {});

  // ---------- WebGL ----------
  const vs = `attribute vec2 p; uniform vec4 r; varying vec2 uv;
    void main(){ uv = p; vec2 q = r.xy + p * r.zw; gl_Position = vec4(q.x*2.0-1.0, 1.0-q.y*2.0, 0.0, 1.0); }`;
  const fs = `precision mediump float; uniform sampler2D t; uniform float a; uniform float flip; varying vec2 uv;
    void main(){ float u = flip > 0.5 ? 1.0 - uv.x : uv.x;
      vec3 c = texture2D(t, vec2(u, uv.y * 0.5)).rgb;
      float m = texture2D(t, vec2(u, 0.5 + uv.y * 0.5)).g;
      m = smoothstep(0.06, 0.94, m) * a;
      gl_FragColor = vec4(c * m, m); }`;
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); throw new Error('Shader del personaje'); }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const locP = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(locP);
  gl.vertexAttribPointer(locP, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(prog, 'r');
  const uA = gl.getUniformLocation(prog, 'a');
  const uFlip = gl.getUniformLocation(prog, 'flip');
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const textura = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const tQ = textura(), tC = textura(), tM = textura();
  const listo = { q: false, c: false, m: false };
  const sube = (t, v) => {
    if (v.readyState < 2) return false;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
    return true;
  };

  // ---------- Medidas ----------
  let W = 1, H = 1, altoPj = 1, pies = 1;
  const titulo = document.querySelector('.heroe__estado, .heroe__titulo');
  const ARRIBA = 0.015;  // margen sobre la coronilla (proporción del alto del lienzo)
  function mide() {
    const r = container.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    // Tamaño base: de arriba hasta la línea "Salúdale…"; TAMANO lo agranda
    // hacia abajo (la cabeza se queda donde está y los pies pasan detrás del texto)
    let base = H;
    if (titulo) {
      const t = titulo.getBoundingClientRect().top - r.top + SOLAPE;
      if (t > H * 0.45 && t < H) base = t;
    }
    altoPj = (base - H * ARRIBA) * TAMANO;     // de la coronilla a los pies
    pies = H * ARRIBA + altoPj;
  }
  mide();
  const ro = new ResizeObserver(mide);
  ro.observe(container);

  function pinta(t, v, x, alpha, flip, caja = CAJA) {
    if (!v.videoWidth) return;
    const altoFot = v.videoHeight / 2;
    const escala = altoPj / ((caja.pies - caja.arriba) * altoFot);
    const w = v.videoWidth * escala, h = altoFot * escala;
    const top = pies - caja.pies * h;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform4f(uR, (x - w / 2) / W, top / H, w / W, h / H);
    gl.uniform1f(uA, alpha);
    gl.uniform1f(uFlip, flip ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // ---------- Estado ----------
  const api = { onWave: null, headScreen: { x: 0, y: 0 } };
  let modo = 'quieto';          // 'quieto' | 'corre' | 'vuelve'
  let saludando = false;
  let offset = 0;               // desplazamiento horizontal (px) respecto al centro
  let dir = 1;                  // hacia dónde mira al correr (1 = derecha)
  let hastaCuando = 0;          // sigue corriendo hasta este instante
  let mezcla = 0;               // 0 = se ve "quieto"/"mira", 1 = se ve "corre"
  let mezclaQ = 0;              // dentro de "quieto": 0 = se ve "mira", 1 = se ve el saludo
  let quiereSaludar = false;    // espera a que la cara vuelva al frente para saludar
  let visible = true;
  let corriendoDesde = 0;       // instante en que se puso de perfil (0 = todavía no)

  let miraObj = 0, miraV = 0;   // -1 (izquierda) … 0 (frente) … 1 (derecha)
  let ultimoRaton = -1e9;       // instante del último movimiento del ratón
  api.lookAt = (sx) => {        // X de pantalla → -1..1 respecto a la cara
    const r = container.getBoundingClientRect();
    const cx = r.left + W / 2 + offset;
    miraObj = Math.max(-1, Math.min(1, (sx - cx) / (innerWidth * ALCANCE)));
    ultimoRaton = performance.now() / 1000;
  };
  // Sin ratón: mira a un lado, vuelve al frente, mira al otro… (pausas incluidas)
  const curioso = (t) => { const s = Math.sin(t * 0.55); return Math.sign(s) * Math.max(0, Math.abs(s) - 0.35) / 0.65 * 0.8; };
  const fotoMira = (m) => MIRA.centro * (1 - Math.abs(m));
  api.setPalette = () => {};

  api.wave = () => {
    if (modo !== 'quieto' || saludando) return;
    quiereSaludar = true;       // primero vuelve la cara al frente (ver bucle)
  };
  function empiezaSaludo() {
    quiereSaludar = false;
    saludando = true;
    vQ.currentTime = f(QUIETO.bucleFin);
    play(vQ);
    setTimeout(() => api.onWave && api.onWave(), 500);
  }

  api.run = (d) => {
    hastaCuando = performance.now() / 1000 + RUN_HOLD;
    if (d) dir = d > 0 ? 1 : -1;
    if (modo === 'quieto') {
      saludando = false; quiereSaludar = false;
      corriendoDesde = 0;
      vC.currentTime = f(CORRE.arranque);
      play(vC);
    } else if (modo === 'vuelve' && fotograma(vC) < CORRE.bucleIni) {
      vC.currentTime = f(CORRE.bucleIni);
    }
    modo = 'corre';
  };

  // Bucles dentro de cada vídeo
  function controlaBucles() {
    const nq = fotograma(vQ);
    if (saludando && nq >= QUIETO.saludoFin) saludando = false;
    if (fotograma(vC) >= CORRE.bucleFin) vC.currentTime = f(CORRE.bucleIni);
  }

  let ultimo = performance.now() / 1000, raf;
  function bucle() {
    raf = requestAnimationFrame(bucle);
    const ahora = performance.now() / 1000;
    const dt = Math.min(0.05, ahora - ultimo); ultimo = ahora;
    if (!visible) return;
    controlaBucles();

    // Sale por un lado de la pantalla y entra por el otro
    const borde = W / 2 + altoPj * 0.3;
    const dePerfil = fotograma(vC) >= CORRE.perfil;

    if (modo === 'corre') {
      if (dePerfil) {
        corriendoDesde ||= ahora;
        offset += dir * VEL * Math.min(altoPj, W) * dt;
        if (Math.abs(offset) > borde) offset = -Math.sign(offset) * borde;
      }
      if (ahora > hastaCuando && corriendoDesde && ahora - corriendoDesde > MIN_CARRERA) modo = 'vuelve';
    } else if (modo === 'vuelve') {
      if (dePerfil) {
        dir = offset > 0 ? -1 : 1;
        const paso = VEL * Math.min(altoPj, W) * dt;
        if (Math.abs(offset) <= paso) { offset = 0; modo = 'quieto'; }
        else offset += dir * paso;
      }
    }
    // ---- La cabeza sigue al ratón (o vuelve al frente para saludar) ----
    const sinRaton = ahora - ultimoRaton > CURIOSO;
    const destino = quiereSaludar || saludando ? 0 : sinRaton ? curioso(ahora) : miraObj;
    miraV += (destino - miraV) * Math.min(1, dt * SUAVE);
    if (quiereSaludar && Math.abs(miraV) < 0.04) empiezaSaludo();
    const t = f(Math.round(fotoMira(miraV)));
    if (vM.readyState >= 1 && !vM.seeking && Math.abs(vM.currentTime - t) > 0.5 / FPS) vM.currentTime = t;

    const objetivo = modo === 'quieto' ? 0 : 1;
    mezcla += Math.sign(objetivo - mezcla) * Math.min(Math.abs(objetivo - mezcla), dt / FUNDIDO);
    const objetivoQ = saludando ? 1 : 0;
    mezclaQ += Math.sign(objetivoQ - mezclaQ) * Math.min(Math.abs(objetivoQ - mezclaQ), dt / FUNDIDO);
    if (mezclaQ <= 0 && !saludando) vQ.pause();
    if (mezcla <= 0) vC.pause();

    if (mezclaQ > 0) listo.q = sube(tQ, vQ) || listo.q;
    if (mezcla > 0) listo.c = sube(tC, vC) || listo.c;
    if (mezcla < 1) listo.m = sube(tM, vM) || listo.m;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const x = W / 2 + offset;
    const aQuieto = 1 - mezcla;
    // Fundido "mira" ↔ saludo sin que se transparente: los dos llegan a estar opacos a la vez
    const aM = aQuieto * Math.min(1, 2 * (1 - mezclaQ)), aS = aQuieto * Math.min(1, 2 * mezclaQ);
    if (listo.m && aM > 0) pinta(tM, vM, x, aM, miraV > 0, CAJA_MIRA);
    if (listo.q && aS > 0) pinta(tQ, vQ, x, aS, false);
    if (listo.c && mezcla > 0) pinta(tC, vC, x, mezcla, dir < 0);
    api.headScreen.x = x; api.headScreen.y = pies - altoPj * 0.86;
  }

  // Ahorra batería: solo se anima si el héroe está en pantalla
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible) { vQ.pause(); vC.pause(); } else if (saludando) play(vQ); else if (mezcla > 0) play(vC);
  });
  io.observe(container);

  vM.addEventListener('loadedmetadata', () => { vM.currentTime = f(MIRA.centro); });
  bucle();

  api.dispose = () => {
    cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
    vQ.pause(); vC.pause(); vM.pause(); caja.remove(); canvas.remove();
  };
  return api;
}
