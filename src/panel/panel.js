/**
 * PANEL PRIVADO DE CONTENIDO — Kilómetro Cero
 * -------------------------------------------
 * Una pieza de contenido = una idea que pasa por estados
 * (idea → guion → grabado → editado → programado → publicado)
 * y que, al publicarse, puede salir en varias plataformas.
 * Cada publicación guarda sus números a los 7 días y el panel
 * los compara con TU normal en esa plataforma (la mediana) para
 * decir qué repetir y qué dejar.
 *
 * Los datos viven en Netlify Blobs a través de /api/panel/ (ver
 * netlify/functions/panel.mjs). Este archivo solo pinta y guarda.
 */

// ---------- Catálogos (cámbialos aquí) ----------
const PILARES = { mentalidad: 'Mentalidad', habitos: 'Hábitos', deporte: 'Deporte', emprendimiento: 'Emprendimiento' };
const FORMATOS = { reel: 'Reel / vídeo corto', carrusel: 'Carrusel', foto: 'Foto', video: 'Vídeo largo', historia: 'Historia', texto: 'Texto / post', newsletter: 'Newsletter' };
const PLATAFORMAS = {
  instagram: { nombre: 'Instagram', color: '#d6409f' },
  tiktok: { nombre: 'TikTok', color: '#0e0d0c' },
  youtube: { nombre: 'YouTube', color: '#e0301e' },
  strava: { nombre: 'Strava', color: '#fc5200' },
  linkedin: { nombre: 'LinkedIn', color: '#0a66c2' },
  newsletter: { nombre: 'Newsletter', color: '#c97e1b' },
  web: { nombre: 'Web', color: '#6d6555' },
};
const ESTADOS = { idea: 'Idea', guion: 'Guion', grabado: 'Grabado', editado: 'Editado', programado: 'Programado', publicado: 'Publicado' };
const METRICAS = { vistas: 'Vistas', likes: 'Me gusta', comentarios: 'Comentarios', guardados: 'Guardados', compartidos: 'Compartidos', seguidores: 'Seguidores nuevos' };
const DIAS_PARA_MEDIR = 7;   // días tras publicar para apuntar los números
const MIN_COMPARAR = 5;      // publicaciones medidas en una plataforma antes de opinar
const MIN_GRUPO = 3;         // publicaciones por grupo (pilar, formato…) para sacar conclusiones

