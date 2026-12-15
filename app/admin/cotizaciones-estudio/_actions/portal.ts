"use server"

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { resend } from '@/lib/resend'
import { construirCorreoInvitacionEstudio } from '@/lib/emails/portal'
import {
  BUCKET_DOCS, DIAS_INVITACION, asuntoCorreoInvitacion, enlaceCorto, errorDeArchivo, esEstadoProceso, esUuid, mensajeCorreoInvitacion,
  mensajeWhatsAppInvitacion, nombreSeguro, type MetaArchivo,
} from '@/lib/portal-estudio'
import { existeEnBucket } from '@/lib/portal-estudio/servidor'

/* Mismo candado que el resto del admin: una server action se puede invocar con
   un POST suelto, así que se revisa la cookie aquí también. */
function esAdmin(): boolean {
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim()
  return Boolean(envPassword) && cookies().get('admin_auth')?.value === envPassword
}

const NO_AUTORIZADO = { ok: false as const, error: 'Sesión de admin expirada. Vuelve a iniciar sesión.' }
type R<T = object> = ({ ok: true } & T) | { ok: false; error: string }

const DE = 'LATAM VISA <noreply@latamvisatravel.com>'
const revalidar = (id: string) => revalidatePath(`/admin/cotizaciones-estudio/${id}`)

export interface Invitacion {
  link: string
  expira: string
  activado: boolean
  whatsapp: string
  correoAsunto: string
  correoTexto: string
}

function armarInvitacion(c: { nombre: string; codigo_invitacion: string; invite_expira_at: string; activado_at: string | null }): Invitacion {
  const link = enlaceCorto(c.codigo_invitacion)
  return {
    link, expira: c.invite_expira_at, activado: Boolean(c.activado_at),
    whatsapp: mensajeWhatsAppInvitacion(c.nombre, link),
    correoAsunto: asuntoCorreoInvitacion(),
    correoTexto: mensajeCorreoInvitacion(c.nombre, link),
  }
}

/** Link y mensajes de un cliente ya invitado (para mostrarlos al abrir la cotización). */
export async function invitacionDe(clienteId: string): Promise<Invitacion | null> {
  const { data } = await supabaseAdmin
    .from('clientes_portal').select('nombre, codigo_invitacion, invite_expira_at, activado_at').eq('id', clienteId).maybeSingle()
  return data ? armarInvitacion(data) : null
}

/** Crea (o reutiliza) al cliente, lo liga a la cotización y siembra documentos y cuotas si faltan. */
export async function invitarAlPortal(cotizacionId: string): Promise<R<{ invitacion: Invitacion }>> {
  if (!esAdmin()) return NO_AUTORIZADO
  if (!esUuid(cotizacionId)) return { ok: false, error: 'Cotización inválida.' }

  const { data: q } = await supabaseAdmin
    .from('cotizaciones_estudio').select('id, nombre, email, telefono, cliente_id').eq('id', cotizacionId).maybeSingle()
  if (!q) return { ok: false, error: 'No encontramos la cotización.' }
  if (!q.nombre?.trim()) return { ok: false, error: 'Ponle el nombre del cliente a la cotización antes de invitarlo.' }

  let clienteId = q.cliente_id as string | null
  if (!clienteId && q.email) {
    const { data: previo } = await supabaseAdmin.from('clientes_portal').select('id').ilike('email', q.email.trim()).limit(1).maybeSingle()
    clienteId = previo?.id ?? null
  }
  if (!clienteId) {
    const { data: nuevo, error } = await supabaseAdmin
      .from('clientes_portal').insert({ nombre: q.nombre.trim(), email: q.email?.trim() || null, telefono: q.telefono?.trim() || null })
      .select('id').single()
    if (error || !nuevo) {
      console.error('[PORTAL-ESTUDIO] crear cliente falló', { code: error?.code })
      return { ok: false, error: 'No pudimos crear al cliente.' }
    }
    clienteId = nuevo.id
  }
  await supabaseAdmin.from('cotizaciones_estudio').update({ cliente_id: clienteId }).eq('id', cotizacionId)

  // Idempotentes: no pisan nada si ya existían.
  await supabaseAdmin.rpc('sembrar_documentos_estudio', { p_cotizacion: cotizacionId })
  await supabaseAdmin.rpc('sembrar_pagos_estudio', { p_cotizacion: cotizacionId, p_fecha_base: new Date().toISOString().slice(0, 10) })

  const inv = await invitacionDe(clienteId!)
  revalidar(cotizacionId)
  return inv ? { ok: true, invitacion: inv } : { ok: false, error: 'No pudimos leer la invitación.' }
}

