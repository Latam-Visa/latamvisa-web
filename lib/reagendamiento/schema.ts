import { z } from 'zod'

export const CIUDADES_CONSULADOS = ['Sydney', 'Melbourne', 'Perth', 'Canberra'] as const
export type CiudadConsulado = (typeof CIUDADES_CONSULADOS)[number]

export const TERMINOS_VERSION = '1.0'
export const MIN_VENTANA_DIAS = 100
export const MIN_APLICANTES = 1
export const MAX_APLICANTES = 6
export const MIN_DIAS_AVISO = 0
export const MAX_DIAS_AVISO = 30
export const DEFAULT_DIAS_AVISO = 3
export const WHATSAPP_LATAM_URL = 'https://wa.me/61426779734'

export const ESTADOS_REAGENDAMIENTO = [
  'pendiente_pago',
  'pagado',
  'en_busqueda',
  'cita_conseguida',
  'cancelado',
  'reembolsado',
] as const
export type EstadoReagendamiento = (typeof ESTADOS_REAGENDAMIENTO)[number]

export const ESTADO_LABELS: Record<EstadoReagendamiento, string> = {
  pendiente_pago: 'Pendiente de pago',
  pagado: 'Pagado',
  en_busqueda: 'En búsqueda',
  cita_conseguida: 'Cita conseguida',
  cancelado: 'Cancelado',
  reembolsado: 'Reembolsado',
}

export interface PrecioReagendamiento {
  num_ciudades: number
  precio_primera_persona_aud: number
  precio_persona_adicional_aud: number
  activo?: boolean
}

export interface ReagendamientoFormDraft {
  num_aplicantes: number
  misma_cuenta_portal: boolean
  consulados: CiudadConsulado[]
  ventana_inicio: string
  ventana_fin: string
  dias_aviso: number
  tiene_cita_actual: boolean
  fecha_cita_actual: string
  requisitos_confirmados: boolean
  nombre: string
  email: string
  whatsapp: string
}

export interface ReagendamientoRow {
  id: string
  created_at: string
  estado: EstadoReagendamiento
  nombre: string
  email: string
  whatsapp: string
  tipo_visa: string
  num_aplicantes: number
  consulados: string[]
  ventana_inicio: string
  ventana_fin: string
  dias_aviso: number
  tiene_cita_actual: boolean
  fecha_cita_actual: string | null
  requisitos_confirmados: boolean
  misma_cuenta_portal: boolean
  monto_aud: number
  terminos_version: string
  terminos_aceptados_at: string
  stripe_session_id: string | null
  stripe_payment_intent: string | null
  notas_admin: string | null
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** Fecha de hoy en formato YYYY-MM-DD en zona horaria de Australia (Perth UTC+8 para evitar falsos rechazos de medianoche en cualquier ciudad australiana). */
export function hoyAustraliaISO(timeZone: string = 'Australia/Perth'): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026'
  const m = parts.find((p) => p.type === 'month')?.value ?? '01'
  const d = parts.find((p) => p.type === 'day')?.value ?? '01'
  return `${y}-${m}-${d}`
}

export function sumarDiasISO(fechaISO: string, dias: number): string {
  if (!ISO_DATE_RE.test(fechaISO)) return ''
  const [y, m, d] = fechaISO.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  dt.setUTCDate(dt.getUTCDate() + dias)
  return dt.toISOString().slice(0, 10)
}

export function diasEntreISO(inicioISO: string, finISO: string): number | null {
  if (!ISO_DATE_RE.test(inicioISO) || !ISO_DATE_RE.test(finISO)) return null
  const [y1, m1, d1] = inicioISO.split('-').map(Number)
  const [y2, m2, d2] = finISO.split('-').map(Number)
  const t1 = Date.UTC(y1, m1 - 1, d1)
  const t2 = Date.UTC(y2, m2 - 1, d2)
  return Math.round((t2 - t1) / 86400000)
}

