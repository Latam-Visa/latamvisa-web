// Llamadas a Claude para Finanzas: leer un archivo (extracción) y escribir
// "tu análisis" (narrativa). Ambas con herramienta y esquema estrictos,
// validadas con zod.
//
// Privacidad: nunca se loguean contenidos, saldos ni el JSON extraído; solo
// el tipo de error. El único tercero que ve los datos es esta llamada.

import fs from 'node:fs'
import path from 'node:path'
import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { AI_MODELS } from '@/lib/constants'
import { datosNarrativa, mencionaIA, narrativaSchema, numerosInventados, type Narrativa } from './narrativa'
import { extraerTextoPdf } from './pdf-texto'
import { limpiarPdf } from './pdf-utils'
import type { Plan } from './plan'

export { limpiarPdf }

const MODELO_EXTRACCION = AI_MODELS.extraction // 'claude-haiku-4-5' (3–4x más rápido para PDFs/pantallazos)
const MODELO_NARRATIVA = AI_MODELS.generation // 'claude-sonnet-4-6'
const TIMEOUT_EXTRACCION_MS = 45_000
const TIMEOUT_NARRATIVA_MS = 35_000

const RESTRICCION =
  'Esta herramienta solo ayuda a organizar la plata y el flujo de caja. No es asesoría financiera: ' +
  'nunca recomiendes productos financieros, inversiones, bancos, prestamistas, tarjetas de crédito, ' +
  'super funds ni marcas específicas.'

function cliente(timeoutMs: number) {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('Falta ANTHROPIC_API_KEY')
  // maxRetries: 0 evita que el SDK multiplique reintentos silenciosos por encima del límite de 60s de Vercel.
  return new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
    timeout: timeoutMs,
    maxRetries: 0,
  })
}

function logError(etapa: string, err: unknown) {
  const e = err as { status?: number; name?: string }
  console.error(`[FINANZAS] ${etapa} falló`, { status: e?.status ?? null, tipo: e?.name ?? 'Error' })
}

// ── Extracción ────────────────────────────────────────────────────────────
const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/
const fecha = z.string().regex(FECHA_RE)
const monto = z.number().finite()

export const extraccionSchema = z.object({
  cuentas: z.array(z.object({ nombre: z.string().min(1).max(120), saldo: monto, disponible: monto.nullable(), fecha: fecha.nullable() })).max(20),
  cuotas: z.array(z.object({ acreedor: z.string().min(1).max(120), fecha, monto: monto.positive() })).max(60),
  cargos_recurrentes: z
    .array(z.object({ comercio: z.string().min(1).max(120), monto: monto.positive(), frecuencia: z.enum(['semanal', 'quincenal', 'mensual', 'trimestral', 'anual']) }))
    .max(40),
  resumen_categorias: z
    .array(
      z.object({
        categoria: z.string().min(1).max(60),
        total: monto,
        es_malgasto: z.boolean().optional().default(false),
      }),
    )
    .max(30),
  periodo: z.object({ desde: fecha, hasta: fecha }).nullable(),
  resumen_periodo: z
    .object({
      total_ingresos: monto.min(0),
      total_gastos: monto.min(0),
      total_gastos_hormiga_o_malgasto: monto.min(0),
      meses_cubiertos: monto.min(0.25).max(120).nullable(),
      nota_periodo: z.string().max(240).nullable(),
    })
    .nullable()
    .optional(),
  fugas_detectadas: z
    .array(
      z.object({
        concepto: z.string().min(1).max(120),
        monto_periodo: monto.positive(),
        frecuencia_texto: z.string().min(1).max(80),
        nota: z.string().min(1).max(200),
      }),
    )
    .max(8)
    .optional(),
  diagnostico: z
    .object({
      resumen_ejecutivo: z.string().min(1).max(600),
      que_mejorar: z.array(z.string().min(1).max(260)).max(6),
      plan_accion: z.array(z.string().min(1).max(260)).max(6),
      ideas_ahorro_inversion: z.array(z.string().min(1).max(280)).max(5),
    })
    .nullable()
    .optional(),
})
export type Extraccion = z.infer<typeof extraccionSchema>

const FRECUENCIAS_VALIDAS = new Set(['semanal', 'quincenal', 'mensual', 'trimestral', 'anual'])

