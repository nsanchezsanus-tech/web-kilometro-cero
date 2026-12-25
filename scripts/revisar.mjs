/**
 * REVISIÓN ANTES DE PUBLICAR — node scripts/revisar.mjs
 * Construye la web y comprueba lo que suele romperse:
 * enlaces internos rotos, imágenes sin alt o inexistentes,
 * títulos/descripciones fuera de rango y huecos por rellenar.
 */
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(RAIZ, 'dist');
await build();

const errores = [], avisos = [];
const existe = async (p) => stat(p).then(() => true, () => false);
const resolver = async (ruta) => {
  const limpia = ruta.split('#')[0].split('?')[0];
  if (!limpia) return true;
  const f = join(DIST, limpia);
  return (await existe(f)) && !(await stat(f)).isDirectory() || existe(join(f, 'index.html'));
};

async function* html(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory() && !['assets', 'panel'].includes(e.name)) yield* html(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}

for await (const archivo of html(DIST)) {
  const pag = archivo.replace(DIST, '') || '/';
  const s = await readFile(archivo, 'utf8');
  for (const [, href] of s.matchAll(/href="(\/[^"]*)"/g)) if (!(await resolver(href))) errores.push(`${pag}: enlace roto → ${href}`);
  for (const [, src] of s.matchAll(/src="(\/[^"]*)"/g)) if (!(await resolver(src))) errores.push(`${pag}: archivo no existe → ${src}`);
  for (const [img] of s.matchAll(/<img\b[^>]*>/g)) if (!/\balt="[^"]+"/.test(img)) errores.push(`${pag}: imagen sin alt → ${img.slice(0, 80)}`);
  const titulo = s.match(/<title>([^<]*)<\/title>/)?.[1] || '';
  const desc = s.match(/name="description" content="([^"]*)"/)?.[1] || '';
  if (titulo.length > 65) avisos.push(`${pag}: título largo (${titulo.length} car.)`);
  if (desc.length < 50 || desc.length > 160) avisos.push(`${pag}: descripción de ${desc.length} car. (ideal 50-160)`);
  if ((s.match(/<h1\b/g) || []).length !== 1) avisos.push(`${pag}: debería tener exactamente un <h1>`);
}

const site = JSON.parse(await readFile(join(RAIZ, 'src/data/site.json'), 'utf8'));
if (!Object.values(site.redes).some(Boolean)) avisos.push('site.json: no hay ninguna red social rellenada');
if (!site.agencia.url) avisos.push('site.json: falta la URL de la agencia (agencia.url)');

console.log(errores.length ? `\n✗ ${errores.length} errores:\n  ${errores.join('\n  ')}` : '\n✓ Sin errores');
console.log(avisos.length ? `\n! ${avisos.length} avisos:\n  ${avisos.join('\n  ')}` : '✓ Sin avisos');
process.exit(errores.length ? 1 : 0);
