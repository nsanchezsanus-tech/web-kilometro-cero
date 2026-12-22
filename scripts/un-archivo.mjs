/**
 * UN SOLO ARCHIVO — genera la home como un único .html autosuficiente
 * (CSS, tipografía, imágenes y los vídeos del personaje dentro).
 *   npm run un-archivo  →  dist-un-archivo/kilometro-cero.html
 * Los enlaces a otras páginas apuntan a la web publicada.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as esbuild } from 'esbuild';
import { build } from './build.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(RAIZ, 'dist');
const site = JSON.parse(await readFile(join(RAIZ, 'src/data/site.json'), 'utf8'));
await build();

const MIME = { '.mp4': 'video/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const dataUri = async (ruta) => `data:${MIME[extname(ruta)]};base64,${(await readFile(join(DIST, ruta))).toString('base64')}`;

let html = await readFile(join(DIST, 'index.html'), 'utf8');

// 1. CSS en línea (con las fuentes como data URI)
let css = '';
for (const f of ['tokens', 'base', 'components']) css += await readFile(join(DIST, `assets/css/${f}.css`), 'utf8') + '\n';
for (const [m, ruta] of [...css.matchAll(/url\("(\/assets\/[^"]+)"\)/g)]) css = css.replace(m, `url("${await dataUri(ruta)}")`);
html = html.replace(/<link rel="stylesheet"[^>]*>\n?/g, '').replace(/<link rel="preload"[^>]*>\n?/, '');
html = html.replace('</head>', `<style>\n${css}</style>\n</head>`);

// 2. JavaScript empaquetado en un único módulo
const js = await esbuild({
  entryPoints: [join(RAIZ, 'src/assets/js/main.js')],
  bundle: true, minify: true, format: 'esm', write: false, target: 'es2020',
});
let bundle = js.outputFiles[0].text;
for (const [m, ruta] of [...bundle.matchAll(/["'](\/assets\/video\/[\w-]+\.mp4)["']/g)]) bundle = bundle.replace(m, JSON.stringify(await dataUri(ruta)));
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>\n?/, '')
  .replace(/<script type="module" src="[^"]*"><\/script>/, () => `<script type="module">${bundle.replace(/<\/script/g, '<\\/script')}</script>`);

// 3. Imágenes dentro del archivo
for (const [m, ruta] of [...html.matchAll(/(?:src|href)="(\/assets\/img\/[^"]+)"/g)]) html = html.replace(m, m.replace(ruta, await dataUri(ruta)));

// 4. El resto de enlaces internos van a la web publicada
html = html.replace(/(href|action)="\/(?!\/)/g, `$1="${site.url}/`);

const salida = join(RAIZ, 'dist-un-archivo', 'kilometro-cero.html');
await mkdir(dirname(salida), { recursive: true });
await writeFile(salida, html);
console.log(`✓ ${salida} (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB)`);
