// Motor determinístico de radiografía financiera para extractos analizados en /finanzas/subir.
// Todos los promedios, tasas, puntajes y proyecciones se calculan en TypeScript puro
// (nunca inventados por el modelo).

import type { Extraccion } from './claude'

export interface DeudaPersonalDraft {
  acreedor: string
  monto: number
  meses: number
  riesgoMora: boolean
}

export interface EscenarioInversion {
  id: 'conservador' | 'balanceado' | 'crecimiento'
  nombre: string
  tasaAnualPct: number
  descripcion: string
  valor1Anio: number
  valor3Anios: number
  valor5Anios: number
  ganancia5Anios: number
}

export interface RadiografiaFinanciera {
  meses: number
  semanas: number
  totalIngresos: number
  totalGastos: number
  totalMalgasto: number
  balanceNeto: number
  tasaAhorroPct: number | null
  porcentajeMalgastoPct: number | null
  promedioMensualIngresos: number
  promedioMensualGastos: number
  promedioMensualNeto: number
  promedioMensualMalgasto: number
  promedioSemanalIngresos: number
  promedioSemanalGastos: number
  ahorroPotencialAnualMalgasto: number
  totalSaldoCuentas: number
  cuotaMensualDeudasPersonales: number
  totalDeudasPersonales: number
  flujoMensualLibreReal: number
  score: number
  nivelScore: 'critico' | 'ajuste' | 'estable' | 'crecimiento' | 'maquina'
  etiquetaScore: string
  categoriasConPorcentaje: {
    categoria: string
    total: number
    promedioMensual: number
    porcentaje: number
    esMalgasto: boolean
  }[]
  regla503020: {
    esencialesPct: number
    deseosPct: number
    ahorroPct: number
  } | null
  escenariosInversion: EscenarioInversion[]
  excedenteInvertibleMensual: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** Calcula meses entre dos fechas ISO (mínimo 1 mes para evitar divisiones absurdas). */
export function calcularMesesPeriodo(
  periodo: { desde: string; hasta: string } | null | undefined,
  mesesDeclarados?: number | null,
): number {
  if (typeof mesesDeclarados === 'number' && Number.isFinite(mesesDeclarados) && mesesDeclarados >= 0.5) {
    return round2(mesesDeclarados)
  }
  if (periodo?.desde && periodo?.hasta) {
    const t1 = Date.parse(`${periodo.desde}T00:00:00Z`)
    const t2 = Date.parse(`${periodo.hasta}T00:00:00Z`)
    if (Number.isFinite(t1) && Number.isFinite(t2) && t2 > t1) {
      const dias = Math.max(1, (t2 - t1) / 86_400_000)
      return round2(Math.max(1, dias / 30.4375))
    }
  }
  return 1
}

/** Valor futuro con aporte mensual compuesto + capital inicial opcional. */
export function valorFuturoCompuesto(
  aporteMensual: number,
  tasaAnualPct: number,
  anios: number,
  capitalInicial = 0,
): number {
  const n = Math.max(1, Math.round(anios * 12))
  const r = tasaAnualPct / 100 / 12
  if (r <= 0) return round2(capitalInicial + aporteMensual * n)
  const factor = Math.pow(1 + r, n)
  const fvCapital = capitalInicial * factor
  const fvAportes = aporteMensual * ((factor - 1) / r)
  return round2(fvCapital + fvAportes)
}

export function calcularRadiografia(
  datos: Extraccion,
  deudasPersonales: DeudaPersonalDraft[] = [],
): RadiografiaFinanciera {
  const resumen = datos.resumen_periodo
  const meses = calcularMesesPeriodo(datos.periodo, resumen?.meses_cubiertos)
  const semanas = Math.max(1, round2(meses * 4.345))

  const sumaCategorias = datos.resumen_categorias.reduce((s, c) => s + Math.max(0, c.total), 0)
  const totalIngresos = round2(Math.max(0, resumen?.total_ingresos ?? 0))
  const totalGastos = round2(Math.max(resumen?.total_gastos ?? 0, sumaCategorias))

  const malgastoCategorias = datos.resumen_categorias
    .filter((c) => c.es_malgasto)
    .reduce((s, c) => s + Math.max(0, c.total), 0)
  const malgastoFugas = (datos.fugas_detectadas ?? []).reduce((s, f) => s + Math.max(0, f.monto_periodo), 0)
  const totalMalgastoBruto = Math.max(
    resumen?.total_gastos_hormiga_o_malgasto ?? 0,
    malgastoCategorias,
    malgastoFugas,
  )
  const totalMalgasto = round2(totalGastos > 0 ? Math.min(totalMalgastoBruto, totalGastos) : totalMalgastoBruto)

  const balanceNeto = round2(totalIngresos - totalGastos)
  const tasaAhorroPct = totalIngresos > 0 ? round2((balanceNeto / totalIngresos) * 100) : null
  const porcentajeMalgastoPct = totalGastos > 0 ? round2((totalMalgasto / totalGastos) * 100) : null

  const promedioMensualIngresos = round2(totalIngresos / meses)
  const promedioMensualGastos = round2(totalGastos / meses)
  const promedioMensualNeto = round2(balanceNeto / meses)
  const promedioMensualMalgasto = round2(totalMalgasto / meses)
  const promedioSemanalIngresos = round2(totalIngresos / semanas)
  const promedioSemanalGastos = round2(totalGastos / semanas)

  // Si recortas el 50% del malgasto, cuánto ahorras en 12 meses.
  const ahorroPotencialAnualMalgasto = round2(promedioMensualMalgasto * 0.5 * 12)

  const totalSaldoCuentas = round2(
    datos.cuentas.reduce((s, c) => s + Math.max(0, c.disponible ?? c.saldo), 0),
  )

  const deudasValidas = deudasPersonales.filter((d) => d.monto > 0 && d.meses > 0)
  const totalDeudasPersonales = round2(deudasValidas.reduce((s, d) => s + d.monto, 0))
  const cuotaMensualDeudasPersonales = round2(
    deudasValidas.reduce((s, d) => s + d.monto / Math.max(1, d.meses), 0),
  )

  const flujoMensualLibreReal = round2(promedioMensualNeto - cuotaMensualDeudasPersonales)

  // Score determinístico 0–100
  let score = 50
  if (tasaAhorroPct !== null) {
    if (tasaAhorroPct >= 25) score += 28
    else if (tasaAhorroPct >= 15) score += 20
    else if (tasaAhorroPct >= 5) score += 10
    else if (tasaAhorroPct >= 0) score += 2
    else if (tasaAhorroPct >= -15) score -= 18
    else score -= 30
  }
  if (porcentajeMalgastoPct !== null) {
    if (porcentajeMalgastoPct <= 12) score += 12
    else if (porcentajeMalgastoPct <= 22) score += 4
    else if (porcentajeMalgastoPct <= 35) score -= 8
    else score -= 18
  }
  if (totalSaldoCuentas >= promedioMensualGastos * 3 && promedioMensualGastos > 0) score += 10
  else if (totalSaldoCuentas >= promedioMensualGastos && promedioMensualGastos > 0) score += 4
  if (cuotaMensualDeudasPersonales > 0 && promedioMensualIngresos > 0) {
    const ratioDeuda = cuotaMensualDeudasPersonales / promedioMensualIngresos
    if (ratioDeuda > 0.35) score -= 16
    else if (ratioDeuda > 0.15) score -= 8
  }
  score = Math.max(5, Math.min(100, Math.round(score)))

  let nivelScore: RadiografiaFinanciera['nivelScore'] = 'estable'
  let etiquetaScore = 'Estable'
  if (score < 35) {
    nivelScore = 'critico'
    etiquetaScore = 'Alerta roja · Ajustar ya'
  } else if (score < 55) {
    nivelScore = 'ajuste'
    etiquetaScore = 'En ajuste · Fugas por tapar'
  } else if (score < 72) {
    nivelScore = 'estable'
    etiquetaScore = 'Estable · Con margen para crecer'
  } else if (score < 88) {
    nivelScore = 'crecimiento'
    etiquetaScore = 'Modo crecimiento'
  } else {
    nivelScore = 'maquina'
    etiquetaScore = 'Modo máquina · Listo para invertir'
  }

  const baseCategorias = sumaCategorias > 0 ? sumaCategorias : totalGastos
  const categoriasConPorcentaje = [...datos.resumen_categorias]
    .sort((a, b) => b.total - a.total)
    .map((c) => ({
      categoria: c.categoria,
      total: round2(c.total),
      promedioMensual: round2(c.total / meses),
      porcentaje: baseCategorias > 0 ? round2((c.total / baseCategorias) * 100) : 0,
      esMalgasto: Boolean(c.es_malgasto),
    }))

  const regla503020 =
    totalIngresos > 0
      ? {
          esencialesPct: round2((Math.max(0, totalGastos - totalMalgasto) / totalIngresos) * 100),
          deseosPct: round2((totalMalgasto / totalIngresos) * 100),
          ahorroPct: round2(Math.max(0, balanceNeto / totalIngresos) * 100),
        }
      : null

  // Excedente invertible mensual: o el flujo libre real, o lo que liberarías recortando 50% de fugas.
  const excedenteBase = flujoMensualLibreReal > 0 ? flujoMensualLibreReal : round2(promedioMensualMalgasto * 0.5)
  const excedenteInvertibleMensual = round2(Math.max(0, excedenteBase))
  // Si además tiene saldo por encima de 3 meses de gastos, ese sobrante podría sumar al capital inicial.
  const colchon3Meses = promedioMensualGastos * 3
  const capitalInicialSugerido =
    totalDeudasPersonales === 0 && totalSaldoCuentas > colchon3Meses && promedioMensualGastos > 0
      ? round2(totalSaldoCuentas - colchon3Meses)
      : 0

  const escenariosInversion: EscenarioInversion[] =
    excedenteInvertibleMensual > 0 || capitalInicialSugerido > 0
      ? (
          [
            {
              id: 'conservador' as const,
              nombre: 'Liquidez y colchón (cuenta alto rendimiento)',
              tasaAnualPct: 4.5,
              descripcion: 'Ideal para tu fondo de emergencia de 3 a 6 meses y metas a menos de 2 años, con disponibilidad inmediata.',
            },
            {
              id: 'balanceado' as const,
              nombre: 'Inversión diversificada (fondos indexados / ETFs)',
              tasaAnualPct: 7.5,
              descripcion: 'Horizonte de 3 a 5+ años mediante aportes mensuales automáticos en índices globales o australianos amplios.',
            },
            {
              id: 'crecimiento' as const,
              nombre: 'Crecimiento acelerado (portafolio + negocio / skills)',
              tasaAnualPct: 10,
              descripcion: 'Combinar inversión a largo plazo con capital para escalar tus ingresos o habilidades de mayor valor.',
            },
          ] as const
        ).map((esc) => {
          const v1 = valorFuturoCompuesto(excedenteInvertibleMensual, esc.tasaAnualPct, 1, capitalInicialSugerido)
          const v3 = valorFuturoCompuesto(excedenteInvertibleMensual, esc.tasaAnualPct, 3, capitalInicialSugerido)
          const v5 = valorFuturoCompuesto(excedenteInvertibleMensual, esc.tasaAnualPct, 5, capitalInicialSugerido)
          const aportado5 = round2(capitalInicialSugerido + excedenteInvertibleMensual * 60)
          return {
            ...esc,
            valor1Anio: v1,
            valor3Anios: v3,
            valor5Anios: v5,
            ganancia5Anios: round2(Math.max(0, v5 - aportado5)),
          }
        })
      : []

  return {
    meses,
    semanas,
    totalIngresos,
    totalGastos,
    totalMalgasto,
    balanceNeto,
    tasaAhorroPct,
    porcentajeMalgastoPct,
    promedioMensualIngresos,
    promedioMensualGastos,
    promedioMensualNeto,
    promedioMensualMalgasto,
    promedioSemanalIngresos,
    promedioSemanalGastos,
    ahorroPotencialAnualMalgasto,
    totalSaldoCuentas,
    cuotaMensualDeudasPersonales,
    totalDeudasPersonales,
    flujoMensualLibreReal,
    score,
    nivelScore,
    etiquetaScore,
    categoriasConPorcentaje,
    regla503020,
    escenariosInversion,
    excedenteInvertibleMensual,
  }
}
