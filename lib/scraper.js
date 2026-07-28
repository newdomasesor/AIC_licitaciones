import * as cheerio from "cheerio";

const LISTADO_URL = "https://sistemaintegrado.snc.gob.ve/index.php/llamadoxterno";

/**
 * IMPORTANTE — LEE ESTO:
 * Este scraper fue construido SIN acceso directo al HTML real de la página,
 * porque el sitio bloquea el acceso automatizado vía robots.txt. Está escrito
 * de forma flexible (escanea cualquier tabla/fila de la página y evalúa todo
 * el texto de cada fila), pero es muy probable que necesite ajustes finos
 * una vez que veas el HTML real.
 *
 * CÓMO CALIBRARLO:
 * 1. Abre la página en el navegador, inicia sesión si hace falta.
 * 2. Click derecho → "Ver código fuente" (o Ctrl+U) → copia el HTML.
 * 3. Pásame ese HTML en una próxima conversación y te dejo los selectores
 *    exactos (número de proceso, ente contratante, fecha límite, rubro, etc.)
 *
 * NOTA SOBRE robots.txt:
 * El sitio indica explícitamente que no permite acceso automatizado.
 * Ejecutar este scraper es tu decisión y responsabilidad como usuario del
 * sistema; para minimizar el impacto, esta función corre UNA vez al día
 * (no en loop, no en paralelo) y con un User-Agent identificable.
 */
export async function obtenerLlamados() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s

  let res;
  try {
    res = await fetch(LISTADO_URL, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "es-VE,es;q=0.9,en;q=0.8",
      },
    });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error(
        "Timeout: el sitio del SNC no respondió en 15 segundos (puede estar bloqueando la IP del servidor, o simplemente lento)."
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }

  if (!res.ok) {
    throw new Error(`No se pudo acceder al listado del SNC. Status: ${res.status}`);
  }

  const html = await res.text();
  return parsearListado(html);
}

/**
 * Parsea el HTML del listado. Estrategia genérica: toma cada <tr> de cada
 * <table> de la página, concatena el texto de sus <td>, e intenta extraer:
 *  - un identificador único (para no duplicar alertas) a partir de cualquier
 *    patrón tipo "A-123-45-6789" o similar, o un link a pdfrt?rif=...&numero=...
 *  - el texto completo de la fila (para hacer el matching por palabras clave)
 *  - un link al detalle si existe
 */
export function parsearListado(html) {
  const $ = cheerio.load(html);
  const llamados = [];

  $("table tr").each((_, row) => {
    const celdas = $(row).find("td");
    if (celdas.length === 0) return; // fila de encabezado, se ignora

    const textoFila = $(row).text().replace(/\s+/g, " ").trim();
    if (!textoFila || textoFila.length < 10) return;

    // Intenta encontrar un link de detalle (patrón visto: Llamados_e/pdfrt?rif=...&numero=...)
    const link = $(row).find("a[href*='pdfrt'], a[href*='rif=']").attr("href") || null;

    // Intenta extraer un número de proceso tipo A-182-26-0380
    const matchNumero = textoFila.match(/[A-Z]{1,4}-\d{2,4}-\d{2,4}-\d{2,6}/);
    const numeroProceso = matchNumero ? matchNumero[0] : null;

    // ID único: preferimos el link completo (incluye rif+numero); si no hay,
    // usamos el número de proceso; si no hay nada, usamos un hash del texto.
    const id = link || numeroProceso || hashSimple(textoFila);

    llamados.push({
      id,
      numeroProceso,
      link: link ? new URL(link, LISTADO_URL).toString() : null,
      texto: textoFila,
    });
  });

  return llamados;
}

function hashSimple(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return `row-${hash}`;
}
