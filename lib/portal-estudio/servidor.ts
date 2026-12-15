/* Lado servidor del portal de estudiantes. Todo corre con la service key:
   el navegador solo LEE (RLS) y cada escritura pasa por aquí, después de
   comprobar que el registro es del cliente de la sesión. */

import { supabaseAdmin } from '@/lib/supabase/admin'
import { resend } from '@/lib/resend'
import { usuarioActual } from '@/lib/portal/supabase'
import { createHash } from 'crypto'
import { headers } from 'next/headers'
import {
  BUCKET_DOCS,
  CORREO_INTERNO,
  esCodigoInvitacion,
  normalizarCodigo,
  type ClientePortal,
} from './index'

const DE = 'LATAM VISA <noreply@latamvisatravel.com>'

const escapar = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const COLUMNAS_CLIENTE = 'id, user_id, nombre, email, telefono, invite_expira_at, activado_at'

/** Cliente del portal ligado a la sesión actual (o null si no hay sesión / no es estudiante). */
export async function clienteDeSesion(): Promise<{ userId: string; cliente: ClientePortal } | null> {
  const { user } = await usuarioActual()
  if (!user) return null
  const { data } = await supabaseAdmin.from('clientes_portal').select(COLUMNAS_CLIENTE).eq('user_id', user.id).maybeSingle()
  if (!data) return null
  return { userId: user.id, cliente: data as ClientePortal }
}

/** Liga la cuenta al cliente de la invitación. Atómico: solo si nadie la usó. */
export async function vincularCuenta(codigo: string, userId: string, email: string):
  Promise<'ok' | 'ya_tuya' | 'invalido' | 'usado' | 'vencido' | 'cuenta_ocupada'> {
  const { data: c } = await supabaseAdmin
    .from('clientes_portal').select('id, user_id, activado_at, invite_expira_at').eq('codigo_invitacion', normalizarCodigo(codigo)).maybeSingle()
  if (!c) return 'invalido'
  if (c.user_id === userId) return 'ya_tuya'
  if (c.user_id || c.activado_at) return 'usado'
  if (new Date(c.invite_expira_at).getTime() < Date.now()) return 'vencido'

  const { data, error } = await supabaseAdmin
    .from('clientes_portal')
    .update({ user_id: userId, activado_at: new Date().toISOString(), email })
    .eq('id', c.id).is('user_id', null)
    .select('id')
  if (error) {
    // user_id es UNIQUE: esa cuenta ya está ligada a otro cliente.
    if (error.code === '23505') return 'cuenta_ocupada'
    throw new Error(`vincularCuenta: ${error.code} ${error.message}`)
  }
  return data && data.length ? 'ok' : 'usado'
}

/* Quien entra con un correo CONFIRMADO que tiene una invitación pendiente (el
   admin la creó con ese mismo correo) queda ligado sin pasar por el link: así
   no se queda con un panel vacío si ya tenía cuenta de antes. */
export async function vincularPorCorreo(userId: string, email: string | undefined | null, confirmado: boolean): Promise<boolean> {
  if (!email || !confirmado) return false
  const { data } = await supabaseAdmin
    .from('clientes_portal').select('id, invite_expira_at')
    .ilike('email', email.trim()).is('user_id', null).is('activado_at', null)
    .gt('invite_expira_at', new Date().toISOString())
  if (!data || data.length !== 1) return false // ninguna o ambigua: que use su link
  const { data: ok, error } = await supabaseAdmin
    .from('clientes_portal').update({ user_id: userId, activado_at: new Date().toISOString() })
    .eq('id', data[0].id).is('user_id', null).select('id')
  return !error && Boolean(ok?.length)
}

/* ── Rate limiting de /i/[codigo] ───────────────────────────────────────────
   Cada intento queda en invitacion_intentos (IP con hash, sin guardar la IP en
   claro). Más de MAX_FALLOS fallos de la misma IP en la ventana → bloqueada. */
const MAX_FALLOS = 8
const VENTANA_MIN = 10

export function ipDelVisitante(): string {
  const h = headers()
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'desconocida'
  return createHash('sha256').update(ip + (process.env.SUPABASE_SERVICE_ROLE_KEY || '').slice(-12)).digest('hex').slice(0, 32)
}

export async function ipBloqueada(ip: string): Promise<boolean> {
  const desde = new Date(Date.now() - VENTANA_MIN * 60_000).toISOString()
  const { count } = await supabaseAdmin
    .from('invitacion_intentos').select('id', { count: 'exact', head: true })
    .eq('ip', ip).eq('acierto', false).gte('created_at', desde)
  return (count ?? 0) >= MAX_FALLOS
}

