import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  calcularPrecioReagendamiento,
  hoyAustraliaISO,
  reagendamientoCheckoutSchema,
  sumarDiasISO,
  type PrecioReagendamiento,
  type ReagendamientoRow,
} from './schema'
import { parseTermsMarkdown } from './markdown'
import {
  construirCorreoAdminReagendamiento,
  construirCorreoClienteReagendamiento,
} from './emails'

const PRECIOS: PrecioReagendamiento[] = [
  { num_ciudades: 1, precio_primera_persona_aud: 330, precio_persona_adicional_aud: 280, activo: true },
  { num_ciudades: 2, precio_primera_persona_aud: 270, precio_persona_adicional_aud: 230, activo: true },
  { num_ciudades: 3, precio_primera_persona_aud: 230, precio_persona_adicional_aud: 180, activo: true },
  { num_ciudades: 4, precio_primera_persona_aud: 200, precio_persona_adicional_aud: 160, activo: true },
]

describe('reagendamiento pricing & validation', () => {
  it('calcula precio correctamente según ciudades y personas', () => {
    expect(calcularPrecioReagendamiento(PRECIOS, 1, 1)?.totalAud).toBe(330)
    expect(calcularPrecioReagendamiento(PRECIOS, 1, 3)?.totalAud).toBe(330 + 2 * 280)
    expect(calcularPrecioReagendamiento(PRECIOS, 4, 2)?.totalAud).toBe(200 + 160)
    expect(calcularPrecioReagendamiento(PRECIOS, 0, 1)).toBeNull()
  })

  it('valida payload completo y rechaza ventana < 100 días o cuentas separadas', () => {
    const inicio = sumarDiasISO(hoyAustraliaISO(), 5)
    const finOk = sumarDiasISO(inicio, 100)
    const finCorta = sumarDiasISO(inicio, 99)

    const base = {
      num_aplicantes: 2,
      misma_cuenta_portal: true,
      consulados: ['Sydney', 'Melbourne'],
      dias_aviso: 3,
      ventana_inicio: inicio,
      ventana_fin: finOk,
      tiene_cita_actual: true,
      fecha_cita_actual: sumarDiasISO(inicio, 150),
      requisitos_confirmados: true,
      nombre: 'Camila Pérez',
      email: 'camila@example.com',
      whatsapp: '+61 412 345 678',
      terminos_aceptados: true,
      terminos_version: '1.0' as const,
    }

    expect(reagendamientoCheckoutSchema.safeParse(base).success).toBe(true)
    expect(reagendamientoCheckoutSchema.safeParse({ ...base, ventana_fin: finCorta }).success).toBe(false)
    expect(reagendamientoCheckoutSchema.safeParse({ ...base, misma_cuenta_portal: false }).success).toBe(false)
    expect(reagendamientoCheckoutSchema.safeParse({ ...base, terminos_aceptados: false }).success).toBe(false)
  })

  it('parsea content/terminos-reagendamiento.md con tabla y secciones intactas', () => {
    const md = fs.readFileSync(path.join(process.cwd(), 'content/terminos-reagendamiento.md'), 'utf8')
    const blocks = parseTermsMarkdown(md)
    expect(blocks.some((b) => b.type === 'h1' && b.text.includes('Términos y Condiciones'))).toBe(true)
    expect(blocks.some((b) => b.type === 'table' && b.rows.length === 4)).toBe(true)
  })

  it('construye correos de cliente y admin sin mencionar asesoría migratoria y con link wa.me', () => {
    const row: ReagendamientoRow = {
      id: '11111111-1111-1111-1111-111111111111',
      created_at: new Date().toISOString(),
      estado: 'pagado',
      nombre: 'Camila Pérez',
      email: 'camila@example.com',
      whatsapp: '+61 412 345 678',
      tipo_visa: 'B1/B2',
      num_aplicantes: 2,
      consulados: ['Sydney', 'Perth'],
      ventana_inicio: '2026-12-15',
      ventana_fin: '2027-04-15',
      dias_aviso: 3,
      tiene_cita_actual: false,
      fecha_cita_actual: null,
      requisitos_confirmados: true,
      misma_cuenta_portal: true,
      monto_aud: 498,
      terminos_version: '1.0',
      terminos_aceptados_at: new Date().toISOString(),
      stripe_session_id: 'cs_test_123',
      stripe_payment_intent: 'pi_test_123',
      notas_admin: null,
    }

    const cliente = construirCorreoClienteReagendamiento(row)
    expect(cliente.asunto).toBe('Recibimos tu pago — Reagendamiento de cita Visa EE.UU.')
    expect(cliente.html.toLowerCase()).not.toContain('asesoría migratoria')
    expect(cliente.html).toContain('nunca te vamos a pedir tu contraseña del portal')

    const admin = construirCorreoAdminReagendamiento(row)
    expect(admin.html).toContain('https://wa.me/61412345678')
    expect(admin.html).toContain('Sydney, Perth')
  })
})
