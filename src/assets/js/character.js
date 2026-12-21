/**
 * PERSONAJE 3D — Nacho en versión dibujo animado.
 * ------------------------------------------------------------------
 * Todo está construido con primitivas de Three.js (esferas, tubos…),
 * sin modelos externos: pesa ~0 KB y se puede tocar cada rasgo aquí.
 *
 * API pública:
 *   const c = createCharacter(contenedor, { palette })
 *   c.lookAt(x, y)      → coordenadas de pantalla (px) a las que mirar
 *   c.wave()            → saluda (brazo + boca + cejas)
 *   c.setPalette({...}) → cambia luz de borde / colores en caliente
 *   c.onWave = fn       → callback cuando empieza a saludar
 *   c.dispose()
 *
 * Coordenadas: el personaje mira a +Z (hacia la cámara). Su izquierda
 * es +X (derecha de la pantalla), donde lleva el aro en la oreja.
 */
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/addons/RoomEnvironment.js';

// ---------- Rasgos sacados de la foto (tócalos aquí) ----------
const LOOK = {
  skin: '#c98763',       // piel cálida
  skinNose: '#d27a64',   // nariz algo más rosada (guiño al estilo Pixar)
  hair: '#2a1b14',       // castaño muy oscuro
  hairSheen: '#7a5240',
  stubble: '#2b1d16',    // barba de 3 días
  brows: '#1f140f',
  iris: '#3b2416',       // ojos marrón oscuro
  lips: '#93463f',
  shirt: '#121212',      // camiseta negra
  strap: '#262626',      // tira de la mochila
  earring: '#1a1a1a',
};

const HEAD_SCALE = new THREE.Vector3(0.95, 1.1, 0.97);
const HEAD_Y = 0.35;          // centro de la cabeza (mundo)
const NECK_PIVOT_Y = -0.55;   // la cabeza gira desde el cuello

/** Punto sobre la superficie de la cabeza (ángulos esféricos).
 *  dphi: 0 = frente, + = hacia la izquierda del personaje (+X)
 *  theta: 0 = coronilla, PI/2 = ecuador, PI = barbilla */
function surf(dphi, theta, out = 0) {
  const n = new THREE.Vector3(
    Math.sin(theta) * Math.sin(dphi),
    Math.cos(theta),
    Math.sin(theta) * Math.cos(dphi)
  );
  const p = deformHead(n.clone().multiply(HEAD_SCALE));
  const normal = n.clone().divide(HEAD_SCALE).normalize();
  return p.add(normal.multiplyScalar(out));
}

/** Mandíbula marcada: ensancha y adelanta la mitad inferior de la cara.
 *  Se aplica a la malla y a surf() para que los rasgos encajen. */
function deformHead(p) {
  if (p.y < 0) {
    const k = Math.min(1, -p.y / 0.9);
    const front = Math.max(0, p.z) ;
    p.x *= 1 + 0.07 * k;
    p.z += 0.12 * k * front;
    p.y -= 0.05 * k * front;
  }
  return p;
}

