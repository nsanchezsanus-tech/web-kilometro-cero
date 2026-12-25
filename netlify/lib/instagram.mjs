/**
 * INSTAGRAM → PANEL (Instagram API with Instagram Login, graph.instagram.com)
 * --------------------------------------------------------------------------
 * Trae tus publicaciones y sus números para que no tengas que apuntarlos a mano.
 *
 *  - La conexión (token, usuario, fechas) vive en el blob `instagram/conexion`.
 *    El token NUNCA sale hacia el navegador.
 *  - Los números se guardan aparte, en `instagram/medios`. El panel los mezcla
 *    con tus piezas al abrirse; así la sincronización nunca pisa lo que editas.
 *  - El token dura 60 días y se renueva solo (cada 5 días, si tiene más de 24 h).
 *
 * Requisitos en Instagram/Meta: cuenta profesional (creador o empresa) y un token
 * con los permisos instagram_business_basic + instagram_business_manage_insights.
 * Paso a paso en docs/LEEME.md → "Conectar Instagram".
 */

const BASE = 'https://graph.instagram.com';
const MAX_MEDIOS = 50;            // últimas publicaciones que se leen
const DIAS_ACTUALIZAR = 60;       // las más recientes se vuelven a medir cada día
const RENOVAR_CADA = 5 * 864e5;   // ms entre renovaciones del token
const ESPERA_MANUAL = 10 * 60e3;  // ms mínimos entre sincronizaciones a mano

// Métricas por tipo. Si Meta rechaza alguna, se piden una a una y se salta la que falle.
const METRICAS = {
  REELS: ['views', 'reach', 'likes', 'comments', 'saved', 'shares'],
  FEED: ['views', 'reach', 'likes', 'comments', 'saved', 'shares', 'follows'],
};
// Nombre en Meta → nombre en el panel
const A_PANEL = { views: 'vistas', likes: 'likes', comments: 'comentarios', saved: 'guardados', shares: 'compartidos', follows: 'seguidores' };

export class ErrorInstagram extends Error {
  constructor(mensaje, { tokenMalo = false, codigo } = {}) { super(mensaje); this.tokenMalo = tokenMalo; this.codigo = codigo; }
}

async function llamar(fetchFn, ruta, params, token) {
  const url = new URL(BASE + ruta);
  for (const [k, v] of Object.entries({ ...params, access_token: token })) url.searchParams.set(k, v);
  let r;
  try { r = await fetchFn(url, { headers: { Accept: 'application/json' } }); }
  catch { throw new ErrorInstagram('No se pudo contactar con Instagram'); }
  const cuerpo = await r.json().catch(() => ({}));
  if (!r.ok || cuerpo.error) {
    const e = cuerpo.error || {};
    // 190 = token caducado o revocado
    throw new ErrorInstagram(e.message || `Instagram respondió ${r.status}`, { tokenMalo: e.code === 190, codigo: e.code });
  }
  return cuerpo;
}

const leeJSON = async (store, k, defecto) => { const t = await store.get(k); return t ? JSON.parse(t) : defecto; };

/** Lo que el navegador puede ver de la conexión (sin token). */
export function estadoPublico(conexion, medios) {
  if (!conexion?.token) return { conectado: false };
  return {
    conectado: true,
    usuario: conexion.usuario,
    tipoCuenta: conexion.tipoCuenta,
    caduca: conexion.caduca || null,
    ultimaSync: medios?.actualizado || null,
    error: conexion.error || null,
  };
}

