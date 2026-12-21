/**
 * DEV — servidor local con reconstrucción automática.
 *   npm run dev  →  http://localhost:4321
 * Cada vez que guardas algo en src/ se regenera dist/ (recarga la pestaña).
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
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

createServer(async (req, res) => {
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