export function formatearFechaCorta(fechaISO: string | null | undefined): string {
  if (!fechaISO || !ISO_DATE_RE.test(fechaISO)) return '—'
  const [y, m, d] = fechaISO.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.toLocaleDateString('es-CO', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function calcularPrecioReagendamiento(
  precios: PrecioReagendamiento[],
  numCiudades: number,
  numAplicantes: number,
): {
  totalAud: number
  primeraPersonaAud: number
  adicionalAud: number
} | null {
  if (numCiudades < 1 || numAplicantes < MIN_APLICANTES || numAplicantes > MAX_APLICANTES) {
    return null
  }
  const fila = precios.find(
    (p) => Number(p.num_ciudades) === numCiudades && (p.activo ?? true),
  )
  if (!fila) return null
  const primera = Number(fila.precio_primera_persona_aud)
  const adicional = Number(fila.precio_persona_adicional_aud)
  if (!Number.isFinite(primera) || !Number.isFinite(adicional)) return null
  const totalAud = Math.round((primera + (numAplicantes - 1) * adicional) * 100) / 100
  return { totalAud, primeraPersonaAud: primera, adicionalAud: adicional }
}

export function formatearAud(monto: number): string {
  return Number.isInteger(monto)
    ? `$${monto.toLocaleString('en-AU')}`
    : `$${monto.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const ciudadEnum = z.enum(CIUDADES_CONSULADOS)

export const reagendamientoBaseSchema = z
  .object({
    num_aplicantes: z.coerce
      .number()
      .int('Debe ser un número entero.')
      .min(MIN_APLICANTES, 'Mínimo 1 persona.')
      .max(MAX_APLICANTES, 'Máximo 6 personas por solicitud.'),
    misma_cuenta_portal: z.boolean().refine((v) => v === true, {
      message: 'Cada cuenta del portal es un pago aparte. Haz una solicitud por cada cuenta.',
    }),
    consulados: z
      .array(ciudadEnum)
      .min(1, 'Escoge al menos una ciudad.')
      .max(CIUDADES_CONSULADOS.length)
      .transform((arr) => Array.from(new Set(arr))),
    dias_aviso: z.coerce
      .number()
      .int('Debe ser un número entero.')
      .min(MIN_DIAS_AVISO, 'Mínimo 0 días.')
      .max(MAX_DIAS_AVISO, 'Máximo 30 días.'),
    ventana_inicio: z.string().regex(ISO_DATE_RE, 'Escoge una fecha de inicio válida.'),
    ventana_fin: z.string().regex(ISO_DATE_RE, 'Escoge una fecha de fin válida.'),
    tiene_cita_actual: z.boolean(),
    fecha_cita_actual: z.string().optional().nullable(),
    requisitos_confirmados: z.boolean().refine((v) => v === true, {
      message: 'Debes confirmar que ya cumples con los requisitos previos.',
    }),
    nombre: z.string().trim().min(2, 'Escribe tu nombre completo.').max(160),
    email: z.string().trim().toLowerCase().email('Escribe un correo electrónico válido.'),
    whatsapp: z
      .string()
      .trim()
      .refine((v) => v.replace(/\D/g, '').length >= 8 && v.replace(/\D/g, '').length <= 15, {
        message: 'Escribe un número de WhatsApp válido con indicativo (ej. +61 412 345 678).',
      }),
  })
  .superRefine((data, ctx) => {
    const minInicio = sumarDiasISO(hoyAustraliaISO(), data.dias_aviso)
    if (data.ventana_inicio < minInicio) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ventana_inicio'],
        message: `La fecha de inicio debe ser al menos ${data.dias_aviso === 0 ? 'hoy' : `${data.dias_aviso} día(s) desde hoy (${minInicio})`}.`,
      })
    }

    const diff = diasEntreISO(data.ventana_inicio, data.ventana_fin)
    if (diff === null || diff < MIN_VENTANA_DIAS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ventana_fin'],
        message: 'La ventana debe ser de mínimo 100 días. Para ventanas más cortas te cotizamos por WhatsApp.',
      })
    }

    if (data.tiene_cita_actual) {
      const f = (data.fecha_cita_actual || '').trim()
      if (!ISO_DATE_RE.test(f)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['fecha_cita_actual'],
          message: 'Indica la fecha actual de tu cita.',
        })
      }
    }
  })

export const reagendamientoCheckoutSchema = reagendamientoBaseSchema.and(
  z.object({
    terminos_aceptados: z.boolean().refine((v) => v === true, {
      message: 'Debes aceptar los Términos y Condiciones antes de pagar.',
    }),
    terminos_version: z.literal(TERMINOS_VERSION),
  }),
)

export type ReagendamientoCheckoutPayload = z.infer<typeof reagendamientoCheckoutSchema>
