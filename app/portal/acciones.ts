'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { resend } from '@/lib/resend'
import { construirCorreoRecuperar } from '@/lib/emails/portal'
import { SITIO, clientePortal } from '@/lib/portal/supabase'
import { mensajeErrorAuth } from '@/lib/portal/textos'
import {
  BUCKET_DOCS,
  MAX_ARCHIVOS_POR_DOC,
  errorDeArchivo,
  esCodigoInvitacion,
  normalizarCodigo,
  esUuid,
  nombreSeguro,
  type MetaArchivo,
} from '@/lib/portal-estudio'
import {
  avisarAdmin,
  clienteDeSesion,
  ipBloqueada,
  ipDelVisitante,
  clientePorCodigoSinContar,
  documentoDelCliente,
  existeEnBucket,
  pagoDelCliente,
  vincularCuenta,
} from '@/lib/portal-estudio/servidor'

export type Estado = { ok: boolean; mensaje: string } | null

const DE = 'LATAM VISA <noreply@latamvisatravel.com>'
const leer = (fd: FormData, campo: string) => String(fd.get(campo) || '').trim()
const correoValido = (v: string) => z.string().email().safeParse(v).success

function registrar(etapa: string, err: { code?: string | null; status?: number | null } | null | undefined) {
  console.error(`[PORTAL-ESTUDIO] ${etapa} falló`, { code: err?.code ?? null, status: err?.status ?? null })
}

// ── Activación e ingreso ───────────────────────────────────────────────────

/* Crear cuenta desde el link de invitación. El link es personal y secreto (lo
   mandamos nosotros directo al estudiante), así que probarlo equivale a probar
   el correo: la cuenta se crea confirmada y entra de una. */
export async function crearCuentaPortal(codigoCrudo: string, _prev: Estado, fd: FormData): Promise<Estado> {
  const codigo = normalizarCodigo(codigoCrudo)
  if (!esCodigoInvitacion(codigo) || (await ipBloqueada(ipDelVisitante()))) redirect(`/i/${codigo || 'invalido'}`)
  const email = leer(fd, 'email').toLowerCase()
  const password = String(fd.get('password') || '')
  if (!correoValido(email)) return { ok: false, mensaje: 'Escribe un correo válido.' }
  if (password.length < 8) return { ok: false, mensaje: 'La contraseña necesita al menos 8 caracteres.' }

  const cliente = await clientePorCodigoSinContar(codigo)
  if (!cliente || cliente.user_id || cliente.activado_at) redirect(`/i/${codigo}`)
  if (new Date(cliente.invite_expira_at).getTime() < Date.now()) redirect(`/i/${codigo}`)

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: cliente.nombre },
  })
  if (error || !data.user) {
    registrar('crear usuario', error)
    return { ok: false, mensaje: mensajeErrorAuth(error) }
  }
  const { error: errorEntrar } = await clientePortal().auth.signInWithPassword({ email, password })
  if (errorEntrar) {
    registrar('entrar tras crear', errorEntrar)
    return { ok: false, mensaje: 'Tu cuenta quedó creada. Elige "Ya tengo cuenta" y entra con tu correo y contraseña.' }
  }
  const r = await vincularCuenta(codigo, data.user.id, email)
  if (r === 'ok' || r === 'ya_tuya') redirect('/portal')
  redirect(`/i/${codigo}`)
}

export async function entrarYActivarPortal(codigoCrudo: string, _prev: Estado, fd: FormData): Promise<Estado> {
  const codigo = normalizarCodigo(codigoCrudo)
  if (!esCodigoInvitacion(codigo) || (await ipBloqueada(ipDelVisitante()))) redirect(`/i/${codigo || 'invalido'}`)
  const email = leer(fd, 'email').toLowerCase()
  const password = String(fd.get('password') || '')
  if (!correoValido(email) || !password) return { ok: false, mensaje: 'Escribe tu correo y tu contraseña.' }
  const { data, error } = await clientePortal().auth.signInWithPassword({ email, password })
  if (error || !data.user) {
    if (error?.code !== 'invalid_credentials') registrar('entrar (activar)', error)
    return { ok: false, mensaje: mensajeErrorAuth(error) }
  }
  const r = await vincularCuenta(codigo, data.user.id, email)
  if (r === 'ok' || r === 'ya_tuya') redirect('/portal')
  if (r === 'cuenta_ocupada') {
    return { ok: false, mensaje: 'Esa cuenta ya está ligada a otro proceso. Usa otro correo para crear tu perfil o escríbenos.' }
  }
  redirect(`/i/${codigo}`)
}

