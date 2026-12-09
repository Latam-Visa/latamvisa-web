"use server"

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase/admin'
import {
  aplicarTarifaVisaACotizacion,
  calcGananciaLatam,
  isUuid,
  normalizarEstudio,
  normalizarTarifaVisa,
  planCuadra,
  TARIFAS_VISA_FALLBACK,
  visaNoCoincideConTarifa,
  type CotizacionEstudio,
  type EstadoEstudio,
  type PlanPagoRow,
  type TarifaVisa,
} from '@/lib/cotizaciones-estudio'

/* El middleware protege /admin, pero una server action se puede invocar con un
   POST a cualquier ruta. Misma verificación de cookie que en el resto del admin. */
function esAdmin(): boolean {
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim()
  const cookie = cookies().get('admin_auth')?.value
  return Boolean(envPassword) && cookie === envPassword
}

const NO_AUTORIZADO = { success: false as const, error: 'Sesión de admin expirada. Vuelve a iniciar sesión.' }

function revalidar(id?: string) {
  revalidatePath('/admin/cotizaciones-estudio')
  revalidatePath('/admin')
  if (id) revalidatePath(`/admin/cotizaciones-estudio/${id}`)
}

// Campos que el cliente puede escribir. Todo lo demás (id, created_at,
// updated_at) lo maneja la base. Whitelist explícita = nada de columnas sueltas.
export type GuardarPayload = Omit<CotizacionEstudio, 'id' | 'created_at' | 'updated_at'>

function limpiarPayload(p: GuardarPayload) {
  const plan: PlanPagoRow[] = Array.isArray(p.plan_pagos) ? p.plan_pagos : []
  const ganancia = calcGananciaLatam(p)
  const matriculaCliente = p.mostrar_fee_separado
    ? Math.round((p.matricula_neta ?? 0) + (p.fee_servicio_latam ?? 0))
    : (p.matricula_cliente ?? 0)

  return {
    estado: p.estado,
    nombre: p.nombre ?? '',
    edad: p.edad,
    pais: p.pais,
    nivel_ingles: p.nivel_ingles,
    pasaporte: p.pasaporte,
    ciudad_llegada: p.ciudad_llegada,
    telefono: p.telefono,
    email: p.email,
    student_type: p.student_type,
    colegio: p.colegio,
    colegio_nombre_completo: p.colegio_nombre_completo,
    tipo: p.tipo,
    curso: p.curso,
    cricos: p.cricos,
    semanas_enrolment: p.semanas_enrolment,
    semanas_pagas: p.semanas_pagas,
    semanas_gratis: p.semanas_gratis,
    precio_semana_neto: p.precio_semana_neto,
    materiales_por_semana_paga: p.materiales_por_semana_paga,
    duracion_texto: p.duracion_texto,
    vacaciones_semanas: p.vacaciones_semanas,
    fecha_inicio: p.fecha_inicio || null,
    promo_banner: p.promo_banner,
    extras_gratis: Array.isArray(p.extras_gratis) ? p.extras_gratis : [],
    matricula_cliente: matriculaCliente,
    fee_servicio_latam: p.fee_servicio_latam ?? 0,
    mostrar_fee_separado: p.mostrar_fee_separado ?? true,
    materiales: p.materiales ?? 0,
    inscripcion: p.inscripcion ?? 0,
    oshc: p.oshc ?? 0,
    visa: p.visa ?? 0,
    visa_tarifa_codigo: p.visa_tarifa_codigo ?? null,
    visa_onshore: p.student_type === 'onshore',
    total: p.total ?? 0,
    matricula_neta: p.matricula_neta,
    comision_pct: p.comision_pct,
    comision_aud: p.comision_pct != null ? ganancia.comisionConfirmada : null,
    inscripcion_destino: p.inscripcion_destino ?? 'por_confirmar',
    oshc_neto: p.oshc_neto,
    costos_pago_pct: p.costos_pago_pct,
    costos_pago_aud: p.costos_pago_pct != null ? ganancia.costosPagoAud : p.costos_pago_aud,
    ganancia_bruta: ganancia.gananciaBrutaMin,
    ganancia_neta: ganancia.gananciaNetaMin,
    datos_por_confirmar: Array.isArray(p.datos_por_confirmar) ? p.datos_por_confirmar : [],
    notas_internas: p.notas_internas,
    solvencia_aud: p.solvencia_aud,
    biometria_cop: p.biometria_cop,
    medico_cop: p.medico_cop,
    plan_pagos: plan,
  }
}