/** Pseudo-aleatorio determinista: el pelo sale igual en cada carga. */
function rng(seed = 7) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Textura de piel: base + rubor + barba de tres días pintada en canvas. */
function makeSkinTexture() {
  const W = 2048, H = 1024;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = LOOK.skin;
  g.fillRect(0, 0, W, H);

  // En la esfera de Three: u=0.25 es el frente; v (canvas y) = theta/PI.
  const toXY = (dphi, theta) => [((0.25 + dphi / (2 * Math.PI)) % 1) * W, (theta / Math.PI) * H];

  // Rubor en mejillas
  for (const side of [-1, 1]) {
    const [x, y] = toXY(side * 0.62, 0.56 * Math.PI);
    const grd = g.createRadialGradient(x, y, 0, x, y, 120);
    grd.addColorStop(0, 'rgba(214,110,100,0.35)');
    grd.addColorStop(1, 'rgba(214,110,100,0)');
    g.fillStyle = grd;
    g.fillRect(x - 130, y - 130, 260, 260);
  }

  // Máscara de barba: devuelve densidad 0..1
  const ss = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const beard = (dphi, th) => {
    const a = Math.abs(dphi);
    const t = th / Math.PI;
    // mandíbula y mentón: empieza a la altura de la boca y se funde hacia la nuca
    const jawLine = 0.63 - 0.09 * ss(0.5, 1.4, a); // sube hacia las patillas
    let d = ss(jawLine, jawLine + 0.06, t) * (1 - ss(1.35, 1.6, a));
    // patillas hasta la oreja
    d = Math.max(d, ss(0.46, 0.53, t) * ss(1.05, 1.2, a) * (1 - ss(1.42, 1.58, a)) * 0.85);
    // bigote: arco que sigue el labio y cae hacia los lados
    const mTop = 0.6 + 0.05 * a * a, mBot = 0.646 + 0.03 * a;
    d = Math.max(d, 0.6 * ss(mTop, mTop + 0.012, t) * (1 - ss(mBot - 0.01, mBot, t)) * (1 - ss(0.3, 0.4, a)));
    // mejillas más suaves
    d *= 1 - 0.55 * ss(0.62, 0.6, t) * (1 - ss(0.3, 0.5, a)) * 0;
    // labios libres
    d *= 1 - 0.85 * ss(0.648, 0.656, t) * (1 - ss(0.69, 0.71, t)) * (1 - ss(0.22, 0.3, a));
    return d;
  };

  const rnd = rng(42);
  const img = g.getImageData(0, 0, W, H);
  const data = img.data;
  const [sr, sg, sb] = [0x2b, 0x1d, 0x16];
  for (let py = 0; py < H; py++) {
    const th = (py / H) * Math.PI;
    for (let px = 0; px < W; px++) {
      let dphi = (px / W - 0.25) * 2 * Math.PI;
      if (dphi > Math.PI) dphi -= 2 * Math.PI;
      const d = beard(dphi, th);
      if (d <= 0) continue;
      const i = (py * W + px) * 4;
      // sombra base + grano de pelo
      const grain = rnd() < 0.6 * d ? 0.7 + rnd() * 0.3 : 0.38;
      const k = Math.min(0.9, d * grain);
      data[i] = data[i] * (1 - k) + sr * k;
      data[i + 1] = data[i + 1] * (1 - k) + sg * k;
      data[i + 2] = data[i + 2] * (1 - k) + sb * k;
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createCharacter(container, opts = {}) {
  const palette = { rim: '#ffd0c4', ...opts.palette };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Render ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  // Luces: principal cálida, relleno suave y luz de borde con el color de marca
  const key = new THREE.DirectionalLight('#fff1e2', 1.8);
  key.position.set(3, 4, 5);
  const fill = new THREE.DirectionalLight('#dfe8ff', 0.6);
  fill.position.set(-4, 1, 3);
  const rim = new THREE.DirectionalLight(palette.rim, 2.4);
  rim.position.set(-2, 3, -4);
  const rim2 = new THREE.DirectionalLight(palette.rim, 1.4);
  rim2.position.set(3, 1, -3);
  scene.add(key, fill, rim, rim2, new THREE.HemisphereLight('#ffffff', '#3a2a25', 0.35));

  // ---------- Materiales ----------
  const skinTex = makeSkinTexture();
  const M = {
    skin: new THREE.MeshPhysicalMaterial({ map: skinTex, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ffb8a4'), sheenRoughness: 0.6, clearcoat: 0.08 }),
    skinPlain: new THREE.MeshPhysicalMaterial({ color: LOOK.skin, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ffb8a4') }),
    nose: new THREE.MeshPhysicalMaterial({ color: LOOK.skinNose, roughness: 0.45, sheen: 0.5, clearcoat: 0.15 }),
    hair: new THREE.MeshPhysicalMaterial({ color: LOOK.hair, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(LOOK.hairSheen), sheenRoughness: 0.55 }),
    brows: new THREE.MeshPhysicalMaterial({ color: LOOK.brows, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#5a3a2c') }),
    eyeWhite: new THREE.MeshPhysicalMaterial({ color: '#f7f2ec', roughness: 0.15, clearcoat: 1 }),
    iris: new THREE.MeshPhysicalMaterial({ color: LOOK.iris, roughness: 0.3, clearcoat: 1 }),
    pupil: new THREE.MeshBasicMaterial({ color: '#0b0706' }),
    glint: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    lips: new THREE.MeshPhysicalMaterial({ color: LOOK.lips, roughness: 0.4, clearcoat: 0.3 }),
    mouthIn: new THREE.MeshBasicMaterial({ color: '#3a0f0e' }),
    shirt: new THREE.MeshPhysicalMaterial({ color: LOOK.shirt, roughness: 1, sheen: 0.6, sheenColor: new THREE.Color('#2a2a2a'), sheenRoughness: 0.9, envMapIntensity: 0.25 }),
    strap: new THREE.MeshPhysicalMaterial({ color: LOOK.strap, roughness: 0.7, sheen: 0.5 }),
    earring: new THREE.MeshStandardMaterial({ color: LOOK.earring, metalness: 0.9, roughness: 0.25 }),
  };

  // ---------- Jerarquía ----------
  const root = new THREE.Group();
  scene.add(root);
  const body = new THREE.Group();
  root.add(body);
  const neckPivot = new THREE.Group();
  neckPivot.position.y = NECK_PIVOT_Y;
  body.add(neckPivot);
  const head = new THREE.Group();
  head.position.y = HEAD_Y - NECK_PIVOT_Y;
  neckPivot.add(head);

  // Cabeza
  const skullGeo = new THREE.SphereGeometry(1, 128, 96);
  const pos = skullGeo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).multiply(HEAD_SCALE);
    deformHead(v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  skullGeo.computeVertexNormals();
  const skull = new THREE.Mesh(skullGeo, M.skin);
  head.add(skull);

  // Nariz: protagonista, como en el personaje de referencia
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.2, 48, 32), M.nose);
  nose.position.copy(surf(0, 0.555 * Math.PI, 0.06));
  nose.scale.set(1, 0.95, 1.15);
  head.add(nose);
  const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 8, 16), M.skinPlain);
  bridge.position.copy(surf(0, 0.49 * Math.PI, 0.02));
  bridge.rotation.x = -0.35;
  head.add(bridge);

  // Ojos
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.copy(surf(side * 0.34, 0.47 * Math.PI, -0.08));
    eye.rotation.y = side * 0.12;
    head.add(eye);

    const ball = new THREE.Group(); // gira para mirar
    eye.add(ball);
    const R = 0.205;
    ball.add(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 32), M.eyeWhite));
    const iris = new THREE.Mesh(new THREE.SphereGeometry(R * 0.55, 32, 16), M.iris);
    iris.scale.z = 0.35; iris.position.z = R * 0.9;
    ball.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(R * 0.27, 24, 12), M.pupil);
    pupil.scale.z = 0.3; pupil.position.z = R * 0.99;
    ball.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(R * 0.09, 12, 8), M.glint);
    glint.position.set(R * 0.18, R * 0.2, R * 1.02);
    ball.add(glint);

    // Párpado superior (casquete que rota hacia abajo para parpadear)
    const lid = new THREE.Mesh(new THREE.SphereGeometry(R * 1.07, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), M.skinPlain);
    eye.add(lid);
    // Párpado inferior: pequeño, da la sonrisa con los ojos
    const low = new THREE.Mesh(new THREE.SphereGeometry(R * 1.06, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.skinPlain);
    eye.add(low);

    eyes.push({ eye, ball, lid, low, side });
  }

  // Cejas: gruesas y oscuras (una se levanta: cara de escéptico)
  const brows = [];
  for (const side of [-1, 1]) {
    const pts = [-0.17, -0.06, 0.06, 0.17].map((o, i) =>
      surf(side * (0.36 + o), (0.385 - (i === 1 || i === 2 ? 0.012 : 0) + (side * o > 0.1 ? 0.012 : 0)) * Math.PI, 0.035)
    );
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.05, 12, false);
    const brow = new THREE.Mesh(geo, M.brows);
    const pivot = new THREE.Group();
    pivot.add(brow);
    head.add(pivot);
    brows.push({ pivot, side });
  }

  // Boca: sonrisa ladeada + boca abierta para el "¡hola!"
  const smilePts = [-0.27, -0.13, 0, 0.13, 0.27].map((d, i) =>
    surf(d, (0.672 + [0, 0.012, 0.016, 0.01, -0.006][i]) * Math.PI, 0.012)
  );
  const smile = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smilePts), 32, 0.03, 10, false), M.lips);
  head.add(smile);
  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 6, 12), M.lips);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.copy(surf(0, 0.705 * Math.PI, -0.004));
  lowerLip.rotation.x = -0.6;
  head.add(lowerLip);
  const mouthOpen = new THREE.Mesh(new THREE.SphereGeometry(0.15, 32, 16), M.mouthIn);
  mouthOpen.position.copy(surf(0, 0.69 * Math.PI, -0.03));
  mouthOpen.scale.set(1, 0.001, 0.5);
  head.add(mouthOpen);

  // Orejas (+ aro en la izquierda, como en la foto)
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), M.skinPlain);
    ear.scale.set(0.09, 0.22, 0.15);
    ear.position.copy(surf(side * 1.56, 0.52 * Math.PI, -0.02));
    ear.rotation.y = side * 0.3;
    head.add(ear);
    if (side === 1) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 10, 32), M.earring);
      ring.position.copy(ear.position).add(new THREE.Vector3(0.05, -0.2, 0.02));
      ring.rotation.y = Math.PI / 2 + 0.3;
      head.add(ring);
    }
  }

  // ---------- Pelo: casco + cientos de rizos instanciados ----------
  const hair = new THREE.Group();
  head.add(hair);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.48), M.hair);
  cap.scale.copy(HEAD_SCALE).multiplyScalar(1.03);
  cap.rotation.x = -0.42; // la línea del pelo sube por delante y baja por detrás
  hair.add(cap);

  // ¿Este punto de la cabeza tiene pelo? (línea frontal con flequillo caído)
  const hasHair = (dphi, th) => {
    const a = Math.abs(dphi);
    const t = th / Math.PI;
    const front = 0.27 + 0.03 * Math.sin(dphi * 9) + (a > 0.5 ? (a - 0.5) * 0.22 : 0); // flequillo
    const limit = a < 1.25 ? front : a < 1.75 ? 0.45 + (a - 1.25) * 0.4 : 0.68;
    return t < Math.min(limit, 0.7);
  };

  const r = rng(11);
  const curlGeo = new THREE.TorusGeometry(0.085, 0.05, 8, 18);
  const puffGeo = new THREE.IcosahedronGeometry(0.13, 2);
  const N_CURL = 520, N_PUFF = 260;
  const curls = new THREE.InstancedMesh(curlGeo, M.hair, N_CURL);
  const puffs = new THREE.InstancedMesh(puffGeo, M.hair, N_PUFF);
  const dummy = new THREE.Object3D();
  const place = (mesh, count, sizeMin, sizeMax, lift) => {
    let i = 0, guard = 0;
    while (i < count && guard++ < count * 40) {
      const dphi = (r() * 2 - 1) * Math.PI;
      const th = Math.acos(1 - 2 * r()) ; // uniforme en esfera
      if (!hasHair(dphi, th)) continue;
      const s = sizeMin + r() * (sizeMax - sizeMin);
      dummy.position.copy(surf(dphi, th, lift + r() * 0.12));
      dummy.rotation.set(r() * Math.PI, r() * Math.PI, r() * Math.PI);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i++, dummy.matrix);
    }
    mesh.count = i;
  };
  place(puffs, N_PUFF, 0.9, 1.6, 0.06);
  place(curls, N_CURL, 0.8, 1.5, 0.12);
  // Mechones del flequillo cayendo sobre la frente
  const fringe = new THREE.InstancedMesh(curlGeo, M.hair, 28);
  for (let i = 0; i < 28; i++) {
    const dphi = -0.75 + (i / 27) * 1.5 + (r() - 0.5) * 0.08;
    const th = (0.27 + 0.035 * Math.sin(dphi * 7) + r() * 0.03) * Math.PI;
    dummy.position.copy(surf(dphi, th, 0.05));
    dummy.rotation.set(r() * 2, r() * 2, r() * 2);
    dummy.scale.setScalar(1 + r() * 0.5);
    dummy.updateMatrix();
    fringe.setMatrixAt(i, dummy.matrix);
  }
  hair.add(curls, puffs, fringe);

  // ---------- Cuello y cuerpo ----------
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.9, 32), M.skinPlain);
  neck.position.y = -0.8;
  body.add(neck);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), M.shirt);
  torso.scale.set(1.85, 1.12, 1.0);
  torso.position.y = -1.9;
  body.add(torso);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.07, 12, 40), M.shirt);
  collar.rotation.x = Math.PI / 2 - 0.15;
  collar.position.set(0, -1.0, 0.06);
  body.add(collar);
  // Tira de la mochila sobre el hombro izquierdo
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.95, -2.4, 0.9), new THREE.Vector3(1.0, -1.2, 0.62),
    new THREE.Vector3(1.02, -0.86, 0.0), new THREE.Vector3(0.98, -1.3, -0.72),
  ]);
  const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 40, 0.075, 8), M.strap);
  strap.scale.z = 1;
  body.add(strap);

  // ---------- Brazo derecho (para saludar) ----------
  const shoulder = new THREE.Group();
  shoulder.position.set(-1.5, -1.4, 0.15);
  body.add(shoulder);
  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.75, 8, 16), M.skinPlain);
  upper.position.y = -0.48;
  shoulder.add(upper);
  const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.25, 8, 16), M.shirt);
  sleeve.position.y = -0.15;
  shoulder.add(sleeve);
  const elbow = new THREE.Group();
  elbow.position.y = -0.95;
  shoulder.add(elbow);
  const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.7, 8, 16), M.skinPlain);
  fore.position.y = -0.42;
  elbow.add(fore);
  const hand = new THREE.Group();
  hand.position.y = -0.92;
  elbow.add(hand);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), M.skinPlain);
  palm.scale.set(1, 1.05, 0.55);
  hand.add(palm);
  for (let f = 0; f < 4; f++) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.2 - Math.abs(f - 1.5) * 0.03, 6, 10), M.skinPlain);
    finger.position.set(-0.13 + f * 0.087, -0.3, 0);
    hand.add(finger);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 6, 10), M.skinPlain);
  thumb.position.set(0.2, -0.08, 0.05);
  thumb.rotation.z = 0.9;
  hand.add(thumb);
  shoulder.visible = false; // solo aparece al saludar

  // ---------- Estado / animación ----------
  const target = new THREE.Vector2(0, 0); // -1..1 relativo a la cabeza
  const look = new THREE.Vector2(0, 0);
  const eyeLook = new THREE.Vector2(0, 0);
  const clock = new THREE.Clock();
  let blinkT = 2 + Math.random() * 2, blinkPhase = 0;
  let browT = 6, browPhase = 0;
  let waveT = -1; // -1 = no saluda
  const WAVE_DUR = 2.6;
  const api = { onWave: null };

  function layout() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Encuadre: en vertical alejamos para que quepan los hombros
    const fitH = 4.5, fitW = 4.8;
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const distH = fitH / 2 / Math.tan(vFov / 2);
    const distW = fitW / 2 / (Math.tan(vFov / 2) * camera.aspect);
    const dist = Math.max(distH, distW);
    camera.position.set(0, 0.05, dist);
    camera.lookAt(0, -0.05, 0);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(layout);
  ro.observe(container);
  layout();

  // Proyección de la cabeza a pantalla para calcular hacia dónde mirar
  const headWorld = new THREE.Vector3();
  function headScreen() {
    head.getWorldPosition(headWorld);
    const p = headWorld.clone().project(camera);
    const rect = container.getBoundingClientRect();
    return { x: rect.left + (p.x + 1) / 2 * rect.width, y: rect.top + (1 - p.y) / 2 * rect.height };
  }

  api.lookAt = (sx, sy) => {
    const c = headScreen();
    const nx = (sx - c.x) / (window.innerWidth * 0.5);
    const ny = (c.y - sy) / (window.innerHeight * 0.5);
    target.set(THREE.MathUtils.clamp(nx, -1.2, 1.2), THREE.MathUtils.clamp(ny, -1.2, 1.2));
  };

  api.wave = () => {
    if (waveT >= 0) return;
    waveT = 0;
    shoulder.visible = true;
    api.onWave && api.onWave();
  };

  api.setPalette = (p) => {
    Object.assign(palette, p);
    rim.color.set(palette.rim);
    rim2.color.set(palette.rim);
  };

  const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const damp = (cur, to, lambda, dt) => THREE.MathUtils.lerp(cur, to, 1 - Math.exp(-lambda * dt));

  let running = true, raf = 0;
  function tick() {
    raf = requestAnimationFrame(tick);
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const amp = reduceMotion ? 0.4 : 1;

    // Cabeza sigue al cursor (con algo de inercia), ojos van por delante
    look.x = damp(look.x, target.x, 5, dt);
    look.y = damp(look.y, target.y, 5, dt);
    eyeLook.x = damp(eyeLook.x, target.x, 14, dt);
    eyeLook.y = damp(eyeLook.y, target.y, 14, dt);

    neckPivot.rotation.y = look.x * 0.62 * amp;
    neckPivot.rotation.x = -look.y * 0.32 * amp;
    neckPivot.rotation.z = -look.x * 0.06 * amp;
    body.rotation.y = look.x * 0.14 * amp;
    for (const e of eyes) {
      e.ball.rotation.y = THREE.MathUtils.clamp(eyeLook.x * 0.45, -0.45, 0.45);
      e.ball.rotation.x = THREE.MathUtils.clamp(-eyeLook.y * 0.35, -0.35, 0.35);
    }

    // Respiración
    torso.scale.y = 1.05 + Math.sin(t * 1.6) * 0.012 * amp;
    root.position.y = Math.sin(t * 1.6) * 0.012 * amp;

    // Parpadeo
    blinkT -= dt;
    if (blinkT <= 0) { blinkPhase = 0.0001; blinkT = 2.5 + Math.random() * 3; }
    let lidClose = 0;
    if (blinkPhase > 0) {
      blinkPhase += dt / 0.16;
      lidClose = Math.sin(Math.min(blinkPhase, 1) * Math.PI);
      if (blinkPhase >= 1) blinkPhase = 0;
    }

    // Ceja escéptica de vez en cuando
    browT -= dt;
    if (browT <= 0) { browPhase = 0.0001; browT = 7 + Math.random() * 5; }
    let skeptic = 0;
    if (browPhase > 0) {
      browPhase += dt / 1.6;
      skeptic = Math.sin(Math.min(browPhase, 1) * Math.PI);
      if (browPhase >= 1) browPhase = 0;
    }

    // Saludo
    let wave = 0, smileOpen = 0;
    if (waveT >= 0) {
      waveT += dt;
      const p = waveT / WAVE_DUR;
      const up = p < 0.18 ? ease(p / 0.18) : p > 0.82 ? 1 - ease((p - 0.82) / 0.18) : 1;
      wave = up;
      shoulder.rotation.z = THREE.MathUtils.lerp(0.1, -2.55, up);
      shoulder.rotation.x = THREE.MathUtils.lerp(0, 0.35, up);
      elbow.rotation.z = THREE.MathUtils.lerp(0, -0.55, up) + Math.sin(waveT * 14) * 0.38 * up;
      hand.rotation.z = Math.sin(waveT * 14 + 0.6) * 0.2 * up;
      smileOpen = Math.min(1, up * 1.4) * (0.75 + 0.25 * Math.abs(Math.sin(waveT * 9)));
      neckPivot.rotation.z += -0.12 * up;
      if (p >= 1) { waveT = -1; shoulder.visible = false; }
    }

    for (const e of eyes) {
      const happy = wave * 0.35;
      e.lid.rotation.x = THREE.MathUtils.lerp(-0.62, Math.PI / 2, Math.max(lidClose, happy * 0.5));
      e.low.rotation.x = THREE.MathUtils.lerp(0.55, 0.15, happy);
    }
    for (const b of brows) {
      const lift = wave * 0.06 + (b.side === 1 ? skeptic * 0.07 : -skeptic * 0.015);
      b.pivot.position.y = lift;
      b.pivot.rotation.z = b.side === 1 ? skeptic * -0.08 : 0;
    }
    mouthOpen.scale.y = Math.max(0.001, smileOpen * 0.55);
    lowerLip.position.y = surf(0, 0.705 * Math.PI, -0.004).y - smileOpen * 0.08;

    renderer.render(scene, camera);
  }
  tick();

  // Pausa el render cuando el héroe no se ve (ahorra batería)
  const io = new IntersectionObserver(([en]) => { running = en.isIntersecting; if (running) clock.getDelta(); });
  io.observe(container);

  api.dispose = () => {
    cancelAnimationFrame(raf);
    ro.disconnect(); io.disconnect();
    renderer.dispose(); pmrem.dispose();
    container.removeChild(renderer.domElement);
  };
  api.headScreen = headScreen;
  return api;
}
