import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { createMessageMock } = vi.hoisted(() => ({
  createMessageMock: vi.fn(),
}))

vi.mock('@anthropic-ai/sdk', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      messages: {
        create: createMessageMock,
      },
    })),
  }
})

import { extraerArchivo, extraccionSchema, limpiarPdf, normalizarExtraccion } from '@/lib/finanzas/claude'
import { compactarPaginasTexto } from '@/lib/finanzas/pdf-texto'
import { calcularRadiografia, valorFuturoCompuesto } from '@/lib/finanzas/radiografia'

describe('Extracción de documentos en Finanzas', () => {
  const originalKey = process.env.ANTHROPIC_API_KEY

  beforeEach(() => {
    vi.clearAllMocks()
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test-key'
  })

  afterEach(() => {
    if (originalKey === undefined) delete process.env.ANTHROPIC_API_KEY
    else process.env.ANTHROPIC_API_KEY = originalKey
  })

  it('limpia bytes basura antes de %PDF', () => {
    const raw = Buffer.from('\uFEFFgarbage%PDF-1.4\nbody')
    expect(limpiarPdf(raw).toString('utf8')).toBe('%PDF-1.4\nbody')
  })

  it('normaliza montos negativos, textos largos y categorías sobrantes sin descartar la extracción', () => {
    const crudo = {
      cuentas: [{ nombre: '  CommBank Smart Access  ', saldo: '1,250.50', disponible: null, fecha: '2026-12-10' }],
      cuotas: [
        { acreedor: 'Afterpay', fecha: '2026-12-20', monto: -45.25 },
        { acreedor: 'Invalida', fecha: 'sin-fecha', monto: 20 },
      ],
      cargos_recurrentes: [{ comercio: 'Spotify', monto: -13.99, frecuencia: 'MENSUAL' }],
      resumen_categorias: Array.from({ length: 35 }, (_, i) => ({ categoria: `Cat ${i}`, total: -(i + 1) * 10 })),
      periodo: { desde: '2026-11-01', hasta: '2026-12-01' },
    }

    const normalizado = normalizarExtraccion(crudo)
    const parsed = extraccionSchema.safeParse(normalizado)
    expect(parsed.success).toBe(true)
    if (!parsed.success) return

    expect(parsed.data.cuentas[0]).toEqual({
      nombre: 'CommBank Smart Access',
      saldo: 1250.5,
      disponible: null,
      fecha: '2026-12-10',
    })
    expect(parsed.data.cuotas).toEqual([{ acreedor: 'Afterpay', fecha: '2026-12-20', monto: 45.25 }])
    expect(parsed.data.cargos_recurrentes).toEqual([{ comercio: 'Spotify', monto: 13.99, frecuencia: 'mensual' }])
    expect(parsed.data.resumen_categorias).toHaveLength(30)
    expect(parsed.data.resumen_categorias[0].total).toBe(10)
  })

  it('usa claude-haiku-4-5 para extraer PDF y devuelve datos normalizados', async () => {
    createMessageMock.mockResolvedValue({
      content: [
        {
          type: 'tool_use',
          id: 'tu_1',
          name: 'registrar_datos',
          input: {
            cuentas: [{ nombre: 'Everyday', saldo: 900, disponible: 850, fecha: '2026-12-14' }],
            cuotas: [],
            cargos_recurrentes: [],
            resumen_categorias: [],
            periodo: null,
          },
        },
      ],
    })

    const res = await extraerArchivo(Buffer.from('%PDF-1.4\n'), 'application/pdf')
    expect(res.ok).toBe(true)
    expect(createMessageMock).toHaveBeenCalledTimes(1)
    expect(createMessageMock.mock.calls[0][0].model).toBe('claude-haiku-4-5')
  })

  it('no lanza error no capturado si falta ANTHROPIC_API_KEY o hay timeout / PDF muy grande', async () => {
    delete process.env.ANTHROPIC_API_KEY
    const rNoKey = await extraerArchivo(Buffer.from('%PDF-1.4\n'), 'application/pdf')
    expect(rNoKey).toEqual({ ok: false, motivo: 'error' })

    process.env.ANTHROPIC_API_KEY = 'sk-ant-test-key'
    const timeoutErr = new Error('Request timed out')
    timeoutErr.name = 'APIConnectionTimeoutError'
    createMessageMock.mockRejectedValueOnce(timeoutErr)
    const rTimeout = await extraerArchivo(Buffer.from('%PDF-1.4\n'), 'application/pdf')
    expect(rTimeout).toEqual({ ok: false, motivo: 'timeout' })
    expect(createMessageMock).toHaveBeenCalledTimes(1)

    const pdfBigErr = Object.assign(new Error('PDF exceeds maximum 100 pages'), { status: 400 })
    createMessageMock.mockRejectedValueOnce(pdfBigErr)
    const rBig = await extraerArchivo(Buffer.from('%PDF-1.4\n'), 'application/pdf')
    expect(rBig).toEqual({ ok: false, motivo: 'muy_grande' })
  })

  it('compacta extractos PDF largos de 150+ páginas conservando inicio y final sin perder saldos', () => {
    // PDF escaneado sin texto -> null para activar fallback visual
    expect(compactarPaginasTexto(['   ', 'página 1'])).toBeNull()

    // Extracto normal de 2 páginas -> completo sin recorte
    const p1 = 'CommBank Smart Access Saldo $2,450.00 '.repeat(6)
    const p2 = '10/12/2026 Woolworths -85.40 Netflix -16.99 '.repeat(6)
    const corto = compactarPaginasTexto([p1, p2], 10_000)
    expect(corto).not.toBeNull()
    expect(corto?.recortado).toBe(false)
    expect(corto?.totalPaginas).toBe(2)

    // Extracto largo de 150 páginas -> conserva encabezado inicial y movimientos finales
    const paginasLargas = Array.from({ length: 150 }, (_, i) => {
      if (i === 0) return 'ENCABEZADO_INICIO CommBank 2024-12-10 ' + 'x'.repeat(800)
      if (i === 149) return 'SALDO_FINAL_2026_12_10 AUD 3210.00 ' + 'z'.repeat(800)
      return `MOV_INTERMEDIO_${i} ` + 'm'.repeat(800)
    })
    const largo = compactarPaginasTexto(paginasLargas, 10_000)
    expect(largo).not.toBeNull()
    expect(largo?.recortado).toBe(true)
    expect(largo?.totalPaginas).toBe(150)
    expect(largo?.paginasOmitidas).toBeGreaterThan(100)
    expect(largo?.texto).toContain('ENCABEZADO_INICIO')
    expect(largo?.texto).toContain('SALDO_FINAL_2026_12_10')
  })

  it('calcula radiografía financiera completa: promedios, malgasto, deudas personales y proyección compuesta', () => {
    const parsed = extraccionSchema.parse(
      normalizarExtraccion({
        cuentas: [{ nombre: 'Everyday', saldo: 12000, disponible: 12000, fecha: '2026-12-10' }],
        cuotas: [],
        cargos_recurrentes: [{ comercio: 'Gym', monto: 80, frecuencia: 'mensual' }],
        resumen_categorias: [
          { categoria: 'Arriendo', total: 7200, es_malgasto: false },
          { categoria: 'Uber Eats y salidas', total: 2400, es_malgasto: true },
        ],
        periodo: { desde: '2026-06-10', hasta: '2026-12-10' },
        resumen_periodo: {
          total_ingresos: 18000,
          total_gastos: 9600,
          total_gastos_hormiga_o_malgasto: 2400,
          meses_cubiertos: 6,
          nota_periodo: '6 meses completos',
        },
        fugas_detectadas: [
          { concepto: 'Uber Eats', monto_periodo: 1800, frecuencia_texto: '36 pedidos', nota: 'Recortable a la mitad' },
        ],
        diagnostico: {
          resumen_ejecutivo: 'Facturas bien y tienes buen margen de ahorro, pero el delivery te está quitando plata.',
          que_mejorar: ['Bajar pedidos a domicilio a máximo 1 por semana'],
          plan_accion: ['Activar transferencia automática de ahorro el día que te pagan'],
          ideas_ahorro_inversion: ['Mantener 3 a 6 meses en cuenta líquida y destinar excedente a fondos indexados'],
        },
      }),
    )

    const radSinDeudas = calcularRadiografia(parsed, [])
    expect(radSinDeudas.meses).toBe(6)
    expect(radSinDeudas.balanceNeto).toBe(8400)
    expect(radSinDeudas.promedioMensualIngresos).toBe(3000)
    expect(radSinDeudas.promedioMensualGastos).toBe(1600)
    expect(radSinDeudas.promedioMensualMalgasto).toBe(400)
    expect(radSinDeudas.ahorroPotencialAnualMalgasto).toBe(2400)
    expect(radSinDeudas.tasaAhorroPct).toBeCloseTo(46.7, 1)
    expect(radSinDeudas.score).toBeGreaterThanOrEqual(75)
    expect(radSinDeudas.escenariosInversion).toHaveLength(3)

    // Al agregar deuda personal de $6,000 a 6 meses ($1,000/mes), baja el flujo libre real de $1,400 a $400/mes
    const radConDeudas = calcularRadiografia(parsed, [
      { acreedor: 'Préstamo familiar', monto: 6000, meses: 6, riesgoMora: false },
    ])
    expect(radConDeudas.cuotaMensualDeudasPersonales).toBe(1000)
    expect(radConDeudas.flujoMensualLibreReal).toBe(400)

    // Interés compuesto determinístico
    expect(valorFuturoCompuesto(500, 7.5, 5)).toBeGreaterThan(36000)
  })
})