export async function obtenerTarifasVisaServer(): Promise<TarifaVisa[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from('tarifas_visa')
      .select('*')
      .order('codigo', { ascending: true })
    if (error || !data || data.length === 0) return TARIFAS_VISA_FALLBACK
    return data.map(normalizarTarifaVisa)
  } catch {
    return TARIFAS_VISA_FALLBACK
  }
}

export async function guardarTarifaVisa(
  id: string,
  patch: { monto_aud: number; vigente_desde: string; activa: boolean; notas: string | null },
): Promise<{ success: boolean; error?: string }> {
  if (!esAdmin()) return NO_AUTORIZADO
  if (!isUuid(id)) return { success: false, error: 'Tarifa inválida.' }
  if (!Number.isFinite(patch.monto_aud) || patch.monto_aud < 0) {
    return { success: false, error: 'El monto debe ser un número válido.' }
  }
  const { error } = await supabaseAdmin
    .from('tarifas_visa')
    .update({
      monto_aud: patch.monto_aud,
      vigente_desde: patch.vigente_desde,
      activa: Boolean(patch.activa),
      notas: patch.notas?.trim() || null,
    })
    .eq('id', id)

  if (error) {
    console.error('[COT-ESTUDIO] guardarTarifaVisa:', error)
    return { success: false, error: 'No pudimos guardar la tarifa.' }
  }
  revalidar()
  return { success: true }
}

export async function recalcularTarifaVisaEstudio(
  id: string,
): Promise<{ success: boolean; cotizacion?: CotizacionEstudio; error?: string }> {
  if (!esAdmin()) return NO_AUTORIZADO
  if (!isUuid(id)) return { success: false, error: 'No encontramos la cotización.' }

  const [tarifas, { data, error }] = await Promise.all([
    obtenerTarifasVisaServer(),
    supabaseAdmin.from('cotizaciones_estudio').select('*').eq('id', id).maybeSingle(),
  ])

  if (error || !data) return { success: false, error: 'No encontramos la cotización.' }
  const actual = normalizarEstudio(data)
  const actualizada = aplicarTarifaVisaACotizacion(actual, tarifas)
  const { id: _id, created_at: _c, updated_at: _u, ...payload } = actualizada
  void _id; void _c; void _u

  const { error: updateError } = await supabaseAdmin
    .from('cotizaciones_estudio')
    .update(limpiarPayload(payload))
    .eq('id', id)

  if (updateError) {
    console.error('[COT-ESTUDIO] recalcularTarifaVisaEstudio:', updateError)
    return { success: false, error: 'No pudimos recalcular esta cotización.' }
  }

  revalidar(id)
  return { success: true, cotizacion: actualizada }
}

export async function recalcularTodasTarifasEstudio(): Promise<{ success: boolean; actualizadas?: number; error?: string }> {
  if (!esAdmin()) return NO_AUTORIZADO
  const [tarifas, { data, error }] = await Promise.all([
    obtenerTarifasVisaServer(),
    supabaseAdmin.from('cotizaciones_estudio').select('*').in('estado', ['borrador', 'enviada']),
  ])
  if (error) return { success: false, error: 'No pudimos cargar las cotizaciones.' }

  let count = 0
  for (const row of data || []) {
    const cot = normalizarEstudio(row)
    if (!visaNoCoincideConTarifa(cot, tarifas)) continue
    const actualizada = aplicarTarifaVisaACotizacion(cot, tarifas)
    const { id: _id, created_at: _c, updated_at: _u, ...payload } = actualizada
    void _id; void _c; void _u
    const { error: upErr } = await supabaseAdmin
      .from('cotizaciones_estudio')
      .update(limpiarPayload(payload))
      .eq('id', cot.id)
    if (!upErr) count++
  }

  revalidar()
  return { success: true, actualizadas: count }
}