function limpiarTexto(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}

function numeroFinito(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v.replace(/[$,\s]/g, '')) : NaN
  return Number.isFinite(n) ? n : null
}

function fechaOpcional(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const s = v.trim().slice(0, 10)
  return FECHA_RE.test(s) ? s : null
}

/**
 * Normaliza la salida del modelo antes de validar con Zod para que un detalle
 * menor (un signo negativo en un débito, una fila sin fecha o >30 categorías)
 * nunca descarte toda la extracción ni dispare un reintento lento.
 */
export function normalizarExtraccion(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw
  const obj = raw as Record<string, unknown>

  const cuentas = Array.isArray(obj.cuentas)
    ? obj.cuentas
      .map((c) => {
        if (!c || typeof c !== 'object') return null
        const r = c as Record<string, unknown>
        const nombre = limpiarTexto(r.nombre, 120)
        const saldo = numeroFinito(r.saldo)
        if (!nombre || saldo === null) return null
        const disponible = r.disponible === null || r.disponible === undefined ? null : numeroFinito(r.disponible)
        return { nombre, saldo, disponible, fecha: fechaOpcional(r.fecha) }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 20)
    : []

  const cuotas = Array.isArray(obj.cuotas)
    ? obj.cuotas
      .map((q) => {
        if (!q || typeof q !== 'object') return null
        const r = q as Record<string, unknown>
        const acreedor = limpiarTexto(r.acreedor, 120)
        const f = fechaOpcional(r.fecha)
        const m = numeroFinito(r.monto)
        if (!acreedor || !f || m === null) return null
        const positivo = Math.abs(m)
        if (!(positivo > 0)) return null
        return { acreedor, fecha: f, monto: positivo }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 60)
    : []

  const cargos_recurrentes = Array.isArray(obj.cargos_recurrentes)
    ? obj.cargos_recurrentes
      .map((g) => {
        if (!g || typeof g !== 'object') return null
        const r = g as Record<string, unknown>
        const comercio = limpiarTexto(r.comercio, 120)
        const m = numeroFinito(r.monto)
        const frecRaw = typeof r.frecuencia === 'string' ? r.frecuencia.trim().toLowerCase() : ''
        const frecuencia = FRECUENCIAS_VALIDAS.has(frecRaw) ? frecRaw : 'mensual'
        if (!comercio || m === null) return null
        const positivo = Math.abs(m)
        if (!(positivo > 0)) return null
        return { comercio, monto: positivo, frecuencia }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 40)
    : []

  const resumen_categorias = Array.isArray(obj.resumen_categorias)
    ? obj.resumen_categorias
      .map((c) => {
        if (!c || typeof c !== 'object') return null
        const r = c as Record<string, unknown>
        const categoria = limpiarTexto(r.categoria, 60)
        const total = numeroFinito(r.total)
        if (!categoria || total === null) return null
        return { categoria, total: Math.abs(total), es_malgasto: Boolean(r.es_malgasto) }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 30)
    : []

  let periodo: { desde: string; hasta: string } | null = null
  if (obj.periodo && typeof obj.periodo === 'object') {
    const p = obj.periodo as Record<string, unknown>
    const desde = fechaOpcional(p.desde)
    const hasta = fechaOpcional(p.hasta)
    if (desde && hasta) periodo = { desde, hasta }
  }

  let resumen_periodo: Extraccion['resumen_periodo'] = null
  if (obj.resumen_periodo && typeof obj.resumen_periodo === 'object') {
    const rp = obj.resumen_periodo as Record<string, unknown>
    const total_ingresos = Math.max(0, numeroFinito(rp.total_ingresos) ?? 0)
    const total_gastos = Math.max(0, numeroFinito(rp.total_gastos) ?? 0)
    const total_gastos_hormiga_o_malgasto = Math.max(0, numeroFinito(rp.total_gastos_hormiga_o_malgasto) ?? 0)
    const mesesRaw = numeroFinito(rp.meses_cubiertos)
    const meses_cubiertos = mesesRaw !== null && mesesRaw >= 0.25 && mesesRaw <= 120 ? mesesRaw : null
    const nota_periodo = limpiarTexto(rp.nota_periodo, 240) || null
    resumen_periodo = {
      total_ingresos,
      total_gastos,
      total_gastos_hormiga_o_malgasto,
      meses_cubiertos,
      nota_periodo,
    }
  }

  const fugas_detectadas = Array.isArray(obj.fugas_detectadas)
    ? obj.fugas_detectadas
      .map((f) => {
        if (!f || typeof f !== 'object') return null
        const r = f as Record<string, unknown>
        const concepto = limpiarTexto(r.concepto, 120)
        const m = numeroFinito(r.monto_periodo)
        const frecuencia_texto = limpiarTexto(r.frecuencia_texto, 80) || 'Varios movimientos'
        const nota = limpiarTexto(r.nota, 200) || 'Gasto discrecional repetitivo'
        if (!concepto || m === null) return null
        const monto_periodo = Math.abs(m)
        if (!(monto_periodo > 0)) return null
        return { concepto, monto_periodo, frecuencia_texto, nota }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 8)
    : []

  const limpiarLista = (arr: unknown, maxLen: number, maxItems: number): string[] =>
    Array.isArray(arr)
      ? arr
        .map((x) => limpiarTexto(x, maxLen))
        .filter(Boolean)
        .slice(0, maxItems)
      : []

  let diagnostico: Extraccion['diagnostico'] = null
  if (obj.diagnostico && typeof obj.diagnostico === 'object') {
    const d = obj.diagnostico as Record<string, unknown>
    const resumen_ejecutivo = limpiarTexto(d.resumen_ejecutivo, 600)
    if (resumen_ejecutivo) {
      diagnostico = {
        resumen_ejecutivo,
        que_mejorar: limpiarLista(d.que_mejorar, 260, 6),
        plan_accion: limpiarLista(d.plan_accion, 260, 6),
        ideas_ahorro_inversion: limpiarLista(d.ideas_ahorro_inversion, 280, 5),
      }
    }
  }

  return {
    cuentas,
    cuotas,
    cargos_recurrentes,
    resumen_categorias,
    periodo,
    resumen_periodo,
    fugas_detectadas,
    diagnostico,
  }
}

const HERRAMIENTA_EXTRACCION: Anthropic.Tool = {
  name: 'registrar_datos',
  description: 'Registra la radiografía financiera completa visible en el documento (saldos, facturación/ingresos, gastos, malgasto, fugas y plan de mejora).',
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: [
      'cuentas',
      'cuotas',
      'cargos_recurrentes',
      'resumen_categorias',
      'periodo',
      'resumen_periodo',
      'fugas_detectadas',
      'diagnostico',
    ],
    properties: {
      cuentas: {
        type: 'array',
        description: 'Cuentas con su saldo actual más reciente. available = disponible si aparece.',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['nombre', 'saldo', 'disponible', 'fecha'],
          properties: {
            nombre: { type: 'string' },
            saldo: { type: 'number' },
            disponible: { type: ['number', 'null'] },
            fecha: { type: ['string', 'null'], description: 'Fecha del saldo, YYYY-MM-DD' },
          },
        },
      },
      cuotas: {
        type: 'array',
        description: 'Cuotas programadas de BNPL (Afterpay, StepPay, Zip…) o préstamos: una fila por cuota.',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['acreedor', 'fecha', 'monto'],
          properties: { acreedor: { type: 'string' }, fecha: { type: 'string', description: 'YYYY-MM-DD' }, monto: { type: 'number' } },
        },
      },
      cargos_recurrentes: {
        type: 'array',
        description: 'Solo plata que SALE y se repite (suscripciones, gym, celular, arriendo…). Nunca sueldos, depósitos ni transferencias entre cuentas propias ni cuotas BNPL.',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['comercio', 'monto', 'frecuencia'],
          properties: {
            comercio: { type: 'string' },
            monto: { type: 'number' },
            frecuencia: { type: 'string', enum: ['semanal', 'quincenal', 'mensual', 'trimestral', 'anual'] },
          },
        },
      },
      resumen_categorias: {
        type: 'array',
        description: 'Total gastado por categoría en el periodo (máximo 12 categorías claras). Marca es_malgasto=true si es gasto discrecional/evitable (delivery, bares/fiesta, cafés diarios, compras impulsivas, multas, apuestas, suscripciones innecesarias) y false si es esencial (arriendo, mercado, transporte, salud, educación, impuestos, servicios).',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['categoria', 'total', 'es_malgasto'],
          properties: {
            categoria: { type: 'string' },
            total: { type: 'number' },
            es_malgasto: { type: 'boolean' },
          },
        },
      },
      periodo: {
        type: ['object', 'null'],
        additionalProperties: false,
        required: ['desde', 'hasta'],
        properties: { desde: { type: 'string' }, hasta: { type: 'string' } },
      },
      resumen_periodo: {
        type: ['object', 'null'],
        description: 'Totales reales observados en el extracto analizado (sin transferencias internas entre cuentas propias).',
        additionalProperties: false,
        required: ['total_ingresos', 'total_gastos', 'total_gastos_hormiga_o_malgasto', 'meses_cubiertos', 'nota_periodo'],
        properties: {
          total_ingresos: { type: 'number', description: 'Suma total de ingresos / facturación / depósitos recibidos visibles (excluyendo transferencias entre cuentas propias).' },
          total_gastos: { type: 'number', description: 'Suma total de gastos / salidas reales visibles (excluyendo transferencias entre cuentas propias).' },
          total_gastos_hormiga_o_malgasto: { type: 'number', description: 'Subconjunto de total_gastos que corresponde a malgasto, gastos hormiga, delivery, salidas, comisiones/multas o compras discrecionales recortables.' },
          meses_cubiertos: { type: ['number', 'null'], description: 'Número real de meses que cubren los movimientos sumados (ej. 1, 3, 6, 12, 24). Si el extracto fue recortado, pon los meses reales de los movimientos que sí sumaste.' },
          nota_periodo: { type: ['string', 'null'], description: 'Nota corta aclarando qué abarca el cálculo (ej. "Totales sobre los 4 meses de movimientos visibles en el extracto").' },
        },
      },
      fugas_detectadas: {
        type: 'array',
        description: 'Top 3 a 6 fugas concretas de dinero o malgastos repetitivos vistos en el extracto (comercios o hábitos reales del documento).',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['concepto', 'monto_periodo', 'frecuencia_texto', 'nota'],
          properties: {
            concepto: { type: 'string', description: 'Nombre claro del gasto/comercio (ej. "Uber Eats y delivery", "Cafés y snacks diarios").' },
            monto_periodo: { type: 'number' },
            frecuencia_texto: { type: 'string', description: 'Ej. "18 compras en el periodo" o "Semanal".' },
            nota: { type: 'string', description: 'Frase directa de por qué es una fuga y cuánto se podría recortar.' },
          },
        },
      },
      diagnostico: {
        type: ['object', 'null'],
        description: 'Diagnóstico directo, práctico y sin rodeos en español colombiano casual ("tú", nunca "vos"). Nunca menciones IA.',
        additionalProperties: false,
        required: ['resumen_ejecutivo', 'que_mejorar', 'plan_accion', 'ideas_ahorro_inversion'],
        properties: {
          resumen_ejecutivo: { type: 'string', description: '2 a 3 frases directas resumiendo cómo está su flujo real (facturación vs gasto vs fugas).' },
          que_mejorar: { type: 'array', items: { type: 'string' }, description: '3 a 5 puntos concretos que debe mejorar basado en los datos reales del extracto.' },
          plan_accion: { type: 'array', items: { type: 'string' }, description: '3 a 5 pasos concretos de cómo empezar a mejorar desde esta misma semana.' },
          ideas_ahorro_inversion: { type: 'array', items: { type: 'string' }, description: '2 a 4 caminos educativos y generales sobre qué hacer si tiene excedente o buen ahorro (colchón de emergencia, cuentas de alto rendimiento en general, fondos indexados diversificados, reinversión en habilidades/negocio), sin recomendar bancos ni marcas específicas.' },
        },
      },
    },
  },
}

