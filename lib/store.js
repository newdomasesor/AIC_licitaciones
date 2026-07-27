import { kv } from "@vercel/kv";

const PREFIJO = "llamado:";

/**
 * Devuelve solo los llamados cuyo id NO haya sido visto antes.
 * Usa Vercel KV (Redis) para persistir el estado entre ejecuciones diarias.
 */
export async function filtrarNuevos(llamados) {
  const nuevos = [];
  for (const llamado of llamados) {
    const yaVisto = await kv.get(PREFIJO + llamado.id);
    if (!yaVisto) {
      nuevos.push(llamado);
    }
  }
  return nuevos;
}

/**
 * Marca una lista de llamados como ya notificados, con expiración de 120
 * días (suficiente para no volver a alertar por el mismo proceso).
 */
export async function marcarComoVistos(llamados) {
  for (const llamado of llamados) {
    await kv.set(PREFIJO + llamado.id, true, { ex: 60 * 60 * 24 * 120 });
  }
}
