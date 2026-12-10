/* Correo de acceso (enlace mágico) para LATAM VISA Cashflow (/finanzas).
   Función pura; el envío vive en app/finanzas/actions.ts vía Resend.
   Estética LATAM VISA: fondo claro, encabezado oliva #2F4A00 y CTA en #C8FF00. */

function escaparHtml(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )
}

export function construirCorreoAccesoFinanzas(datos: { link: string; email?: string | null }) {
  const linkSeguro = escaparHtml(datos.link)
  const preheader = 'Accede a tu espacio en LATAM VISA Cashflow con un clic. Enlace personal y de un solo uso.'

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Tu enlace para entrar a LATAM VISA Cashflow</title>
</head>
<body style="margin:0;padding:0;background-color:#FAFAF7;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;color:#111111;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FAFAF7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E5E5E0;border-radius:16px;overflow:hidden;">
          <!-- Encabezado de marca -->
          <tr>
            <td style="background-color:#2F4A00;border-bottom:4px solid #C8FF00;padding:24px 28px;text-align:center;">
              <div style="font-size:20px;font-weight:900;letter-spacing:2px;color:#FFFFFF;margin:0;">LATAM VISA</div>
              <div style="display:inline-block;margin-top:8px;padding:3px 10px;border-radius:999px;background-color:#3D5E04;border:1px solid #C8FF00;color:#C8FF00;font-size:10px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;">
                Cashflow
              </div>
            </td>
          </tr>

          <!-- Cuerpo -->
          <tr>
            <td style="padding:36px 28px 28px 28px;">
              <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.3;font-weight:700;color:#0d2b0d;">
                Tu enlace de acceso está listo
              </h1>

              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.65;color:#333333;">
                Toca el botón de abajo para entrar a tu perfil en <strong>LATAM VISA Cashflow</strong>.
                Puedes abrirlo desde tu celular o computador, en cualquier navegador.
              </p>

              <!-- Botón principal -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px 0;">
                <tr>
                  <td align="center">
                    <a href="${linkSeguro}" style="display:inline-block;background-color:#C8FF00;color:#0d2b0d;text-decoration:none;font-weight:700;font-size:15px;padding:15px 32px;border-radius:12px;">
                      Entrar a mi cuenta &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Nota de seguridad -->
              <div style="background-color:#FAFAF7;border:1px solid #EBEBE4;border-radius:12px;padding:16px 18px;margin:0 0 22px 0;">
                <p style="margin:0 0 6px 0;font-size:13px;line-height:1.5;color:#404040;">
                  &bull; Este enlace es personal, sirve para un solo uso y vence en poco tiempo.
                </p>
                <p style="margin:0;font-size:13px;line-height:1.5;color:#404040;">
                  &bull; Si no pediste este acceso, puedes ignorar este correo con tranquilidad.
                </p>
              </div>

              <!-- Enlace de respaldo -->
              <p style="margin:0 0 24px 0;font-size:12px;line-height:1.55;color:#666666;">
                Si el botón no abre, copia y pega este enlace en tu navegador:<br />
                <a href="${linkSeguro}" style="color:#2F4A00;word-break:break-all;text-decoration:underline;">${linkSeguro}</a>
              </p>

              <p style="margin:0;font-size:14px;color:#0d2b0d;font-weight:600;">
                El equipo de LATAM VISA
              </p>
            </td>
          </tr>

          <!-- Pie -->
          <tr>
            <td style="background-color:#FAFAF7;border-top:1px solid #EFEFE8;padding:16px 28px;text-align:center;">
              <p style="margin:0;font-size:11px;line-height:1.5;color:#737373;">
                LATAM VISA &middot; Brisbane, Australia &middot;
                <a href="https://www.latamvisatravel.com/finanzas" style="color:#2F4A00;text-decoration:none;font-weight:600;">latamvisatravel.com/finanzas</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

  return {
    asunto: 'Tu enlace para entrar a LATAM VISA Cashflow',
    html,
  }
}
