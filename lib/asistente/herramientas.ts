// Lo que la asistente puede hacer. Corre en el servidor con la service key,
// SOLO después de pasar los dos candados (ver app/admin/asistente/hablar).
//
// Reglas de datos:
// - Se eligen columnas a mano: nada de pasaportes, teléfonos, correos ni archivos.
// - Todo texto libre pasa por limpiarTexto().
// - Nada se envía a un cliente y nada se borra.

import { z } from 'zod'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { linkEmail, linkWhatsApp, type Resultado } from '@/lib/clientes-whatsapp/schema'
import { addDays, dayNameEs, esFecha, todayBrisbane } from '@/lib/deadlines/dates'
import { GRUPOS_CLIENTES } from './agente'
import { coincideNombre, limpiarTexto, saludo, type Conteos } from './texto'

const UUID = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'id inválido')
const FECHA = z.string().refine(esFecha, 'La fecha debe ser AAAA-MM-DD')
const opcional = <T extends z.ZodTypeAny>(s: T) => z.preprocess((v) => (v === '' || v === null ? undefined : v), s.optional())

const RESULTADOS_POR_GRUPO: Record<(typeof GRUPOS_CLIENTES)[number], Resultado[]> = {
  en_proceso: ['En proceso'],
  con_cita: ['Cita agendada'],
  cotizados_sin_pago: ['Cotizado – sin pago'],
  sin_respuesta: ['Sin respuesta / Ghost', 'Primer contacto / llamada'],
  negados: ['Negada', 'Negada (por etiqueta)'],
}

const TABLAS_VISA = [
  ['USA', 'visa_applications_usa'],
  ['Canadá', 'visa_applications_canada'],
  ['Japón', 'visa_applications_japon'],
  ['Reino Unido', 'visa_applications_uk'],
  ['Schengen', 'visa_applications_schengen'],
  ['Australia', 'aplicaciones_turismo_australia'],
] as const

export interface Borrador {
  id: string
  cliente: string
  canal: 'correo' | 'whatsapp'
  asunto: string | null
  mensaje: string
  enlace: string | null
}

// Un error de lectura no puede sonar como "no hay nada pendiente".
function datos<T>(r: { data: T | null; error: { message: string } | null }, que: string): T {
  if (r.error || r.data === null) {
    console.error('[ASISTENTE]', que, r.error?.message)
    throw new Error(`No pude leer ${que}`)
  }
  return r.data
}

async function contar(consulta: PromiseLike<{ count: number | null; error: { message: string } | null }>, que: string): Promise<number> {
  const { count, error } = await consulta
  if (error) {
    console.error('[ASISTENTE]', que, error.message)
    throw new Error(`No pude leer ${que}`)
  }
  return count || 0
}

const conteo = (tabla: string) => supabaseAdmin.from(tabla).select('id', { count: 'exact', head: true })

export async function resumenInicial(): Promise<{ saludo: string; hoy: string }> {
  const hoy = todayBrisbane()
  const deadlines = () => conteo('admin_deadlines').eq('category', 'latam').eq('done', false)
  const [tareasAtrasadas, tareasHoy, pagosVencidos, documentosPorRevisar, borradoresPendientes] = await Promise.all([
    contar(deadlines().lt('due_date', hoy), 'las tareas'),
    contar(deadlines().eq('due_date', hoy), 'las tareas'),
    contar(conteo('pagos_estudio').eq('estado', 'pendiente').lt('fecha_limite', hoy), 'los pagos'),
    contar(conteo('documentos_requeridos').eq('estado', 'subido'), 'los documentos'),
    contar(conteo('asistente_borradores').eq('estado', 'pendiente'), 'los borradores'),
  ])
  const c: Conteos = { tareasAtrasadas, tareasHoy, pagosVencidos, documentosPorRevisar, borradoresPendientes }
  return { saludo: saludo(c), hoy: `${dayNameEs(hoy)} ${hoy}` }
}

