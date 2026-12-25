/**
 * BUILD — genera la web estática en /dist. Sin dependencias.
 *   node scripts/build.mjs
 *
 * 1. Lee los datos de src/data/*.json
 * 2. Cada archivo de src/pages/ devuelve una lista de páginas
 * 3. Las envuelve en el layout y las escribe como /ruta/index.html
 * 4. Copia src/assets y el panel privado (src/panel → /panel/) y genera sitemap.xml + robots.txt
 * 5. Pone ?v=<huella> a los JS, CSS y vídeos (y a los import entre módulos). Netlify
 *    deja que el navegador los guarde 7 días: sin la huella, tras publicar
 *    un cambio el navegador podría mezclar archivos viejos y nuevos.
 */
import { readFile, writeFile, mkdir, cp, rm, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(RAIZ, 'src');
const DIST = join(RAIZ, 'dist');

export async function build() {
  const t0 = performance.now();
  const leer = async (n) => JSON.parse(await readFile(join(SRC, 'data', `${n}.json`), 'utf8'));
  const datos = {};
  for (const f of await readdir(join(SRC, 'data'))) if (f.endsWith('.json')) datos[f.replace('.json', '')] = await leer(f.replace('.json', ''));

  validar(datos);

  // import "fresco" para que el modo dev vea los cambios
  const v = `?v=${Date.now()}`;
  const { layout } = await import(pathToFileURL(join(SRC, 'templates/layout.mjs')) + v);
  const paginas = [];
  for (const f of (await readdir(join(SRC, 'pages'))).sort()) {
    if (!f.endsWith('.mjs')) continue;
    const mod = await import(pathToFileURL(join(SRC, 'pages', f)) + v);
    paginas.push(...mod.default(datos));
  }

  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });
  await cp(join(SRC, 'assets'), join(DIST, 'assets'), { recursive: true });
  // Panel privado: página estática vacía; los datos solo llegan con sesión (netlify/functions/panel.mjs)
  await cp(join(SRC, 'panel'), join(DIST, 'panel'), { recursive: true });

  // Huella de versión: cambia en cuanto cambia cualquier JS o CSS
  const huella = createHash('sha1');
  const codigo = [];
  for (const dir of ['js', 'css', 'video']) {
    let archivos = [];
    try { archivos = (await readdir(join(DIST, 'assets', dir))).sort(); } catch { continue; }
    for (const f of archivos) {
      const ruta = join(DIST, 'assets', dir, f);
      huella.update(f).update(await readFile(ruta));
      if (dir === 'js') codigo.push([ruta, await readFile(ruta, 'utf8')]);
    }
  }
  const VERSION = huella.digest('hex').slice(0, 10);
  for (const [ruta, txt] of codigo) {
    await writeFile(ruta, txt
      .replace(/(['"])(\.\/[\w-]+\.js)\1/g, `$1$2?v=${VERSION}$1`)
      .replace(/(['"])(\/assets\/video\/[\w-]+\.mp4)\1/g, `$1$2?v=${VERSION}$1`));
  }

  for (const p of paginas) {
    let html = layout({ site: datos.site, ...p })
      .replace(/"(\/assets\/(?:js|css)\/[\w-]+\.(?:js|css))"/g, `"$1?v=${VERSION}"`);
    if (p.noindex) html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex">');
    const archivo = p.archivo || join(p.ruta, 'index.html');
    const destino = join(DIST, archivo);
    await mkdir(dirname(destino), { recursive: true });
    await writeFile(destino, html);
  }

  const indexables = paginas.filter((p) => !p.noindex);
  await writeFile(join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexables.map((p) => `  <url><loc>${datos.site.url}${p.ruta}</loc></url>`).join('\n')}\n</urlset>\n`);
  await writeFile(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /panel/\nDisallow: /api/\nSitemap: ${datos.site.url}/sitemap.xml\n`);

  console.log(`✓ ${paginas.length} páginas en ${Math.round(performance.now() - t0)} ms → dist/`);
}

/** Avisos tempranos para no publicar errores tontos */
function validar({ retos, notas }) {
  const slugs = new Set();
  for (const r of retos) {
    for (const k of ['numero', 'slug', 'titulo', 'imagen', 'alt', 'parrafos']) if (!r[k]) throw new Error(`Reto sin "${k}": ${JSON.stringify(r).slice(0, 80)}`);
    if (slugs.has(r.slug)) throw new Error(`Slug repetido: ${r.slug}`);
    slugs.add(r.slug);
  }
  for (const n of notas) if (!/^\d{4}-\d{2}-\d{2}$/.test(n.fecha)) throw new Error(`Fecha inválida (usa AAAA-MM-DD): ${n.titulo}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  build().catch((e) => { console.error('✗', e.message); process.exit(1); });
}
