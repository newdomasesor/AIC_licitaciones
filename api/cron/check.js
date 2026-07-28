import { obtenerLlamados } from "../../lib/scraper.js";
import { clientesQueAplican } from "../../lib/matcher.js";
import { filtrarNuevos, marcarComoVistos } from "../../lib/store.js";
import { enviarAlertaCorreo } from "../../lib/email.js";

export default async function handler(req, res) {
  // Protege el endpoint: solo Vercel Cron (o quien tenga el secreto) puede dispararlo.
  const auth = req.headers.authorization;
  if (process.env.CRON_SECRET && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: "No autorizado" });
  }

  try {
    const llamados = await obtenerLlamados();
    const nuevos = await filtrarNuevos(llamados);

    if (nuevos.length === 0) {
      return res.status(200).json({ ok: true, nuevos: 0, mensaje: "Sin novedades hoy." });
    }

    const items = nuevos.map((llamado) => ({
      llamado,
      coincidencias: clientesQueAplican(llamado),
    }));

    await enviarAlertaCorreo(items);
    await marcarComoVistos(nuevos);

    return res.status(200).json({
      ok: true,
      nuevos: nuevos.length,
      conCliente: items.filter((i) => i.coincidencias.length > 0).length,
    });
  } catch (err) {
    console.error("Error en check diario de licitaciones:", err);
    return res.status(500).json({
      ok: false,
      error: err.message,
      causa: err.cause ? String(err.cause.message || err.cause) : null,
      codigo: err.cause?.code || err.code || null,
    });
  }
}