const PROMPT_EXTRACCION =
  'Analiza este pantallazo o extracto bancario (puede ser de un banco australiano o de una app BNPL) y llama a ' +
  'registrar_datos con una radiografía financiera completa, directa y útil en español colombiano ("tú"). ' +
  'Reglas estrictas: (1) basa TODOS los montos en lo que realmente aparece en el documento, sin inventar; ' +
  '(2) excluye transferencias internas entre cuentas propias para no inflar ingresos ni gastos; ' +
  '(3) calcula total_ingresos (facturación/sueldo/depósitos), total_gastos y total_gastos_hormiga_o_malgasto; ' +
  '(4) agrupa los gastos en máximo 12 categorías claras marcando es_malgasto=true en gastos discrecionales/fugas; ' +
  '(5) lista las fugas más concretas en fugas_detectadas; ' +
  '(6) escribe un diagnostico honesto y accionable (qué mejorar, cómo empezar esta semana, y caminos educativos generales de ahorro/inversión si tiene excedente); ' +
  '(7) montos positivos sin símbolo, fechas en YYYY-MM-DD, nunca menciones IA ni modelos. ' + RESTRICCION

export type MotivoErrorExtraccion = 'formato' | 'muy_grande' | 'timeout' | 'invalido' | 'error'
export type ResultadoExtraccion =
  | { ok: true; datos: Extraccion }
  | { ok: false; motivo: MotivoErrorExtraccion }

