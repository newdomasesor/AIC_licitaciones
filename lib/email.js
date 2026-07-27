import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * Envía el correo de alerta diaria con los nuevos llamados encontrados.
 * `items` es un array de { llamado, coincidencias } donde coincidencias
 * puede estar vacío (llamado nuevo pero sin cliente que aplique todavía).
 */
// Paleta extraída del logo de Asesores Integrales Corp, C.A. (AIC)
const COLOR_NAVY = "#0f2743";
const COLOR_NAVY_DARK = "#0a1c33";
const COLOR_GOLD = "#b8935d";
const COLOR_GOLD_LIGHT = "#d9bf86";
const COLOR_BG = "#f4f6f8";

export async function enviarAlertaCorreo(items) {
  const destinatario = process.env.ALERTA_EMAIL_DESTINO;
  const remitente = process.env.ALERTA_EMAIL_FROM || "Asesores Integrales Corp <[email protected]>";
  const logoUrl = process.env.ALERTA_LOGO_URL; // opcional: URL pública del logo (ver README)

  const filasHtml = items
    .map(({ llamado, coincidencias }) => {
      const clientesTexto =
        coincidencias.length > 0
          ? coincidencias
              .map(
                (c) =>
                  `<span style="color:${COLOR_NAVY};font-weight:bold;">${escapeHtml(c.nombre)}</span> <span style="color:#999;">(rubro: ${escapeHtml(c.rubro)})</span>`
              )
              .join("<br/>")
          : `<span style='color:#999;font-style:italic;'>Ningún cliente actual coincide por palabras clave — revisar manualmente</span>`;

      const enlace = llamado.link
        ? `<a href="${llamado.link}" target="_blank" style="color:${COLOR_GOLD};font-weight:bold;text-decoration:none;">Ver detalle →</a>`
        : "<span style='color:#999;'>(sin enlace directo detectado)</span>";

      return `
        <tr>
          <td style="padding:12px;border-bottom:1px solid #e8e8e8;">
            ${llamado.numeroProceso ? `<b style="color:${COLOR_NAVY};">${escapeHtml(llamado.numeroProceso)}</b><br/>` : ""}
            <span style="color:#333;">${escapeHtml(llamado.texto).slice(0, 300)}${llamado.texto.length > 300 ? "…" : ""}</span>
          </td>
          <td style="padding:12px;border-bottom:1px solid #e8e8e8;">${clientesTexto}</td>
          <td style="padding:12px;border-bottom:1px solid #e8e8e8;">${enlace}</td>
        </tr>`;
    })
    .join("");

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:720px;margin:0 auto;background:${COLOR_BG};padding:0 0 24px 0;">
      <div style="background:linear-gradient(135deg, ${COLOR_NAVY} 0%, ${COLOR_NAVY_DARK} 100%);padding:28px 24px;text-align:center;border-bottom:3px solid ${COLOR_GOLD};">
        ${logoUrl ? `<img src="${logoUrl}" alt="Asesores Integrales Corp, C.A." style="max-width:220px;margin-bottom:12px;" />` : ""}
        <h1 style="color:#ffffff;font-size:20px;letter-spacing:1px;margin:0;">ASESORES INTEGRALES CORP, C.A.</h1>
        <p style="color:${COLOR_GOLD_LIGHT};font-size:12px;letter-spacing:2px;margin:4px 0 0 0;text-transform:uppercase;">Inteligencia Financiera Integral</p>
      </div>

      <div style="padding:24px;">
        <h2 style="color:${COLOR_NAVY};font-size:18px;margin-top:0;">Nuevos llamados a concurso (SNC)</h2>
        <p style="color:#444;">Se encontraron <b style="color:${COLOR_GOLD};">${items.length}</b> llamado(s) nuevo(s) hoy.</p>

        <table style="border-collapse:collapse;width:100%;font-size:14px;background:#ffffff;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
          <thead>
            <tr style="background:${COLOR_NAVY};text-align:left;">
              <th style="padding:12px;color:#ffffff;font-weight:600;">Llamado</th>
              <th style="padding:12px;color:#ffffff;font-weight:600;">Clientes que aplican</th>
              <th style="padding:12px;color:#ffffff;font-weight:600;">Enlace</th>
            </tr>
          </thead>
          <tbody>${filasHtml}</tbody>
        </table>

        <p style="color:#999;font-size:11px;margin-top:24px;border-top:1px solid #e0e0e0;padding-top:12px;">
          Este correo fue generado automáticamente por el monitor diario de licitaciones de
          <span style="color:${COLOR_NAVY};font-weight:bold;">Asesores Integrales Corp, C.A.</span>
        </p>
      </div>
    </div>`;

  await resend.emails.send({
    from: remitente,
    to: destinatario,
    subject: `AIC: ${items.length} nuevo(s) llamado(s) a concurso — ${new Date().toLocaleDateString("es-VE")}`,
    html,
  });
}

function escapeHtml(str = "") {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
