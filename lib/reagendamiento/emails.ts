import { normalizarTelefonoWa } from '@/lib/emails/pago-admin'
import {
  formatearAud,
  formatearFechaCorta,
  WHATSAPP_LATAM_URL,
  type ReagendamientoRow,
} from './schema'

function esc(texto: unknown): string {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]!)
}

function primerNombre(nombre: string): string {
  const primero = nombre.trim().split(/\s+/)[0] || ''
  return primero ? primero.charAt(0).toUpperCase() + primero.slice(1) : 'hola'
}

export function construirCorreoClienteReagendamiento(row: ReagendamientoRow): {
  asunto: string
  html: string
} {
  const nombre = primerNombre(row.nombre)
  const ciudades = row.consulados.join(', ')
  const ventana = `${formatearFechaCorta(row.ventana_inicio)} al ${formatearFechaCorta(row.ventana_fin)}`
  const personas = row.num_aplicantes === 1 ? '1 persona' : `${row.num_aplicantes} personas`
  const total = `AUD ${formatearAud(Number(row.monto_aud))}`

  const asunto = 'Recibimos tu pago — Reagendamiento de cita Visa EE.UU.'

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px 12px;background:#FAFAF7;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;color:#0A0A0A;border:1px solid #E5E5E5;border-radius:16px;overflow:hidden;">
    <div style="background:#2F4A00;border-bottom:4px solid #C8FF00;padding:24px 32px;text-align:center;">
      <div style="font-size:22px;font-weight:900;color:#FFFFFF;letter-spacing:-0.5px;">LATAM VISA</div>
    </div>

    <div style="padding:36px 28px;">
      <p style="font-size:22px;font-weight:bold;color:#2F4A00;margin:0 0 16px 0;">Hola, ${esc(nombre)}</p>

      <p style="font-size:16px;color:#111111;line-height:1.65;margin:0 0 24px 0;">
        Confirmamos que recibimos tu pago para el servicio de <strong>Reagendamiento de cita — Visa de EE.UU. (B1/B2)</strong>. Ya estás en la fila.
      </p>

      <div style="background:#FAFAF7;border:1px solid #E5E5E5;border-left:4px solid #2F4A00;border-radius:10px;padding:20px 22px;margin-bottom:24px;">
        <div style="font-size:12px;color:#2F4A00;font-weight:bold;text-transform:uppercase;letter-spacing:1px;margin-bottom:14px;">Resumen de tu solicitud</div>
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:6px 12px 6px 0;color:#525252;font-size:14px;width:150px;vertical-align:top;">Ciudades</td>
            <td style="padding:6px 0;color:#0A0A0A;font-size:14px;font-weight:600;">${esc(ciudades)}</td>
          </tr>
          <tr>
            <td style="padding:6px 12px 6px 0;color:#525252;font-size:14px;vertical-align:top;">Ventana de fechas</td>
            <td style="padding:6px 0;color:#0A0A0A;font-size:14px;font-weight:600;">${esc(ventana)}</td>
          </tr>
          <tr>
            <td style="padding:6px 12px 6px 0;color:#525252;font-size:14px;vertical-align:top;">Días mínimos de aviso</td>
            <td style="padding:6px 0;color:#0A0A0A;font-size:14px;font-weight:600;">${esc(row.dias_aviso)} ${row.dias_aviso === 1 ? 'día' : 'días'}</td>
          </tr>
          <tr>
            <td style="padding:6px 12px 6px 0;color:#525252;font-size:14px;vertical-align:top;">Personas</td>
            <td style="padding:6px 0;color:#0A0A0A;font-size:14px;font-weight:600;">${esc(personas)}</td>
          </tr>
          <tr>
            <td style="padding:6px 12px 6px 0;color:#525252;font-size:14px;vertical-align:top;">Total pagado</td>
            <td style="padding:6px 0;color:#2F4A00;font-size:15px;font-weight:700;">${esc(total)}</td>
          </tr>
        </table>
      </div>

      <p style="font-size:16px;color:#111111;line-height:1.65;margin:0 0 18px 0;">
        <strong>Te escribimos por WhatsApp en las próximas 24 horas hábiles.</strong> Recuerda: nunca te vamos a pedir tu contraseña del portal.
      </p>

      <div style="background:#F7FEE7;border:1px solid #D9F99D;border-radius:10px;padding:14px 18px;margin-bottom:28px;">
        <p style="margin:0;font-size:13px;color:#2F4A00;line-height:1.55;">
          Mientras buscamos tu cita, evita ingresar a tu cuenta del portal oficial sin avisarnos antes para no interrumpir la búsqueda.
        </p>
      </div>

      <div style="text-align:center;margin-bottom:28px;">
        <a href="${WHATSAPP_LATAM_URL}" style="display:inline-block;background:#C8FF00;color:#111111;font-size:15px;font-weight:bold;text-decoration:none;padding:14px 28px;border-radius:10px;">
          ¿Tienes dudas? Escríbenos por WhatsApp
        </a>
      </div>

      <p style="font-size:15px;color:#525252;margin:0;">
        Un saludo,<br>
        <strong style="color:#2F4A00;">El equipo de LATAM VISA</strong>
      </p>
    </div>

    <div style="background:#FAFAF7;border-top:1px solid #E5E5E5;padding:20px 28px;text-align:center;">
      <p style="margin:0 0 6px 0;font-size:12px;color:#6B6B6B;line-height:1.5;">
        LATAM VISA es una consultora de viajes y educación. No tenemos relación con el Gobierno de EE.UU. ni garantizamos citas o visas.
      </p>
      <p style="margin:0;font-size:12px;color:#6B6B6B;">
        <a href="mailto:future@latamvisas.com.au" style="color:#2F4A00;text-decoration:none;font-weight:600;">future@latamvisas.com.au</a>
        &nbsp;·&nbsp; latamvisatravel.com
      </p>
    </div>
  </div>
</body>
</html>`

  return { asunto, html }
}

export function construirCorreoAdminReagendamiento(
  row: ReagendamientoRow,
  opciones?: { telefonoStripe?: string | null; siteUrl?: string },
): {
  asunto: string
  html: string
} {
  const total = `AUD ${formatearAud(Number(row.monto_aud))}`
  const ciudades = row.consulados.join(', ')
  const ventana = `${formatearFechaCorta(row.ventana_inicio)} al ${formatearFechaCorta(row.ventana_fin)}`
  const personas = row.num_aplicantes === 1 ? '1 persona' : `${row.num_aplicantes} personas`
  const telefonoWa = normalizarTelefonoWa(row.whatsapp) || normalizarTelefonoWa(opciones?.telefonoStripe)
  const saludo = `Hola ${primerNombre(row.nombre)}, te escribo de LATAM VISA. Recibimos tu pago para el reagendamiento de cita de visa de EE.UU. (${ciudades}). Confirmemos tus datos para arrancar.`
  const linkWa = telefonoWa ? `https://wa.me/${telefonoWa}?text=${encodeURIComponent(saludo)}` : null
  const linkWaDirecto = telefonoWa ? `https://wa.me/${telefonoWa}` : null
  const linkStripe = row.stripe_payment_intent
    ? `https://dashboard.stripe.com/payments/${row.stripe_payment_intent}`
    : row.stripe_session_id
      ? `https://dashboard.stripe.com/search?query=${encodeURIComponent(row.stripe_session_id)}`
      : null
  const siteUrl = (opciones?.siteUrl || process.env.NEXT_PUBLIC_SITE_URL || 'https://www.latamvisatravel.com').replace(/\/$/, '')
  const linkAdmin = `${siteUrl}/admin/reagendamientos`

  const asunto = `Nuevo reagendamiento USA — ${total} · ${row.nombre}`

  const filas: [string, string][] = [
    ['Cliente', row.nombre],
    ['Email', row.email],
    ['WhatsApp (form)', row.whatsapp],
    ...(opciones?.telefonoStripe && opciones.telefonoStripe !== row.whatsapp
      ? [['Teléfono (Stripe)', opciones.telefonoStripe] as [string, string]]
      : []),
    ['Tipo de visa', row.tipo_visa],
    ['Personas', personas],
    ['Misma cuenta portal', row.misma_cuenta_portal ? 'Sí' : 'No'],
    ['Ciudades', `${ciudades} (${row.consulados.length})`],
    ['Ventana de fechas', ventana],
    ['Días mínimos aviso', String(row.dias_aviso)],
    ...(row.fecha_cita_actual
      ? [['Fecha cita actual', formatearFechaCorta(row.fecha_cita_actual)] as [string, string]]
      : []),
    ['Requisitos DS-160/MRV', row.requisitos_confirmados ? 'Confirmados' : 'No'],
    ['Términos', `v${row.terminos_version} · ${new Date(row.terminos_aceptados_at).toLocaleString('es-CO', { timeZone: 'Australia/Brisbane', dateStyle: 'medium', timeStyle: 'short' })} (Brisbane)`],
    ['Total pagado', total],
  ]

  const filaHtml = ([etiqueta, valor]: [string, string]) => `
        <tr>
          <td style="padding:6px 12px 6px 0;color:#6B6B6B;font-size:13px;width:155px;vertical-align:top;">${esc(etiqueta)}</td>
          <td style="padding:6px 0;color:#0A0A0A;font-size:14px;">${esc(valor)}</td>
        </tr>`

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px 12px;background:#F5F5F0;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:620px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E5E5;border-radius:12px;overflow:hidden;">
    <div style="padding:20px 24px;border-bottom:3px solid #C8FF00;">
      <div style="font-size:12px;letter-spacing:1px;color:#2F4A00;font-weight:bold;">LATAM VISA · REAGENDAMIENTO USA</div>
      <div style="font-size:20px;color:#0A0A0A;font-weight:bold;margin-top:6px;">Nuevo pago recibido</div>
      <div style="font-size:24px;color:#2F4A00;font-weight:bold;margin-top:4px;">${esc(total)}</div>
    </div>

    <div style="padding:20px 24px;">
      <table style="width:100%;border-collapse:collapse;">
        ${filas.map(filaHtml).join('')}
      </table>
    </div>

    <div style="padding:4px 24px 20px;">
      ${linkWa ? `<a href="${esc(linkWa)}" style="display:inline-block;background:#C8FF00;color:#111111;padding:12px 20px;border-radius:8px;font-weight:bold;font-size:14px;text-decoration:none;margin:0 8px 8px 0;">Escribirle por WhatsApp</a>` : ''}
      ${linkWaDirecto ? `<p style="margin:6px 0 12px;font-size:12px;color:#525252;">WhatsApp directo: <a href="${esc(linkWaDirecto)}" style="color:#2F4A00;font-weight:600;">${esc(linkWaDirecto)}</a></p>` : ''}
      <a href="${esc(linkAdmin)}" style="display:inline-block;background:#F2FBDD;color:#2F4A00;border:1px solid #C8FF00;padding:10px 18px;border-radius:8px;font-weight:bold;font-size:13px;text-decoration:none;margin:0 8px 8px 0;">Abrir en Admin</a>
      ${linkStripe ? `<a href="${esc(linkStripe)}" style="display:inline-block;background:#F5F5F0;color:#111111;border:1px solid #D4D4D4;padding:10px 18px;border-radius:8px;font-weight:bold;font-size:13px;text-decoration:none;margin:0 8px 8px 0;">Ver en Stripe</a>` : ''}
    </div>

    <div style="padding:12px 24px;background:#FAFAF7;border-top:1px solid #E5E5E5;color:#737373;font-size:11px;font-family:monospace;">
      ID: ${esc(row.id)} · Session: ${esc(row.stripe_session_id || '—')}
    </div>
  </div>
</body>
</html>`

  return { asunto, html }
}
