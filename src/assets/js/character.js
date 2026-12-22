/**
 * PERSONAJE (vídeo estilo Pixar con fondo transparente)
 * ------------------------------------------------------
 * Dos vídeos generados con IA a partir de la imagen de Nacho:
 *   nacho-quieto.mp4 → respira, saluda con la mano y vuelve a la pose
 *   nacho-corre.mp4  → se gira de perfil y corre en el sitio
 *
 * Cada mp4 lleva la transparencia "apilada": mitad de arriba = color,
 * mitad de abajo = máscara (blanco = personaje). Así funciona con H.264
 * en todos los navegadores (Safari/iPhone incluidos). Un shader WebGL
 * junta las dos mitades y pinta al personaje sobre el amarillo del héroe.
 *
 * Mirar al cursor: el vídeo no gira la cabeza, así que el shader deforma
 * la imagen hacia el ratón en tres capas: la cabeza entera (con el pelo)
 * se inclina y se desplaza girando sobre el cuello, la cara se mueve dentro
 * del contorno y las pupilas dentro de cada ojo. Los ojos van por delante
 * y la cabeza llega la última, como al mirar de verdad.
 * Solo en el vídeo "quieto".
 *
 * Misma API que antes: lookAt(x,y) · wave() · run(dir) · onWave · dispose()
 */

const FPS = 24;