// ---------- Utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hoyISO = () => new Date().toLocaleDateString('sv-SE');           // AAAA-MM-DD en hora local
const fecha = (iso) => iso ? new Date(iso + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) : '—';
const diasDesde = (iso) => Math.floor((new Date(hoyISO() + 'T12:00') - new Date(iso + 'T12:00')) / 864e5);
const num = (n) => n == null || n === '' ? '—' : Number(n).toLocaleString('es-ES');
const mediana = (xs) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const opciones = (obj, sel) => Object.entries(obj).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(typeof v === 'string' ? v : v.nombre)}</option>`).join('');
const chipPlataforma = (p) => `<span class="chip"><span class="punto" style="--c:${PLATAFORMAS[p]?.color}"></span>${esc(PLATAFORMAS[p]?.nombre || p)}</span>`;
const id = () => (crypto.randomUUID?.() || String(Date.now() + Math.random()));

// ---------- Estado ----------
let datos = { piezas: [], ajustes: { objetivoSemanal: 3 } };
let version = 0;
let vista = location.hash.slice(1) || 'resumen';
let filtroPlataforma = '';
let mesVisto = hoyISO().slice(0, 7);
let instagram = { conectado: false };   // estado de la conexión (sin token)

// ---------- API ----------
async function api(ruta, opciones = {}) {
  const r = await fetch(`/api/panel/${ruta}`, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, ...opciones });
  const cuerpo = await r.json().catch(() => ({}));
  return { ok: r.ok, estado: r.status, cuerpo };
}

async function cargar() {
  const r = await api('datos');
  if (r.estado === 401) return muestraEntrada();
  if (!r.ok) return muestraEntrada(r.cuerpo.error || 'No se pudo cargar el panel');
  datos = { piezas: [], ajustes: { objetivoSemanal: 3 }, ...r.cuerpo.datos };
  version = r.cuerpo.version;
  const ig = await api('instagram');
  const cambiado = ig.ok && fusionaInstagram(ig.cuerpo);
  muestraApp();
  if (cambiado) guarda();
}

// ---------- Instagram ----------
// El servidor guarda aparte lo que trae de Instagram; aquí se mezcla con tus piezas:
// actualiza los números de las publicaciones que ya tienes (mismo enlace) y crea una
// pieza por cada publicación nueva. Si borras una pieza importada, no vuelve.
const codigoCorto = (url) => String(url || '').match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel|reels|tv)\/([^/?#]+)/)?.[1] || null;
function fusionaInstagram({ estado, medios = [] }) {
  instagram = estado || { conectado: false };
  return fusionaMedios(medios);
}
function fusionaMedios(medios) {
  if (!medios.length) return false;
  datos.instagram ||= { vistos: [] };
  const vistos = new Set(datos.instagram.vistos);
  const pubs = datos.piezas.flatMap((pieza) => (pieza.publicaciones || []).filter((p) => p.plataforma === 'instagram'));
  let cambiado = false;
  for (const m of medios) {
    const pub = pubs.find((p) => p.igId === m.id || (m.codigo && codigoCorto(p.url) === m.codigo));
    if (pub) {
      const metricas = { ...pub.metricas, ...m.metricas };
      if (pub.igId !== m.id || JSON.stringify(metricas) !== JSON.stringify(pub.metricas)) {
        Object.assign(pub, { igId: m.id, url: pub.url || m.url, fecha: pub.fecha || m.fecha, metricas });
        cambiado = true;
      }
    } else if (!vistos.has(m.id)) {
      datos.piezas.unshift({
        id: id(), titulo: m.titulo || `Instagram · ${fecha(m.fecha)}`, estado: 'publicado', pilar: '', formato: m.formato,
        fecha: m.fecha, gancho: '', notas: '', aprendizaje: '', creada: m.fecha, origen: 'instagram',
        publicaciones: [{ plataforma: 'instagram', fecha: m.fecha, url: m.url, igId: m.id, metricas: m.metricas }],
      });
      cambiado = true;
    }
    if (!vistos.has(m.id)) { vistos.add(m.id); cambiado = true; }
  }
  datos.instagram.vistos = [...vistos];
  return cambiado;
}
// ---- Importar la exportación de Meta Business Suite (Insights → Contenido → Exportar datos) ----
// Columnas en español o inglés; una fila por publicación.
const COLUMNAS_CSV = {
  id: ['identificador de la publicación', 'post id'],
  cuenta: ['nombre de usuario de la cuenta', 'account username'],
  texto: ['descripción', 'description'],
  hora: ['hora de publicación', 'publish time'],
  url: ['enlace permanente', 'permalink'],
  tipo: ['tipo de publicación', 'post type'],
  vistas: ['visualizaciones', 'views'],
  likes: ['me gusta', 'likes'],
  compartidos: ['veces que se ha compartido', 'shares'],
  seguidores: ['seguidores', 'follows'],
  comentarios: ['comentarios', 'comments'],
  guardados: ['veces guardado', 'saves'],
  alcance: ['alcance', 'reach'],
};
function leeCSV(texto) {
  const filas = []; let fila = [], campo = '', comillas = false;
  texto = texto.replace(/^\uFEFF/, '');
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === ',') { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      fila.push(campo); filas.push(fila); fila = []; campo = '';
    } else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter((f) => f.some((x) => x.trim()));
}
// Business Suite exporta la hora en horario del Pacífico (9 h menos que en España)
function fechaDeExportacion(txt) {
  const m = String(txt).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})/);
  if (!m) return '';
  const d = new Date(Date.UTC(+m[3], +m[1] - 1, +m[2], +m[4] + 9, +m[5]));
  return d.toISOString().slice(0, 10);
}
function mediosDeCSV(texto) {
  const filas = leeCSV(texto);
  if (filas.length < 2) throw new Error('El archivo está vacío.');
  const cab = filas[0].map((c) => c.trim().toLowerCase());
  const col = Object.fromEntries(Object.entries(COLUMNAS_CSV).map(([k, nombres]) => [k, cab.findIndex((c) => nombres.includes(c))]));
  if (col.url < 0 || col.vistas < 0) throw new Error('No reconozco el archivo: tiene que ser la exportación de Insights → Contenido de Business Suite.');
  const valor = (f, k) => (col[k] >= 0 ? (f[col[k]] ?? '').trim() : '');
  let filasDatos = filas.slice(1).filter((f) => /instagram\.com/.test(valor(f, 'url')));
  // Solo la cuenta principal (las colaboraciones de otras cuentas se quedan fuera)
  const cuentas = {};
  for (const f of filasDatos) cuentas[valor(f, 'cuenta')] = (cuentas[valor(f, 'cuenta')] || 0) + 1;
  const principal = Object.entries(cuentas).sort((a, b) => b[1] - a[1])[0]?.[0];
  filasDatos = filasDatos.filter((f) => valor(f, 'cuenta') === principal);
  const formato = (t) => /reel/i.test(t) ? 'reel' : /secuencia|carrusel|carousel/i.test(t) ? 'carrusel' : /historia|story/i.test(t) ? 'historia' : /v[ií]deo|video/i.test(t) ? 'video' : 'foto';
  const medios = filasDatos.map((f) => {
    const metricas = {};
    for (const k of ['vistas', 'likes', 'comentarios', 'guardados', 'compartidos', 'seguidores', 'alcance']) {
      const n = valor(f, k).replace(/\./g, '').replace(',', '.');
      if (n !== '' && Number.isFinite(+n)) metricas[k] = +n;
    }
    const linea = valor(f, 'texto').split('\n').map((l) => l.trim()).find(Boolean) || '';
    const url = valor(f, 'url');
    return { id: valor(f, 'id') || codigoCorto(url), fecha: fechaDeExportacion(valor(f, 'hora')), url, codigo: codigoCorto(url),
      titulo: linea.length > 90 ? linea.slice(0, 87).trimEnd() + '…' : linea, formato: formato(valor(f, 'tipo')), metricas };
  });
  return { medios, cuenta: principal };
}
async function importaCSV(archivo) {
  let r;
  try { r = mediosDeCSV(await archivo.text()); } catch (e) { return alert(e.message); }
  if (!r.medios.length) return alert('No hay publicaciones de Instagram en ese archivo.');
  // Cuenta antes qué va a pasar
  const prueba = structuredClone(datos), real = datos;
  datos = prueba; const antes = datos.piezas.length; fusionaMedios(r.medios); const nuevas = datos.piezas.length - antes; datos = real;
  if (!confirm(`@${r.cuenta}: ${r.medios.length} publicaciones.\n· ${r.medios.length - nuevas} ya estaban o se actualizan sus números\n· ${nuevas} piezas nuevas (sin pilar)\n\n¿Importar?`)) return;
  fusionaMedios(r.medios);
  datos.instagram.ultimaImportacion = hoyISO();
  guarda();
  return nuevas;
}
const haceDias = (iso) => { const d = diasDesde(iso); return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`; };
const haceCuanto = (iso) => {
  const min = Math.round((Date.now() - Date.parse(iso)) / 60e3);
  return min < 2 ? 'ahora mismo' : min < 60 ? `hace ${min} min` : min < 1440 ? `hace ${Math.round(min / 60)} h` : `hace ${Math.round(min / 1440)} días`;
};

let temporizador, guardando = false, pendiente = false;
function guarda() {
  pinta();
  marcaGuardado('Sin guardar…');
  clearTimeout(temporizador);
  temporizador = setTimeout(envia, 700);
}
async function envia() {
  if (guardando) { pendiente = true; return; }
  guardando = true; pendiente = false;
  marcaGuardado('Guardando…');
  try {
    const r = await api('datos', { method: 'PUT', body: JSON.stringify({ datos, version }) });
    if (r.ok) { version = r.cuerpo.version; marcaGuardado('Guardado ✓'); }
    else if (r.estado === 409) {
      marcaGuardado('Cambiado en otro dispositivo', true);
      alert('El panel se ha cambiado desde otro dispositivo. Recargo los datos más recientes (lo último que has tocado aquí puede perderse).');
      await cargar();
    } else if (r.estado === 401) { marcaGuardado('Sesión caducada', true); muestraEntrada('Tu sesión ha caducado. Entra de nuevo: lo último no se ha guardado.'); }
    else marcaGuardado('Error al guardar · reintenta', true);
  } catch { marcaGuardado('Sin conexión · reintento…', true); setTimeout(envia, 5000); }
  guardando = false;
  if (pendiente) envia();
}
function marcaGuardado(txt, error = false) { const el = $('[data-guardado]'); el.textContent = txt; el.classList.toggle('error', error); }
addEventListener('beforeunload', (e) => { if (guardando || pendiente || $('[data-guardado]').textContent === 'Sin guardar…') e.preventDefault(); });

