// Lo que la asistente consulta sale del servidor hacia Claude.
// Todo texto libre de la base pasa por aquí antes de salir.

const CORREO = /[\w.+-]+@[\w-]+\.[\w.-]+/g
const ENLACE = /https?:\/\/\S+/gi
// Pasaportes tipo "AB123456" / "PE 1234567".
const PASAPORTE = /\b[A-Z]{1,3}[ -]?\d{5,}\b/gi
// Teléfonos, cédulas, cuentas: 7+ dígitos aunque lleven espacios, puntos o guiones.
const NUMERO_LARGO = /\+?\d(?:[ .()-]{0,2}\d){6,}/g
// Las fechas sí se necesitan ("la cita es el 2027-01-15"): se apartan y se devuelven.
const FECHA = /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})\b/g

export function limpiarTexto(texto: string | null | undefined, max = 300): string | null {
  if (!texto) return null
  const fechas: string[] = []
  const limpio = texto
    .replace(ENLACE, '[enlace]')
    .replace(CORREO, '[correo]')
    .replace(FECHA, (f) => `\u0001${String.fromCharCode(0xe000 + fechas.push(f) - 1)}\u0001`)
    .replace(PASAPORTE, '[número oculto]')
    .replace(NUMERO_LARGO, '[número oculto]')
    .replace(/\u0001([\ue000-\uf8ff])\u0001/g, (_, c: string) => fechas[c.charCodeAt(0) - 0xe000])
    .replace(/\s+/g, ' ')
    .trim()
  return limpio.length > max ? `${limpio.slice(0, max)}…` : limpio
}

// "María José" y "maria jose" deben encontrarse.
export function normalizar(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// La voz no trae ortografía exacta: basta con que cada palabra dicha
// coincida con el inicio de alguna palabra del nombre.
export function coincideNombre(nombre: string, busqueda: string): boolean {
  const palabras = normalizar(nombre).split(' ')
  const buscadas = normalizar(busqueda).split(' ').filter(Boolean)
  return buscadas.length > 0 && buscadas.every((b) => palabras.some((p) => p.startsWith(b)))
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

export interface Conteos {
  tareasAtrasadas: number
  tareasHoy: number
  pagosVencidos: number
  documentosPorRevisar: number
  borradoresPendientes: number
}

export function saludo(c: Conteos): string {
  const partes: string[] = []
  if (c.tareasHoy) partes.push(plural(c.tareasHoy, 'tarea para hoy', 'tareas para hoy'))
  if (c.tareasAtrasadas) partes.push(plural(c.tareasAtrasadas, 'atrasada', 'atrasadas'))
  if (c.pagosVencidos) partes.push(plural(c.pagosVencidos, 'pago vencido', 'pagos vencidos'))
  if (c.documentosPorRevisar) partes.push(plural(c.documentosPorRevisar, 'documento por revisar', 'documentos por revisar'))
  if (c.borradoresPendientes) partes.push(plural(c.borradoresPendientes, 'borrador sin enviar', 'borradores sin enviar'))
  if (!partes.length) return 'Quihubo Cristian. Todo está al día, no hay nada pendiente. ¿Qué armamos hoy?'
  const lista = partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`
  return `Quihubo Cristian. Tienes ${lista}. ¿Por dónde arrancamos?`
}

// Frases cortas: algunos navegadores cortan la voz si el texto es largo.
export function enFrases(texto: string): string[] {
  const limpio = texto.replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim()
  return limpio.replace(/([.!?…])\s+/g, '$1\n').split('\n').filter(Boolean)
}
