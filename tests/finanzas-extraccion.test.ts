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
})