export async function entrarPortal(_prev: Estado, fd: FormData): Promise<Estado> {
  const email = leer(fd, 'email').toLowerCase()
  const password = String(fd.get('password') || '')
  if (!correoValido(email) || !password) return { ok: false, mensaje: 'Escribe tu correo y tu contraseña.' }
  const { error } = await clientePortal().auth.signInWithPassword({ email, password })
  if (error) {
    if (error.code !== 'invalid_credentials') registrar('entrar', error)
    return { ok: false, mensaje: mensajeErrorAuth(error) }
  }
  redirect('/portal')
}

/* Recuperar contraseña: el enlace sale por Resend, igual que en el portal de
   pagos, y la respuesta es la misma exista o no la cuenta. */
export async function recuperarPortal(_prev: Estado, fd: FormData): Promise<Estado> {
  const email = leer(fd, 'email').toLowerCase()
  if (!correoValido(email)) return { ok: false, mensaje: 'Escribe un correo válido.' }
  const respuesta = { ok: true, mensaje: 'Si hay una cuenta con ese correo, te llegará un enlace para cambiar la contraseña en unos minutos. Revisa también spam.' }

  const { data, error } = await supabaseAdmin.auth.admin.generateLink({ type: 'recovery', email })
  if (error || !data.properties?.hashed_token) {
    if (error?.code !== 'user_not_found' && error?.status !== 404) registrar('link de recuperación', error)
    return respuesta
  }
  const ventana = Math.floor(Date.now() / 600_000)
  const link = `${SITIO}/portal/confirmar?token_hash=${data.properties.hashed_token}&type=recovery&next=${encodeURIComponent('/portal/nueva-clave')}`
  const { asunto, html } = construirCorreoRecuperar({ link })
  const { error: errorCorreo } = await resend.emails.send(
    { from: DE, to: email, subject: asunto, html },
    { idempotencyKey: `portal-recuperar/${email}/${ventana}` },
  )
  if (errorCorreo) console.error('[PORTAL-ESTUDIO] correo de recuperación falló', { mensaje: errorCorreo.message })
  return respuesta
}

export async function nuevaClavePortal(_prev: Estado, fd: FormData): Promise<Estado> {
  const password = String(fd.get('password') || '')
  if (password.length < 8) return { ok: false, mensaje: 'La contraseña necesita al menos 8 caracteres.' }
  const supabase = clientePortal()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/portal/recuperar?vencido=1')
  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    registrar('nueva clave', error)
    return { ok: false, mensaje: mensajeErrorAuth(error) }
  }
  redirect('/portal')
}

export async function salirPortal(): Promise<void> {
  await clientePortal().auth.signOut()
  redirect('/portal/login')
}

// ── Subida de archivos (documentos y comprobantes) ─────────────────────────
// Paso 1: el servidor revisa y entrega URLs firmadas. Paso 2: el navegador
// sube directo a Storage (sin pasar por Vercel, así caben los 10 MB). Paso 3:
// el servidor confirma que el archivo existe y lo registra.

export type Destino = { tipo: 'documento'; id: string } | { tipo: 'comprobante'; id: string }
export type Preparada = { ok: true; subidas: { path: string; token: string; nombre: string }[] } | { ok: false; mensaje: string }
export type ArchivoSubido = { path: string; nombre: string; size: number }

async function contexto(destino: Destino) {
  const sesion = await clienteDeSesion()
  if (!sesion || !esUuid(destino.id)) return null
  if (destino.tipo === 'documento') {
    const doc = await documentoDelCliente(destino.id, sesion.cliente.id)
    if (!doc || doc.prepara_latam) return null
    return { sesion, destino, doc, pago: null }
  }
  const pago = await pagoDelCliente(destino.id, sesion.cliente.id)
  if (!pago) return null
  return { sesion, destino, doc: null, pago }
}

