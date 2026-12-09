import { describe, expect, it } from 'vitest'
import {
  aplicarTarifaVisaACotizacion,
  avisoRecargoOnshoreDesactualizado,
  buildWhatsapp,
  calcGananciaLatam,
  calcVisaTarifa,
  generarPlanElicos,
  mapToQuoteBody,
  planCuadra,
  planSuma,
  TARIFAS_VISA_FALLBACK,
  type CotizacionEstudio,
} from '@/lib/cotizaciones-estudio'

const katherine: CotizacionEstudio = {
  id: 'ca7e0500-0000-4000-8000-000000000001',
  created_at: '2026-11-16T10:00:00Z',
  updated_at: '2026-12-09T10:00:00Z',
  estado: 'borrador',
  nombre: 'Katherine Puerta',
  edad: 32,
  pais: 'Colombia',
  nivel_ingles: 'Básico',
  pasaporte: 'Vigente',
  ciudad_llegada: 'Melbourne',
  telefono: null,
  email: null,
  student_type: 'offshore',
  colegio: 'ANCE',
  colegio_nombre_completo: 'Australian National College of English',
  tipo: 'ELICOS',
  curso: 'General English',
  cricos: null,
  semanas_enrolment: 40,
  semanas_pagas: 35,
  semanas_gratis: 5,
  precio_semana_neto: 200,
  materiales_por_semana_paga: 10,
  duracion_texto: '≈9 meses',
  vacaciones_semanas: 8,
  fecha_inicio: null,
  promo_banner: 'Promoción incluida',
  extras_gratis: ['Curso de Barista'],
  matricula_cliente: 8813,
  fee_servicio_latam: 1813,
  mostrar_fee_separado: true,
  materiales: 350,
  inscripcion: 250,
  oshc: 508,
  visa: 2079,
  visa_tarifa_codigo: '500_ELICOS',
  visa_onshore: false,
  total: 12000,
  matricula_neta: 7000,
  comision_pct: null,
  comision_aud: null,
  inscripcion_destino: 'por_confirmar',
  oshc_neto: null,
  costos_pago_pct: null,
  costos_pago_aud: null,
  ganancia_bruta: 1813,
  ganancia_neta: 1813,
  datos_por_confirmar: ['comision_pct', 'inscripcion_destino', 'costos_pago_pct', 'fecha_ultima_cuota'],
  notas_internas: 'Nota secreta interna',
  solvencia_aud: 31700,
  biometria_cop: 96338,
  medico_cop: 350000,
  plan_pagos: [
    { orden: 1, cuando_tipo: 'dia_relativo', dias: 0, fecha: null, semana: null, concepto: 'Reserva de cupo + inscripción', monto: 250, por_confirmar: false },
    { orden: 2, cuando_tipo: 'dia_relativo', dias: 15, fecha: null, semana: null, concepto: '20 semanas + materiales → se emite tu CoE', monto: 5386, por_confirmar: false },
    { orden: 3, cuando_tipo: 'dia_relativo', dias: 20, fecha: null, semana: null, concepto: 'OSHC + Visa 500 (con CoE)', monto: 2587, por_confirmar: false },
    { orden: 4, cuando_tipo: 'semana_curso', dias: null, fecha: null, semana: 20, concepto: '15 semanas restantes (ya en Australia)', monto: 3777, por_confirmar: true },
  ],
}