function clasificarErrorApi(err: unknown): MotivoErrorExtraccion {
  const e = err as { status?: number; name?: string; message?: string }
  const nombre = (e?.name || '').toLowerCase()
  const msg = (e?.message || '').toLowerCase()
  if (nombre.includes('timeout') || nombre.includes('abort') || msg.includes('timed out')) {
    return 'timeout'
  }
  if (e?.status === 413 || (e?.status === 400 && (msg.includes('page') || msg.includes('too large') || msg.includes('pdf') || msg.includes('token')))) {
    return 'muy_grande'
  }
  return 'error'
}

export async function extraerArchivo(contenido: Buffer, mime: string): Promise<ResultadoExtraccion> {
  let bloques: Anthropic.ContentBlockParam[]
  if (mime === 'application/pdf') {
    // Primero intentamos leer el texto del PDF localmente: es ~10x más rápido y soporta
    // extractos bancarios de 100+ páginas sin chocar con el límite de páginas de la API.
    const textoPdf = await extraerTextoPdf(contenido)
    if (textoPdf) {
      const notaRecorte = textoPdf.recortado
        ? `Nota: este extracto tiene ${textoPdf.totalPaginas} páginas; se incluyen las primeras y últimas páginas para capturar saldos actuales, cuotas y cargos recurrentes recientes. Prioriza los saldos y movimientos más recientes.`
        : `Extracto bancario de ${textoPdf.totalPaginas} página(s).`
      bloques = [
        {
          type: 'text',
          text: `${PROMPT_EXTRACCION}\n\n${notaRecorte}\n\nContenido del documento:\n${textoPdf.texto}`,
        },
      ]
    } else {
      // Fallback para PDFs escaneados (imágenes sin capa de texto).
      bloques = [
        { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: limpiarPdf(contenido).toString('base64') } },
        { type: 'text', text: PROMPT_EXTRACCION },
      ]
    }
  } else if (mime === 'image/png' || mime === 'image/jpeg') {
    bloques = [
      { type: 'image', source: { type: 'base64', media_type: mime, data: contenido.toString('base64') } },
      { type: 'text', text: PROMPT_EXTRACCION },
    ]
  } else {
    return { ok: false, motivo: 'formato' } // HEIC que no se convirtió en el navegador
  }

  let anthropic: Anthropic
  try {
    anthropic = cliente(TIMEOUT_EXTRACCION_MS)
  } catch (err) {
    logError('extracción (config)', err)
    return { ok: false, motivo: 'error' }
  }

  const inicio = Date.now()
  for (let intento = 0; intento < 2; intento++) {
    try {
      const msg = await anthropic.messages.create({
        model: MODELO_EXTRACCION,
        max_tokens: 6000,
        temperature: 0,
        tools: [HERRAMIENTA_EXTRACCION],
        tool_choice: { type: 'tool', name: HERRAMIENTA_EXTRACCION.name },
        messages: [{ role: 'user', content: bloques }],
      })
      const uso = msg.content.find((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
      const parsed = extraccionSchema.safeParse(normalizarExtraccion(uso?.input))
      if (parsed.success) return { ok: true, datos: parsed.data }
      console.error('[FINANZAS] extracción con formato inválido', { intento })
      if (Date.now() - inicio > 18_000) return { ok: false, motivo: 'invalido' }
    } catch (err) {
      logError('extracción', err)
      const motivo = clasificarErrorApi(err)
      // Nunca reintentar si ya se agotó el tiempo o si el PDF excede límites de la API.
      if (motivo === 'timeout' || motivo === 'muy_grande' || intento === 1 || Date.now() - inicio > 18_000) {
        return { ok: false, motivo }
      }
    }
  }
  return { ok: false, motivo: 'invalido' }
}

// ── Narrativa ─────────────────────────────────────────────────────────────
function principios(): string {
  try {
    return fs.readFileSync(path.join(process.cwd(), 'lib', 'finanzas', 'principios.md'), 'utf8')
  } catch {
    return '(sin principios cargados)'
  }
}

const HERRAMIENTA_NARRATIVA: Anthropic.Tool = {
  name: 'entregar_analisis',
  description: 'Entrega el análisis corto del plan.',
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['esta_semana', 'riesgos', 'mensajes', 'recomendacion'],
    properties: {
      esta_semana: { type: 'string', description: 'La única cosa que importa esta semana. 1–2 frases.' },
      riesgos: { type: 'array', items: { type: 'string' }, description: '3 a 4 riesgos, en palabras simples, una frase cada uno.' },
      mensajes: {
        type: 'array',
        description: 'Hasta 3 mensajes listos para enviar (p. ej. pedirle a alguien que se le debe pasar a pagos quincenales). Vacío si no hace falta.',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['para', 'texto'],
          properties: { para: { type: 'string' }, texto: { type: 'string' } },
        },
      },
      recomendacion: { type: 'string', description: 'UNA sola recomendación, no una lista de opciones.' },
    },
  },
}

