/**
 * DEV — servidor local con reconstrucción automática.
 *   npm run dev  →  http://localhost:4321
 * Cada vez que guardas algo en src/ se regenera dist/ (recarga la pestaña).
 * El panel privado (/panel/) también funciona: la API se sirve desde
 * netlify/functions/panel.mjs y los datos se guardan en .panel-local/
 * (contraseña local: km0-local, o la tuya con PANEL_CLAVE_HASH).
 */
import { createServer } from 'node:http';
import { readFile, writeFile, readdir, mkdir, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';

// cada build en un proceso nuevo: así Node no cachea plantillas viejas
const build = () => new Promise((ok) => execFile(process.execPath, [join(RAIZ, 'scripts/build.mjs')], (err, out, errOut) => { process.stdout.write(out || ''); if (err) console.error(errOut); ok(); }));

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(RAIZ, 'dist');
const PUERTO = Number(process.env.PORT) || 4321;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain' };

await build();

let pendiente;
watch(join(RAIZ, 'src'), { recursive: true }, () => {
  clearTimeout(pendiente);
  pendiente = setTimeout(build, 120);
});

// ---- API del panel en local (misma lógica que en Netlify, datos en una carpeta) ----
const { crearApi, hashClave } = await import(new URL('../netlify/functions/panel.mjs', import.meta.url));
const CARPETA = join(RAIZ, '.panel-local');
const archivo = (k) => join(CARPETA, encodeURIComponent(k) + '.json');
const store = {
  get: (k) => readFile(archivo(k), 'utf8').catch(() => null),
  set: async (k, v) => { await mkdir(CARPETA, { recursive: true }); await writeFile(archivo(k), v); },
  list: async (p) => (await readdir(CARPETA).catch(() => [])).map((f) => decodeURIComponent(f.replace(/\.json$/, ''))).filter((k) => k.startsWith(p)),
};
// PANEL_IG_SIMULADO=/ruta/modulo.mjs sustituye a Instagram por un simulador (solo para pruebas)
const fetchFn = process.env.PANEL_IG_SIMULADO ? (await import(process.env.PANEL_IG_SIMULADO)).default : fetch;
const apiPanel = crearApi({
  store, seguro: false, fetchFn,
  env: { PANEL_CLAVE_HASH: process.env.PANEL_CLAVE_HASH || hashClave('km0-local'), PANEL_SECRETO: process.env.PANEL_SECRETO || 'secreto-solo-local' },
});

createServer(async (req, res) => {
  if (req.url.startsWith('/api/panel/')) {
    const trozos = [];
    for await (const t of req) trozos.push(t);
    const r = await apiPanel(new Request(`http://localhost:${PUERTO}${req.url}`, {
      method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(trozos),
    }));
    res.writeHead(r.status, Object.fromEntries(r.headers));
    return res.end(Buffer.from(await r.arrayBuffer()));
  }
  let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (ruta.endsWith('/')) ruta += 'index.html';
  let archivo = join(DIST, ruta);
  try {
    if ((await stat(archivo)).isDirectory()) archivo = join(archivo, 'index.html');
  } catch {
    try { await stat(archivo + '/index.html'); archivo += '/index.html'; } catch { archivo = join(DIST, '404.html'); res.statusCode = 404; }
  }
  try {
    res.setHeader('Content-Type', TIPOS[extname(archivo)] || 'application/octet-stream');
    res.end(await readFile(archivo));
  } catch { res.statusCode = 500; res.end('Error'); }
}).listen(PUERTO, () => console.log(`→ http://localhost:${PUERTO}`));