async function registrarIntento(ip: string, codigo: string, acierto: boolean) {
  await supabaseAdmin.from('invitacion_intentos').insert({ ip, codigo: codigo.slice(0, 12), acierto })
  // Limpieza ocasional (~2% de las veces): nada de más de 7 días.
  if (Math.random() < 0.02) {
    await supabaseAdmin.from('invitacion_intentos').delete().lt('created_at', new Date(Date.now() - 7 * 86_400_000).toISOString())
  }
}

export type RevisionCodigo =
  | { estado: 'bloqueado' }
  | { estado: 'invalido' }
  | { estado: 'ok'; cliente: { id: string; user_id: string | null; nombre: string; email: string | null; activado_at: string | null; invite_expira_at: string } }

/** Valida el código de un link /i/<codigo> contando los fallos por IP. */
export async function revisarCodigo(crudo: string): Promise<RevisionCodigo> {
  const ip = ipDelVisitante()
  if (await ipBloqueada(ip)) return { estado: 'bloqueado' }
  const codigo = normalizarCodigo(crudo)
  const { data } = esCodigoInvitacion(codigo)
    ? await supabaseAdmin
        .from('clientes_portal').select('id, user_id, nombre, email, activado_at, invite_expira_at').eq('codigo_invitacion', codigo).maybeSingle()
    : { data: null }
  await registrarIntento(ip, codigo, Boolean(data))
  return data ? { estado: 'ok', cliente: data } : { estado: 'invalido' }
}

/** Lectura del cliente de un código ya validado por la página (no suma intentos). */
export async function clientePorCodigoSinContar(codigo: string) {
  const { data } = await supabaseAdmin
    .from('clientes_portal').select('id, user_id, nombre, email, activado_at, invite_expira_at')
    .eq('codigo_invitacion', normalizarCodigo(codigo)).maybeSingle()
  return data
}

export async function clientePorToken(token: string) {
  const { data } = await supabaseAdmin
    .from('clientes_portal').select('id, user_id, nombre, email, activado_at, invite_expira_at').eq('invite_token', token).maybeSingle()
  return data
}

/** El documento existe y pertenece al cliente. */
export async function documentoDelCliente(docId: string, clienteId: string) {
  const { data } = await supabaseAdmin
    .from('documentos_requeridos')
    .select('id, cotizacion_id, codigo, nombre, prepara_latam, estado, cotizaciones_estudio!inner(cliente_id, nombre)')
    .eq('id', docId).maybeSingle()
  const cot = data?.cotizaciones_estudio as unknown as { cliente_id: string | null; nombre: string } | undefined
  if (!data || !cot || cot.cliente_id !== clienteId) return null
  return { ...data, cotizante: cot.nombre }
}

export async function pagoDelCliente(pagoId: string, clienteId: string) {
  const { data } = await supabaseAdmin
    .from('pagos_estudio')
    .select('id, cotizacion_id, orden, concepto, monto, estado, comprobante_path, cotizaciones_estudio!inner(cliente_id, nombre)')
    .eq('id', pagoId).maybeSingle()
  const cot = data?.cotizaciones_estudio as unknown as { cliente_id: string | null; nombre: string } | undefined
  if (!data || !cot || cot.cliente_id !== clienteId) return null
  return { ...data, cotizante: cot.nombre }
}

/** Confirma que el archivo subido con URL firmada existe de verdad en el bucket. */
export async function existeEnBucket(path: string): Promise<boolean> {
  const i = path.lastIndexOf('/')
  const carpeta = path.slice(0, i)
  const nombre = path.slice(i + 1)
  const { data } = await supabaseAdmin.storage.from(BUCKET_DOCS).list(carpeta, { limit: 100, search: nombre })
  return Boolean(data?.some((o) => o.name === nombre))
}

export async function urlDescarga(path: string, segundos = 3600): Promise<string | null> {
  const { data } = await supabaseAdmin.storage.from(BUCKET_DOCS).createSignedUrl(path, segundos)
  return data?.signedUrl ?? null
}

/** Aviso interno a future@ cuando el estudiante sube algo. Nunca rompe la acción. */
export async function avisarAdmin(asunto: string, lineas: string[]) {
  try {
    const html = `<div style="font-family:Arial,Helvetica,sans-serif;color:#0d2b0d;font-size:15px;line-height:1.6">
${lineas.map((l) => `<p style="margin:0 0 10px">${escapar(l)}</p>`).join('\n')}
<p style="margin:16px 0 0"><a href="https://www.latamvisatravel.com/admin/cotizaciones-estudio" style="color:#2F4A00;font-weight:bold">Abrir el admin</a></p>
</div>`
    const { error } = await resend.emails.send({ from: DE, to: CORREO_INTERNO, subject: asunto, html })
    if (error) console.error('[PORTAL-ESTUDIO] aviso interno falló', { mensaje: error.message })
  } catch (e) {
    console.error('[PORTAL-ESTUDIO] aviso interno falló', { mensaje: (e as Error).message })
  }
}