/** Link nuevo (token nuevo, 14 días). Si ya activó su cuenta, el link viejo ya no se usa. */
export async function regenerarInvitacion(cotizacionId: string): Promise<R<{ invitacion: Invitacion }>> {
  if (!esAdmin()) return NO_AUTORIZADO
  const { data: q } = await supabaseAdmin.from('cotizaciones_estudio').select('cliente_id').eq('id', cotizacionId).maybeSingle()
  if (!q?.cliente_id) return { ok: false, error: 'Esta cotización todavía no tiene cliente. Usa "Invitar al portal".' }
  const { data: codigo, error: errorCodigo } = await supabaseAdmin.rpc('generar_codigo_invitacion')
  if (errorCodigo || !codigo) return { ok: false, error: 'No pudimos generar un código nuevo.' }
  const expira = new Date(Date.now() + DIAS_INVITACION * 24 * 3600 * 1000).toISOString()
  const { error } = await supabaseAdmin.from('clientes_portal').update({ codigo_invitacion: codigo, invite_expira_at: expira }).eq('id', q.cliente_id)
  if (error) return { ok: false, error: 'No pudimos regenerar el link.' }
  const inv = await invitacionDe(q.cliente_id)
  revalidar(cotizacionId)
  return inv ? { ok: true, invitacion: inv } : { ok: false, error: 'No pudimos leer la invitación.' }
}

export async function enviarInvitacionPorCorreo(cotizacionId: string, correo: string): Promise<R> {
  if (!esAdmin()) return NO_AUTORIZADO
  const email = correo.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Escribe un correo válido.' }
  const { data: q } = await supabaseAdmin.from('cotizaciones_estudio').select('cliente_id').eq('id', cotizacionId).maybeSingle()
  if (!q?.cliente_id) return { ok: false, error: 'Primero usa "Invitar al portal".' }
  const { data: c } = await supabaseAdmin.from('clientes_portal').select('nombre, codigo_invitacion, activado_at').eq('id', q.cliente_id).maybeSingle()
  if (!c) return { ok: false, error: 'No encontramos al cliente.' }
  if (c.activado_at) return { ok: false, error: 'Este cliente ya activó su perfil. Genera un link nuevo si necesita entrar de nuevo.' }
  const { asunto, html } = construirCorreoInvitacionEstudio({ nombre: c.nombre, link: enlaceCorto(c.codigo_invitacion) })
  const { error } = await resend.emails.send({ from: DE, to: email, replyTo: 'future@latamvisas.com.au', subject: asunto, html })
  if (error) {
    console.error('[PORTAL-ESTUDIO] enviar invitación falló', { mensaje: error.message })
    return { ok: false, error: 'No pudimos enviar el correo. Copia el mensaje y envíalo tú.' }
  }
  await supabaseAdmin.from('clientes_portal').update({ email }).eq('id', q.cliente_id)
  return { ok: true }
}

export async function cambiarEstadoProceso(cotizacionId: string, estado: string): Promise<R> {
  if (!esAdmin()) return NO_AUTORIZADO
  if (!esUuid(cotizacionId) || !esEstadoProceso(estado)) return { ok: false, error: 'Estado inválido.' }
  const { error } = await supabaseAdmin.from('cotizaciones_estudio').update({ estado_proceso: estado }).eq('id', cotizacionId)
  if (error) return { ok: false, error: 'No pudimos cambiar el estado.' }
  revalidar(cotizacionId)
  return { ok: true }
}