async function verPendientes() {
  const hoy = todayBrisbane()
  const [deadlines, tablero, pagos, docs, borradores, reagendamientos, ...visas] = await Promise.all([
    supabaseAdmin
      .from('admin_deadlines')
      .select('id, due_date, title, rama, prioridad')
      .eq('category', 'latam')
      .eq('done', false)
      .lte('due_date', addDays(hoy, 7))
      .order('due_date', { ascending: false }),
    supabaseAdmin.from('admin_tasks').select('id, title, status, priority').in('status', ['por_hacer', 'en_progreso']),
    supabaseAdmin
      .from('pagos_estudio')
      .select('concepto, monto, fecha_limite, cotizaciones_estudio(nombre)')
      .eq('estado', 'pendiente')
      .lte('fecha_limite', addDays(hoy, 14))
      .order('fecha_limite'),
    supabaseAdmin.from('documentos_requeridos').select('nombre, cotizaciones_estudio(nombre)').eq('estado', 'subido').limit(40),
    contar(conteo('asistente_borradores').eq('estado', 'pendiente'), 'los borradores'),
    supabaseAdmin.from('reagendamientos').select('nombre, estado').in('estado', ['pendiente_pago', 'pagado', 'en_busqueda']),
    ...TABLAS_VISA.map(([pais, tabla]) =>
      contar(conteo(tabla).eq('status', 'pending'), `las visas de ${pais}`).then((n) => ({ pais, sin_cerrar: n }))
    ),
  ])

  const tareas = datos(deadlines, 'las tareas').map((t) => ({
    id: t.id,
    lista: 'deadlines',
    titulo: limpiarTexto(t.title, 140),
    fecha: t.due_date as string,
    rama: t.rama,
    prioridad: t.prioridad,
  }))
  const atrasadas = tareas.filter((t) => t.fecha < hoy)

  return {
    hoy,
    tareas_atrasadas: { total: atrasadas.length, mas_recientes: atrasadas.slice(0, 15) },
    tareas_hoy: tareas.filter((t) => t.fecha === hoy),
    tareas_proximos_7_dias: tareas.filter((t) => t.fecha > hoy).reverse(),
    tablero: datos(tablero, 'el tablero').map((t) => ({ id: t.id, lista: 'tablero', titulo: limpiarTexto(t.title, 140), estado: t.status, prioridad: t.priority })),
    pagos_estudiantes: datos(pagos, 'los pagos').map((p) => ({
      estudiante: nombreDe(p.cotizaciones_estudio),
      concepto: limpiarTexto(p.concepto, 80),
      monto_aud: p.monto,
      fecha_limite: p.fecha_limite,
      vencido: (p.fecha_limite as string) < hoy,
    })),
    documentos_por_revisar: datos(docs, 'los documentos').map((d) => ({ estudiante: nombreDe(d.cotizaciones_estudio), documento: limpiarTexto(d.nombre, 80) })),
    reagendamientos_usa: datos(reagendamientos, 'los reagendamientos').map((r) => ({ nombre: limpiarTexto(r.nombre, 80), estado: r.estado })),
    solicitudes_visa: visas.filter((v) => v.sin_cerrar > 0),
    borradores_sin_enviar: borradores,
  }
}

// PostgREST devuelve la relación como objeto; los tipos sin generar dicen arreglo.
function nombreDe(rel: unknown): string | null {
  const r = (Array.isArray(rel) ? rel[0] : rel) as { nombre?: string } | null | undefined
  return limpiarTexto(r?.nombre, 80)
}

const COLUMNAS_CLIENTE = 'id, nombre, servicio, destino, resultado, en_que_va, ultimo_mensaje, contactado_at, telefono_wa, email'

type FilaCliente = {
  id: string; nombre: string; servicio: string | null; destino: string | null; resultado: string
  en_que_va: string | null; ultimo_mensaje: string | null; contactado_at: string | null
  telefono_wa: string | null; email: string | null
}

// El teléfono y el correo se quedan en el servidor: solo sale si existen.
const fichaCliente = (c: FilaCliente) => ({
  id: c.id,
  nombre: limpiarTexto(c.nombre, 80),
  servicio: limpiarTexto(c.servicio, 80),
  destino: limpiarTexto(c.destino, 60),
  estado: c.resultado,
  en_que_va: limpiarTexto(c.en_que_va),
  ultimo_mensaje: c.ultimo_mensaje,
  ya_contactado: Boolean(c.contactado_at),
  tiene_whatsapp: Boolean(c.telefono_wa),
  tiene_correo: Boolean(c.email),
})

async function buscarCliente({ nombre }: { nombre: string }) {
  // Son unos cientos de filas: se compara aquí para ignorar tildes.
  const [crm, estudio] = await Promise.all([
    supabaseAdmin.from('clientes_whatsapp').select(COLUMNAS_CLIENTE).order('ultimo_mensaje', { ascending: false, nullsFirst: false }),
    supabaseAdmin
      .from('cotizaciones_estudio')
      .select('nombre, estado, estado_proceso, colegio, curso, fecha_inicio, documentos_requeridos(nombre, estado, obligatorio, origen), pagos_estudio(concepto, monto, fecha_limite, estado)')
      .order('updated_at', { ascending: false }),
  ])
  const clientes = datos(crm, 'los clientes').filter((c) => coincideNombre(c.nombre, nombre))
  const estudiantes = datos(estudio, 'los estudiantes').filter((e) => e.nombre && coincideNombre(e.nombre, nombre))

  if (!clientes.length && !estudiantes.length) return { encontrados: 0, mensaje: `No encontré a nadie llamado ${nombre}. Pide el apellido o que lo deletree.` }
  return {
    encontrados: clientes.length + estudiantes.length,
    clientes: clientes.slice(0, 6).map(fichaCliente),
    estudiantes: estudiantes.slice(0, 4).map((e) => ({
      nombre: limpiarTexto(e.nombre, 80),
      cotizacion: e.estado,
      proceso: e.estado_proceso,
      colegio: limpiarTexto(e.colegio, 80),
      curso: limpiarTexto(e.curso, 80),
      inicio: e.fecha_inicio,
      documentos_que_faltan: e.documentos_requeridos
        .filter((d) => d.obligatorio && d.origen === 'cliente' && ['pendiente', 'rechazado'].includes(d.estado))
        .map((d) => limpiarTexto(d.nombre, 80)),
      pagos_pendientes: e.pagos_estudio
        .filter((p) => p.estado === 'pendiente')
        .map((p) => ({ concepto: limpiarTexto(p.concepto, 80), monto_aud: p.monto, fecha_limite: p.fecha_limite })),
    })),
  }
}

