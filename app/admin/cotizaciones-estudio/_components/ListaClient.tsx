"use client"

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Search, GraduationCap, AlertTriangle, RefreshCw, X, Save, Check, Loader2, TrendingUp, SlidersHorizontal,
} from 'lucide-react'
import { EstadoBadgeEstudio } from './EstadoBadgeEstudio'
import {
  avisoRecargoOnshoreDesactualizado,
  calcGananciaLatam,
  calcVisaTarifa,
  ESTADOS_ESTUDIO,
  fmtAUD,
  fmtMiles,
  visaNoCoincideConTarifa,
  type CotizacionEstudio,
  type EstadoEstudio,
  type TarifaVisa,
} from '@/lib/cotizaciones-estudio'
import {
  guardarTarifaVisa,
  recalcularTarifaVisaEstudio,
  recalcularTodasTarifasEstudio,
} from '../_actions/actions'

export function ListaClient({
  filas,
  colegios,
  tarifasIniciales,
}: {
  filas: CotizacionEstudio[]
  colegios: string[]
  tarifasIniciales: TarifaVisa[]
}) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState<'todas' | EstadoEstudio>('todas')
  const [colegio, setColegio] = useState<'todos' | string>('todos')
  const [modalTarifas, setModalTarifas] = useState(false)
  const [tabModal, setTabModal] = useState<'revisar' | 'configurar'>('revisar')
  const [tarifas, setTarifas] = useState<TarifaVisa[]>(tarifasIniciales)
  const [recalculandoId, setRecalculandoId] = useState<string | null>(null)
  const [recalculandoTodas, setRecalculandoTodas] = useState(false)
  const [guardandoTarifaId, setGuardandoTarifaId] = useState<string | null>(null)
  const [guardadaTarifaId, setGuardadaTarifaId] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const desactualizadas = useMemo(
    () => filas.filter((f) => visaNoCoincideConTarifa(f, tarifas)),
    [filas, tarifas],
  )

  // Resumen superior: ganancia aceptadas este mes + pipeline de enviadas.
  const resumen = useMemo(() => {
    const mesActual = new Date().toISOString().slice(0, 7) // YYYY-MM
    let aceptadasMes = 0
    let aceptadasMesCount = 0
    let pipelineMin = 0
    let pipelineMax = 0
    let enviadasCount = 0

    for (const f of filas) {
      const g = calcGananciaLatam(f)
      if (f.estado === 'aceptada') {
        const refFecha = (f.updated_at || f.created_at || '').slice(0, 7)
        if (refFecha === mesActual) {
          aceptadasMes += g.gananciaNetaMin
          aceptadasMesCount++
        }
      } else if (f.estado === 'enviada') {
        pipelineMin += g.gananciaNetaMin
        pipelineMax += g.gananciaBrutaMax
        enviadasCount++
      }
    }
    return { aceptadasMes, aceptadasMesCount, pipelineMin, pipelineMax, enviadasCount }
  }, [filas])

  const filtradas = useMemo(() => {
    const term = q.trim().toLowerCase()
    return filas.filter((f) => {
      if (estado !== 'todas' && f.estado !== estado) return false
      if (colegio !== 'todos' && (f.colegio || '') !== colegio) return false
      if (term && !(f.nombre || '').toLowerCase().includes(term)) return false
      return true
    })
  }, [filas, q, estado, colegio])

  const recalcularUna = async (id: string) => {
    setRecalculandoId(id)
    setAviso(null)
    const res = await recalcularTarifaVisaEstudio(id)
    setRecalculandoId(null)
    if (res.success) {
      setAviso('Tarifa, total y cuota de visa actualizados ✓')
      router.refresh()
    } else {
      setAviso(res.error || 'No pudimos recalcular.')
    }
  }

  const recalcularTodas = async () => {
    setRecalculandoTodas(true)
    setAviso(null)
    const res = await recalcularTodasTarifasEstudio()
    setRecalculandoTodas(false)
    if (res.success) {
      setAviso(`Se actualizaron ${res.actualizadas ?? 0} cotización(es) ✓`)
      router.refresh()
    } else {
      setAviso(res.error || 'No pudimos recalcular.')
    }
  }

  const actualizarTarifaLocal = (id: string, patch: Partial<TarifaVisa>) => {
    setTarifas((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  }

  const guardarTarifa = async (t: TarifaVisa) => {
    setGuardandoTarifaId(t.id)
    setAviso(null)
    const res = await guardarTarifaVisa(t.id, {
      monto_aud: t.monto_aud,
      vigente_desde: t.vigente_desde,
      activa: t.activa,
      notas: t.notas,
    })
    setGuardandoTarifaId(null)
    if (res.success) {
      setGuardadaTarifaId(t.id)
      setTimeout(() => setGuardadaTarifaId((curr) => (curr === t.id ? null : curr)), 2000)
      router.refresh()
    } else {
      setAviso(res.error || 'Error guardando tarifa.')
    }
  }

  return (
    <div className="space-y-5">
      {/* Resumen superior de ganancia interna */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#D9EFB0] bg-gradient-to-br from-[#F7FBED] to-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#2F4A00]">
              Ganancia aceptadas (este mes)
            </span>
            <TrendingUp className="h-4 w-4 text-[#2F4A00]" />
          </div>
          <p className="mt-1.5 font-[PPMonumentExtended] text-xl text-[#0d2b0d]">
            {fmtAUD(resumen.aceptadasMes)}
          </p>
          <p className="mt-0.5 text-xs text-[#6B6B6B]">
            {resumen.aceptadasMesCount} {resumen.aceptadasMesCount === 1 ? 'cotización aceptada' : 'cotizaciones aceptadas'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">
            Pipeline (enviadas)
          </span>
          <p className="mt-1.5 font-[PPMonumentExtended] text-xl text-[#0d2b0d]">
            {fmtAUD(resumen.pipelineMin)}
            {resumen.pipelineMax > resumen.pipelineMin && (
              <span className="ml-1.5 font-funnel text-xs font-semibold text-[#5B6A00]">
                hasta {fmtAUD(resumen.pipelineMax)}
              </span>
            )}
          </p>
          <p className="mt-0.5 text-xs text-[#6B6B6B]">
            {resumen.enviadasCount} {resumen.enviadasCount === 1 ? 'cotización enviada' : 'cotizaciones enviadas'}
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#E5E5E5] bg-white p-4 sm:col-span-2 lg:col-span-1">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">
              Tarifas Visa 500
            </span>
            <p className="mt-1 text-xs text-[#6B6B6B]">
              {desactualizadas.length === 0
                ? 'Todas las cotizaciones activas están al día con las tarifas vigentes.'
                : `${desactualizadas.length} cotización(es) borrador/enviada con tarifa desactualizada.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setTabModal(desactualizadas.length > 0 ? 'revisar' : 'configurar')
              setModalTarifas(true)
            }}
            className={`mt-3 inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
              desactualizadas.length > 0
                ? 'border-[#F59E0B] bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7]'
                : 'border-[#E5E5E5] bg-[#F7FBED] text-[#2F4A00] hover:border-[#2F4A00]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Revisar tarifas
            {desactualizadas.length > 0 && (
              <span className="rounded-full bg-[#F59E0B] px-2 py-0.5 text-[10px] font-bold text-white">
                {desactualizadas.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Controles de búsqueda y filtro */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre…"
            className="w-full rounded-lg border border-[#E5E5E5] bg-white py-2.5 pl-9 pr-3 text-sm text-[#0A0A0A] placeholder:text-[#9CA3AF] focus:border-[#2F4A00] focus:outline-none"
          />
        </div>
        <select
          value={estado}
          onChange={(e) => setEstado(e.target.value as 'todas' | EstadoEstudio)}
          className="rounded-lg border border-[#E5E5E5] bg-white px-3 py-2.5 text-sm text-[#0A0A0A] focus:border-[#2F4A00] focus:outline-none"
        >
          <option value="todas">Todos los estados</option>
          {ESTADOS_ESTUDIO.map((e) => (
            <option key={e} value={e}>{e[0].toUpperCase() + e.slice(1)}</option>
          ))}
        </select>
        <select
          value={colegio}
          onChange={(e) => setColegio(e.target.value)}
          className="rounded-lg border border-[#E5E5E5] bg-white px-3 py-2.5 text-sm text-[#0A0A0A] focus:border-[#2F4A00] focus:outline-none"
        >
          <option value="todos">Todos los colegios</option>
          {colegios.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Lista con columna Total + Ganancia neta */}
      {filtradas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E5E5] bg-white p-10 text-center">
          <GraduationCap className="mx-auto mb-3 h-8 w-8 text-[#C4C4C4]" />
          <p className="text-sm text-[#6B6B6B]">No hay cotizaciones que coincidan.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtradas.map((f) => {
            const g = calcGananciaLatam(f)
            const desactualizada = visaNoCoincideConTarifa(f, tarifas)
            const avisoOnshore = avisoRecargoOnshoreDesactualizado(f, tarifas)

            return (
              <li key={f.id}>
                <Link
                  href={`/admin/cotizaciones-estudio/${f.id}`}
                  className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E5E5E5] bg-white p-4 transition-colors hover:border-[#D9EFB0] sm:flex-nowrap sm:p-5"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F2FBDD] to-[#E4F5C6]">
                    <GraduationCap className="h-5 w-5 text-[#2F4A00]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-bold text-[#0A0A0A]">{f.nombre || 'Sin nombre'}</p>
                      <EstadoBadgeEstudio estado={f.estado} />
                      {desactualizada && (
                        <span
                          title={avisoOnshore || 'La tarifa de visa no coincide con la vigente'}
                          className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-bold text-[#92400E]"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          Tarifa visa
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-[#6B6B6B]">
                      {[f.colegio, f.curso, f.tipo, f.student_type].filter(Boolean).join(' · ') || 'Sin curso'}
                    </p>
                  </div>

                  {/* Columna Ganancia neta */}
                  <div className="shrink-0 text-left sm:text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#5B6A00]">
                      Ganancia neta
                    </p>
                    <p className="font-[PPMonumentExtended] text-sm text-[#2F4A00]">
                      {fmtAUD(g.gananciaNetaMin)}
                    </p>
                    {g.gananciaBrutaMax > g.gananciaBrutaMin && (
                      <p className="text-[10px] text-[#92400E]">
                        máx. {fmtAUD(g.gananciaBrutaMax)}
                      </p>
                    )}
                  </div>

                  {/* Columna Total cliente */}
                  <div className="shrink-0 border-l border-[#EFEFE8] pl-4 text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B6B6B]">
                      Total cliente
                    </p>
                    <p className="font-[PPMonumentExtended] text-sm text-[#0d2b0d]">{fmtAUD(f.total)}</p>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      {/* Modal Revisar / Configurar Tarifas */}
      {modalTarifas && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0A]/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E5E5E5] bg-white p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4">
              <div>
                <h3 className="font-[PPMonumentExtended] text-lg text-[#0d2b0d]">
                  Tarifas de Visa 500
                </h3>
                <p className="text-xs text-[#6B6B6B]">
                  Revisa cotizaciones desactualizadas o edita los montos vigentes sin tocar código.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalTarifas(false)}
                aria-label="Cerrar"
                className="rounded-lg border border-[#E5E5E5] p-2 text-[#525252] hover:border-[#0A0A0A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTabModal('revisar')}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                  tabModal === 'revisar'
                    ? 'bg-[#C8FF00] text-[#2F4A00]'
                    : 'border border-[#E5E5E5] bg-white text-[#525252]'
                }`}
              >
                Cotizaciones desactualizadas ({desactualizadas.length})
              </button>
              <button
                type="button"
                onClick={() => setTabModal('configurar')}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                  tabModal === 'configurar'
                    ? 'bg-[#C8FF00] text-[#2F4A00]'
                    : 'border border-[#E5E5E5] bg-white text-[#525252]'
                }`}
              >
                Configurar tarifas ({tarifas.length})
              </button>
            </div>

            {aviso && (
              <div className="rounded-xl border border-[#D9EFB0] bg-[#F7FBED] px-3.5 py-2.5 text-xs font-semibold text-[#2F4A00]">
                {aviso}
              </div>
            )}

            {tabModal === 'revisar' ? (
              <div className="space-y-3">
                {desactualizadas.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D9EFB0] bg-[#F7FBED] p-6 text-center text-sm text-[#2F4A00]">
                    Todas las cotizaciones en borrador o enviada ya coinciden con las tarifas vigentes.
                  </div>
                ) : (
                  <>
                    {desactualizadas.length > 1 && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={recalculandoTodas}
                          onClick={recalcularTodas}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#C8FF00] px-3.5 py-2 text-xs font-bold text-[#2F4A00] hover:bg-[#b8ef00] disabled:opacity-50"
                        >
                          {recalculandoTodas ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                          Recalcular todas ({desactualizadas.length})
                        </button>
                      </div>
                    )}

                    {desactualizadas.map((f) => {
                      const vigente = calcVisaTarifa(f.tipo, f.student_type, tarifas)
                      const diff = vigente.montoAud - Math.round(f.visa)
                      const busy = recalculandoId === f.id
                      return (
                        <div
                          key={f.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/admin/cotizaciones-estudio/${f.id}`}
                                className="font-bold text-[#0A0A0A] hover:underline"
                              >
                                {f.nombre || 'Sin nombre'}
                              </Link>
                              <EstadoBadgeEstudio estado={f.estado} />
                            </div>
                            <p className="text-xs text-[#525252]">
                              {f.tipo || 'ELICOS'} · {f.student_type} · Actual: <b>{fmtAUD(f.visa)}</b> → Vigente:{' '}
                              <b className="text-[#2F4A00]">{fmtAUD(vigente.montoAud)}</b>{' '}
                              ({diff > 0 ? `+AUD ${fmtMiles(diff)}` : `−AUD ${fmtMiles(Math.abs(diff))}`})
                            </p>
                            <p className="text-[11px] text-[#92400E]">{vigente.desglose}</p>
                          </div>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => recalcularUna(f.id)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#C8FF00] px-3.5 py-2 text-xs font-bold text-[#2F4A00] hover:bg-[#b8ef00] disabled:opacity-50"
                          >
                            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                            Recalcular
                          </button>
                        </div>
                      )
                    })}
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {tarifas.map((t) => {
                  const guardando = guardandoTarifaId === t.id
                  const guardada = guardadaTarifaId === t.id
                  return (
                    <div
                      key={t.id}
                      className="rounded-xl border border-[#E5E5E5] bg-[#FAFAF7] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-[#2F4A00]">{t.codigo}</span>
                          <p className="text-sm font-semibold text-[#0A0A0A]">{t.descripcion}</p>
                        </div>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525252]">
                          <input
                            type="checkbox"
                            checked={t.activa}
                            onChange={(e) => actualizarTarifaLocal(t.id, { activa: e.target.checked })}
                            className="accent-[#2F4A00]"
                          />
                          Activa
                        </label>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-[#525252]">
                            {t.codigo === 'RECARGO_TARJETA_PCT' ? 'Porcentaje (%)' : 'Monto (AUD)'}
                          </label>
                          <input
                            type="number"
                            step="any"
                            value={t.monto_aud}
                            onChange={(e) => actualizarTarifaLocal(t.id, { monto_aud: Number(e.target.value) })}
                            className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm text-[#0A0A0A] focus:border-[#2F4A00] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-[#525252]">
                            Vigente desde
                          </label>
                          <input
                            type="date"
                            value={t.vigente_desde}
                            onChange={(e) => actualizarTarifaLocal(t.id, { vigente_desde: e.target.value })}
                            className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm text-[#0A0A0A] focus:border-[#2F4A00] focus:outline-none"
                          />
                        </div>
                        <div className="flex items-end">
                          <button
                            type="button"
                            disabled={guardando}
                            onClick={() => guardarTarifa(t)}
                            className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#C8FF00] px-3 py-2 text-xs font-bold text-[#2F4A00] hover:bg-[#b8ef00] disabled:opacity-50"
                          >
                            {guardando ? (
                              <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Guardando…</>
                            ) : guardada ? (
                              <><Check className="h-3.5 w-3.5" /> Guardada</>
                            ) : (
                              <><Save className="h-3.5 w-3.5" /> Guardar</>
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[#525252]">Notas</label>
                        <input
                          value={t.notas ?? ''}
                          onChange={(e) => actualizarTarifaLocal(t.id, { notas: e.target.value })}
                          className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs text-[#525252] focus:border-[#2F4A00] focus:outline-none"
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