// ---------- Entrada ----------
function muestraEntrada(error = '') {
  $('[data-vista-app]').hidden = true;
  $('[data-vista-entrada]').hidden = false;
  $('[data-error-entrar]').textContent = error;
  $('[data-form-entrar] input').focus();
}
$('[data-form-entrar]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const boton = e.target.querySelector('button');
  boton.disabled = true;
  const r = await api('entrar', { method: 'POST', body: JSON.stringify({ clave: e.target.clave.value }) });
  boton.disabled = false;
  if (r.ok) { e.target.reset(); cargar(); }
  else $('[data-error-entrar]').textContent = r.cuerpo.error || 'No se pudo entrar';
});
function muestraApp() {
  $('[data-vista-entrada]').hidden = true;
  $('[data-vista-app]').hidden = false;
  marcaGuardado(version ? 'Guardado ✓' : '');
  pinta();
}

// ---------- Cálculos: ¿qué ha funcionado? ----------
function publicaciones() {
  return datos.piezas.flatMap((p) => (p.publicaciones || []).map((pub) => ({ ...pub, pieza: p })));
}
const medida = (pub) => Number(pub.metricas?.vistas) > 0;
const interaccion = (m) => ((+m.guardados || 0) + (+m.compartidos || 0) + (+m.comentarios || 0)) / (+m.vistas);

/**
 * Puntuación 100 = tu normal en esa plataforma. Combina alcance (vistas frente a tu mediana)
 * e interacción valiosa por vista (guardados + compartidos + comentarios). Es una media
 * geométrica: solo puntúa alto lo que tiene las dos cosas. La interacción se "encoge" hacia
 * tu normal cuando hay pocas vistas, para que 2 guardados en 40 vistas no parezcan un éxito.
 */
function analiza() {
  const pubs = publicaciones();
  const porPlataforma = {};
  for (const p of pubs.filter(medida)) (porPlataforma[p.plataforma] ||= []).push(p);
  const ref = {};
  for (const [pl, lista] of Object.entries(porPlataforma)) {
    ref[pl] = { n: lista.length, vistas: mediana(lista.map((p) => +p.metricas.vistas)), inter: mediana(lista.map((p) => interaccion(p.metricas))) };
  }
  for (const p of pubs) {
    p.puntuacion = null; p.veredicto = medida(p) ? 'datos' : null;
    const r = ref[p.plataforma];
    if (!medida(p) || !r || r.n < MIN_COMPARAR) continue;
    const vistas = +p.metricas.vistas, valiosas = interaccion(p.metricas) * vistas;
    const alcance = r.vistas ? vistas / r.vistas : 1;
    const tasa = r.vistas ? (valiosas + r.inter * r.vistas) / (vistas + r.vistas) : interaccion(p.metricas);
    const inter = r.inter ? tasa / r.inter : 1;
    p.puntuacion = Math.round(100 * Math.sqrt(Math.min(alcance, 10) * Math.min(inter, 10)));
    p.veredicto = p.puntuacion >= 130 ? 'repetir' : p.puntuacion <= 70 ? 'dejar' : 'normal';
  }
  return { pubs, ref };
}
const VEREDICTOS = { repetir: 'Repetir', normal: 'Normal', dejar: 'Dejar', datos: 'Pocos datos' };
const etiquetaVeredicto = (v) => v ? `<span class="veredicto veredicto--${v}">${VEREDICTOS[v]}</span>` : '';

function pendientesDeMedir(pubs) {
  return pubs.filter((p) => p.fecha && p.metricas?.vistas == null && diasDesde(p.fecha) >= DIAS_PARA_MEDIR).sort((a, b) => a.fecha.localeCompare(b.fecha));
}

