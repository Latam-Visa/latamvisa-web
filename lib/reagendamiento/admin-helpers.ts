import { normalizarTelefonoWa } from '@/lib/emails/pago-admin'
import {
  diasEntreISO,
  formatearFechaCorta,
  hoyAustraliaISO,
  type EstadoReagendamiento,
  type ReagendamientoRow,
} from './schema'

export const UMBRAL_REEMBOLSO_TOTAL_DIAS = 21
export const UMBRAL_ALERTA_REEMBOLSO_DIAS = 15
export const UMBRAL_VENTANA_PROXIMA_DIAS = 21

export type NivelAlerta = 'normal' | 'alerta' | 'critico'

export interface IndicadorPlazo {
  dias: number
  nivel: NivelAlerta
  etiqueta: string
}

export type PlantillaWhatsAppReagendamiento = 'bienvenida' | 'en_busqueda' | 'cita_conseguida'

const ESTADOS_ACTIVOS = new Set<EstadoReagendamiento>(['pagado', 'en_busqueda'])

export function esEstadoActivoBusqueda(estado: EstadoReagendamiento): boolean {
  return ESTADOS_ACTIVOS.has(estado)
}

function isoDateDesdeTimestamp(isoTimestamp: string, timeZone = 'Australia/Brisbane'): string | null {
  const dt = new Date(isoTimestamp)
  if (Number.isNaN(dt.getTime())) return null
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dt)
  const y = parts.find((p) => p.type === 'year')?.value
  const m = parts.find((p) => p.type === 'month')?.value
  const d = parts.find((p) => p.type === 'day')?.value
  if (!y || !m || !d) return null
  return `${y}-${m}-${d}`
}

/**
 * Calcula los días transcurridos desde la creación/pago y evalúa la regla de los 21 días
 * de reembolso 100% para casos aún en búsqueda (pagado / en_busqueda).
 */
export function calcularIndicador21Dias(
  createdAt: string,
  estado: EstadoReagendamiento,
  hoyISO: string = hoyAustraliaISO('Australia/Brisbane'),
): IndicadorPlazo | null {
  const fechaBase = isoDateDesdeTimestamp(createdAt)
  if (!fechaBase) return null
  const diff = diasEntreISO(fechaBase, hoyISO)
  if (diff === null) return null
  const dias = Math.max(0, diff)

  if (!esEstadoActivoBusqueda(estado)) {
    return {
      dias,
      nivel: 'normal',
      etiqueta: dias === 1 ? 'Hace 1 día' : `Hace ${dias} días`,
    }
  }

  if (dias >= UMBRAL_REEMBOLSO_TOTAL_DIAS) {
    return {
      dias,
      nivel: 'critico',
      etiqueta: `Día ${dias} · Ya aplica reembolso 100% si cancela`,
    }
  }

  if (dias >= UMBRAL_ALERTA_REEMBOLSO_DIAS) {
    const faltan = UMBRAL_REEMBOLSO_TOTAL_DIAS - dias
    return {
      dias,
      nivel: 'alerta',
      etiqueta: `Día ${dias} de 21 · Faltan ${faltan}d para reembolso 100%`,
    }
  }

  return {
    dias,
    nivel: 'normal',
    etiqueta: `Día ${dias} desde el pago`,
  }
}

/**
 * Calcula cuántos días quedan hasta el fin de la ventana del cliente.
 */
export function calcularIndicadorVentana(
  ventanaFinISO: string,
  estado: EstadoReagendamiento,
  hoyISO: string = hoyAustraliaISO('Australia/Brisbane'),
): IndicadorPlazo | null {
  const restantes = diasEntreISO(hoyISO, ventanaFinISO)
  if (restantes === null) return null

  const activo = esEstadoActivoBusqueda(estado)

  if (restantes < 0) {
    const vencidos = Math.abs(restantes)
    return {
      dias: restantes,
      nivel: activo ? 'critico' : 'normal',
      etiqueta: activo
        ? `Ventana vencida hace ${vencidos}d · Revisar reembolso 100%`
        : `Ventana cerrada hace ${vencidos}d`,
    }
  }

  if (restantes === 0) {
    return {
      dias: 0,
      nivel: activo ? 'critico' : 'normal',
      etiqueta: 'Ventana vence hoy',
    }
  }

  if (activo && restantes <= UMBRAL_VENTANA_PROXIMA_DIAS) {
    return {
      dias: restantes,
      nivel: 'alerta',
      etiqueta: `Quedan ${restantes}d de ventana`,
    }
  }

  return {
    dias: restantes,
    nivel: 'normal',
    etiqueta: `Quedan ${restantes}d de ventana`,
  }
}

export function plantillaPorEstado(estado: EstadoReagendamiento): PlantillaWhatsAppReagendamiento {
  if (estado === 'en_busqueda') return 'en_busqueda'
  if (estado === 'cita_conseguida') return 'cita_conseguida'
  return 'bienvenida'
}

export function construirMensajeWhatsAppReagendamiento(
  row: Pick<ReagendamientoRow, 'nombre' | 'consulados' | 'ventana_inicio' | 'ventana_fin'>,
  plantilla: PlantillaWhatsAppReagendamiento,
): string {
  const primerNombre = row.nombre.trim().split(/\s+/)[0] || 'hola'
  const ciudades = row.consulados.length > 0 ? row.consulados.join(', ') : 'Australia'
  const ventana = `${formatearFechaCorta(row.ventana_inicio)} al ${formatearFechaCorta(row.ventana_fin)}`

  switch (plantilla) {
    case 'en_busqueda':
      return `Hola ${primerNombre}, te escribimos de LATAM VISA. Tu búsqueda de cita de visa de EE.UU. ya está activa en ${ciudades} (ventana del ${ventana}). Recuerda avisarnos antes de entrar a tu cuenta del portal para evitar bloqueos y que nunca te vamos a pedir tu contraseña.`
    case 'cita_conseguida':
      return `Hola ${primerNombre}, buenas noticias desde LATAM VISA: conseguimos una cita para tu visa de EE.UU. dentro de tus preferencias (${ciudades}). Revisa el correo de confirmación del portal oficial y cuéntanos por aquí si ya te llegó.`
    case 'bienvenida':
    default:
      return `Hola ${primerNombre}, te escribimos de LATAM VISA. Recibimos tu pago para el reagendamiento de cita de visa de EE.UU. en ${ciudades} (ventana del ${ventana}). Vamos a confirmar tus datos para iniciar la búsqueda. Recuerda que nunca te vamos a pedir tu contraseña del portal.`
  }
}

export function construirLinkWhatsAppReagendamiento(
  row: Pick<ReagendamientoRow, 'nombre' | 'whatsapp' | 'consulados' | 'ventana_inicio' | 'ventana_fin' | 'estado'>,
  plantilla?: PlantillaWhatsAppReagendamiento,
): string | null {
  const digits = normalizarTelefonoWa(row.whatsapp)
  if (!digits) return null
  const elegida = plantilla ?? plantillaPorEstado(row.estado)
  const texto = construirMensajeWhatsAppReagendamiento(row, elegida)
  return `https://wa.me/${digits}?text=${encodeURIComponent(texto)}`
}
