/* Portal de clientes de visa de estudiante (/portal).
   Tipos y textos compartidos entre el portal del estudiante y el admin.
   Nada aquí toca la base de datos ni expone campos internos. */

export const BUCKET_DOCS = 'documentos-estudiantes'
export const MAX_BYTES = 10 * 1024 * 1024
export const MAX_ARCHIVOS_POR_DOC = 10
export const MIMES_PERMITIDOS = ['application/pdf', 'image/jpeg', 'image/png'] as const
export const EXTENSIONES_PERMITIDAS = ['pdf', 'jpg', 'jpeg', 'png'] as const
export const WHATSAPP_NUMERO = '61426779734'
export const WHATSAPP_TEXTO = '+61 426 779 734'
export const FRASE_ANCLA = 'Tu pasaporte no te define; tu plan, tu claridad y tu historia sí.'
export const CORREO_INTERNO = process.env.RESEND_ADMIN_EMAIL || 'future@latamvisas.com.au'

export const ETAPAS = [
  { id: 'reserva', titulo: 'Reserva', texto: 'Reservaste tu cupo y arrancamos tu proceso.' },
  { id: 'documentos', titulo: 'Documentos', texto: 'Reunimos y revisamos juntos todos tus documentos.' },
  { id: 'carta_oferta', titulo: 'Carta de oferta', texto: 'El colegio acepta tu cupo y emite tu carta de oferta.' },
  { id: 'coe', titulo: 'CoE', texto: 'El colegio emite tu CoE, la confirmación oficial de tu matrícula.' },
  { id: 'visa_aplicada', titulo: 'Visa aplicada', texto: 'Presentamos tu solicitud de visa ante Inmigración de Australia.' },
  { id: 'visa_aprobada', titulo: 'Visa aprobada', texto: 'Inmigración toma su decisión sobre tu solicitud y te contamos.' },
  { id: 'viaje', titulo: '¡A Australia!', texto: 'Preparamos tu llegada y tu viaje.' },
] as const

export type EstadoProceso = (typeof ETAPAS)[number]['id']
export const ESTADOS_PROCESO: EstadoProceso[] = ETAPAS.map((e) => e.id)
export const esEstadoProceso = (v: unknown): v is EstadoProceso => ESTADOS_PROCESO.includes(v as EstadoProceso)

export type EstadoDocumento = 'pendiente' | 'subido' | 'revisado' | 'rechazado'
export type EstadoPago = 'pendiente' | 'pagado'

export interface ClientePortal {
  id: string
  user_id: string | null
  nombre: string
  email: string | null
  telefono: string | null
  invite_expira_at: string
  activado_at: string | null
}

export interface CotizacionCliente {
  id: string
  cliente_id: string
  estado_proceso: EstadoProceso
  nombre: string
  colegio: string | null
  colegio_nombre_completo: string | null
  tipo: string | null
  curso: string | null
  cricos: string | null
  semanas_enrolment: number | null
  semanas_pagas: number | null
  semanas_gratis: number | null
  duracion_texto: string | null
  vacaciones_semanas: number | null
  fecha_inicio: string | null
  promo_banner: string | null
  extras_gratis: string[] | null
  total: number
  solvencia_aud: number | null
  student_type: string
}

export interface PagoEstudio {
  id: string
  cotizacion_id: string
  orden: number
  concepto: string
  monto: number
  fecha_limite: string | null
  por_confirmar: boolean
  estado: EstadoPago
  fecha_pago: string | null
  comprobante_path: string | null
  comprobante_at: string | null
}

export interface ArchivoDoc {
  id: string
  documento_id: string
  path: string
  nombre: string
  tamano_bytes: number | null
  subido_por: 'cliente' | 'admin'
  subido_at: string
}

export interface DocumentoEstudio {
  id: string
  cotizacion_id: string
  codigo: string
  nombre: string
  descripcion: string | null
  grupo: string | null
  prepara_latam: boolean
  obligatorio: boolean
  orden: number
  estado: EstadoDocumento
  nota_admin: string | null
  subido_at: string | null
}

// ── Formato (es-CO) ────────────────────────────────────────────────────────

export function aud(n: number | string | null | undefined): string {
  const v = Number(n ?? 0)
  return `AUD ${new Intl.NumberFormat('es-CO', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(v)}`
}

/** "2026-12-30" → "30 de diciembre de 2026" (sin corrimiento de zona horaria). */
export function fechaLarga(d: string | null | undefined): string {
  if (!d) return ''
  const f = new Date(`${d.slice(0, 10)}T00:00:00Z`)
  if (Number.isNaN(f.getTime())) return ''
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(f)
}

export function fechaCorta(d: string | null | undefined): string {
  if (!d) return ''
  const f = new Date(`${d.slice(0, 10)}T00:00:00Z`)
  if (Number.isNaN(f.getTime())) return ''
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(f)
}

export function primerNombre(nombre: string | null | undefined): string {
  const p = (nombre || '').trim().split(/\s+/)[0] || ''
  return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : ''
}

export function tamanoLegible(bytes: number | null | undefined): string {
  const b = Number(bytes ?? 0)
  if (b >= 1024 * 1024) return `${(b / 1024 / 1024).toFixed(1)} MB`
  if (b >= 1024) return `${Math.round(b / 1024)} KB`
  return `${b} B`
}

// ── Validación de archivos (cliente y servidor usan lo mismo) ──────────────