// ---------- Pintar ----------
function pinta() {
  document.querySelectorAll('[data-ir]').forEach((b) => { if (b.dataset.ir === vista) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const pintores = { resumen: pintaResumen, produccion: pintaProduccion, calendario: pintaCalendario, publicado: pintaPublicado, aprendizajes: pintaAprendizajes };
  $('[data-contenido]').innerHTML = (pintores[vista] || pintaResumen)();
}

function filaPieza(p, meta = '') {
  return `<button class="fila" data-editar="${p.id}"><span class="fila__titulo">${esc(p.titulo || 'Sin título')}</span>${meta}</button>`;
}
function filaPub(p, meta = '') {
  return `<button class="fila" data-editar="${p.pieza.id}">${chipPlataforma(p.plataforma)}<span class="fila__titulo">${esc(p.pieza.titulo || 'Sin título')}</span>${meta}</button>`;
}

function pintaResumen() {
  const { pubs } = analiza();
  const hoy = hoyISO();
  const lunes = new Date(); lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
  const desdeLunes = lunes.toLocaleDateString('sv-SE');
  const semana = new Set(pubs.filter((p) => p.fecha >= desdeLunes && p.fecha <= hoy).map((p) => p.pieza.id)).size;
  const objetivo = Number(datos.ajustes.objetivoSemanal) || 3;
  const anio = hoy.slice(0, 4);
  const delAnio = pubs.filter((p) => p.fecha?.startsWith(anio));
  const porMedir = pendientesDeMedir(pubs);
  const enCamino = datos.piezas.filter((p) => !['idea', 'publicado'].includes(p.estado)).length;
  const ideas = datos.piezas.filter((p) => p.estado === 'idea').length;
  const proximas = datos.piezas.filter((p) => p.estado !== 'publicado' && p.fecha && p.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 6);
  const medidas = pubs.filter((p) => p.puntuacion != null);
  const mejores = [...medidas].sort((a, b) => b.puntuacion - a.puntuacion).slice(0, 3);
  const sinPilar = datos.piezas.filter((p) => p.estado === 'publicado' && !p.pilar);
  const plataformasAnio = Object.entries(delAnio.reduce((acc, p) => ((acc[p.plataforma] = (acc[p.plataforma] || 0) + 1), acc), {})).sort((a, b) => b[1] - a[1]);

  return `
    <div class="titulo-seccion"><div><h2>Resumen</h2><p>Un día a la vez. Lo que toca esta semana y lo que te dicen los números.</p></div>
      ${instagram.conectado
        ? `<button class="estado-ig${instagram.error ? ' estado-ig--error' : ''}" data-ajustes>${chipPlataforma('instagram')} ${instagram.error ? 'Revisa la conexión' : `@${esc(instagram.usuario)} · ${instagram.ultimaSync ? 'sincronizado ' + haceCuanto(instagram.ultimaSync) : 'sin sincronizar'}`}</button>`
        : datos.instagram?.ultimaImportacion
          ? `<button class="estado-ig${diasDesde(datos.instagram.ultimaImportacion) > 30 ? ' estado-ig--error' : ''}" data-ajustes>${chipPlataforma('instagram')} ${diasDesde(datos.instagram.ultimaImportacion) > 30 ? 'Toca importar los números del mes →' : `Importado ${haceDias(datos.instagram.ultimaImportacion)}`}</button>`
          : '<button class="estado-ig" data-ajustes>Importa tus números de Instagram →</button>'}</div>
    <div class="cifras">
      <div class="cifra cifra--negra"><span class="cifra__num">${semana}/${objetivo}</span><span class="cifra__txt">Piezas publicadas esta semana</span>
        <div class="barra-progreso"><i style="width:${Math.min(100, (semana / objetivo) * 100)}%"></i></div></div>
      <div class="cifra ${porMedir.length ? 'cifra--amarilla' : ''}"><span class="cifra__num">${porMedir.length}</span><span class="cifra__txt">Publicaciones esperando sus números (+${DIAS_PARA_MEDIR} días)</span></div>
      <div class="cifra"><span class="cifra__num">${enCamino}</span><span class="cifra__txt">En producción · ${ideas} ideas guardadas</span></div>
      <div class="cifra"><span class="cifra__num">${delAnio.length}</span><span class="cifra__txt">Publicaciones en ${anio}</span></div>
    </div>
    <div class="dos-columnas">
      <section class="bloque"><h3>Apunta los números</h3>
        ${porMedir.length ? `<div class="lista">${porMedir.slice(0, 8).map((p) => filaPub(p, `<span class="fila__meta sin-medir">hace ${diasDesde(p.fecha)} días</span>`)).join('')}</div>`
          : `<p class="vacio">Nada pendiente. Cuando una publicación cumpla ${DIAS_PARA_MEDIR} días, aparecerá aquí.</p>`}
      </section>
      <section class="bloque"><h3>Próximo en el calendario</h3>
        ${proximas.length ? `<div class="lista">${proximas.map((p) => filaPieza(p, `<span class="chip">${ESTADOS[p.estado]}</span><span class="fila__meta">${fecha(p.fecha)}</span>`)).join('')}</div>`
          : '<p class="vacio">No hay nada con fecha. Ponle fecha a una pieza en Producción.</p>'}
      </section>
      <section class="bloque"><h3>Lo que mejor ha funcionado</h3>
        ${mejores.length ? `<div class="lista">${mejores.map((p) => filaPub(p, `${etiquetaVeredicto(p.veredicto)}<span class="fila__meta">${p.puntuacion}</span>`)).join('')}</div>`
          : `<p class="vacio">Con ${MIN_COMPARAR} publicaciones medidas en una plataforma empiezo a compararlas.</p>`}
      </section>
      ${sinPilar.length ? `<section class="bloque"><h3>Ponles pilar (${sinPilar.length})</h3>
        <p class="ayuda" style="margin:-4px 0 10px">Sin pilar no puedo decirte qué tema funciona. Un clic en cada una.</p>
        <div class="lista">${sinPilar.slice(0, 6).map((p) => filaPieza(p, `<span class="fila__meta">${fecha(p.fecha)}</span>`)).join('')}</div></section>` : ''}
      <section class="bloque"><h3>Dónde has publicado en ${anio}</h3>
        ${plataformasAnio.length ? `<div class="lista">${plataformasAnio.map(([pl, n]) => `<div class="fila">${chipPlataforma(pl)}<span class="fila__titulo"></span><span class="fila__meta">${n}</span></div>`).join('')}</div>`
          : '<p class="vacio">Todavía nada publicado este año.</p>'}
      </section>
    </div>`;
}

function pintaProduccion() {
  const columnas = Object.entries(ESTADOS).map(([k, nombre]) => {
    let piezas = datos.piezas.filter((p) => p.estado === k);
    piezas.sort((a, b) => (a.fecha || '9999').localeCompare(b.fecha || '9999') || (b.creada || '').localeCompare(a.creada || ''));
    const total = piezas.length;
    if (k === 'publicado') piezas = piezas.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')).slice(0, 6);
    const orden = Object.keys(ESTADOS), i = orden.indexOf(k);
    return `<section class="columna" data-columna="${k}">
      <div class="columna__cabeza"><span>${nombre}</span><span>${total}</span></div>
      ${k === 'idea' ? '<form class="alta-rapida" data-alta-rapida><input name="titulo" placeholder="Nueva idea… (Enter)" aria-label="Nueva idea"></form>' : ''}
      ${piezas.map((p) => `<article class="tarjeta" draggable="true" data-arrastrar="${p.id}">
        <button class="enlace-fila tarjeta__titulo" data-editar="${p.id}">${esc(p.titulo || 'Sin título')}</button>
        <div class="tarjeta__pie">${p.pilar ? `<span class="chip">${PILARES[p.pilar]}</span>` : ''}${p.formato ? `<span class="chip">${FORMATOS[p.formato]}</span>` : ''}${p.fecha ? `<span class="chip">📅 ${fecha(p.fecha)}</span>` : ''}
          ${(p.publicaciones || []).map((x) => `<span class="punto" title="${PLATAFORMAS[x.plataforma]?.nombre}" style="--c:${PLATAFORMAS[x.plataforma]?.color}"></span>`).join('')}</div>
        <div class="tarjeta__mover">${i > 0 ? `<button data-mover="${p.id}" data-a="${orden[i - 1]}" aria-label="Volver a ${ESTADOS[orden[i - 1]]}">‹</button>` : ''}${i < orden.length - 1 ? `<button data-mover="${p.id}" data-a="${orden[i + 1]}" aria-label="Pasar a ${ESTADOS[orden[i + 1]]}">›</button>` : ''}</div>
      </article>`).join('')}
      ${k === 'publicado' && total > piezas.length ? `<button class="boton boton--borde boton--s" data-ir="publicado">Ver las ${total}</button>` : ''}
    </section>`;
  }).join('');
  return `<div class="titulo-seccion"><div><h2>Producción</h2><p>De la idea a publicado. Arrastra las tarjetas o usa ‹ ›. Al llegar a “Publicado” apunta dónde ha salido.</p></div></div>
    <div class="tablero">${columnas}</div>`;
}

function pintaCalendario() {
  const [a, m] = mesVisto.split('-').map(Number);
  const primero = new Date(a, m - 1, 1);
  const inicio = new Date(primero); inicio.setDate(1 - ((primero.getDay() + 6) % 7));
  const eventos = {};
  for (const p of datos.piezas) {
    if (p.estado !== 'publicado' && p.fecha) (eventos[p.fecha] ||= []).push({ pieza: p, plan: true });
    for (const pub of p.publicaciones || []) if (pub.fecha) (eventos[pub.fecha] ||= []).push({ pieza: p, plataforma: pub.plataforma });
  }
  const hoy = hoyISO();
  let celdas = '';
  for (let i = 0; i < 42; i++) {
    const d = new Date(inicio); d.setDate(inicio.getDate() + i);
    const iso = d.toLocaleDateString('sv-SE');
    const fuera = d.getMonth() !== m - 1;
    if (i % 7 === 0 && i > 0 && d > primero && fuera) break;   // la semana empieza ya en el mes siguiente
    celdas += `<div class="dia${fuera ? ' dia--fuera' : ''}${iso === hoy ? ' dia--hoy' : ''}" data-dia="${iso}">
      <span class="dia__num">${d.getDate()}</span>
      ${(eventos[iso] || []).map((e) => `<button class="evento${e.plan ? ' evento--plan' : ''}" data-editar="${e.pieza.id}" title="${esc(e.pieza.titulo)}">
        ${e.plan ? '○' : `<span class="punto" style="--c:${PLATAFORMAS[e.plataforma]?.color}"></span>`}<span class="txt">${esc(e.pieza.titulo || 'Sin título')}</span></button>`).join('')}
    </div>`;
  }
  const nombreMes = primero.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, (c) => c.toUpperCase());
  return `<div class="titulo-seccion"><div><h2>Calendario</h2><p>○ planificado · ● publicado (color = plataforma). Doble clic en un día para crear una pieza con esa fecha.</p></div>
      <div class="nav-mes"><button class="boton boton--borde boton--s" data-mes="-1" aria-label="Mes anterior">‹</button><strong>${nombreMes}</strong><button class="boton boton--borde boton--s" data-mes="1" aria-label="Mes siguiente">›</button><button class="boton boton--s" data-mes="0">Hoy</button></div></div>
    <div class="mes">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => `<span class="mes__dia-semana">${d}</span>`).join('')}${celdas}</div>`;
}

function pintaPublicado() {
  const { pubs } = analiza();
  const usadas = [...new Set(pubs.map((p) => p.plataforma))];
  const lista = pubs.filter((p) => !filtroPlataforma || p.plataforma === filtroPlataforma).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  const filas = lista.map((p) => `<tr>
      <td>${fecha(p.fecha)}</td>
      <td><button class="enlace-fila" data-editar="${p.pieza.id}">${esc(p.pieza.titulo || 'Sin título')}</button></td>
      <td>${chipPlataforma(p.plataforma)}</td>
      <td>${p.pieza.formato ? FORMATOS[p.pieza.formato] : '—'}</td>
      ${medida(p) ? Object.keys(METRICAS).map((k) => `<td class="num">${num(p.metricas[k])}</td>`).join('')
        : `<td colspan="${Object.keys(METRICAS).length}" class="${p.fecha && diasDesde(p.fecha) >= DIAS_PARA_MEDIR ? 'sin-medir' : ''}">${p.fecha && diasDesde(p.fecha) >= DIAS_PARA_MEDIR ? 'Toca apuntar los números' : `Se mide a los ${DIAS_PARA_MEDIR} días`}</td>`}
      <td class="num">${p.puntuacion ?? '—'}</td>
      <td>${etiquetaVeredicto(p.veredicto)}</td>
      <td>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir publicación">↗</a>` : ''}</td>
    </tr>`).join('');
  return `<div class="titulo-seccion"><div><h2>Publicado</h2><p>Todo lo que está fuera y dónde. Puntuación 100 = tu normal en esa plataforma.</p></div></div>
    <div class="filtros"><button data-filtro="" aria-pressed="${!filtroPlataforma}">Todas (${pubs.length})</button>
      ${usadas.map((pl) => `<button data-filtro="${pl}" aria-pressed="${filtroPlataforma === pl}"><span class="punto" style="--c:${PLATAFORMAS[pl]?.color}"></span>${PLATAFORMAS[pl]?.nombre} (${pubs.filter((p) => p.plataforma === pl).length})</button>`).join('')}</div>
    ${lista.length ? `<div class="tabla-envoltorio"><table>
      <thead><tr><th>Fecha</th><th>Pieza</th><th>Plataforma</th><th>Formato</th>${Object.values(METRICAS).map((m) => `<th class="num">${m}</th>`).join('')}<th class="num">Punt.</th><th>Veredicto</th><th></th></tr></thead>
      <tbody>${filas}</tbody></table></div>` : '<p class="vacio">Aún no hay publicaciones. Cuando una pieza salga, ábrela y añade dónde se ha publicado.</p>'}`;
}

function pintaAprendizajes() {
  const { pubs, ref } = analiza();
  const puntuadas = pubs.filter((p) => p.puntuacion != null);
  const grupo = (titulo, clave, nombres) => {
    const g = {};
    for (const p of puntuadas) { const k = clave(p); if (k) (g[k] ||= []).push(p.puntuacion); }
    const filas = Object.entries(g).map(([k, xs]) => ({ k, n: xs.length, med: mediana(xs) })).sort((a, b) => b.med - a.med);
    if (!filas.length) return '';
    return `<section class="bloque"><h3>${titulo}</h3><div class="comparativa">${filas.map((f) => {
      const ancho = Math.min(100, f.med / 2);   // 100 de puntuación = mitad de la barra
      const fiable = f.n >= MIN_GRUPO;
      return `<div class="comp"><span>${esc(nombres[f.k]?.nombre || nombres[f.k] || f.k)}</span>
        <span class="comp__barra" title="Mediana ${Math.round(f.med)}"><i class="${f.med >= 100 ? 'arriba' : ''}" style="width:${ancho}%;opacity:${fiable ? 1 : 0.35}"></i></span>
        <span class="comp__n">${Math.round(f.med)} · ${f.n}${fiable ? '' : '*'}</span></div>`;
    }).join('')}</div></section>`;
  };
  const repetir = puntuadas.filter((p) => p.veredicto === 'repetir').sort((a, b) => b.puntuacion - a.puntuacion).slice(0, 6);
  const dejar = puntuadas.filter((p) => p.veredicto === 'dejar').sort((a, b) => a.puntuacion - b.puntuacion).slice(0, 6);
  const faltan = Object.entries(PLATAFORMAS).map(([pl, d]) => ({ pl, d, n: ref[pl]?.n || 0 })).filter((x) => x.n > 0 && x.n < MIN_COMPARAR);
  const filaAprendizaje = (p) => `<button class="fila" data-editar="${p.pieza.id}">${chipPlataforma(p.plataforma)}<span class="fila__titulo">${esc(p.pieza.titulo)}${p.pieza.aprendizaje ? `<br><span class="aprendizaje">${esc(p.pieza.aprendizaje)}</span>` : ''}</span><span class="fila__meta">${p.puntuacion}</span></button>`;

  if (!puntuadas.length) {
    return `<div class="titulo-seccion"><div><h2>Qué funciona</h2><p>Aquí verás qué pilares, formatos y plataformas rinden por encima de tu normal.</p></div></div>
      <p class="vacio">Necesito al menos ${MIN_COMPARAR} publicaciones medidas en una misma plataforma para compararlas sin engañarte.
      ${faltan.length ? `<br><br>Vas así: ${faltan.map((x) => `${x.d.nombre} ${x.n}/${MIN_COMPARAR}`).join(' · ')}` : ''}</p>`;
  }
  return `<div class="titulo-seccion"><div><h2>Qué funciona</h2><p>Comparado con tu normal en cada plataforma (la línea = 100). Combina alcance (vistas) e interacción que importa (guardados + compartidos + comentarios por vista): solo puntúa alto lo que tiene las dos.</p></div></div>
    <p class="leyenda">Número = mediana de la puntuación · cuántas publicaciones. * = menos de ${MIN_GRUPO}: todavía es casualidad, no conclusión.</p>
    <div class="dos-columnas">
      ${grupo('Por pilar', (p) => p.pieza.pilar, PILARES)}
      ${grupo('Por formato', (p) => p.pieza.formato, FORMATOS)}
      ${grupo('Por día de la semana', (p) => p.fecha && ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][new Date(p.fecha + 'T12:00').getDay()], {})}
    </div>
    <div class="dos-columnas">
      <section class="bloque"><h3>Repetir</h3>${repetir.length ? `<div class="lista">${repetir.map(filaAprendizaje).join('')}</div>` : '<p class="vacio">Nada destaca todavía (≥130).</p>'}</section>
      <section class="bloque"><h3>Dejarlo ahí</h3>${dejar.length ? `<div class="lista">${dejar.map(filaAprendizaje).join('')}</div>` : '<p class="vacio">Nada por debajo de 70.</p>'}</section>
    </div>
    <p class="nota bloque">Ojo: una pieza que funciona en una plataforma puede no funcionar en otra. Compara siempre contra tu normal en esa plataforma, no contra los números de otros creadores. Y escribe en cada pieza “qué aprendí”: es lo que de verdad repetirás.</p>`;
}

// ---------- Editor de pieza ----------
function abreEditor(pieza) {
  const nueva = !pieza;
  pieza = structuredClone(pieza || { id: id(), titulo: '', estado: 'idea', creada: hoyISO(), publicaciones: [] });
  const dlg = $('[data-editor]');
  const pintaPublicaciones = () => (pieza.publicaciones || []).map((p, i) => `
    <div class="publicacion" data-pub="${i}">
      <div class="publicacion__cabeza">
        <label class="campo"><span>Plataforma</span><select name="plataforma">${opciones(PLATAFORMAS, p.plataforma)}</select></label>
        <label class="campo"><span>Fecha</span><input type="date" name="fecha" value="${esc(p.fecha)}"></label>
        <label class="campo" style="flex:2"><span>Enlace</span><input type="url" name="url" value="${esc(p.url)}" placeholder="https://…"></label>
        <button type="button" class="boton boton--peligro boton--s" data-quitar-pub="${i}">Quitar</button>
      </div>
      <div class="metricas">${Object.entries(METRICAS).map(([k, n]) => `<label class="campo"><span>${n}</span><input type="number" min="0" inputmode="numeric" name="m-${k}" value="${p.metricas?.[k] ?? ''}"></label>`).join('')}</div>
      <p class="ayuda">${p.igId ? 'Estos números llegan solos desde Instagram cada noche (si los cambias, la próxima sincronización los sobrescribe).' : `Apunta los números a los ${DIAS_PARA_MEDIR} días de publicar (Vistas = reproducciones o alcance; usa siempre el mismo en cada plataforma).`}</p>
    </div>`).join('');

  dlg.innerHTML = `<form method="dialog" data-form-pieza>
    <div class="editor__cabeza"><h2>${nueva ? 'Nueva pieza' : 'Editar pieza'}</h2><button type="button" class="boton-icono" data-cerrar aria-label="Cerrar">✕</button></div>
    <label class="campo"><span>Título / idea</span><input name="titulo" required value="${esc(pieza.titulo)}" placeholder="Ej.: Por qué corrí la maratón con dudas"></label>
    <div class="rejilla">
      <label class="campo"><span>Estado</span><select name="estado">${opciones(ESTADOS, pieza.estado)}</select></label>
      <label class="campo"><span>Pilar</span><select name="pilar"><option value="">—</option>${opciones(PILARES, pieza.pilar)}</select></label>
      <label class="campo"><span>Formato</span><select name="formato"><option value="">—</option>${opciones(FORMATOS, pieza.formato)}</select></label>
      <label class="campo"><span>Fecha prevista</span><input type="date" name="fecha" value="${esc(pieza.fecha)}"></label>
    </div>
    <label class="campo"><span>Gancho (la primera frase / los primeros 3 segundos)</span><input name="gancho" value="${esc(pieza.gancho)}"></label>
    <label class="campo"><span>Guion / notas</span><textarea name="notas">${esc(pieza.notas)}</textarea></label>
    <div class="bloque" style="margin-top:4px">
      <div class="titulo-seccion" style="margin-bottom:10px"><h3 style="margin:0;font-size:.85rem;text-transform:uppercase;letter-spacing:.08em">Dónde se ha publicado</h3>
        <button type="button" class="boton boton--claro boton--s" data-anadir-pub>+ Añadir plataforma</button></div>
      <div class="lista" data-publicaciones>${pintaPublicaciones() || '<p class="ayuda">Todavía en ninguna. Añade cada plataforma donde salga (la misma pieza puede ir a varias).</p>'}</div>
    </div>
    <label class="campo"><span>Qué aprendí (lo rellenas al medir)</span><textarea name="aprendizaje" placeholder="Ej.: el gancho con la cifra (3:07) enganchó; el final fue largo">${esc(pieza.aprendizaje)}</textarea></label>
    <div class="editor__pie">
      ${nueva ? '<span></span>' : '<button type="button" class="boton boton--peligro boton--s" data-borrar>Borrar pieza</button>'}
      <div style="display:flex;gap:8px"><button type="button" class="boton boton--borde boton--s" data-cerrar>Cancelar</button><button class="boton boton--s">Guardar</button></div>
    </div>
  </form>`;

  const form = $('[data-form-pieza]', dlg);
  // Lee el formulario → pieza (también antes de añadir/quitar publicaciones, para no perder lo escrito)
  const lee = () => {
    const f = new FormData(form);
    for (const k of ['titulo', 'estado', 'pilar', 'formato', 'fecha', 'gancho', 'notas', 'aprendizaje']) pieza[k] = (f.get(k) || '').trim();
    pieza.publicaciones = [...form.querySelectorAll('[data-pub]')].map((el, i) => {
      const v = (n) => el.querySelector(`[name="${n}"]`).value.trim();
      const antes = pieza.publicaciones?.[i] || {};
      const metricas = { ...antes.metricas };   // conserva datos extra (p. ej. alcance de Instagram)
      for (const k of Object.keys(METRICAS)) { const x = v(`m-${k}`); if (x !== '') metricas[k] = Math.max(0, Number(x)); else delete metricas[k]; }
      return { ...antes, plataforma: v('plataforma'), fecha: v('fecha'), url: v('url'), metricas };
    });
  };
  const refresca = () => { $('[data-publicaciones]', dlg).innerHTML = pintaPublicaciones() || '<p class="ayuda">Todavía en ninguna.</p>'; };

  dlg.onclick = (e) => {
    if (e.target === dlg || e.target.closest('[data-cerrar]')) return dlg.close();
    if (e.target.closest('[data-anadir-pub]')) {
      lee();
      const usadas = new Set(pieza.publicaciones.map((p) => p.plataforma));
      pieza.publicaciones.push({ plataforma: Object.keys(PLATAFORMAS).find((p) => !usadas.has(p)) || 'instagram', fecha: hoyISO(), url: '', metricas: {} });
      refresca();
    }
    const q = e.target.closest('[data-quitar-pub]');
    if (q) { lee(); pieza.publicaciones.splice(+q.dataset.quitarPub, 1); refresca(); }
    if (e.target.closest('[data-borrar]') && confirm(`¿Borrar “${pieza.titulo}”? No se puede deshacer (salvo desde una copia diaria).`)) {
      datos.piezas = datos.piezas.filter((p) => p.id !== pieza.id);
      dlg.close(); guarda();
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    lee();
    if (pieza.publicaciones.length && pieza.estado !== 'publicado' && pieza.publicaciones.some((p) => p.fecha && p.fecha <= hoyISO())) pieza.estado = 'publicado';
    const i = datos.piezas.findIndex((p) => p.id === pieza.id);
    if (i >= 0) datos.piezas[i] = pieza; else datos.piezas.unshift(pieza);
    dlg.close(); guarda();
  };
  dlg.showModal();
  if (nueva) form.titulo.focus();
}

// ---------- Ajustes ----------
function abreAjustes() {
  const dlg = $('[data-dialogo-ajustes]');
  dlg.innerHTML = `<form method="dialog" data-form-ajustes>
    <div class="editor__cabeza"><h2>Ajustes</h2><button type="button" class="boton-icono" data-cerrar aria-label="Cerrar">✕</button></div>
    <label class="campo"><span>Objetivo de piezas por semana</span><input type="number" min="1" max="30" name="objetivo" value="${datos.ajustes.objetivoSemanal || 3}"></label>
    <div class="bloque" style="margin-top:0" data-bloque-ig>${bloqueInstagram()}</div>
    <div class="bloque" style="margin-top:0"><h3>Copias de seguridad</h3>
      <p class="ayuda" style="margin:0 0 10px">Cada día que guardas se hace una copia automática. También puedes descargar todo en un archivo.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="boton boton--borde boton--s" data-exportar>Descargar copia (.json)</button>
      <label class="boton boton--borde boton--s">Importar copia<input type="file" accept="application/json" data-importar hidden></label></div>
      <div data-copias class="lista" style="margin-top:10px"></div></div>
    <div class="editor__pie"><button type="button" class="boton boton--borde boton--s" data-salir>Cerrar sesión</button><button class="boton boton--s">Guardar</button></div>
  </form>`;
  const form = $('[data-form-ajustes]', dlg);
  api('copias').then((r) => {
    if (!r.ok) return;
    $('[data-copias]', dlg).innerHTML = r.cuerpo.copias.slice(0, 7).map((c) => `<button type="button" class="fila" data-restaurar="${c}"><span class="fila__titulo">Copia del ${fecha(c)}</span><span class="fila__meta">Restaurar</span></button>`).join('');
  });
  dlg.onclick = async (e) => {
    if (e.target === dlg || e.target.closest('[data-cerrar]')) return dlg.close();
    const accionIg = e.target.closest('[data-ig]')?.dataset.ig;
    if (accionIg) return accionInstagram(accionIg, dlg);
    if (e.target.closest('[data-salir]')) { await api('salir', { method: 'POST' }); dlg.close(); muestraEntrada(); }
    if (e.target.closest('[data-exportar]')) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }));
      a.download = `panel-km0-${hoyISO()}.json`; a.click();
    }
    const r = e.target.closest('[data-restaurar]');
    if (r && confirm(`¿Volver a la copia del ${fecha(r.dataset.restaurar)}? Lo de después se pierde (descarga antes una copia si dudas).`)) {
      const c = await api(`copias/${r.dataset.restaurar}`);
      if (c.ok) { datos = c.cuerpo.datos; dlg.close(); guarda(); }
    }
  };
  dlg.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-importar-csv]')) return;
    const nuevas = await importaCSV(e.target.files[0]);
    e.target.value = '';
    if (nuevas != null) $('[data-bloque-ig]', dlg).innerHTML = bloqueInstagram(`Importado${nuevas ? `: ${nuevas} piezas nuevas. Ponles pilar desde el Resumen` : ''}.`);
  });
  $('[data-importar]', dlg).onchange = async (e) => {
    try {
      const nuevo = JSON.parse(await e.target.files[0].text());
      if (!Array.isArray(nuevo.piezas)) throw new Error();
      if (confirm(`Importar ${nuevo.piezas.length} piezas y sustituir las actuales?`)) { datos = nuevo; dlg.close(); guarda(); }
    } catch { alert('Ese archivo no es una copia del panel.'); }
  };
  form.onsubmit = (e) => { e.preventDefault(); datos.ajustes.objetivoSemanal = Math.max(1, +form.objetivo.value || 3); dlg.close(); guarda(); };
  dlg.showModal();
}

function bloqueInstagram(mensaje = '') {
  const aviso = mensaje ? `<p class="ayuda ig-mensaje">${esc(mensaje)}</p>` : '';
  const ultima = datos.instagram?.ultimaImportacion;
  if (!instagram.conectado) return `<h3>Instagram</h3>
    <p class="ayuda" style="margin:0 0 10px">Una vez al mes: Business Suite → <strong>Insights → Contenido</strong> → elige Instagram y “Este año” → <strong>Exportar datos</strong> → descarga el archivo y súbelo aquí. Actualiza los números y añade lo nuevo, sin duplicar.</p>
    <label class="boton boton--s">Importar exportación (.csv)<input type="file" accept=".csv,text/csv" data-importar-csv hidden></label>
    ${ultima ? `<p class="ayuda" style="margin:8px 0 0">Última importación: ${fecha(ultima)} (${haceDias(ultima)}).</p>` : ''}
    <details style="margin-top:12px"><summary class="ayuda" style="cursor:pointer">Opción automática (requiere app de Meta for Developers)</summary>
      <p class="ayuda" style="margin:8px 0 10px">Pega el token de tu app (Instagram → <em>Generar token</em>). Se guarda solo en el servidor y cada noche trae los números.</p>
      <label class="campo"><span>Token de acceso</span><input type="password" autocomplete="off" spellcheck="false" data-ig-token placeholder="IGAA…"></label>
      <button type="button" class="boton boton--borde boton--s" data-ig="conectar" style="margin-top:8px">Conectar</button></details>${aviso}`;
  return `<h3>Instagram</h3>
    <div class="fila">${chipPlataforma('instagram')}<span class="fila__titulo">@${esc(instagram.usuario)}</span>
      <span class="fila__meta">${instagram.ultimaSync ? 'Sincronizado ' + haceCuanto(instagram.ultimaSync) : 'Sin sincronizar'}</span></div>
    ${instagram.error ? `<p class="ayuda" style="color:var(--c-peligro,#b3261e)">${esc(instagram.error)}</p>` : ''}
    <p class="ayuda" style="margin:8px 0 10px">Cada noche traigo tus últimas 50 publicaciones y sus números. El acceso se renueva solo${instagram.caduca ? ` (válido hasta el ${fecha(instagram.caduca.slice(0, 10))})` : ''}.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="boton boton--s" data-ig="sincronizar">Sincronizar ahora</button>
    <button type="button" class="boton boton--borde boton--s" data-ig="desconectar">Desconectar</button></div>${aviso}`;
}
async function accionInstagram(accion, dlg) {
  const bloque = $('[data-bloque-ig]', dlg);
  if (accion === 'desconectar' && !confirm('¿Desconectar Instagram? Tus piezas y números se quedan; solo dejan de actualizarse.')) return;
  const cuerpo = accion === 'conectar' ? { token: $('[data-ig-token]', bloque).value } : {};
  bloque.querySelectorAll('button').forEach((b) => (b.disabled = true));
  bloque.insertAdjacentHTML('beforeend', '<p class="ayuda ig-mensaje">Hablando con Instagram…</p>');
  // Primero guarda lo pendiente, para que la mezcla parta de lo último
  clearTimeout(temporizador);
  if ($('[data-guardado]').textContent === 'Sin guardar…') await envia();
  const r = await api(`instagram/${accion}`, { method: 'POST', body: JSON.stringify(cuerpo) });
  let mensaje = '';
  if (r.ok) {
    const antes = datos.piezas.length;
    const cambiado = fusionaInstagram(r.cuerpo);
    const nuevas = datos.piezas.length - antes;
    if (cambiado) guarda(); else pinta();
    mensaje = accion === 'desconectar' ? 'Desconectado.' : r.cuerpo.sinCambios ? 'Ya estaba al día (espera unos minutos entre sincronizaciones).'
      : `Listo: ${r.cuerpo.medios.length} publicaciones leídas${nuevas ? `, ${nuevas} piezas nuevas (ponles pilar en el Resumen)` : ''}.`;
  } else if (r.estado === 401) return muestraEntrada('Tu sesión ha caducado.');
  else { mensaje = r.cuerpo.error || 'No se pudo conectar con Instagram'; const e = await api('instagram'); if (e.ok) instagram = e.cuerpo.estado; }
  bloque.innerHTML = bloqueInstagram(mensaje);
}

// ---------- Eventos ----------
document.addEventListener('click', (e) => {
  const ir = e.target.closest('[data-ir]');
  if (ir) { vista = ir.dataset.ir; history.replaceState(null, '', '#' + vista); pinta(); scrollTo(0, 0); return; }
  const ed = e.target.closest('[data-editar]');
  if (ed && !e.target.closest('dialog')) return abreEditor(datos.piezas.find((p) => p.id === ed.dataset.editar));
  if (e.target.closest('[data-nueva]')) return abreEditor();
  if (e.target.closest('[data-ajustes]')) return abreAjustes();
  const mv = e.target.closest('[data-mover]');
  if (mv) return mueve(mv.dataset.mover, mv.dataset.a);
  const f = e.target.closest('[data-filtro]');
  if (f) { filtroPlataforma = f.dataset.filtro; return pinta(); }
  const mes = e.target.closest('[data-mes]');
  if (mes) {
    const d = +mes.dataset.mes;
    if (!d) mesVisto = hoyISO().slice(0, 7);
    else { const [a, m] = mesVisto.split('-').map(Number); mesVisto = new Date(a, m - 1 + d, 1).toLocaleDateString('sv-SE').slice(0, 7); }
    return pinta();
  }
});
document.addEventListener('dblclick', (e) => {
  const dia = e.target.closest('[data-dia]');
  if (dia && !e.target.closest('[data-editar]')) abreEditor({ id: id(), titulo: '', estado: 'idea', creada: hoyISO(), fecha: dia.dataset.dia, publicaciones: [] });
});
document.addEventListener('submit', (e) => {
  if (!e.target.matches('[data-alta-rapida]')) return;
  e.preventDefault();
  const titulo = e.target.titulo.value.trim();
  if (!titulo) return;
  datos.piezas.unshift({ id: id(), titulo, estado: 'idea', creada: hoyISO(), publicaciones: [] });
  guarda();
  $('[data-alta-rapida] input')?.focus();
});

function mueve(idPieza, estado) {
  const p = datos.piezas.find((x) => x.id === idPieza);
  if (!p || p.estado === estado) return;
  p.estado = estado;
  guarda();
  if (estado === 'publicado' && !(p.publicaciones || []).length) abreEditor(p);   // ¿dónde ha salido?
}

// Arrastrar y soltar entre columnas
document.addEventListener('dragstart', (e) => { const t = e.target.closest?.('[data-arrastrar]'); if (t) e.dataTransfer.setData('text/plain', t.dataset.arrastrar); });
document.addEventListener('dragover', (e) => { const c = e.target.closest?.('[data-columna]'); if (c) { e.preventDefault(); c.classList.add('sobre'); } });
document.addEventListener('dragleave', (e) => e.target.closest?.('[data-columna]')?.classList.remove('sobre'));
document.addEventListener('drop', (e) => {
  const c = e.target.closest?.('[data-columna]');
  if (!c) return;
  e.preventDefault(); c.classList.remove('sobre');
  mueve(e.dataTransfer.getData('text/plain'), c.dataset.columna);
});

addEventListener('hashchange', () => { vista = location.hash.slice(1) || 'resumen'; pinta(); });

cargar();