const codigoCorto = (url) => String(url || '').match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel|reels|tv)\/([^/?#]+)/)?.[1] || null;

function formatoDe(m) {
  if (m.media_product_type === 'REELS') return 'reel';
  if (m.media_product_type === 'STORY') return 'historia';
  return { CAROUSEL_ALBUM: 'carrusel', IMAGE: 'foto', VIDEO: 'video' }[m.media_type] || 'foto';
}

function tituloDe(m) {
  const linea = String(m.caption || '').split('\n').map((l) => l.trim()).find(Boolean) || '';
  return linea.length > 90 ? linea.slice(0, 87).trimEnd() + '…' : linea;
}

async function metricasDe(fetchFn, medio, token) {
  const lista = METRICAS[medio.media_product_type] || METRICAS.FEED;
  const valores = {};
  const guarda = (datos) => { for (const d of datos || []) valores[d.name] = d.values?.[0]?.value ?? d.total_value?.value; };
  try {
    guarda((await llamar(fetchFn, `/${medio.id}/insights`, { metric: lista.join(',') }, token)).data);
  } catch (e) {
    if (e.tokenMalo) throw e;
    for (const m of lista) {           // alguna métrica no vale para este tipo: de una en una
      try { guarda((await llamar(fetchFn, `/${medio.id}/insights`, { metric: m }, token)).data); }
      catch (e2) { if (e2.tokenMalo) throw e2; }
    }
  }
  const metricas = {};
  for (const [meta, panel] of Object.entries(A_PANEL)) if (Number.isFinite(+valores[meta]) && valores[meta] !== undefined) metricas[panel] = +valores[meta];
  // Vistas = reproducciones/visualizaciones. Si Meta aún no da "views" para ese tipo, usa el alcance.
  if (metricas.vistas == null && Number.isFinite(+valores.reach) && valores.reach !== undefined) metricas.vistas = +valores.reach;
  if (metricas.likes == null && Number.isFinite(medio.like_count)) metricas.likes = medio.like_count;
  if (metricas.comentarios == null && Number.isFinite(medio.comments_count)) metricas.comentarios = medio.comments_count;
  if (valores.reach !== undefined) metricas.alcance = +valores.reach;
  return metricas;
}

/** Guarda un token nuevo tras comprobar que funciona. */
export async function conectarInstagram({ store, token, fetchFn = fetch, ahora = Date.now() }) {
  token = String(token || '').trim();
  if (token.length < 20 || /\s/.test(token)) throw new ErrorInstagram('Eso no parece un token de Instagram');
  let yo;
  try { yo = await llamar(fetchFn, '/me', { fields: 'user_id,username,account_type' }, token); }
  catch (e) {
    if (e.tokenMalo || e.codigo) throw new ErrorInstagram('Instagram no acepta ese token: puede estar incompleto, caducado o sin los permisos de estadísticas. Genera uno nuevo y pégalo entero.', e);
    throw e;
  }
  const conexion = {
    token, usuario: yo.username, idUsuario: yo.user_id || yo.id, tipoCuenta: yo.account_type,
    conectado: new Date(ahora).toISOString(), renovado: new Date(ahora).toISOString(), caduca: null, error: null,
  };
  await store.set('instagram/conexion', JSON.stringify(conexion));
  return conexion;
}

export async function desconectarInstagram({ store }) {
  await store.set('instagram/conexion', JSON.stringify({}));
}

async function renuevaSiToca(store, conexion, fetchFn, ahora) {
  const desde = ahora - Date.parse(conexion.renovado || conexion.conectado || 0);
  const edad = ahora - Date.parse(conexion.conectado || 0);
  if (desde < RENOVAR_CADA || edad < 864e5) return conexion;
  try {
    const r = await llamar(fetchFn, '/refresh_access_token', { grant_type: 'ig_refresh_token' }, conexion.token);
    conexion = { ...conexion, token: r.access_token, renovado: new Date(ahora).toISOString(), caduca: new Date(ahora + (r.expires_in || 0) * 1000).toISOString() };
    await store.set('instagram/conexion', JSON.stringify(conexion));
  } catch (e) {
    if (e.tokenMalo) throw e;          // si solo falla la renovación, se sigue con el token actual
  }
  return conexion;
}

/**
 * Lee las últimas publicaciones y sus números y los deja en `instagram/medios`.
 * manual=true aplica una espera mínima entre sincronizaciones (límites de Meta).
 */
export async function sincronizarInstagram({ store, fetchFn = fetch, ahora = Date.now(), manual = false }) {
  let conexion = await leeJSON(store, 'instagram/conexion', {});
  if (!conexion.token) throw new ErrorInstagram('Instagram no está conectado');
  const previo = await leeJSON(store, 'instagram/medios', { medios: [] });
  if (manual && previo.actualizado && ahora - Date.parse(previo.actualizado) < ESPERA_MANUAL) {
    return { ...previo, sinCambios: true };
  }
  try {
    conexion = await renuevaSiToca(store, conexion, fetchFn, ahora);
    const campos = 'id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count';
    let lista = [], pagina = await llamar(fetchFn, '/me/media', { fields: campos, limit: 25 }, conexion.token);
    while (true) {
      lista.push(...(pagina.data || []));
      const siguiente = pagina.paging?.next;
      if (!siguiente || lista.length >= MAX_MEDIOS) break;
      const r = await fetchFn(siguiente);
      pagina = await r.json();
      if (pagina.error) break;
    }
    lista = lista.slice(0, MAX_MEDIOS);

    const anteriores = new Map(previo.medios.map((m) => [m.id, m]));
    // Pide las métricas de 8 en 8 a la vez (una función de Netlify tiene ~10 s)
    const medios = new Array(lista.length);
    let siguienteI = 0;
    const trabajador = async () => { while (siguienteI < lista.length) { const i = siguienteI++; medios[i] = await procesa(lista[i]); } };
    const procesa = async (m) => {
      const viejo = anteriores.get(m.id);
      const reciente = ahora - Date.parse(m.timestamp) < DIAS_ACTUALIZAR * 864e5;
      const medido = viejo && viejo.medido && Date.parse(viejo.medido) - Date.parse(m.timestamp) > 8 * 864e5;
      const metricas = !viejo || reciente || !medido ? await metricasDe(fetchFn, m, conexion.token) : viejo.metricas;
      return {
        id: m.id,
        fecha: new Date(m.timestamp).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }),
        url: m.permalink, codigo: codigoCorto(m.permalink),
        titulo: tituloDe(m), formato: formatoDe(m),
        metricas, medido: metricas === viejo?.metricas ? viejo.medido : new Date(ahora).toISOString(),
      };
    };
    await Promise.all(Array.from({ length: 8 }, trabajador));
    const resultado = { actualizado: new Date(ahora).toISOString(), medios };
    await store.set('instagram/medios', JSON.stringify(resultado));
    if (conexion.error) await store.set('instagram/conexion', JSON.stringify({ ...conexion, error: null }));
    return resultado;
  } catch (e) {
    await store.set('instagram/conexion', JSON.stringify({ ...conexion, error: e.tokenMalo ? 'El token ha caducado o se ha revocado: conecta de nuevo.' : e.message }));
    throw e;
  }
}

export { codigoCorto };