async function listarClientes({ grupo }: { grupo: (typeof GRUPOS_CLIENTES)[number] }) {
  const { data, error, count } = await supabaseAdmin
    .from('clientes_whatsapp')
    .select(COLUMNAS_CLIENTE, { count: 'exact' })
    .in('resultado', RESULTADOS_POR_GRUPO[grupo])
    .order('ultimo_mensaje', { ascending: false, nullsFirst: false })
    .limit(10)
  return { total: count, mas_recientes: datos({ data, error }, 'los clientes').map(fichaCliente) }
}

async function crearTarea(t: { titulo: string; detalle?: string; fecha?: string; prioridad?: 'alta' | 'media' | 'baja' }) {
  const prioridad = t.prioridad ?? 'media'
  if (t.fecha) {
    if (t.fecha < todayBrisbane()) return { ok: false, error: 'Esa fecha ya pasó. Confirma la fecha con Cristian.' }
    const r = await supabaseAdmin
      .from('admin_deadlines')
      .insert({ due_date: t.fecha, slot: 'am', category: 'latam', rama: 'Operación', prioridad, title: t.titulo, notes: t.detalle ?? null, done: false })
      .select('id')
      .single()
    return { ok: true, id: datos(r, 'la tarea nueva').id, lista: 'deadlines', titulo: t.titulo, fecha: t.fecha }
  }
  const ultima = await supabaseAdmin.from('admin_tasks').select('position').eq('status', 'por_hacer').order('position', { ascending: false }).limit(1).maybeSingle()
  const r = await supabaseAdmin
    .from('admin_tasks')
    .insert({ title: t.titulo, description: t.detalle ?? null, category: 'General', status: 'por_hacer', priority: prioridad, position: (ultima.data?.position ?? -1) + 1 })
    .select('id')
    .single()
  return { ok: true, id: datos(r, 'la tarea nueva').id, lista: 'tablero', titulo: t.titulo }
}

const ahora = () => new Date().toISOString()

async function marcarHecha({ id, lista }: { id: string; lista: 'deadlines' | 'tablero' }) {
  const { data, error } =
    lista === 'deadlines'
      ? await supabaseAdmin.from('admin_deadlines').update({ done: true, done_at: ahora(), updated_at: ahora() }).eq('id', id).eq('category', 'latam').select('title').maybeSingle()
      : await supabaseAdmin.from('admin_tasks').update({ status: 'hecho', updated_at: ahora() }).eq('id', id).select('title').maybeSingle()
  if (error) throw new Error('No se pudo marcar la tarea')
  return data ? { ok: true, hecha: limpiarTexto(data.title, 140) } : { ok: false, error: 'No existe esa tarea. Vuelve a mirar los pendientes.' }
}

async function moverTarea({ id, fecha }: { id: string; fecha: string }) {
  if (fecha < todayBrisbane()) return { ok: false, error: 'Esa fecha ya pasó. Confirma la fecha con Cristian.' }
  const { data, error } = await supabaseAdmin
    .from('admin_deadlines')
    .update({ due_date: fecha, updated_at: ahora() })
    .eq('id', id)
    .eq('category', 'latam')
    .select('title')
    .maybeSingle()
  if (error) throw new Error('No se pudo mover la tarea')
  return data ? { ok: true, tarea: limpiarTexto(data.title, 140), fecha } : { ok: false, error: 'No existe esa tarea. Vuelve a mirar los pendientes.' }
}

type FilaBorrador = { id: string; canal: 'correo' | 'whatsapp'; asunto: string | null; mensaje: string; clientes_whatsapp: unknown }
const COLUMNAS_BORRADOR = 'id, canal, asunto, mensaje, clientes_whatsapp(nombre, telefono_wa, email)'