function promptNarrativa(datos: unknown, rechazo?: string) {
  return [
    'Eres la voz de una herramienta de presupuesto. Escribe en español colombiano casual (tú, nunca vos), corto y directo, sin rodeos ni explicar de más.',
    RESTRICCION,
    'NÚMEROS: usa solo los montos y fechas que aparecen en el JSON, copiados tal cual (mismo formato). No sumes, restes, redondees ni calcules nada. Si un número no está en el JSON, no lo escribas.',
    'Nunca menciones inteligencia artificial, IA ni modelos: habla como "tu análisis".',
    'Estos son los principios que sigue esta herramienta. Apoya tus recomendaciones en ellos cuando apliquen, sin citar libros, autores ni inventar fuentes:',
    principios(),
    'Datos del plan (JSON):',
    JSON.stringify(datos, null, 1),
    rechazo ? `Tu respuesta anterior se rechazó: ${rechazo}. Corrígelo.` : '',
    'Llama a entregar_analisis.',
  ]
    .filter(Boolean)
    .join('\n\n')
}

export async function narrarPlan(plan: Plan): Promise<Narrativa | null> {
  const datos = datosNarrativa(plan)
  let anthropic: Anthropic
  try {
    anthropic = cliente(TIMEOUT_NARRATIVA_MS)
  } catch (err) {
    logError('narrativa (config)', err)
    return null
  }
  let rechazo: string | undefined
  for (let intento = 0; intento < 2; intento++) {
    try {
      const msg = await anthropic.messages.create({
        model: MODELO_NARRATIVA,
        max_tokens: 1500,
        temperature: 0.4,
        tools: [HERRAMIENTA_NARRATIVA],
        tool_choice: { type: 'tool', name: HERRAMIENTA_NARRATIVA.name },
        messages: [{ role: 'user', content: promptNarrativa(datos, rechazo) }],
      })
      const uso = msg.content.find((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
      const parsed = narrativaSchema.safeParse(uso?.input)
      if (!parsed.success) {
        rechazo = 'el formato no cumplía el esquema'
        continue
      }
      const inventados = numerosInventados(parsed.data, datos)
      if (inventados.length) {
        rechazo = `escribiste números que no están en el JSON: ${inventados.join(', ')}`
        continue
      }
      if (mencionaIA(parsed.data)) {
        rechazo = 'mencionaste inteligencia artificial'
        continue
      }
      return parsed.data
    } catch (err) {
      logError('narrativa', err)
      return null
    }
  }
  console.error('[FINANZAS] narrativa rechazada tras el reintento')
  return null
}
