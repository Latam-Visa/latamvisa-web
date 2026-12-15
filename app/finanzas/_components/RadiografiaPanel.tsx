'use client'

import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Flame,
  PiggyBank,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import type { Extraccion } from '@/lib/finanzas/claude'
import { dinero, fechaCorta } from '@/lib/finanzas/formato'
import {
  calcularRadiografia,
  valorFuturoCompuesto,
  type DeudaPersonalDraft,
  type RadiografiaFinanciera,
} from '@/lib/finanzas/radiografia'
import { btnPrimario, btnSecundario, campo, foco, titulo } from './ui'

interface RadiografiaPanelProps {
  datos: Extraccion
  deudasPersonales: DeudaPersonalDraft[]
  onChangeDeudas: (deudas: DeudaPersonalDraft[]) => void
  onReanalizarCompleto: () => void
}

const SCORE_STYLES: Record<
  RadiografiaFinanciera['nivelScore'],
  { badge: string; bar: string; border: string }
> = {
  critico: {
    badge: 'bg-red-50 text-red-700 border-red-200',
    bar: 'bg-red-500',
    border: 'border-red-200',
  },
  ajuste: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    bar: 'bg-amber-500',
    border: 'border-amber-200',
  },
  estable: {
    badge: 'bg-[#F2FBDD] text-[#2F4A00] border-[#C8FF00]',
    bar: 'bg-[#5B8A00]',
    border: 'border-[#0d2b0d]/15',
  },
  crecimiento: {
    badge: 'bg-[#F2FBDD] text-[#2F4A00] border-[#C8FF00]',
    bar: 'bg-[#2F4A00]',
    border: 'border-[#2F4A00]/25',
  },
  maquina: {
    badge: 'bg-[#C8FF00] text-[#0d2b0d] border-[#2F4A00]/30',
    bar: 'bg-[#2F4A00]',
    border: 'border-[#2F4A00]/35',
  },
}

function pct(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return '—'
  return `${Math.round(n * 10) / 10}%`
}

