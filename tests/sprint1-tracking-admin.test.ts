import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  construirPurchaseDesdeStripeSession,
  esStripeSessionIdValido,
  resolverContentNameDesdeMetadata,
} from '@/lib/stripe/purchase-tracking'
import {
  calcularIndicador21Dias,
  calcularIndicadorVentana,
  construirLinkWhatsAppReagendamiento,
  construirMensajeWhatsAppReagendamiento,
  plantillaPorEstado,
} from '@/lib/reagendamiento/admin-helpers'

describe('Meta Pixel Purchase tracking (server-side)', () => {
  it('valida formato de stripe session_id', () => {
    expect(esStripeSessionIdValido('cs_live_a1B2c3D4')).toBe(true)
    expect(esStripeSessionIdValido('cs_test_999xyz')).toBe(true)
    expect(esStripeSessionIdValido('invalido')).toBe(false)
    expect(esStripeSessionIdValido(null)).toBe(false)
  })

  it('mapea content_name para todos los destinos de turismo, reagendamiento y bandanas', () => {
    expect(resolverContentNameDesdeMetadata({ destino: 'reagendamiento-usa' })).toBe('Reagendamiento cita Visa USA')
    expect(resolverContentNameDesdeMetadata({ destino: 'usa' })).toBe('Visa Turismo USA')
    expect(resolverContentNameDesdeMetadata({ destino: 'canada' })).toBe('Visa Turismo Canadá')
    expect(resolverContentNameDesdeMetadata({ destino: 'australia' })).toBe('Visa Turismo Australia')
    expect(resolverContentNameDesdeMetadata({ destino: 'uk' })).toBe('Visa Turismo Reino Unido')
    expect(resolverContentNameDesdeMetadata({ destino: 'nz' })).toBe('Visa Turismo Nueva Zelanda')
    expect(resolverContentNameDesdeMetadata({ destino: 'japon' })).toBe('Visa Turismo Japón')
    expect(resolverContentNameDesdeMetadata({ tipo: 'bandana' })).toBe('Bandanas Noche Latina')
  })

  it('solo construye payload de Purchase si la sesión está pagada y con monto positivo', () => {
    expect(
      construirPurchaseDesdeStripeSession({
        id: 'cs_test_abc123',
        payment_status: 'unpaid',
        amount_total: 27000,
        currency: 'aud',
        metadata: { destino: 'usa' },
      }),
    ).toBeNull()

    expect(
      construirPurchaseDesdeStripeSession({
        id: 'cs_test_abc123',
        payment_status: 'paid',
        amount_total: 0,
        currency: 'aud',
        metadata: { destino: 'usa' },
      }),
    ).toBeNull()

    expect(
      construirPurchaseDesdeStripeSession({
        id: 'cs_live_xyz789',
        payment_status: 'paid',
        amount_total: 45900,
        currency: 'aud',
        metadata: { destino: 'canada' },
      }),
    ).toEqual({
      sessionId: 'cs_live_xyz789',
      value: 459,
      currency: 'AUD',
      contentName: 'Visa Turismo Canadá',
    })
  })
})

describe('Admin Reagendamientos — alertas operativas y WhatsApp rápido', () => {
  it('clasifica la regla de 21 días correctamente en estados activos', () => {
    const indNormal = calcularIndicador21Dias('2026-12-05T02:00:00Z', 'en_busqueda', '2026-12-10')
    expect(indNormal?.dias).toBe(5)
    expect(indNormal?.nivel).toBe('normal')

    const indAlerta = calcularIndicador21Dias('2026-11-22T02:00:00Z', 'en_busqueda', '2026-12-10')
    expect(indAlerta?.dias).toBe(18)
    expect(indAlerta?.nivel).toBe('alerta')

    const indCritico = calcularIndicador21Dias('2026-11-18T02:00:00Z', 'pagado', '2026-12-10')
    expect(indCritico?.dias).toBe(22)
    expect(indCritico?.nivel).toBe('critico')

    // En estado cerrado ya no debe marcar alerta crítica
    const indCerrado = calcularIndicador21Dias('2026-11-01T02:00:00Z', 'cita_conseguida', '2026-12-10')
    expect(indCerrado?.nivel).toBe('normal')
  })

  it('clasifica los días restantes de ventana', () => {
    expect(calcularIndicadorVentana('2027-03-01', 'en_busqueda', '2026-12-10')?.nivel).toBe('normal')
    expect(calcularIndicadorVentana('2026-12-25', 'en_busqueda', '2026-12-10')?.nivel).toBe('alerta')
    expect(calcularIndicadorVentana('2026-12-08', 'en_busqueda', '2026-12-10')?.nivel).toBe('critico')
    expect(calcularIndicadorVentana('2026-12-08', 'reembolsado', '2026-12-10')?.nivel).toBe('normal')
  })

  it('genera links y mensajes de WhatsApp con tono correcto y sin pedir contraseñas', () => {
    const row = {
      nombre: 'Camila Rojas',
      whatsapp: '+61 412 345 678',
      consulados: ['Sydney', 'Melbourne'],
      ventana_inicio: '2027-01-10',
      ventana_fin: '2027-05-01',
      estado: 'en_busqueda' as const,
    }

    expect(plantillaPorEstado('pagado')).toBe('bienvenida')
    expect(plantillaPorEstado('en_busqueda')).toBe('en_busqueda')
    expect(plantillaPorEstado('cita_conseguida')).toBe('cita_conseguida')

    for (const plantilla of ['bienvenida', 'en_busqueda', 'cita_conseguida'] as const) {
      const msg = construirMensajeWhatsAppReagendamiento(row, plantilla)
      expect(msg).toContain('Camila')
      expect(msg.toLowerCase()).not.toContain('asesoría migratoria')
      expect(msg.toLowerCase()).not.toContain('envíanos tu contraseña')
      expect(msg.toLowerCase()).not.toContain('compártenos tu contraseña')

      const link = construirLinkWhatsAppReagendamiento(row, plantilla)
      expect(link).toMatch(/^https:\/\/wa\.me\/61412345678\?text=/)
    }
  })
})

describe('SEO y cumplimiento legal en app/layout.tsx', () => {
  it('define metadataBase y no usa la frase asesoría migratoria', () => {
    const layout = readFileSync(join(process.cwd(), 'app/layout.tsx'), 'utf8')
    expect(layout).toContain("metadataBase: new URL('https://www.latamvisatravel.com')")
    expect(layout.toLowerCase()).not.toContain('asesoría migratoria')
    expect(layout.toLowerCase()).not.toContain('asesoria migratoria')
  })
})
