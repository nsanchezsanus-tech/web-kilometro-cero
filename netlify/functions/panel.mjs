/**
 * PANEL PRIVADO — API de /api/panel/* (Netlify Functions + Netlify Blobs)
 * ----------------------------------------------------------------------
 *   POST /api/panel/entrar   { clave }        → cookie de sesión 30 días
 *   POST /api/panel/salir                     → borra la cookie
 *   GET  /api/panel/datos                     → { datos, version }
 *   PUT  /api/panel/datos    { datos, version } → guarda (si nadie lo cambió antes)
 *   GET  /api/panel/copias                    → lista de copias diarias
 *   GET  /api/panel/instagram                 → estado de la conexión + números traídos
 *   POST /api/panel/instagram/conectar { token }   → guarda el token (tras probarlo) y sincroniza
 *   POST /api/panel/instagram/sincronizar     → trae los números ahora
 *   POST /api/panel/instagram/desconectar     → borra el token
 *
 * Seguridad:
 *  - La contraseña nunca se guarda: solo su huella scrypt en la variable
 *    PANEL_CLAVE_HASH (se genera con `npm run panel:clave`).
 *  - La sesión es una cookie HttpOnly firmada con PANEL_SECRETO (HMAC).
 *  - 8 intentos fallidos seguidos bloquean la entrada 15 minutos.
 *  - Los datos solo salen de aquí con una sesión válida: la página /panel/
 *    es pública pero está vacía.
 * Cada día que se guarda algo queda una copia en copias/AAAA-MM-DD.
 */
import { scryptSync, timingSafeEqual, createHmac, randomBytes } from 'node:crypto';
import { conectarInstagram, desconectarInstagram, sincronizarInstagram, estadoPublico } from '../lib/instagram.mjs';

const COOKIE = 'km0_panel';
const DURACION = 30 * 24 * 3600;          // s que dura la sesión
const MAX_FALLOS = 8, BLOQUEO = 15 * 60;   // intentos y segundos de bloqueo
const MAX_BYTES = 2_000_000;               // tamaño máximo de los datos