const carpeta = (c: NonNullable<Awaited<ReturnType<typeof contexto>>>) =>
  c.doc ? `${c.doc.cotizacion_id}/${c.doc.codigo}` : `${c.pago!.cotizacion_id}/comprobantes`

export async function prepararSubida(destino: Destino, archivos: MetaArchivo[]): Promise<Preparada> {
  const c = await contexto(destino)
  if (!c) return { ok: false, mensaje: 'No encontramos ese documento. Recarga la página e intenta otra vez.' }
  if (!archivos.length) return { ok: false, mensaje: 'Elige al menos un archivo.' }
  if (c.doc?.estado === 'revisado') return { ok: false, mensaje: 'Este documento ya fue revisado. Si necesitas cambiarlo, escríbenos.' }
  if (c.pago?.estado === 'pagado') return { ok: false, mensaje: 'Esta cuota ya está pagada.' }
  if (c.pago && archivos.length > 1) return { ok: false, mensaje: 'Sube un comprobante a la vez.' }
  for (const f of archivos) {
    const e = errorDeArchivo(f)
    if (e) return { ok: false, mensaje: e }
  }
  if (c.doc) {
    const { count } = await supabaseAdmin.from('documentos_archivos').select('id', { count: 'exact', head: true }).eq('documento_id', c.doc.id)
    if ((count ?? 0) + archivos.length > MAX_ARCHIVOS_POR_DOC) {
      return { ok: false, mensaje: `Máximo ${MAX_ARCHIVOS_POR_DOC} archivos por documento.` }
    }
  }
  const base = carpeta(c)
  const prefijo = c.pago ? `cuota-${c.pago.orden}-` : ''
  const subidas: { path: string; token: string; nombre: string }[] = []
  for (const f of archivos) {
    const path = `${base}/${prefijo}${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${nombreSeguro(f.name)}`
    const { data, error } = await supabaseAdmin.storage.from(BUCKET_DOCS).createSignedUploadUrl(path)
    if (error || !data) {
      console.error('[PORTAL-ESTUDIO] URL de subida falló', { mensaje: error?.message })
      return { ok: false, mensaje: 'No pudimos preparar la subida. Intenta otra vez en un momento.' }
    }
    subidas.push({ path, token: data.token, nombre: f.name })
  }
  return { ok: true, subidas }
}

