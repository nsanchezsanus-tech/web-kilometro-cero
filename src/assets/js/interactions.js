/**
 * INTERACCIONES GENERALES (todas las páginas)
 */

/** Cabecera: fondo al hacer scroll y se esconde al bajar rápido */
export function initCabecera() {
  const cab = document.querySelector('.cabecera');
  if (!cab) return;
  let ultimo = scrollY;
  const umbral = () => (document.querySelector('.heroe')?.offsetHeight ?? 200) - 90;
  const pinta = () => {
    const y = scrollY;
    cab.classList.toggle('con-fondo', y > umbral());
    cab.classList.toggle('escondida', y > 400 && y > ultimo + 4 && !document.body.classList.contains('menu-abierto'));
    if (y < ultimo - 4) cab.classList.remove('escondida');
    ultimo = y;
  };
  addEventListener('scroll', pinta, { passive: true });
  pinta();

  const boton = document.querySelector('.menu-boton');
  boton?.addEventListener('click', () => {
    const abierto = document.body.classList.toggle('menu-abierto');
    boton.setAttribute('aria-expanded', String(abierto));
    document.querySelector('.menu-movil')?.toggleAttribute('inert', !abierto);
  });
}

/** Aparición al entrar en pantalla (.revela, .revela-linea) */
export function initRevela() {
  const io = new IntersectionObserver((entradas) => {
    for (const e of entradas) if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.revela, .revela-linea, [data-revela]').forEach((el) => {
    // lo que ya se ve al cargar (p. ej. el héroe) aparece sin esperar al scroll
    if (el.getBoundingClientRect().top < innerHeight) requestAnimationFrame(() => el.classList.add('visible'));
    else io.observe(el);
  });
}

/** Declaración: las palabras se "encienden" según haces scroll */
export function initDeclaracion() {
  const bloque = document.querySelector('[data-declaracion]');
  if (!bloque) return;
  // envolvemos cada palabra en un <span> sin romper el HTML interno
  const walker = document.createTreeWalker(bloque, NodeFilter.SHOW_TEXT);
  const nodos = [];
  while (walker.nextNode()) nodos.push(walker.currentNode);
  for (const n of nodos) {
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach((p) => {
      if (!p.trim()) return frag.append(p);
      const s = document.createElement('span');
      s.className = 'palabra'; s.textContent = p;
      frag.append(s);
    });
    n.replaceWith(frag);
  }
  const palabras = [...bloque.querySelectorAll('.palabra')];
  const pinta = () => {
    const r = bloque.getBoundingClientRect();
    const p = (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35);
    const n = Math.round(Math.max(0, Math.min(1, p)) * palabras.length);
    palabras.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  addEventListener('scroll', pinta, { passive: true });
  pinta();
}

/** Contadores: cuentan desde 0 cuando aparecen */
export function initContadores() {
  const fmt = (v, dec) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' }).format(v);
  const io = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const el = e.target;
      const fin = parseFloat(el.dataset.contar);
      const dec = parseInt(el.dataset.decimales || '0', 10);
      const t0 = performance.now(), dur = 1800;
      const paso = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const ease = 1 - Math.pow(1 - k, 4);
        el.textContent = fmt(fin * ease, dec);
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }
  }, { threshold: 0.4 });
  document.querySelectorAll('[data-contar]').forEach((el) => io.observe(el));
}

/** Preguntas frecuentes accesibles (botón + región) */
export function initFaq() {
  document.querySelectorAll('.faq__item').forEach((item) => {
    const b = item.querySelector('.faq__pregunta');
    b?.addEventListener('click', () => {
      const abierto = item.classList.toggle('abierto');
      b.setAttribute('aria-expanded', String(abierto));
    });
  });
}

/** Cookies + Google Analytics solo con consentimiento (igual que tu web actual) */
export function initCookies(gaId) {
  const CLAVE = 'km0_cookie_consent';
  const cargaGA = () => {
    if (!gaId) return;
    const s = document.createElement('script');
    s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', gaId, { anonymize_ip: true });
  };
  const estado = localStorage.getItem(CLAVE);
  if (estado === 'accepted') return cargaGA();
  if (estado === 'rejected') return;
  const aviso = document.querySelector('.cookies');
  if (!aviso) return;
  aviso.classList.add('visible');
  aviso.querySelector('[data-aceptar]')?.addEventListener('click', () => { localStorage.setItem(CLAVE, 'accepted'); aviso.classList.remove('visible'); cargaGA(); });
  aviso.querySelector('[data-rechazar]')?.addEventListener('click', () => { localStorage.setItem(CLAVE, 'rejected'); aviso.classList.remove('visible'); });
}