export async function marcarPago(cotizacionId: string, pagoId: string, pagado: boolean, fecha?: string): Promise<R> {
  if (!esAdmin()) return NO_AUTORIZADO
  if (!esUuid(pagoId)) return { ok: false, error: 'Cuota inválida.' }
  const f = /^\d{4}-\d{2}-\d{2}$/.test(fecha || '') ? fecha! : new Date().toISOString().slice(0, 10)
  const { error } = await supabaseAdmin
    .from('pagos_estudio').update(pagado ? { estado: 'pagado', fecha_pago: f } : { estado: 'pendiente', fecha_pago: null })
    .eq('id', pagoId).eq('cotizacion_id', cotizacionId)
  if (error) return { ok: false, error: 'No pudimos actualizar la cuota.' }
  revalidar(cotizacionId)
  return { ok: true }
}

export async function revisarDocumento(cotizacionId: string, docId: string, estado: 'revisado' | 'rechazado' | 'subido' | 'pendiente', nota: string): Promise<R> {
  if (!esAdmin()) return NO_AUTORIZADO
  if (!esUuid(docId)) return { ok: false, error: 'Documento inválido.' }
  const limpia = nota.trim().slice(0, 600)
  if (estado === 'rechazado' && !limpia) return { ok: false, error: 'Escribe la nota para el cliente: qué hay que corregir.' }
  const { error } = await supabaseAdmin
    .from('documentos_requeridos').update({ estado, nota_admin: limpia || null }).eq('id', docId).eq('cotizacion_id', cotizacionId)
  if (error) return { ok: false, error: 'No pudimos actualizar el documento.' }
  revalidar(cotizacionId)
  return { ok: true }
}

export async function agregarDocumento(cotizacionId: string, datos: { nombre: string; descripcion: string; grupo: string; prepara_latam: boolean; obligatorio: boolean }): Promise<R> {
  if (!esAdmin()) return NO_AUTORIZADO
  const nombre = datos.nombre.trim().slice(0, 160)
  if (!nombre) return { ok: false, error: 'Ponle un nombre al documento.' }
  const { data: ultimos } = await supabaseAdmin.from('documentos_requeridos').select('orden').eq('cotizacion_id', cotizacionId).lt('orden', 1000).order('orden', { ascending: false }).limit(1)
  const codigo = `extra-${Date.now().toString(36)}`
  const { error } = await supabaseAdmin.from('documentos_requeridos').insert({
    cotizacion_id: cotizacionId, codigo, nombre, descripcion: datos.descripcion.trim().slice(0, 600) || null,
    grupo: datos.prepara_latam ? 'Los prepara LATAM VISA' : (datos.grupo.trim().slice(0, 60) || 'Otros documentos'),
    prepara_latam: datos.prepara_latam, obligatorio: datos.prepara_latam ? false : datos.obligatorio,
    orden: (ultimos?.[0]?.orden ?? 0) + 5,
  })
  if (error) return { ok: false, error: 'No pudimos agregar el documento.' }
  revalidar(cotizacionId)
  return { ok: true }
}

export async function quitarDocumento(cotizacionId: string, docId: string): Promise<R> {
  if (!esAdmin()) return NO_AUTORIZADO
  if (!esUuid(docId)) return { ok: false, error: 'Documento inválido.' }
  const { data: archivos } = await supabaseAdmin.from('documentos_archivos').select('path').eq('documento_id', docId)
  if (archivos?.length) await supabaseAdmin.storage.from(BUCKET_DOCS).remove(archivos.map((a) => a.path))
  const { error } = await supabaseAdmin.from('documentos_requeridos').delete().eq('id', docId).eq('cotizacion_id', cotizacionId)
  if (error) return { ok: false, error: 'No pudimos quitar el documento.' }
  revalidar(cotizacionId)
  return { ok: true }
}