export async function crearBorradorEstudio(): Promise<{ success: boolean; id?: string; error?: string }> {
  if (!esAdmin()) return NO_AUTORIZADO
  const tarifas = await obtenerTarifasVisaServer()
  const baseElicos = tarifas.find((t) => t.codigo === '500_ELICOS' && t.activa)?.monto_aud ?? 2050
  const pct = tarifas.find((t) => t.codigo === 'RECARGO_TARJETA_PCT' && t.activa)?.monto_aud ?? 1.4
  const visaInicial = Math.round(baseElicos * (1 + pct / 100))

  const { data, error } = await supabaseAdmin
    .from('cotizaciones_estudio')
    .insert({
      estado: 'borrador',
      nombre: '',
      student_type: 'offshore',
      tipo: 'ELICOS',
      visa: visaInicial,
      visa_tarifa_codigo: '500_ELICOS',
      visa_onshore: false,
      mostrar_fee_separado: true,
      inscripcion_destino: 'por_confirmar',
    })
    .select('id')
    .single()

  if (error || !data) {
    console.error('[COT-ESTUDIO] crear:', error)
    return { success: false, error: 'No pudimos crear la cotización.' }
  }
  revalidar()
  return { success: true, id: data.id }
}

export async function guardarEstudio(id: string, payload: GuardarPayload): Promise<{ success: boolean; error?: string }> {
  if (!esAdmin()) return NO_AUTORIZADO
  if (!isUuid(id)) return { success: false, error: 'No encontramos la cotización.' }

  // No se puede marcar "enviada" si el plan no cuadra con el total.
  if (payload.estado === 'enviada' && !planCuadra(payload)) {
    return { success: false, error: 'El plan de pagos no suma el total; no se puede marcar como enviada.' }
  }

  const { error } = await supabaseAdmin
    .from('cotizaciones_estudio')
    .update(limpiarPayload(payload))
    .eq('id', id)

  if (error) {
    console.error('[COT-ESTUDIO] guardar:', error)
    return { success: false, error: 'No pudimos guardar los cambios.' }
  }
  revalidar(id)
  return { success: true }
}

export async function cambiarEstadoEstudio(id: string, estado: EstadoEstudio): Promise<{ success: boolean; error?: string }> {
  if (!esAdmin()) return NO_AUTORIZADO
  if (!isUuid(id)) return { success: false, error: 'No encontramos la cotización.' }

  if (estado === 'enviada') {
    const { data } = await supabaseAdmin.from('cotizaciones_estudio').select('*').eq('id', id).maybeSingle()
    if (!data) return { success: false, error: 'No encontramos la cotización.' }
    if (!planCuadra(normalizarEstudio(data))) {
      return { success: false, error: 'El plan de pagos no suma el total; cuádralo antes de enviar.' }
    }
  }

  const { error } = await supabaseAdmin.from('cotizaciones_estudio').update({ estado }).eq('id', id)
  if (error) {
    console.error('[COT-ESTUDIO] estado:', error)
    return { success: false, error: 'No pudimos cambiar el estado.' }
  }
  revalidar(id)
  return { success: true }
}

export async function obtenerTasaUsd(): Promise<{ success: boolean; rate?: number; fecha?: string; fuente?: string; error?: string }> {
  if (!esAdmin()) return { success: false, error: 'Sesión de admin expirada.' }

  try {
    const r = await fetch('https://open.er-api.com/v6/latest/AUD', { cache: 'no-store' })
    const j = await r.json()
    const rate = j?.rates?.USD
    if (typeof rate === 'number' && rate > 0) {
      return { success: true, rate, fecha: j.time_last_update_utc || '', fuente: 'exchangerate-api' }
    }
  } catch {
    /* intentamos el respaldo */
  }

  try {
    const r = await fetch('https://api.frankfurter.dev/v1/latest?base=AUD&symbols=USD', { cache: 'no-store' })
    const j = await r.json()
    const rate = j?.rates?.USD
    if (typeof rate === 'number' && rate > 0) {
      return { success: true, rate, fecha: j.date || '', fuente: 'frankfurter / BCE' }
    }
  } catch {
    /* sin suerte */
  }

  return { success: false, error: 'No pudimos obtener la tasa del día. Intenta de nuevo.' }
}

export async function eliminarEstudio(id: string): Promise<{ success: boolean; error?: string }> {
  if (!esAdmin()) return NO_AUTORIZADO
  if (!isUuid(id)) return { success: false, error: 'No encontramos la cotización.' }

  const { error } = await supabaseAdmin.from('cotizaciones_estudio').delete().eq('id', id)
  if (error) {
    console.error('[COT-ESTUDIO] eliminar:', error)
    return { success: false, error: 'No pudimos eliminar la cotización.' }
  }
  revalidar()
  return { success: true }
}