function aBorrador(b: FilaBorrador): Borrador {
  const c = (Array.isArray(b.clientes_whatsapp) ? b.clientes_whatsapp[0] : b.clientes_whatsapp) as
    | { nombre: string; telefono_wa: string | null; email: string | null }
    | null
  return {
    id: b.id,
    cliente: c?.nombre ?? 'Cliente',
    canal: b.canal,
    asunto: b.asunto,
    mensaje: b.mensaje,
    enlace: !c
      ? null
      : b.canal === 'whatsapp'
        ? linkWhatsApp({ telefono_wa: c.telefono_wa, mensaje_whatsapp: b.mensaje })
        : linkEmail({ email: c.email, email_asunto: b.asunto, email_cuerpo: b.mensaje }),
  }
}

export async function borradoresPendientes(): Promise<Borrador[]> {
  const r = await supabaseAdmin.from('asistente_borradores').select(COLUMNAS_BORRADOR).eq('estado', 'pendiente').order('created_at', { ascending: false }).limit(30)
  return (datos(r, 'los borradores') as FilaBorrador[]).map(aBorrador)
}

export async function cerrarBorrador(id: string, estado: 'abierto' | 'descartado') {
  const { error } = await supabaseAdmin.from('asistente_borradores').update({ estado, updated_at: ahora() }).eq('id', UUID.parse(id))
  if (error) throw new Error('No se pudo actualizar el borrador')
}

async function dejarBorrador(b: { cliente_id: string; canal: 'correo' | 'whatsapp'; asunto?: string; mensaje: string }) {
  const cliente = await supabaseAdmin.from('clientes_whatsapp').select('nombre, telefono_wa, email').eq('id', b.cliente_id).maybeSingle()
  if (cliente.error) throw new Error('No pude leer el cliente')
  if (!cliente.data) return { ok: false, error: 'No existe ese cliente. Búscalo de nuevo por nombre.' }
  if (b.canal === 'correo' && !cliente.data.email) return { ok: false, error: 'Ese cliente no tiene correo guardado. Ofrece WhatsApp.' }
  if (b.canal === 'whatsapp' && !cliente.data.telefono_wa) return { ok: false, error: 'Ese cliente no tiene WhatsApp guardado. Ofrece correo.' }

  const r = await supabaseAdmin
    .from('asistente_borradores')
    .insert({ cliente_id: b.cliente_id, canal: b.canal, asunto: b.canal === 'correo' ? b.asunto ?? 'LATAM VISA' : null, mensaje: b.mensaje })
    .select('id')
    .single()
  datos(r, 'el borrador nuevo')
  return { ok: true, cliente: limpiarTexto(cliente.data.nombre, 80), aviso: 'Quedó en la pantalla, sin enviar. Cristian lo revisa y lo envía.' }
}

const ESQUEMAS = {
  ver_pendientes: z.object({}),
  buscar_cliente: z.object({ nombre: z.string().trim().min(2).max(80) }),
  listar_clientes: z.object({ grupo: z.enum(GRUPOS_CLIENTES) }),
  crear_tarea: z.object({
    titulo: z.string().trim().min(1).max(200),
    detalle: opcional(z.string().trim().max(2000)),
    fecha: opcional(FECHA),
    prioridad: opcional(z.enum(['alta', 'media', 'baja'])),
  }),
  marcar_tarea_hecha: z.object({ id: UUID, lista: z.enum(['deadlines', 'tablero']) }),
  mover_tarea: z.object({ id: UUID, fecha: FECHA }),
  dejar_borrador: z.object({
    cliente_id: UUID,
    canal: z.enum(['correo', 'whatsapp']),
    asunto: opcional(z.string().trim().max(200)),
    mensaje: z.string().trim().min(1).max(3000),
  }),
}

export type NombreHerramienta = keyof typeof ESQUEMAS
export const NOMBRES_HERRAMIENTAS = Object.keys(ESQUEMAS) as NombreHerramienta[]

export async function ejecutar(nombre: string, args: unknown): Promise<unknown> {
  if (!Object.hasOwn(ESQUEMAS, nombre)) return { ok: false, error: 'Esa herramienta no existe.' }
  const n = nombre as NombreHerramienta
  const p = ESQUEMAS[n].safeParse(args ?? {})
  if (!p.success) return { ok: false, error: `Dato inválido: ${p.error.issues[0]?.path.join('.')} ${p.error.issues[0]?.message}` }
  const d = p.data as never
  switch (n) {
    case 'ver_pendientes': return verPendientes()
    case 'buscar_cliente': return buscarCliente(d)
    case 'listar_clientes': return listarClientes(d)
    case 'crear_tarea': return crearTarea(d)
    case 'marcar_tarea_hecha': return marcarHecha(d)
    case 'mover_tarea': return moverTarea(d)
    case 'dejar_borrador': return dejarBorrador(d)
  }
}