// ---- Ajustes fáciles ----
const VIDEOS = {
  quieto: '/assets/video/nacho-quieto.mp4',
  corre: '/assets/video/nacho-corre.mp4',
};
// Fotogramas clave (a 24 fps) de cada vídeo
const QUIETO = { bucleIni: 186, bucleFin: 54, saludoFin: 180 }; // 186→191→0→54 se repite; 54→186 es el saludo
const CORRE = { arranque: 10, bucleIni: 53, bucleFin: 87, perfil: 24 }; // empieza en el 10 (ya medio girado); 53→87 zancada en bucle
// Dónde está el personaje dentro del fotograma (proporción 0–1), medido en los vídeos
const CAJA = { arriba: 0.055, pies: 0.95 };
// Cabeza en el vídeo "quieto" (proporción del fotograma; radio en altos de fotograma)
const CABEZA = { x: 0.488, y: 0.15, radio: 0.095 };
const OJOS = { izq: 0.453, der: 0.530, y: 0.157, radio: 0.022 };
const GIRO = 0.02;       // cuánto se desplaza la cara hacia el cursor (más = gira más)
const CUELLO = { y: 0.235, radio: 0.16 };  // bisagra de la cabeza y alcance (pelo incluido)
const INCLINA = 0.09;    // radianes que se inclina la cabeza hacia el cursor (~5°)
const DESPLAZA = 0.014;  // cuánto se desplaza la cabeza entera hacia el cursor
const MIRADA = 0.009;    // cuánto se mueven además las pupilas dentro del ojo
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
  const fs = `precision mediump float; uniform sampler2D t; uniform float a; uniform float flip;
    uniform vec2 mira; uniform vec2 miraOjos; uniform vec4 cabeza; uniform vec4 ojos;
    uniform vec4 giroCabeza; uniform vec2 cuello; varying vec2 uv;
    float caida(vec2 q, vec2 c, float r, float asp){ float k = 1.0 - smoothstep(0.0, 1.0, length(vec2((q.x - c.x) * asp, q.y - c.y)) / r); return k * k; }
    void main(){ float u = flip > 0.5 ? 1.0 - uv.x : uv.x;
      vec2 q = vec2(u, uv.y);
      // cabeza = (centro x, centro y, radio, ancho/alto del fotograma)
      // ojos = (x ojo izq, x ojo der, y, radio); se calcula todo sobre el punto original
      // 1) cabeza entera: gira sobre el cuello (giroCabeza = desplazamiento x, y, ángulo)
      float asp = cabeza.w;
      vec2 piv = vec2(cabeza.x, cuello.x);
      float wc = (1.0 - smoothstep(cuello.x - 0.03, cuello.x + 0.02, q.y))
               * (1.0 - smoothstep(0.6, 1.0, abs(q.x - piv.x) * asp / cuello.y));
      vec2 p = vec2((q.x - piv.x) * asp, q.y - piv.y);
      float an = -giroCabeza.z * wc; float cs = cos(an), sn = sin(an);
      p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y);
      q = vec2(piv.x + p.x / asp, piv.y + p.y) - giroCabeza.xy * wc;
      // 2) cara dentro de la cabeza y 3) pupilas dentro de cada ojo
      vec2 q0 = q;
      q -= mira * caida(q0, cabeza.xy, cabeza.z, cabeza.w);
      q -= miraOjos * (caida(q0, vec2(ojos.x, ojos.z), ojos.w, cabeza.w) + caida(q0, vec2(ojos.y, ojos.z), ojos.w, cabeza.w));
      vec3 c = texture2D(t, vec2(q.x, q.y * 0.5)).rgb;
      float m = texture2D(t, vec2(q.x, 0.5 + q.y * 0.5)).g;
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
  const uMira = gl.getUniformLocation(prog, 'mira');
  const uCabeza = gl.getUniformLocation(prog, 'cabeza');
  const uOjos = gl.getUniformLocation(prog, 'ojos');
  const uMiraOjos = gl.getUniformLocation(prog, 'miraOjos');
  const uGiroCabeza = gl.getUniformLocation(prog, 'giroCabeza');
  const uCuello = gl.getUniformLocation(prog, 'cuello');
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
  const tQ = textura(), tC = textura();
  const listo = { q: false, c: false };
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

  function pinta(t, v, x, alpha, flip, conMirada) {
    if (!v.videoWidth) return;
    const altoFot = v.videoHeight / 2;
    const escala = altoPj / ((CAJA.pies - CAJA.arriba) * altoFot);
    const w = v.videoWidth * escala, h = altoFot * escala;
    const top = pies - CAJA.pies * h;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform4f(uR, (x - w / 2) / W, top / H, w / W, h / H);
    gl.uniform1f(uA, alpha);
    gl.uniform1f(uFlip, flip ? 1 : 0);
    gl.uniform4f(uCabeza, CABEZA.x, CABEZA.y, CABEZA.radio, v.videoWidth / altoFot);
    gl.uniform2f(uMira, conMirada ? mira.x * GIRO : 0, conMirada ? mira.y * GIRO * 0.6 : 0);
    gl.uniform4f(uOjos, OJOS.izq, OJOS.der, OJOS.y, OJOS.radio);
    gl.uniform2f(uCuello, CUELLO.y, CUELLO.radio);
    gl.uniform4f(uGiroCabeza, conMirada ? cabezaV.x * DESPLAZA : 0, conMirada ? cabezaV.y * DESPLAZA * 0.5 : 0,
      conMirada ? cabezaV.x * INCLINA : 0, 0);
    gl.uniform2f(uMiraOjos, conMirada ? ojosV.x * MIRADA : 0, conMirada ? ojosV.y * MIRADA * 0.7 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // ---------- Estado ----------
  const api = { onWave: null, headScreen: { x: 0, y: 0 } };
  let modo = 'quieto';          // 'quieto' | 'corre' | 'vuelve'
  let saludando = false;
  let offset = 0;               // desplazamiento horizontal (px) respecto al centro
  let dir = 1;                  // hacia dónde mira al correr (1 = derecha)
  let hastaCuando = 0;          // sigue corriendo hasta este instante
  let mezcla = 0;               // 0 = se ve "quieto", 1 = se ve "corre"
  let visible = true;
  let corriendoDesde = 0;       // instante en que se puso de perfil (0 = todavía no)

  const mira = { x: 0, y: 0 }, ojosV = { x: 0, y: 0 }, cabezaV = { x: 0, y: 0 }, miraObj = { x: 0, y: 0 };
  api.lookAt = (sx, sy) => {   // coordenadas de pantalla → -1..1 respecto a la cabeza
    const r = container.getBoundingClientRect();
    const cx = r.left + W / 2 + offset, cy = r.top + pies - altoPj * 0.86;
    miraObj.x = Math.max(-1, Math.min(1, (sx - cx) / (innerWidth * 0.35)));
    miraObj.y = Math.max(-1, Math.min(1, (sy - cy) / (innerHeight * 0.45)));
  };
  api.setPalette = () => {};

  api.wave = () => {
    if (modo !== 'quieto' || saludando) return;
    saludando = true;
    vQ.currentTime = f(QUIETO.bucleFin);
    play(vQ);
    setTimeout(() => api.onWave && api.onWave(), 500);
  };

  api.run = (d) => {
    hastaCuando = performance.now() / 1000 + RUN_HOLD;
    if (d) dir = d > 0 ? 1 : -1;
    if (modo === 'quieto') {
      saludando = false;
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
    if (!saludando && nq >= QUIETO.bucleFin && nq < QUIETO.bucleIni) vQ.currentTime = f(QUIETO.bucleIni);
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
        if (Math.abs(offset) <= paso) { offset = 0; modo = 'quieto'; vQ.currentTime = f(QUIETO.bucleIni); play(vQ); }
        else offset += dir * paso;
      }
    }
    const suave = Math.min(1, dt * 6);
    mira.x += (miraObj.x - mira.x) * suave; mira.y += (miraObj.y - mira.y) * suave;
    const rapido = Math.min(1, dt * 14);   // los ojos van por delante de la cara
    ojosV.x += (miraObj.x - ojosV.x) * rapido; ojosV.y += (miraObj.y - ojosV.y) * rapido;
    const lento = Math.min(1, dt * 3.5);   // la cabeza llega la última
    cabezaV.x += (miraObj.x - cabezaV.x) * lento; cabezaV.y += (miraObj.y - cabezaV.y) * lento;
    const objetivo = modo === 'quieto' ? 0 : 1;
    mezcla += Math.sign(objetivo - mezcla) * Math.min(Math.abs(objetivo - mezcla), dt / FUNDIDO);
    if (mezcla >= 1) vQ.pause(); else if (vQ.paused) play(vQ);
    if (mezcla <= 0) vC.pause();

    listo.q = sube(tQ, vQ) || listo.q;
    listo.c = sube(tC, vC) || listo.c;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const x = W / 2 + offset;
    if (listo.q && mezcla < 1) pinta(tQ, vQ, x, 1 - mezcla, false, true);
    if (listo.c && mezcla > 0) pinta(tC, vC, x, mezcla, dir < 0, false);
    api.headScreen.x = x; api.headScreen.y = pies - altoPj * 0.86;
  }

  // Ahorra batería: solo se anima si el héroe está en pantalla
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible) { vQ.pause(); vC.pause(); } else if (mezcla < 1) play(vQ);
  });
  io.observe(container);

  vQ.currentTime = f(QUIETO.bucleIni);
  play(vQ);
  bucle();

  api.dispose = () => {
    cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
    vQ.pause(); vC.pause(); caja.remove(); canvas.remove();
  };
  return api;
}