export async function confirmarSubida(destino: Destino, subidos: ArchivoSubido[]): Promise<{ ok: boolean; mensaje: string }> {
  const c = await contexto(destino)
  if (!c) return { ok: false, mensaje: 'No encontramos ese documento. Recarga la página.' }
  const base = carpeta(c)
  if (!subidos.length || subidos.length > MAX_ARCHIVOS_POR_DOC) return { ok: false, mensaje: 'Archivos inválidos.' }
  for (const s of subidos) {
    if (!s.path.startsWith(`${base}/`) || s.path.includes('..') || !(await existeEnBucket(s.path))) {
      return { ok: false, mensaje: 'Uno de los archivos no llegó completo. Intenta subirlo otra vez.' }
    }
  }
  const ahora = new Date().toISOString()
  const quien = c.sesion.cliente.nombre || 'Un estudiante'

  if (c.doc) {
    const { error } = await supabaseAdmin.from('documentos_archivos').insert(
      subidos.map((s) => ({ documento_id: c.doc!.id, path: s.path, nombre: s.nombre.slice(0, 200), tamano_bytes: s.size, subido_por: 'cliente' })),
    )
    if (error) {
      console.error('[PORTAL-ESTUDIO] registrar archivos falló', { code: error.code })
      return { ok: false, mensaje: 'No pudimos guardar el archivo. Intenta otra vez.' }
    }
    // Un documento rechazado que se vuelve a subir queda "subido" para revisión.
    await supabaseAdmin.from('documentos_requeridos').update({ estado: 'subido', subido_at: ahora }).eq('id', c.doc.id)
    // Un solo aviso: cuando este archivo deja completos todos los documentos obligatorios
    // (no uno por cada archivo que sube el cliente).
    const previo = c.doc.estado
    if (previo === 'pendiente' || previo === 'rechazado') {
      const { data: todos } = await supabaseAdmin
        .from('documentos_requeridos')
        .select('obligatorio, estado')
        .eq('cotizacion_id', c.doc.cotizacion_id)
        .eq('prepara_latam', false)
      const lista = todos || []
      const obligatorios = lista.filter((d) => d.obligatorio)
      const faltan = obligatorios.filter((d) => d.estado === 'pendiente' || d.estado === 'rechazado').length
      if (obligatorios.length > 0 && faltan === 0) {
        const opcionales = lista.filter((d) => !d.obligatorio)
        const opcSubidos = opcionales.filter((d) => d.estado !== 'pendiente').length
        await avisarAdmin(`${quien} terminó de subir sus documentos`, [
          `${quien} ya subió los ${obligatorios.length} documentos obligatorios.`,
          opcionales.length ? `Opcionales: ${opcSubidos} de ${opcionales.length} subidos hasta ahora.` : 'No tiene documentos opcionales en su lista.',
          'Quedaron pendientes de revisión en el admin.',
        ])
      }
    }
  } else {
    const pago = c.pago!
    const s = subidos[0]
    const { error } = await supabaseAdmin
      .from('pagos_estudio').update({ comprobante_path: s.path, comprobante_at: ahora }).eq('id', pago.id)
    if (error) {
      console.error('[PORTAL-ESTUDIO] registrar comprobante falló', { code: error.code })
      return { ok: false, mensaje: 'No pudimos guardar el comprobante. Intenta otra vez.' }
    }
    await avisarAdmin(`Comprobante de pago: cuota ${pago.orden} · ${quien}`, [
      `${quien} subió el comprobante de la cuota ${pago.orden} (${pago.concepto}, AUD ${pago.monto}).`,
      'Revísalo y márcala como pagada en el admin.',
    ])
  }
  revalidatePath('/portal')
  return { ok: true, mensaje: 'Listo, recibimos tu archivo.' }
}

export async function quitarArchivo(archivoId: string): Promise<{ ok: boolean; mensaje: string }> {
  const sesion = await clienteDeSesion()
  if (!sesion || !esUuid(archivoId)) return { ok: false, mensaje: 'No encontramos ese archivo.' }
  const { data: a } = await supabaseAdmin
    .from('documentos_archivos').select('id, path, documento_id, subido_por').eq('id', archivoId).maybeSingle()
  if (!a || a.subido_por !== 'cliente') return { ok: false, mensaje: 'No encontramos ese archivo.' }
  const doc = await documentoDelCliente(a.documento_id, sesion.cliente.id)
  if (!doc) return { ok: false, mensaje: 'No encontramos ese archivo.' }
  if (doc.estado === 'revisado') return { ok: false, mensaje: 'Este documento ya fue revisado. Escríbenos si necesitas cambiarlo.' }

  await supabaseAdmin.storage.from(BUCKET_DOCS).remove([a.path])
  await supabaseAdmin.from('documentos_archivos').delete().eq('id', a.id)
  const { count } = await supabaseAdmin.from('documentos_archivos').select('id', { count: 'exact', head: true }).eq('documento_id', doc.id)
  if (!count) await supabaseAdmin.from('documentos_requeridos').update({ estado: 'pendiente', subido_at: null }).eq('id', doc.id)
  revalidatePath('/portal')
  return { ok: true, mensaje: 'Archivo quitado.' }
}

/** URL temporal para ver/descargar un archivo propio (cliente) — 10 minutos. */
export async function descargarArchivoPropio(archivoId: string): Promise<string | null> {
  const sesion = await clienteDeSesion()
  if (!sesion || !esUuid(archivoId)) return null
  const { data: a } = await supabaseAdmin.from('documentos_archivos').select('path, documento_id').eq('id', archivoId).maybeSingle()
  if (!a) return null
  if (!(await documentoDelCliente(a.documento_id, sesion.cliente.id))) return null
  const { data } = await supabaseAdmin.storage.from(BUCKET_DOCS).createSignedUrl(a.path, 600)
  return data?.signedUrl ?? null
}