export interface MetaArchivo { name: string; type: string; size: number }

const extension = (nombre: string) => (nombre.split('.').pop() || '').toLowerCase()

/** Devuelve el mensaje de error o null si el archivo es válido. */
export function errorDeArchivo(f: MetaArchivo): string | null {
  const ext = extension(f.name)
  if (!EXTENSIONES_PERMITIDAS.includes(ext as (typeof EXTENSIONES_PERMITIDAS)[number])) {
    return `"${f.name}" no es PDF, JPG ni PNG.`
  }
  if (f.type && !MIMES_PERMITIDOS.includes(f.type as (typeof MIMES_PERMITIDOS)[number])) {
    return `"${f.name}" no es PDF, JPG ni PNG.`
  }
  if (!(f.size > 0)) return `"${f.name}" está vacío.`
  if (f.size > MAX_BYTES) return `"${f.name}" pesa más de 10 MB.`
  return null
}

/** Nombre seguro para la ruta de Storage (solo ASCII). */
export function nombreSeguro(nombre: string): string {
  const ext = extension(nombre)
  const base = nombre.replace(/\.[^.]+$/, '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'archivo'
  return `${base}.${ext || 'pdf'}`
}

export const esUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
export const esTokenInvitacion = (v: string) => /^[0-9a-f]{64}$/.test(v) // link largo de la v1 (solo para redirigir)

/* Código del link corto /i/ABC234: 6 caracteres, sin 0, O, 1 ni I. */
export const ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const esCodigoInvitacion = (v: string) => /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(v)
export const normalizarCodigo = (v: string) => (v || '').trim().toUpperCase()
export const SITIO_PUBLICO = 'https://www.latamvisatravel.com'
export const enlaceCorto = (codigo: string) => `${SITIO_PUBLICO}/i/${codigo}`
export const DIAS_INVITACION = 30

// ── Datos de pago desde Colombia (Guía de pagos LATAM VISA) ────────────────

export const DATOS_CUENTA: { etiqueta: string; valor: string; copiar: boolean }[] = [
  { etiqueta: 'Titular', valor: 'Cristian Montenegro', copiar: true },
  { etiqueta: 'Banco', valor: 'Commonwealth Bank of Australia', copiar: true },
  { etiqueta: 'BSB', valor: '067-873', copiar: true },
  { etiqueta: 'Número de cuenta', valor: '2340 5987', copiar: true },
  { etiqueta: 'Código SWIFT', valor: 'CTBAAU2S', copiar: true },
  { etiqueta: 'Moneda', valor: 'AUD (dólar australiano)', copiar: false },
  { etiqueta: 'Dirección del destinatario', valor: 'House 4 / 120 Ridley Road, Bridgeman Downs, QLD 4035, Australia', copiar: true },
  { etiqueta: 'Motivo del envío', valor: 'Educación / pago de servicios educativos', copiar: true },
]

export const PASOS_GLOBAL66 = [
  'Descarga Global66 (iPhone o Android) y elige Colombia como tu país.',
  'Crea tu cuenta con tu cédula, correo y celular, y verifica tu identidad con la foto de la cédula y una selfie.',
  'Toca Enviar y escoge Australia como destino.',
  'Escribe el monto en AUD para que llegue exacto. La app te muestra cuántos pesos pagas y la comisión antes de confirmar.',
  'Crea el destinatario con los datos de arriba. En tu dirección pon la tuya real en Colombia.',
  'En el motivo escoge Educación o Pago de servicios y paga por PSE desde tu banco.',
  'Cuando pagues, sube aquí el comprobante en la cuota que corresponde.',
]

// ── Mensajes de invitación (admin) ─────────────────────────────────────────

export function mensajeWhatsAppInvitacion(nombre: string, link: string): string {
  const n = primerNombre(nombre)
  return [
    `Hola ${n || ''} 👋`.trim(),
    '',
    'Ya tienes tu espacio en LATAM VISA. Entra por este link, crea tu perfil y ahí ves tu plan, tus pagos y todo tu proceso explicado paso a paso:',
    '',
    link,
    '',
    'Ve subiendo los documentos de la lista para ir adelantando. Si alguno no lo tienes o no entiendes para qué es, me escribes y lo resolvemos. El link dura 30 días. 🙌',
  ].join('\n')
}

export function asuntoCorreoInvitacion(): string {
  return 'Crea tu perfil en LATAM VISA y ve subiendo tus documentos'
}

export function mensajeCorreoInvitacion(nombre: string, link: string): string {
  const n = primerNombre(nombre)
  return [
    `Hola ${n || ''},`.replace(' ,', ','),
    '',
    'Ya tienes tu espacio en LATAM VISA. Desde ahí puedes ver tu curso, tu plan de pagos y en qué etapa va tu proceso de visa de estudiante, todo explicado paso a paso.',
    '',
    'Entra con este link y crea tu perfil (te toma un minuto):',
    link,
    '',
    'Una vez adentro, ve subiendo los documentos de la lista para ir adelantando. Cada uno trae una explicación corta de qué es y para qué sirve. Si alguno no lo tienes, no te preocupes: nos escribes y lo vemos juntos.',
    '',
    'El link dura 30 días. Si vence, nos avisas y te mandamos uno nuevo.',
    '',
    `Cualquier duda, por WhatsApp ${WHATSAPP_TEXTO}.`,
    '',
    FRASE_ANCLA,
    'El equipo de LATAM VISA',
  ].join('\n')
}