export async function aplicarPlantillaDocumentos(cotizacionId: string): Promise<R<{ agregados: number }>> {
  if (!esAdmin()) return NO_AUTORIZADO
  const { data, error } = await supabaseAdmin.rpc('sembrar_documentos_estudio', { p_cotizacion: cotizacionId })
  if (error) return { ok: false, error: 'No pudimos aplicar la plantilla.' }
  revalidar(cotizacionId)
  return { ok: true, agregados: Number(data) || 0 }
}

// ── Archivos: ver, y subir como admin (documentos que prepara LATAM VISA) ──

export async function urlArchivoAdmin(path: string): Promise<string | null> {
  if (!esAdmin()) return null
  const { data } = await supabaseAdmin.storage.from(BUCKET_DOCS).createSignedUrl(path, 600)
  return data?.signedUrl ?? null
}

export async function prepararSubidaAdmin(docId: string, archivos: MetaArchivo[]):
  Promise<{ ok: true; subidas: { path: string; token: string; nombre: string }[] } | { ok: false; error: string }> {
  if (!esAdmin()) return NO_AUTORIZADO
  const { data: d } = await supabaseAdmin.from('documentos_requeridos').select('id, cotizacion_id, codigo').eq('id', docId).maybeSingle()
  if (!d) return { ok: false, error: 'Documento no encontrado.' }
  const subidas = []
  for (const f of archivos) {
    const e = errorDeArchivo(f)
    if (e) return { ok: false, error: e }
    const path = `${d.cotizacion_id}/${d.codigo}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${nombreSeguro(f.name)}`
    const { data, error } = await supabaseAdmin.storage.from(BUCKET_DOCS).createSignedUploadUrl(path)
    if (error || !data) return { ok: false, error: 'No pudimos preparar la subida.' }
    subidas.push({ path, token: data.token, nombre: f.name })
  }
  return { ok: true, subidas }
}

export async function confirmarSubidaAdmin(docId: string, subidos: { path: string; nombre: string; size: number }[]): Promise<R> {
  if (!esAdmin()) return NO_AUTORIZADO
  const { data: d } = await supabaseAdmin.from('documentos_requeridos').select('id, cotizacion_id, codigo, prepara_latam').eq('id', docId).maybeSingle()
  if (!d) return { ok: false, error: 'Documento no encontrado.' }
  for (const s of subidos) {
    if (!s.path.startsWith(`${d.cotizacion_id}/${d.codigo}/`) || s.path.includes('..') || !(await existeEnBucket(s.path))) {
      return { ok: false, error: 'Un archivo no llegó completo.' }
    }
  }
  const { error } = await supabaseAdmin.from('documentos_archivos').insert(
    subidos.map((s) => ({ documento_id: d.id, path: s.path, nombre: s.nombre.slice(0, 200), tamano_bytes: s.size, subido_por: 'admin' })),
  )
  if (error) return { ok: false, error: 'No pudimos guardar el archivo.' }
  // Un documento que prepara LATAM VISA queda "Listo" al subirlo.
  if (d.prepara_latam) await supabaseAdmin.from('documentos_requeridos').update({ estado: 'revisado' }).eq('id', d.id)
  revalidar(d.cotizacion_id)
  return { ok: true }
}

export async function quitarArchivoAdmin(cotizacionId: string, archivoId: string): Promise<R> {
  if (!esAdmin()) return NO_AUTORIZADO
  if (!esUuid(archivoId)) return { ok: false, error: 'Archivo inválido.' }
  const { data: a } = await supabaseAdmin.from('documentos_archivos').select('path').eq('id', archivoId).maybeSingle()
  if (a) await supabaseAdmin.storage.from(BUCKET_DOCS).remove([a.path])
  await supabaseAdmin.from('documentos_archivos').delete().eq('id', archivoId)
  revalidar(cotizacionId)
  return { ok: true }
}
