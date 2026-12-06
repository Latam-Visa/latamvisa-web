import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { supabaseAdmin } from '@/lib/supabase/admin'
import {
  calcularPrecioReagendamiento,
  reagendamientoCheckoutSchema,
  type PrecioReagendamiento,
} from '@/lib/reagendamiento/schema'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function getSiteUrl(req: Request): string {
  const origin = req.headers.get('origin')
  if (origin && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))) {
    return origin
  }
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://www.latamvisatravel.com'
  return configured.replace(/\/$/, '')
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 })
    }

    const parsed = reagendamientoCheckoutSchema.safeParse(body)
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]
      return NextResponse.json(
        {
          error: firstIssue?.message || 'Revisa los datos del formulario.',
          issues: parsed.error.issues.map((i) => ({
            path: i.path.join('.'),
            message: i.message,
          })),
        },
        { status: 400 },
      )
    }

    const input = parsed.data

    // Leer precios siempre en el servidor desde Supabase (nunca confiar en montos del cliente)
    const { data: preciosRows, error: preciosError } = await supabaseAdmin
      .from('reagendamiento_precios')
      .select('num_ciudades, precio_primera_persona_aud, precio_persona_adicional_aud, activo')
      .eq('activo', true)

    if (preciosError || !preciosRows?.length) {
      console.error('[REAGENDAMIENTO] Error leyendo precios:', preciosError)
      return NextResponse.json(
        { error: 'No pudimos consultar las tarifas vigentes. Intenta de nuevo.' },
        { status: 500 },
      )
    }

    const precios: PrecioReagendamiento[] = preciosRows.map((r) => ({
      num_ciudades: Number(r.num_ciudades),
      precio_primera_persona_aud: Number(r.precio_primera_persona_aud),
      precio_persona_adicional_aud: Number(r.precio_persona_adicional_aud),
      activo: Boolean(r.activo),
    }))

    const calculo = calcularPrecioReagendamiento(
      precios,
      input.consulados.length,
      input.num_aplicantes,
    )
    if (!calculo || calculo.totalAud <= 0) {
      return NextResponse.json(
        { error: 'No encontramos tarifa activa para esa combinación de ciudades.' },
        { status: 400 },
      )
    }

    const montoAud = calculo.totalAud

    // Insertar solicitud en Supabase con service role
    const { data: inserted, error: insertError } = await supabaseAdmin
      .from('reagendamientos')
      .insert({
        estado: 'pendiente_pago',
        nombre: input.nombre,
        email: input.email,
        whatsapp: input.whatsapp,
        tipo_visa: 'B1/B2',
        num_aplicantes: input.num_aplicantes,
        consulados: input.consulados,
        ventana_inicio: input.ventana_inicio,
        ventana_fin: input.ventana_fin,
        dias_aviso: input.dias_aviso,
        tiene_cita_actual: input.tiene_cita_actual,
        fecha_cita_actual: input.tiene_cita_actual ? input.fecha_cita_actual || null : null,
        requisitos_confirmados: true,
        misma_cuenta_portal: true,
        monto_aud: montoAud,
        terminos_version: input.terminos_version,
        terminos_aceptados_at: new Date().toISOString(),
      })
      .select('id')
      .single()

    if (insertError || !inserted?.id) {
      console.error('[REAGENDAMIENTO] Error insertando fila:', insertError)
      return NextResponse.json(
        { error: 'No pudimos registrar tu solicitud. Intenta de nuevo.' },
        { status: 500 },
      )
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY
    if (!stripeKey) {
      console.error('[REAGENDAMIENTO] Falta STRIPE_SECRET_KEY')
      return NextResponse.json({ error: 'Pago no configurado.' }, { status: 500 })
    }

    const stripe = new Stripe(stripeKey)
    const siteUrl = getSiteUrl(req)
    const personasTxt =
      input.num_aplicantes === 1 ? '1 persona' : `${input.num_aplicantes} personas`
    const metadata = {
      destino: 'reagendamiento-usa',
      reagendamiento_id: inserted.id,
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: input.email,
      phone_number_collection: { enabled: true },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'aud',
            unit_amount: Math.round(montoAud * 100),
            product_data: {
              name: 'Reagendamiento de cita Visa EE.UU.',
              description: `${personasTxt} · ${input.consulados.join(', ')} (${input.ventana_inicio} a ${input.ventana_fin})`,
            },
          },
        },
      ],
      metadata,
      payment_intent_data: { metadata },
      success_url: `${siteUrl}/gracias?tipo=reagendamiento&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/reagendamiento-usa/terminos`,
    })

    const { error: updateError } = await supabaseAdmin
      .from('reagendamientos')
      .update({ stripe_session_id: session.id })
      .eq('id', inserted.id)

    if (updateError) {
      console.error('[REAGENDAMIENTO] No se guardó stripe_session_id:', updateError)
    }

    if (!session.url) {
      return NextResponse.json(
        { error: 'No pudimos generar el enlace de pago. Intenta de nuevo.' },
        { status: 500 },
      )
    }

    return NextResponse.json({ url: session.url, id: inserted.id })
  } catch (err: any) {
    console.error('[REAGENDAMIENTO] Error en checkout:', err)
    return NextResponse.json(
      { error: 'Ocurrió un error preparando el pago. Intenta de nuevo.' },
      { status: 500 },
    )
  }
}