export function RadiografiaPanel({
  datos,
  deudasPersonales,
  onChangeDeudas,
  onReanalizarCompleto,
}: RadiografiaPanelProps) {
  const [tieneDeudas, setTieneDeudas] = useState<'sin_responder' | 'si' | 'no'>(
    deudasPersonales.length > 0 ? 'si' : 'sin_responder',
  )
  const [nuevoAcreedor, setNuevoAcreedor] = useState('')
  const [nuevoMonto, setNuevoMonto] = useState('')
  const [nuevosMeses, setNuevosMeses] = useState('6')
  const [nuevoRiesgo, setNuevoRiesgo] = useState(false)
  const [errorDeuda, setErrorDeuda] = useState('')
  const [aporteSimulado, setAporteSimulado] = useState<number | null>(null)

  const esAnalisisViejo = !datos.resumen_periodo && !datos.diagnostico
  const rad = useMemo(() => calcularRadiografia(datos, deudasPersonales), [datos, deudasPersonales])
  const st = SCORE_STYLES[rad.nivelScore]

  const aporteActivo = aporteSimulado ?? (rad.excedenteInvertibleMensual > 0 ? Math.round(rad.excedenteInvertibleMensual) : 300)

  const agregarDeuda = () => {
    setErrorDeuda('')
    const acreedor = nuevoAcreedor.trim()
    const monto = Number(nuevoMonto.replace(/[$,\s]/g, ''))
    const meses = Math.round(Number(nuevosMeses))
    if (acreedor.length < 2) return setErrorDeuda('Escribe a quién le debes (ej. Familiar, Amigo, Tarjeta).')
    if (!Number.isFinite(monto) || monto <= 0) return setErrorDeuda('Escribe un monto mayor a 0.')
    if (!Number.isFinite(meses) || meses < 1 || meses > 60) return setErrorDeuda('El plazo debe estar entre 1 y 60 meses.')

    onChangeDeudas([...deudasPersonales, { acreedor, monto, meses, riesgoMora: nuevoRiesgo }])
    setNuevoAcreedor('')
    setNuevoMonto('')
    setNuevosMeses('6')
    setNuevoRiesgo(false)
  }

  const quitarDeuda = (idx: number) => {
    onChangeDeudas(deudasPersonales.filter((_, i) => i !== idx))
  }

  const periodoTexto = datos.periodo
    ? `${fechaCorta(datos.periodo.desde)} – ${fechaCorta(datos.periodo.hasta)}`
    : null

  return (
    <div className="space-y-5">
      {/* Aviso si el archivo fue analizado con la versión vieja (sin totales ni diagnóstico) */}
      {esAnalisisViejo && (
        <div className="rounded-2xl border border-[#C8FF00] bg-[#F2FBDD] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#0d2b0d]">
              Este archivo tiene el análisis básico anterior
            </p>
            <p className="text-xs text-[#2F4A00]">
              Vuelve a correrlo ahora para ver facturación total, gastos, malgasto, promedios, plan de mejora y proyección de inversión.
            </p>
          </div>
          <button type="button" onClick={onReanalizarCompleto} className={`${btnPrimario} shrink-0`}>
            <RefreshCw className="w-4 h-4" /> Analizar en modo completo
          </button>
        </div>
      )}

      {/* 1. Encabezado + Score de salud + Veredicto */}
      <section className={`rounded-2xl border ${st.border} bg-[#FAFAF7] p-4 sm:p-5 space-y-4`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#2F4A00] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Radiografía de tu extracto
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${st.badge}`}>
                {rad.etiquetaScore}
              </span>
              {periodoTexto && (
                <span className="text-xs text-[#0d2b0d]/65 tabular-nums">
                  {periodoTexto} · ~{rad.meses === 1 ? '1 mes' : `${rad.meses} meses`}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[11px] text-[#0d2b0d]/60">Salud financiera</div>
              <div className="text-2xl font-bold tabular-nums text-[#0d2b0d]">
                {rad.score}<span className="text-xs font-normal text-[#0d2b0d]/50">/100</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onReanalizarCompleto}
              title="Volver a analizar el documento"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#0d2b0d]/15 px-3 min-h-[38px] text-xs font-semibold text-[#0d2b0d] hover:border-[#0d2b0d]/40"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Re-analizar
            </button>
          </div>
        </div>

        {/* Barra del score */}
        <div className="h-2.5 w-full rounded-full bg-[#0d2b0d]/10 overflow-hidden">
          <div className={`h-full rounded-full ${st.bar} transition-all duration-500`} style={{ width: `${rad.score}%` }} />
        </div>

        {datos.diagnostico?.resumen_ejecutivo && (
          <p className="text-[15px] leading-relaxed text-[#0d2b0d] font-medium">
            {datos.diagnostico.resumen_ejecutivo}
          </p>
        )}

        {datos.resumen_periodo?.nota_periodo && (
          <p className="text-xs text-[#0d2b0d]/65">
            {datos.resumen_periodo.nota_periodo}
          </p>
        )}
      </section>

      {/* 2. KPIs principales: Facturación, Gasto, Balance Neto y Malgasto */}
      {(rad.totalIngresos > 0 || rad.totalGastos > 0) && (
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Facturación / Ingresos */}
          <div className="rounded-2xl bg-white border border-[#0d2b0d]/10 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-[#0d2b0d]/65">
              <span>Facturación / Ingresos</span>
              <ArrowUpRight className="w-4 h-4 text-[#2F4A00]" />
            </div>
            <div className="text-2xl font-bold tabular-nums text-[#2F4A00]">
              {dinero(rad.totalIngresos)}
            </div>
            <div className="text-xs text-[#0d2b0d]/70 tabular-nums">
              Promedio: <strong>{dinero(rad.promedioMensualIngresos)}/mes</strong> · {dinero(rad.promedioSemanalIngresos)}/sem
            </div>
          </div>

          {/* Gasto total */}
          <div className="rounded-2xl bg-white border border-[#0d2b0d]/10 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-[#0d2b0d]/65">
              <span>Total gastado</span>
              <ArrowDownRight className="w-4 h-4 text-[#0d2b0d]/60" />
            </div>
            <div className="text-2xl font-bold tabular-nums text-[#0d2b0d]">
              {dinero(rad.totalGastos)}
            </div>
            <div className="text-xs text-[#0d2b0d]/70 tabular-nums">
              Promedio: <strong>{dinero(rad.promedioMensualGastos)}/mes</strong> · {dinero(rad.promedioSemanalGastos)}/sem
            </div>
          </div>

          {/* Balance neto & tasa de ahorro */}
          <div
            className={`rounded-2xl border p-4 space-y-1 ${
              rad.balanceNeto >= 0
                ? 'bg-[#F2FBDD]/55 border-[#C8FF00]'
                : 'bg-red-50/70 border-red-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-[#0d2b0d]/70">
              <span>Balance neto del periodo</span>
              <span className="font-bold tabular-nums">
                Ahorro: {pct(rad.tasaAhorroPct)}
              </span>
            </div>
            <div
              className={`text-2xl font-bold tabular-nums ${
                rad.balanceNeto >= 0 ? 'text-[#2F4A00]' : 'text-red-700'
              }`}
            >
              {rad.balanceNeto >= 0 ? `+${dinero(rad.balanceNeto)}` : dinero(rad.balanceNeto)}
            </div>
            <div className="text-xs text-[#0d2b0d]/75 tabular-nums">
              Promedio neto: <strong>{rad.promedioMensualNeto >= 0 ? `+${dinero(rad.promedioMensualNeto)}` : dinero(rad.promedioMensualNeto)}/mes</strong>
            </div>
          </div>

          {/* Malgasto / Fugas */}
          <div
            className={`rounded-2xl border p-4 space-y-1 ${
              rad.totalMalgasto > 0
                ? 'bg-amber-50/75 border-amber-200'
                : 'bg-white border-[#0d2b0d]/10'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-amber-900/80">
              <span>Malgasto / Fugas recortables</span>
              <Flame className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-bold tabular-nums text-amber-900">
              {dinero(rad.totalMalgasto)}
            </div>
            <div className="text-xs text-amber-900/80 tabular-nums">
              {pct(rad.porcentajeMalgastoPct)} de tu gasto · <strong>{dinero(rad.promedioMensualMalgasto)}/mes</strong>
              {rad.ahorroPotencialAnualMalgasto > 0 && (
                <span> · Recortar 50% = <strong>+{dinero(rad.ahorroPotencialAnualMalgasto)}/año</strong></span>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 3. Barra 50 / 30 / 20 real */}
      {rad.regla503020 && (
        <section className="rounded-2xl bg-white border border-[#0d2b0d]/10 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className={`${titulo} text-xs`}>Tu distribución real vs regla 50 / 30 / 20</h4>
            <span className="text-[11px] text-[#0d2b0d]/60">Ideal: 50% esencial · 30% gustos · 20% ahorro</span>
          </div>
          <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-[#0d2b0d]/10">
            <div
              className="bg-[#2F4A00] h-full"
              style={{ width: `${Math.min(100, rad.regla503020.esencialesPct)}%` }}
              title={`Esenciales: ${rad.regla503020.esencialesPct}%`}
            />
            <div
              className="bg-amber-500 h-full"
              style={{ width: `${Math.min(100, rad.regla503020.deseosPct)}%` }}
              title={`Malgasto / Gustos: ${rad.regla503020.deseosPct}%`}
            />
            <div
              className="bg-[#C8FF00] h-full"
              style={{ width: `${Math.min(100, rad.regla503020.ahorroPct)}%` }}
              title={`Ahorro: ${rad.regla503020.ahorroPct}%`}
            />
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2F4A00]" /> Esenciales: <strong>{rad.regla503020.esencialesPct}%</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Malgasto / Gustos: <strong>{rad.regla503020.deseosPct}%</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C8FF00] border border-[#2F4A00]/30" /> Ahorro real: <strong>{rad.regla503020.ahorroPct}%</strong>
            </span>
          </div>
        </section>
      )}

      {/* 4. Gráfico visual de categorías con barras, totales y promedios */}
      {rad.categoriasConPorcentaje.length > 0 && (
        <section className="rounded-2xl bg-white border border-[#0d2b0d]/10 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className={`${titulo} text-xs`}>En qué se fue tu plata (totales y promedio mensual)</h4>
            <span className="text-[11px] text-[#0d2b0d]/60 tabular-nums">
              {rad.categoriasConPorcentaje.length} categorías
            </span>
          </div>

          <div className="space-y-3">
            {rad.categoriasConPorcentaje.map((c, i) => (
              <div key={i} className="space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-[#0d2b0d] truncate">{c.categoria}</span>
                    {c.esMalgasto && (
                      <span className="rounded-full bg-amber-100 text-amber-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide shrink-0">
                        Recortable
                      </span>
                    )}
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <span className="font-bold text-[#0d2b0d]">{dinero(c.total)}</span>
                    <span className="text-xs text-[#0d2b0d]/60 ml-2">
                      ({dinero(c.promedioMensual)}/mes · {c.porcentaje}%)
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#0d2b0d]/8 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${c.esMalgasto ? 'bg-amber-500' : 'bg-[#2F4A00]'}`}
                    style={{ width: `${Math.max(3, Math.min(100, c.porcentaje))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Top Fugas concretas */}
      {datos.fugas_detectadas && datos.fugas_detectadas.length > 0 && (
        <section className="rounded-2xl bg-amber-50/50 border border-amber-200 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <h4 className={`${titulo} text-xs text-amber-950`}>Fugas concretas donde se te escapa la plata</h4>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {datos.fugas_detectadas.map((f, i) => {
              const mensual = f.monto_periodo / rad.meses
              const ahorroAnualMitad = mensual * 0.5 * 12
              return (
                <div key={i} className="rounded-xl bg-white border border-amber-200/80 p-3.5 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-sm text-[#0d2b0d]">{f.concepto}</p>
                    <span className="font-bold text-sm tabular-nums text-amber-800 shrink-0">
                      {dinero(f.monto_periodo)}
                    </span>
                  </div>
                  <p className="text-xs text-[#0d2b0d]/65 tabular-nums">
                    {f.frecuencia_texto} · ~{dinero(mensual)}/mes
                  </p>
                  <p className="text-xs text-[#0d2b0d]/85 leading-relaxed">{f.nota}</p>
                  <p className="text-[11px] font-semibold text-[#2F4A00] pt-0.5 tabular-nums">
                    Si lo bajas a la mitad: ahorras ~{dinero(ahorroAnualMitad)} al año
                  </p>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* 6. Qué mejorar + Cómo empezar a mejorar */}
      {datos.diagnostico && (datos.diagnostico.que_mejorar.length > 0 || datos.diagnostico.plan_accion.length > 0) && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {datos.diagnostico.que_mejorar.length > 0 && (
            <div className="rounded-2xl bg-white border border-[#0d2b0d]/10 p-4 space-y-3">
              <h4 className={`${titulo} text-xs flex items-center gap-1.5`}>
                <Target className="w-4 h-4 text-amber-700" /> Qué debemos mejorar
              </h4>
              <ul className="space-y-2 text-sm text-[#0d2b0d]/90">
                {datos.diagnostico.que_mejorar.map((item, i) => (
                  <li key={i} className="flex gap-2.5 items-start">
                    <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold flex items-center justify-center tabular-nums">
                      {i + 1}
                    </span>
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {datos.diagnostico.plan_accion.length > 0 && (
            <div className="rounded-2xl bg-[#F2FBDD]/55 border border-[#C8FF00] p-4 space-y-3">
              <h4 className={`${titulo} text-xs flex items-center gap-1.5 text-[#2F4A00]`}>
                <CheckCircle2 className="w-4 h-4 text-[#2F4A00]" /> Cómo empezar desde esta semana
              </h4>
              <ol className="space-y-2 text-sm text-[#0d2b0d]">
                {datos.diagnostico.plan_accion.map((paso, i) => (
                  <li key={i} className="flex gap-2.5 items-start">
                    <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-[#C8FF00] text-[#0d2b0d] text-xs font-bold flex items-center justify-center tabular-nums">
                      {i + 1}
                    </span>
                    <span className="leading-snug font-medium">{paso}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      )}

      {/* 7. Pregunta interactiva: Deudas personales fuera del banco */}
      <section className="rounded-2xl bg-white border-2 border-[#2F4A00]/20 p-4 sm:p-5 space-y-4">
        <div className="space-y-1">
          <h4 className={`${titulo} text-xs text-[#2F4A00]`}>
            ¿Tienes deudas personales por fuera del banco?
          </h4>
          <p className="text-sm text-[#0d2b0d]/75">
            Familia, amigos, tarjetas en tu país o acuerdos personales. Si nos dices cuánto debes y en cuánto tiempo debes pagarlo, ajustamos tu flujo real y las metemos directo en tu plan.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTieneDeudas('si')}
            className={`rounded-full px-4 min-h-[42px] text-sm font-bold border transition-colors ${foco} ${
              tieneDeudas === 'si'
                ? 'bg-[#C8FF00] border-[#2F4A00]/40 text-[#0d2b0d]'
                : 'bg-white border-[#0d2b0d]/15 text-[#0d2b0d] hover:border-[#0d2b0d]/40'
            }`}
          >
            Sí, tengo deudas personales
          </button>
          <button
            type="button"
            onClick={() => {
              setTieneDeudas('no')
              if (deudasPersonales.length > 0) onChangeDeudas([])
            }}
            className={`rounded-full px-4 min-h-[42px] text-sm font-bold border transition-colors ${foco} ${
              tieneDeudas === 'no'
                ? 'bg-[#C8FF00] border-[#2F4A00]/40 text-[#0d2b0d]'
                : 'bg-white border-[#0d2b0d]/15 text-[#0d2b0d] hover:border-[#0d2b0d]/40'
            }`}
          >
            No tengo deudas personales
          </button>
        </div>

        {tieneDeudas === 'no' && (
          <p className="text-xs text-[#2F4A00] font-semibold inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Excelente: tienes el camino limpio para acelerar ahorro e inversión.
          </p>
        )}

        {tieneDeudas === 'si' && (
          <div className="space-y-4 pt-1">
            {/* Formulario para agregar deuda personal */}
            <div className="rounded-xl bg-[#FAFAF7] border border-[#0d2b0d]/10 p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="text-xs font-semibold text-[#0d2b0d]">
                  ¿A quién le debes?
                  <input
                    type="text"
                    value={nuevoAcreedor}
                    onChange={(e) => setNuevoAcreedor(e.target.value)}
                    placeholder="Ej: Préstamo familiar"
                    className={`${campo} mt-1 text-sm`}
                  />
                </label>
                <label className="text-xs font-semibold text-[#0d2b0d]">
                  Monto total (AUD)
                  <input
                    inputMode="decimal"
                    value={nuevoMonto}
                    onChange={(e) => setNuevoMonto(e.target.value)}
                    placeholder="Ej: 2500"
                    className={`${campo} mt-1 text-sm tabular-nums`}
                  />
                </label>
                <label className="text-xs font-semibold text-[#0d2b0d]">
                  Plazo para pagar (meses)
                  <input
                    inputMode="numeric"
                    type="number"
                    min={1}
                    max={60}
                    value={nuevosMeses}
                    onChange={(e) => setNuevosMeses(e.target.value)}
                    placeholder="Ej: 6"
                    className={`${campo} mt-1 text-sm tabular-nums`}
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-[#0d2b0d] min-h-[36px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nuevoRiesgo}
                    onChange={(e) => setNuevoRiesgo(e.target.checked)}
                    className={`w-4 h-4 accent-[#2F4A00] ${foco}`}
                  />
                  Tiene intereses o penalidad si me atraso
                </label>
                <button type="button" onClick={agregarDeuda} className={btnPrimario}>
                  <Plus className="w-4 h-4" /> Agregar deuda
                </button>
              </div>
              {errorDeuda && <p role="alert" className="text-xs text-red-700 font-medium">{errorDeuda}</p>}
            </div>

            {/* Lista de deudas personales agregadas + impacto en flujo real */}
            {deudasPersonales.length > 0 && (
              <div className="space-y-2.5">
                {deudasPersonales.map((d, idx) => {
                  const cuotaMes = d.monto / d.meses
                  const cuotaSem = cuotaMes / 4.345
                  return (
                    <div
                      key={idx}
                      className="rounded-xl bg-white border border-[#0d2b0d]/10 p-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-bold text-[#0d2b0d]">
                          {d.acreedor} · <span className="tabular-nums">{dinero(d.monto)}</span>
                        </p>
                        <p className="text-xs text-[#0d2b0d]/70 tabular-nums">
                          Plazo: {d.meses} {d.meses === 1 ? 'mes' : 'meses'} → <strong>{dinero(cuotaMes)}/mes</strong> ({dinero(cuotaSem)}/sem)
                          {d.riesgoMora ? ' · Prioridad alta (interés/multa)' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => quitarDeuda(idx)}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-50 border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Quitar
                      </button>
                    </div>
                  )
                })}

                <div
                  className={`rounded-xl p-3.5 text-xs tabular-nums space-y-1 border ${
                    rad.flujoMensualLibreReal >= 0
                      ? 'bg-[#F2FBDD]/70 border-[#C8FF00] text-[#0d2b0d]'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  <p className="font-bold">
                    Total deudas personales: {dinero(rad.totalDeudasPersonales)} → Cuota total: {dinero(rad.cuotaMensualDeudasPersonales)}/mes
                  </p>
                  <p>
                    Tu flujo mensual libre real después de pagar estas deudas:{' '}
                    <strong>
                      {rad.flujoMensualLibreReal >= 0
                        ? `+${dinero(rad.flujoMensualLibreReal)}/mes`
                        : `${dinero(rad.flujoMensualLibreReal)}/mes (necesitas recortar fugas o ampliar el plazo)`}
                    </strong>
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 8. Ahorro e Inversión: qué hacer con tu excedente + simulador compuesto */}
      <section className="rounded-2xl bg-white border border-[#0d2b0d]/10 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h4 className={`${titulo} text-xs text-[#2F4A00] flex items-center gap-1.5`}>
              <TrendingUp className="w-4 h-4" /> Cómo poner tu plata a trabajar (Ahorro e Inversión)
            </h4>
            <p className="text-sm text-[#0d2b0d]/75">
              {rad.totalDeudasPersonales > 0
                ? 'Primero arma un colchón básico de emergencia y ataca tus deudas personales. Luego, esto es lo que podrías construir con tu excedente:'
                : rad.flujoMensualLibreReal > 0
                  ? `Según tu extracto te quedan ~${dinero(rad.flujoMensualLibreReal)}/mes libres. Mira cómo crece si lo pones a trabajar con constancia:`
                  : 'Si recortas fugas y liberas un ahorro mensual constante, así puede crecer tu capital a 1, 3 y 5 años:'}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAFAF7] border border-[#0d2b0d]/10 px-3 py-2 flex items-center gap-2">
            <PiggyBank className="w-4 h-4 text-[#2F4A00] shrink-0" />
            <label className="text-xs font-semibold text-[#0d2b0d] flex items-center gap-1.5">
              Aporte/mes (AUD):
              <input
                type="number"
                min={50}
                step={50}
                value={aporteActivo}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  if (Number.isFinite(v) && v >= 0) setAporteSimulado(v)
                }}
                className="w-24 rounded-lg bg-white border border-[#0d2b0d]/20 px-2 py-1 text-sm font-bold tabular-nums text-[#0d2b0d]"
              />
            </label>
          </div>
        </div>

        {/* 3 escenarios de crecimiento compuesto */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              nombre: 'Colchón líquido',
              sub: 'Cuenta de alto rendimiento (~4.5% anual)',
              tasa: 4.5,
              uso: 'Fondo de emergencia (3–6 meses de gastos) y metas cortas.',
            },
            {
              nombre: 'Inversión diversificada',
              sub: 'Fondos indexados / ETFs amplios (~7.5% anual)',
              tasa: 7.5,
              uso: 'Crecimiento patrimonial a 3–5+ años con aportes automáticos.',
            },
            {
              nombre: 'Crecimiento acelerado',
              sub: 'Portafolio largo plazo + negocio / skills (~10% anual)',
              tasa: 10,
              uso: 'Combinar inversión + reinvertir en activos que suban tu ingreso.',
            },
          ].map((esc) => {
            const v1 = valorFuturoCompuesto(aporteActivo, esc.tasa, 1)
            const v3 = valorFuturoCompuesto(aporteActivo, esc.tasa, 3)
            const v5 = valorFuturoCompuesto(aporteActivo, esc.tasa, 5)
            const ganancia5 = Math.max(0, v5 - aporteActivo * 60)
            return (
              <div key={esc.nombre} className="rounded-xl bg-[#FAFAF7] border border-[#0d2b0d]/10 p-3.5 space-y-2">
                <div>
                  <p className="font-bold text-sm text-[#0d2b0d]">{esc.nombre}</p>
                  <p className="text-[11px] text-[#2F4A00] font-semibold">{esc.sub}</p>
                </div>
                <p className="text-xs text-[#0d2b0d]/70 leading-snug">{esc.uso}</p>
                <dl className="pt-1 border-t border-[#0d2b0d]/10 space-y-1 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <dt className="text-[#0d2b0d]/65">En 1 año</dt>
                    <dd className="font-semibold text-[#0d2b0d]">{dinero(v1)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#0d2b0d]/65">En 3 años</dt>
                    <dd className="font-semibold text-[#0d2b0d]">{dinero(v3)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#0d2b0d]/65">En 5 años</dt>
                    <dd className="font-bold text-[#2F4A00]">{dinero(v5)}</dd>
                  </div>
                  <div className="flex justify-between text-[11px] text-[#2F4A00]">
                    <dt>Interés generado (5a)</dt>
                    <dd className="font-semibold">+{dinero(ganancia5)}</dd>
                  </div>
                </dl>
              </div>
            )
          })}
        </div>

        {/* Ideas personalizadas del diagnóstico */}
        {datos.diagnostico?.ideas_ahorro_inversion && datos.diagnostico.ideas_ahorro_inversion.length > 0 && (
          <div className="rounded-xl bg-[#F2FBDD]/45 border border-[#C8FF00]/80 p-3.5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#2F4A00]">
              Rutas recomendadas según tu perfil actual
            </p>
            <ul className="space-y-1.5 text-sm text-[#0d2b0d]">
              {datos.diagnostico.ideas_ahorro_inversion.map((idea, i) => (
                <li key={i} className="flex gap-2 items-start">
                  <span className="text-[#2F4A00] font-bold">•</span>
                  <span className="leading-snug">{idea}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-[11px] text-[#0d2b0d]/55 leading-relaxed">
          Proyecciones educativas referenciales con interés compuesto mensual. No constituyen asesoría financiera regulada ni recomendación de productos o marcas específicas.
        </p>
      </section>
    </div>
  )
}
