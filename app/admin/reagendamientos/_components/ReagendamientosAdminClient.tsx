'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, CalendarClock, Check, Clock, ExternalLink, Loader2, MessageCircle, Save } from 'lucide-react'
import { normalizarTelefonoWa } from '@/lib/emails/pago-admin'
import {
  ESTADOS_REAGENDAMIENTO,
  ESTADO_LABELS,
  formatearAud,
  formatearFechaCorta,
  type EstadoReagendamiento,
  type ReagendamientoRow,
} from '@/lib/reagendamiento/schema'
import {
  calcularIndicador21Dias,
  calcularIndicadorVentana,
  construirLinkWhatsAppReagendamiento,
  esEstadoActivoBusqueda,
  plantillaPorEstado,
  type NivelAlerta,
  type PlantillaWhatsAppReagendamiento,
} from '@/lib/reagendamiento/admin-helpers'

interface Props {
  initialRows: ReagendamientoRow[]
}

const BADGE_CLASSES: Record<EstadoReagendamiento, string> = {
  pendiente_pago: 'bg-[#F5F5F0] text-[#525252] border-[#E5E5E5]',
  pagado: 'bg-[#F2FBDD] text-[#2F4A00] border-[#C8FF00]',
  en_busqueda: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  cita_conseguida: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
  cancelado: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
  reembolsado: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
}

const ALERTA_CLASSES: Record<NivelAlerta, string> = {
  normal: 'bg-[#F5F5F0] text-[#525252] border-[#E5E5E5]',
  alerta: 'bg-[#FFFBEB] text-[#92400E] border-[#FCD34D]',
  critico: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FCA5A5]',
}

const PLANTILLA_CTA_LABEL: Record<PlantillaWhatsAppReagendamiento, string> = {
  bienvenida: 'WhatsApp: Bienvenida',
  en_busqueda: 'WhatsApp: Avisar búsqueda activa',
  cita_conseguida: 'WhatsApp: Avisar cita conseguida',
}

const PLANTILLAS_RAPIDAS: { id: PlantillaWhatsAppReagendamiento; label: string }[] = [
  { id: 'bienvenida', label: 'Bienvenida' },
  { id: 'en_busqueda', label: 'En búsqueda' },
  { id: 'cita_conseguida', label: 'Cita conseguida' },
]