// ---------- Contraseña (scrypt) ----------
export function hashClave(clave) {
  const sal = randomBytes(16);
  return `scrypt$${sal.toString('base64')}$${scryptSync(clave, sal, 32).toString('base64')}`;
}
function claveCorrecta(clave, hash) {
  const [tipo, sal, huella] = String(hash || '').split('$');
  if (tipo !== 'scrypt' || !sal || !huella || typeof clave !== 'string' || clave.length > 200) return false;
  const a = scryptSync(clave, Buffer.from(sal, 'base64'), 32), b = Buffer.from(huella, 'base64');
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---------- Sesión (cookie firmada) ----------
const firma = (txt, secreto) => createHmac('sha256', secreto).update(txt).digest('base64url');
function creaToken(secreto) {
  const hasta = Math.floor(Date.now() / 1000) + DURACION;
  return `${hasta}.${firma(String(hasta), secreto)}`;
}
function tokenValido(token, secreto) {
  const [hasta, f] = String(token || '').split('.');
  if (!hasta || !f || Number(hasta) < Date.now() / 1000) return false;
  const a = Buffer.from(f), b = Buffer.from(firma(hasta, secreto));
  return a.length === b.length && timingSafeEqual(a, b);
}
const leeCookie = (req) => (req.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
const cookie = (valor, edad, seguro) =>
  `${COOKIE}=${valor}; Path=/api/panel; HttpOnly; SameSite=Strict; Max-Age=${edad}${seguro ? '; Secure' : ''}`;

// ---------- Respuestas ----------
const json = (cuerpo, estado = 200, extra = {}) => new Response(JSON.stringify(cuerpo), {
  status: estado,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...extra },
});

const DATOS_VACIOS = { piezas: [], ajustes: { objetivoSemanal: 3 } };

/**
 * La API sin depender de Netlify: `store` guarda texto por clave
 * (get/set/list) y `env` trae PANEL_CLAVE_HASH y PANEL_SECRETO.
 * En Netlify se usa Blobs; en local (npm run dev), una carpeta.
 */
export function crearApi({ store, env, seguro = true, fetchFn = fetch }) {
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const ip = (req, context) => context?.ip || req.headers.get('x-nf-client-connection-ip') || 'local';

  return async function api(req, context) {
    if (!env.PANEL_CLAVE_HASH || !env.PANEL_SECRETO) return json({ error: 'El panel no está configurado (faltan PANEL_CLAVE_HASH y PANEL_SECRETO).' }, 503);
    const ruta = new URL(req.url).pathname.replace(/^\/api\/panel\/?/, '').replace(/\/$/, '');
    const metodo = req.method;

    // Solo peticiones de la propia web (defensa extra contra CSRF)
    if (metodo !== 'GET') {
      const origen = req.headers.get('origin');
      if (origen && new URL(origen).host !== new URL(req.url).host) return json({ error: 'Origen no permitido' }, 403);
    }

    if (ruta === 'entrar' && metodo === 'POST') {
      const claveBloqueo = `fallos/${ip(req, context).replace(/[^\w.:-]/g, '_')}`;
      const registro = JSON.parse((await store.get(claveBloqueo)) || '{"n":0,"desde":0}');
      const ahora = Date.now() / 1000;
      if (registro.n >= MAX_FALLOS && ahora - registro.desde < BLOQUEO) {
        return json({ error: 'Demasiados intentos. Espera 15 minutos.' }, 429);
      }
      let clave = '';
      try { clave = (await req.json()).clave; } catch {}
      if (!claveCorrecta(clave, env.PANEL_CLAVE_HASH)) {
        const n = ahora - registro.desde > BLOQUEO ? 1 : registro.n + 1;
        await store.set(claveBloqueo, JSON.stringify({ n, desde: n === 1 ? ahora : registro.desde }));
        await espera(700);
        return json({ error: 'Contraseña incorrecta' }, 401);
      }
      await store.set(claveBloqueo, JSON.stringify({ n: 0, desde: 0 }));
      return json({ ok: true }, 200, { 'Set-Cookie': cookie(creaToken(env.PANEL_SECRETO), DURACION, seguro) });
    }

    if (ruta === 'salir' && metodo === 'POST') return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0, seguro) });

    // ---- A partir de aquí, solo con sesión ----
    if (!tokenValido(leeCookie(req), env.PANEL_SECRETO)) return json({ error: 'Sin sesión' }, 401);

    if (ruta === 'datos' && metodo === 'GET') {
      const guardado = JSON.parse((await store.get('datos')) || 'null');
      return json(guardado || { datos: DATOS_VACIOS, version: 0, actualizado: null });
    }

    if (ruta === 'datos' && metodo === 'PUT') {
      const texto = await req.text();
      if (texto.length > MAX_BYTES) return json({ error: 'Datos demasiado grandes' }, 413);
      let cuerpo;
      try { cuerpo = JSON.parse(texto); } catch { return json({ error: 'JSON inválido' }, 400); }
      if (!cuerpo?.datos || !Array.isArray(cuerpo.datos.piezas)) return json({ error: 'Formato inválido' }, 400);
      const actual = JSON.parse((await store.get('datos')) || '{"version":0}');
      if (cuerpo.version !== actual.version) return json({ error: 'conflicto', version: actual.version }, 409);
      const nuevo = { datos: cuerpo.datos, version: actual.version + 1, actualizado: new Date().toISOString() };
      const serie = JSON.stringify(nuevo);
      await store.set('datos', serie);
      await store.set(`copias/${nuevo.actualizado.slice(0, 10)}`, serie); // una copia por día (la última del día)
      return json({ version: nuevo.version, actualizado: nuevo.actualizado });
    }

    if (ruta === 'copias' && metodo === 'GET') {
      const claves = (await store.list('copias/')).sort().reverse();
      return json({ copias: claves.map((k) => k.replace('copias/', '')) });
    }

    const copia = ruta.match(/^copias\/(\d{4}-\d{2}-\d{2})$/);
    if (copia && metodo === 'GET') {
      const t = await store.get(`copias/${copia[1]}`);
      return t ? json(JSON.parse(t)) : json({ error: 'No existe' }, 404);
    }

    // ---- Instagram ----
    if (ruta.startsWith('instagram')) {
      const estado = async (extra = {}) => {
        const conexion = JSON.parse((await store.get('instagram/conexion')) || '{}');
        const medios = JSON.parse((await store.get('instagram/medios')) || '{"medios":[]}');
        return json({ estado: estadoPublico(conexion, medios), medios: medios.medios, ...extra });
      };
      try {
        if (ruta === 'instagram' && metodo === 'GET') return estado();
        if (ruta === 'instagram/conectar' && metodo === 'POST') {
          let token = '';
          try { token = (await req.json()).token; } catch {}
          await conectarInstagram({ store, token, fetchFn });
          await store.set('instagram/medios', JSON.stringify({ medios: [] }));
          await sincronizarInstagram({ store, fetchFn });
          return estado();
        }
        if (ruta === 'instagram/sincronizar' && metodo === 'POST') {
          const r = await sincronizarInstagram({ store, fetchFn, manual: true });
          return estado({ sinCambios: !!r.sinCambios });
        }
        if (ruta === 'instagram/desconectar' && metodo === 'POST') { await desconectarInstagram({ store }); return estado(); }
      } catch (e) {
        return json({ error: e.message || 'Error con Instagram' }, e.tokenMalo ? 422 : 502);
      }
    }

    return json({ error: 'No encontrado' }, 404);
  };
}

// ---------- Netlify ----------
export default async (req, context) => {
  const { getStore } = await import('@netlify/blobs');
  const blobs = getStore({ name: 'panel-contenido', consistency: 'strong' });
  const store = {
    get: (k) => blobs.get(k),
    set: (k, v) => blobs.set(k, v),
    list: async (prefijo) => (await blobs.list({ prefix: prefijo })).blobs.map((b) => b.key),
  };
  const env = { PANEL_CLAVE_HASH: Netlify.env.get('PANEL_CLAVE_HASH'), PANEL_SECRETO: Netlify.env.get('PANEL_SECRETO') };
  return crearApi({ store, env })(req, context);
};

export const config = { path: '/api/panel/*' };