describe('Cotizaciones Estudio v2 — tarifas de visa', () => {
  it('ELICOS offshore y onshore usan 500_ELICOS sin recargo onshore', () => {
    const off = calcVisaTarifa('ELICOS', 'offshore', TARIFAS_VISA_FALLBACK)
    const on = calcVisaTarifa('ELICOS', 'onshore', TARIFAS_VISA_FALLBACK)
    expect(off.codigo).toBe('500_ELICOS')
    expect(off.montoAud).toBe(2079)
    expect(off.desglose).toBe('2.050 + 1,4% tarjeta = 2.079')
    expect(on.montoAud).toBe(2079)
    expect(on.recargoOnshoreAud).toBe(0)
  })

  it('VET/HE offshore usa 500_ESTANDAR y onshore suma 500_RECARGO_ONSHORE', () => {
    const vetOff = calcVisaTarifa('VET', 'offshore', TARIFAS_VISA_FALLBACK)
    const vetOn = calcVisaTarifa('VET', 'onshore', TARIFAS_VISA_FALLBACK)
    const heOn = calcVisaTarifa('HE', 'onshore', TARIFAS_VISA_FALLBACK)
    expect(vetOff.montoAud).toBe(2535)
    expect(vetOn.montoAud).toBe(4056)
    expect(vetOn.recargoOnshoreAud).toBe(1500)
    expect(heOn.montoAud).toBe(4056)
  })

  it('aviso amarillo si la cotización es anterior a 2026-11-28, VET y onshore', () => {
    const vieja = { ...katherine, tipo: 'VET' as const, student_type: 'onshore' as const, visa: 2535, created_at: '2026-11-10T10:00:00Z' }
    expect(avisoRecargoOnshoreDesactualizado(vieja, TARIFAS_VISA_FALLBACK)).toBe(
      'Tarifa desactualizada: falta el recargo onshore de AUD 1.500',
    )
    expect(avisoRecargoOnshoreDesactualizado(katherine, TARIFAS_VISA_FALLBACK)).toBeNull()
  })

  it('recalcular tarifa actualiza visa, total y la cuota del plan donde va la visa manteniendo el cuadre', () => {
    const vetOn: CotizacionEstudio = {
      ...katherine,
      tipo: 'VET',
      student_type: 'onshore',
      visa: 2535,
      total: 12456,
      plan_pagos: [
        { orden: 1, cuando_tipo: 'dia_relativo', dias: 0, fecha: null, semana: null, concepto: 'Inscripción', monto: 250, por_confirmar: false },
        { orden: 2, cuando_tipo: 'dia_relativo', dias: 15, fecha: null, semana: null, concepto: 'Term 1 + materiales', monto: 5386, por_confirmar: false },
        { orden: 3, cuando_tipo: 'dia_relativo', dias: 20, fecha: null, semana: null, concepto: 'OSHC + Visa 500 (con CoE)', monto: 3043, por_confirmar: false },
        { orden: 4, cuando_tipo: 'semana_curso', dias: null, fecha: null, semana: 20, concepto: 'Saldo', monto: 3777, por_confirmar: true },
      ],
    }
    const actualizada = aplicarTarifaVisaACotizacion(vetOn, TARIFAS_VISA_FALLBACK)
    expect(actualizada.visa).toBe(4056)
    expect(actualizada.total).toBe(12456 + (4056 - 2535))
    expect(actualizada.plan_pagos[2].monto).toBe(3043 + (4056 - 2535))
    expect(planCuadra(actualizada)).toBe(true)
  })
})

describe('Cotizaciones Estudio v2 — Ganancia LATAM VISA y Katherine Puerta', () => {
  it('calcula mínimo confirmado AUD 1.813 y máximo AUD 4.163 brutos para Katherine', () => {
    const g = calcGananciaLatam(katherine)
    expect(g.feeServicio).toBe(1813)
    expect(g.gananciaBrutaMin).toBe(1813)
    expect(g.gananciaNetaMin).toBe(1813)
    expect(g.gananciaBrutaMax).toBe(4163)
    expect(g.tienePendientes).toBe(true)
    expect(g.pendientes).toEqual(
      expect.arrayContaining(['comision_pct', 'inscripcion_destino', 'costos_pago_pct', 'fecha_ultima_cuota']),
    )
  })

  it('reparte proporcionalmente matrícula + fee en el plan de pagos de Katherine (250/5386/2587/3777 = 12000)', () => {
    const plan = generarPlanElicos(katherine, 20, 20)
    expect(plan.map((r) => r.monto)).toEqual([250, 5386, 2587, 3777])
    expect(planSuma(plan)).toBe(12000)
  })

  it('mapToQuoteBody separa Matrícula CoE y Acompañamiento LATAM VISA y NUNCA filtra campos internos', () => {
    const body = mapToQuoteBody(katherine)
    const blockA = body.opciones[0].cotizacion.blockA
    expect(blockA.tuition).toBe(7000)
    expect(blockA.tuitionLabel).toBe('Matrícula (35 sem. pagas · 5 gratis)')
    expect(blockA.serviceFee).toBe(1813)
    expect(blockA.subtotalAUD).toBe(12000)

    const serialized = JSON.stringify(body)
    for (const forbidden of [
      'comision_pct',
      'comision_aud',
      'inscripcion_destino',
      'oshc_neto',
      'costos_pago_pct',
      'costos_pago_aud',
      'ganancia_bruta',
      'ganancia_neta',
      'datos_por_confirmar',
      'notas_internas',
      'Nota secreta interna',
    ]) {
      expect(serialized).not.toContain(forbidden)
    }

    const wa = buildWhatsapp(katherine)
    expect(wa).not.toContain('Nota secreta interna')
    expect(wa).not.toContain('4.163')
  })
})
