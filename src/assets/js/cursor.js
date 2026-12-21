/**
 * CURSOR DIFUSO con 7 estados.
 * Se decide el estado mirando el elemento bajo el ratón:
 *   [data-cursor="ver"]           → esfera "VER" (tarjetas de retos)
 *   a.boton, button, [data-cursor="boton"] → sonríe
 *   a (resto de enlaces)          → salta
 *   input, textarea               → caret
 *   ratón pulsado                 → se aplasta
 *   fuera de la ventana           → oculto
 * Los ojos miran hacia donde te mueves y parpadean solos.
 * En pantallas táctiles no se activa.
 */
export function initCursor() {
  const fino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!fino) return;

  const el = document.createElement('div');
  el.className = 'cursor oculto';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <div class="cursor__cuerpo">
      <div class="cursor__cara"><i class="cursor__ojo"></i><i class="cursor__ojo"></i><i class="cursor__boca"></i></div>
      <span class="cursor__texto">VER</span>
    </div>`;
  document.body.appendChild(el);
  document.documentElement.classList.add('con-cursor');
  const cara = el.querySelector('.cursor__cara');
  const texto = el.querySelector('.cursor__texto');

  let x = innerWidth / 2, y = innerHeight / 2; // destino
  let cx = x, cy = y;                          // posición suavizada
  let vx = 0, vy = 0;

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    el.classList.remove('oculto');
    actualizaEstado(e.target);
  }, { passive: true });
  document.addEventListener('pointerleave', () => el.classList.add('oculto'));
  addEventListener('blur', () => el.classList.add('oculto'));
  addEventListener('pointerdown', () => el.classList.add('pulsado'));
  addEventListener('pointerup', () => el.classList.remove('pulsado'));
  // al hacer scroll el elemento bajo el ratón cambia aunque no lo muevas
  addEventListener('scroll', () => actualizaEstado(document.elementFromPoint(x, y)), { passive: true });

  const ESTADOS = ['es-ver', 'es-boton', 'es-enlace', 'es-texto'];
  function actualizaEstado(t) {
    if (!t || !t.closest) return;
    let estado = '';
    const ver = t.closest('[data-cursor="ver"]');
    if (ver) { estado = 'es-ver'; texto.textContent = ver.dataset.cursorTexto || 'VER'; }
    else if (t.closest('input, textarea, [contenteditable]')) estado = 'es-texto';
    else if (t.closest('.boton, button, [data-cursor="boton"]')) estado = 'es-boton';
    else if (t.closest('a')) estado = 'es-enlace';
    for (const s of ESTADOS) el.classList.toggle(s, s === estado);
    // colores según el tema de la sección que hay debajo
    const tema = t.closest('[data-tema]')?.dataset.tema;
    el.classList.toggle('tema-claro', tema === 'negro' || !!t.closest('.cabecera.con-fondo, .menu-movil'));
  }

  // Parpadeo aleatorio
  (function parpadea() {
    el.classList.add('parpadea');
    setTimeout(() => el.classList.remove('parpadea'), 130);
    setTimeout(parpadea, 2200 + Math.random() * 3200);
  })();

  // Bucle: seguimiento con inercia + estiramiento según la velocidad
  (function bucle() {
    const nx = cx + (x - cx) * 0.22, ny = cy + (y - cy) * 0.22;
    vx = nx - cx; vy = ny - cy; cx = nx; cy = ny;
    const vel = Math.min(Math.hypot(vx, vy), 40);
    const ang = Math.atan2(vy, vx);
    const estira = 1 + vel / 90;
    el.style.transform = `translate3d(${cx}px, ${cy}px, 0) rotate(${ang}rad) scale(${estira}, ${1 / estira}) rotate(${-ang}rad)`;
    // los ojos miran hacia el movimiento
    cara.style.translate = `${Math.max(-3, Math.min(3, vx * 0.35))}px ${Math.max(-3, Math.min(3, vy * 0.35))}px`;
    requestAnimationFrame(bucle);
  })();
}
