/**
 * Cada madrugada trae los números de Instagram al panel (y renueva el token
 * antes de que caduque). Si Instagram no está conectado, no hace nada.
 */
import { sincronizarInstagram } from '../lib/instagram.mjs';

export default async () => {
  const { getStore } = await import('@netlify/blobs');
  const blobs = getStore({ name: 'panel-contenido', consistency: 'strong' });
  const store = { get: (k) => blobs.get(k), set: (k, v) => blobs.set(k, v) };
  const conexion = JSON.parse((await store.get('instagram/conexion')) || '{}');
  if (!conexion.token) return;
  try {
    const r = await sincronizarInstagram({ store });
    console.log(`Instagram: ${r.medios.length} publicaciones actualizadas`);
  } catch (e) {
    console.error('Instagram:', e.message);
  }
};

// 04:17 UTC ≈ 5:17 en España
export const config = { schedule: '17 4 * * *' };
