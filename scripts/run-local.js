// Prueba local: obtiene los llamados, muestra cuántos se encontraron y qué
// clientes aplican a cada uno. NO envía correo ni marca nada como visto.
// Uso: node scripts/run-local.js

import { obtenerLlamados } from "../lib/scraper.js";
import { clientesQueAplican } from "../lib/matcher.js";

const llamados = await obtenerLlamados();
console.log(`Se encontraron ${llamados.length} filas/llamados en la página.\n`);

for (const llamado of llamados.slice(0, 20)) {
  const coincidencias = clientesQueAplican(llamado);
  console.log("----------------------------------------");
  console.log("Número de proceso:", llamado.numeroProceso || "(no detectado)");
  console.log("Texto:", llamado.texto.slice(0, 200));
  console.log("Link:", llamado.link || "(no detectado)");
  console.log(
    "Clientes que aplican:",
    coincidencias.length ? coincidencias.map((c) => c.nombre).join(", ") : "ninguno"
  );
}