function formatearFechaCreacion(iso: string): string {
  try {
    return new Date(iso).toLocaleString('es-CO', {
      timeZone: 'Australia/Brisbane',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export function ReagendamientosAdminClient({ initialRows }: Props) {
  const [rows, setRows] = useState<ReagendamientoRow[]>(initialRows)
  const [filtroEstado, setFiltroEstado] = useState<'todos' | EstadoReagendamiento>('todos')
  const [notasDraft, setNotasDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialRows.map((r) => [r.id, r.notas_admin || ''])),
  )
  const [savingId, setSavingId] = useState<string | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string>('')

  const filtrados = useMemo(() => {
    if (filtroEstado === 'todos') return rows
    return rows.filter((r) => r.estado === filtroEstado)
  }, [rows, filtroEstado])

  const conteos = useMemo(() => {
    const mapa: Record<string, number> = { todos: rows.length }
    for (const est of ESTADOS_REAGENDAMIENTO) {
      mapa[est] = rows.filter((r) => r.estado === est).length
    }
    return mapa
  }, [rows])

  const resumenOperativo = useMemo(() => {
    let activos = 0
    let alertas21 = 0
    let ventanasCriticas = 0

    for (const r of rows) {
      if (!esEstadoActivoBusqueda(r.estado)) continue
      activos += 1
      const ind21 = calcularIndicador21Dias(r.created_at, r.estado)
      if (ind21 && ind21.nivel !== 'normal') alertas21 += 1
      const indVent = calcularIndicadorVentana(r.ventana_fin, r.estado)
      if (indVent && indVent.nivel !== 'normal') ventanasCriticas += 1
    }

    return { activos, alertas21, ventanasCriticas }
  }, [rows])

  const actualizar = async (
    id: string,
    patch: { estado?: EstadoReagendamiento; notas_admin?: string },
  ) => {
    setSavingId(id)
    setErrorMsg('')
    try {
      const res = await fetch(`/api/admin/reagendamientos/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo guardar el cambio.')
        setSavingId(null)
        return
      }
      setRows((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                estado: (data.row?.estado as EstadoReagendamiento) ?? r.estado,
                notas_admin: data.row?.notas_admin ?? r.notas_admin,
              }
            : r,
        ),
      )
      setSavedId(id)
      window.setTimeout(() => {
        setSavedId((curr) => (curr === id ? null : curr))
      }, 1800)
    } catch {
      setErrorMsg('Error de red guardando cambios.')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-5 font-funnel">
      {/* Resumen operativo de plazos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white border border-[#E5E5E5] p-4">
          <div className="text-xs text-[#525252]">Búsquedas activas</div>
          <div className="mt-1 text-2xl font-bold text-[#111111]">{resumenOperativo.activos}</div>
          <div className="text-[11px] text-[#737373] mt-0.5">En estado Pagado o En búsqueda</div>
        </div>
        <div
          className={`rounded-2xl border p-4 ${
            resumenOperativo.alertas21 > 0
              ? 'bg-[#FFFBEB] border-[#FCD34D]'
              : 'bg-white border-[#E5E5E5]'
          }`}
        >
          <div className="text-xs text-[#525252] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#92400E]" />
            Regla 21 días (reembolso)
          </div>
          <div
            className={`mt-1 text-2xl font-bold ${
              resumenOperativo.alertas21 > 0 ? 'text-[#92400E]' : 'text-[#111111]'
            }`}
          >
            {resumenOperativo.alertas21}
          </div>
          <div className="text-[11px] text-[#737373] mt-0.5">Casos activos desde el día 15+</div>
        </div>
        <div
          className={`rounded-2xl border p-4 ${
            resumenOperativo.ventanasCriticas > 0
              ? 'bg-[#FEF2F2] border-[#FCA5A5]'
              : 'bg-white border-[#E5E5E5]'
          }`}
        >
          <div className="text-xs text-[#525252] flex items-center gap-1.5">
            <CalendarClock className="w-3.5 h-3.5 text-[#B91C1C]" />
            Ventanas por vencer
          </div>
          <div
            className={`mt-1 text-2xl font-bold ${
              resumenOperativo.ventanasCriticas > 0 ? 'text-[#B91C1C]' : 'text-[#111111]'
            }`}
          >
            {resumenOperativo.ventanasCriticas}
          </div>
          <div className="text-[11px] text-[#737373] mt-0.5">21 días o menos restantes</div>
        </div>
      </div>

      {/* Filtros por estado */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFiltroEstado('todos')}
          className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
            filtroEstado === 'todos'
              ? 'bg-[#C8FF00] text-[#111111] border-[#5B6A00]'
              : 'bg-white text-[#525252] border-[#E5E5E5] hover:bg-[#F5F5F0]'
          }`}
        >
          Todos ({conteos.todos})
        </button>
        {ESTADOS_REAGENDAMIENTO.map((est) => (
          <button
            key={est}
            type="button"
            onClick={() => setFiltroEstado(est)}
            className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
              filtroEstado === est
                ? 'bg-[#C8FF00] text-[#111111] border-[#5B6A00]'
                : 'bg-white text-[#525252] border-[#E5E5E5] hover:bg-[#F5F5F0]'
            }`}
          >
            {ESTADO_LABELS[est]} ({conteos[est] || 0})
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#B91C1C]">
          {errorMsg}
        </div>
      )}

      {filtrados.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E5E5E5] p-10 text-center text-sm text-[#525252]">
          No hay solicitudes en este estado todavía.
        </div>
      ) : (
        <div className="space-y-4">
          {filtrados.map((row) => {
            const waDigits = normalizarTelefonoWa(row.whatsapp)
            const waHref = waDigits ? `https://wa.me/${waDigits}` : null
            const plantillaSugerida = plantillaPorEstado(row.estado)
            const waSugeridoHref = construirLinkWhatsAppReagendamiento(row, plantillaSugerida)
            const indicador21 = calcularIndicador21Dias(row.created_at, row.estado)
            const indicadorVentana = calcularIndicadorVentana(row.ventana_fin, row.estado)
            const notaActual = notasDraft[row.id] ?? ''
            const notaCambiada = notaActual !== (row.notas_admin || '')
            const guardando = savingId === row.id
            const guardado = savedId === row.id

            return (
              <article
                key={row.id}
                className={`rounded-2xl bg-white border p-5 sm:p-6 shadow-[0_2px_14px_-6px_rgba(0,0,0,0.05)] space-y-4 ${
                  indicador21?.nivel === 'critico' || indicadorVentana?.nivel === 'critico'
                    ? 'border-[#FCA5A5]'
                    : indicador21?.nivel === 'alerta' || indicadorVentana?.nivel === 'alerta'
                      ? 'border-[#FCD34D]'
                      : 'border-[#E5E5E5]'
                }`}
              >
                {/* Fila superior: nombre, fecha, estado y monto */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F0F0EA] pb-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-[#111111]">{row.nombre}</h2>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          BADGE_CLASSES[row.estado] || BADGE_CLASSES.pendiente_pago
                        }`}
                      >
                        {ESTADO_LABELS[row.estado] || row.estado}
                      </span>
                      {indicador21 && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            ALERTA_CLASSES[indicador21.nivel]
                          }`}
                        >
                          {indicador21.nivel !== 'normal' ? (
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                          ) : (
                            <Clock className="w-3 h-3 shrink-0" />
                          )}
                          {indicador21.etiqueta}
                        </span>
                      )}
                      {indicadorVentana && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            ALERTA_CLASSES[indicadorVentana.nivel]
                          }`}
                        >
                          <CalendarClock className="w-3 h-3 shrink-0" />
                          {indicadorVentana.etiqueta}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#525252]">
                      <span>{formatearFechaCreacion(row.created_at)}</span>
                      <span>{row.email}</span>
                      {waHref ? (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#2F4A00] hover:underline"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {row.whatsapp}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span>{row.whatsapp}</span>
                      )}
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="text-xl font-bold text-[#2F4A00]">
                      AUD {formatearAud(row.monto_aud)}
                    </div>
                    <div className="text-xs text-[#525252]">
                      {row.num_aplicantes === 1 ? '1 persona' : `${row.num_aplicantes} personas`} ·{' '}
                      {row.tipo_visa}
                    </div>
                  </div>
                </div>

                {/* Detalles clave */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                  <div className="rounded-xl bg-[#FAFAF7] border border-[#EFEFE8] p-3">
                    <div className="text-xs text-[#525252] mb-0.5">Ciudades</div>
                    <div className="font-semibold text-[#111111]">
                      {row.consulados.join(', ') || '—'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAFAF7] border border-[#EFEFE8] p-3">
                    <div className="text-xs text-[#525252] mb-0.5">Ventana</div>
                    <div className="font-semibold text-[#111111]">
                      {formatearFechaCorta(row.ventana_inicio)} — {formatearFechaCorta(row.ventana_fin)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAFAF7] border border-[#EFEFE8] p-3">
                    <div className="text-xs text-[#525252] mb-0.5">Días de aviso</div>
                    <div className="font-semibold text-[#111111]">
                      {row.dias_aviso} {row.dias_aviso === 1 ? 'día' : 'días'}
                      {row.fecha_cita_actual
                        ? ` · Cita: ${formatearFechaCorta(row.fecha_cita_actual)}`
                        : ''}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAFAF7] border border-[#EFEFE8] p-3">
                    <label
                      htmlFor={`estado-${row.id}`}
                      className="text-xs text-[#525252] block mb-1"
                    >
                      Cambiar estado
                    </label>
                    <select
                      id={`estado-${row.id}`}
                      value={row.estado}
                      disabled={guardando}
                      onChange={(e) =>
                        actualizar(row.id, { estado: e.target.value as EstadoReagendamiento })
                      }
                      className="w-full min-h-[38px] rounded-lg bg-white border border-[#D4D4D4] px-2.5 py-1.5 text-sm font-semibold text-[#111111] focus:outline-none focus:border-[#5B6A00]"
                    >
                      {ESTADOS_REAGENDAMIENTO.map((est) => (
                        <option key={est} value={est}>
                          {ESTADO_LABELS[est]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Acciones rápidas de WhatsApp */}
                {waSugeridoHref && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#FAFAF7] border border-[#EFEFE8] px-3.5 py-2.5">
                    <a
                      href={waSugeridoHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8FF00] px-3 py-1.5 text-xs font-bold text-[#111111] hover:bg-[#b5eb00] transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      {PLANTILLA_CTA_LABEL[plantillaSugerida]}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <span className="text-[11px] text-[#737373] hidden sm:inline">Otras plantillas:</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {PLANTILLAS_RAPIDAS.filter((p) => p.id !== plantillaSugerida).map((p) => {
                        const href = construirLinkWhatsAppReagendamiento(row, p.id)
                        if (!href) return null
                        return (
                          <a
                            key={p.id}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#E5E5E5] px-2.5 py-1 text-xs font-semibold text-[#2F4A00] hover:bg-[#F2FBDD] hover:border-[#C8FF00] transition-colors"
                          >
                            {p.label}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Notas admin */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end pt-1">
                  <div className="flex-1">
                    <label
                      htmlFor={`notas-${row.id}`}
                      className="text-xs font-medium text-[#525252] block mb-1"
                    >
                      Notas internas
                    </label>
                    <textarea
                      id={`notas-${row.id}`}
                      rows={2}
                      value={notaActual}
                      onChange={(e) =>
                        setNotasDraft((prev) => ({ ...prev, [row.id]: e.target.value }))
                      }
                      placeholder="Ej: Enviado al proveedor, cita conseguida para..."
                      className="w-full rounded-xl bg-[#F5F5F0] border border-[#E5E5E5] px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:border-[#C8FF00] focus:ring-2 focus:ring-[#C8FF00] focus:bg-white transition-colors"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!notaCambiada || guardando}
                    onClick={() => actualizar(row.id, { notas_admin: notaActual })}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#C8FF00] text-[#111111] text-xs font-bold hover:bg-[#b5eb00] disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                  >
                    {guardando ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Guardando...
                      </>
                    ) : guardado ? (
                      <>
                        <Check className="w-4 h-4" />
                        Guardado
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Guardar notas
                      </>
                    )}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
