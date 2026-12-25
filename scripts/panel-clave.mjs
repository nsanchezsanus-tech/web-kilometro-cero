/**
 * Genera la huella de la contraseña del panel privado.
 *   npm run panel:clave -- "tu contraseña larga"
 * Copia el resultado en Netlify → Site configuration → Environment variables
 * como PANEL_CLAVE_HASH (y crea PANEL_SECRETO con el texto aleatorio que también
 * se imprime). La contraseña no se guarda en ningún sitio: si la olvidas, genera otra.
 */
import { randomBytes } from 'node:crypto';
import { hashClave } from '../netlify/functions/panel.mjs';

const clave = process.argv[2];
if (!clave || clave.length < 12) {
  console.error('Usa una contraseña de al menos 12 caracteres:  npm run panel:clave -- "mi contraseña larga"');
  process.exit(1);
}
console.log(`PANEL_CLAVE_HASH=${hashClave(clave)}`);
console.log(`PANEL_SECRETO=${randomBytes(32).toString('base64url')}`);
