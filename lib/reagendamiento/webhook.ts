import type Stripe from 'stripe'
import type { Resend } from 'resend'
import { supabaseAdmin } from '@/lib/supabase/admin'
import {
  construirCorreoAdminReagendamiento,
  construirCorreoClienteReagendamiento,
} from './emails'
import type { ReagendamientoRow } from './schema'

/* Procesa el pago de Reagendamiento de cita USA desde el webhook de Stripe.
   Idempotente: solo pasa estado de 'pendiente_pago' -> 'pagado' (no pisa
   estados posteriores en reintentos) y usa idempotencyKey en Resend para
   ambos correos. Lanza error si falla DB o Resend para que Stripe reintente. */
export async function procesarPagoReagendamiento(
  session: Stripe.Checkout.Session,
  resend: Resend,
) {
  if (session.payment_status !== 'paid') return

  const reagendamientoId = session.metadata?.reagendamiento_id
  const paymentIntentId =
    typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.payment_intent?.id ?? null

  // Buscar la fila por id en metadata o por stripe_session_id
  let query = supabaseAdmin.from('reagendamientos').select('*')
  if (reagendamientoId) {
    query = query.eq('id', reagendamientoId)
  } else {
    query = query.eq('stripe_session_id', session.id)
  }

  const { data: existente, error: fetchError } = await query.maybeSingle()
  if (fetchError) {
    throw new Error(`reagendamientos select: ${fetchError.message}`)
  }
  if (!existente) {
    console.error(`[REAGENDAMIENTO] No se encontró fila para sesión ${session.id} (id=${reagendamientoId})`)
    throw new Error(`Reagendamiento no encontrado para ${session.id}`)
  }

  let row = existente as ReagendamientoRow

  // Actualizar a 'pagado' si estaba en pendiente_pago, o guardar payment_intent si faltaba
  const updates: Record<string, unknown> = {}
  if (row.estado === 'pendiente_pago') updates.estado = 'pagado'
  if (paymentIntentId && row.stripe_payment_intent !== paymentIntentId) {
    updates.stripe_payment_intent = paymentIntentId
  }
  if (!row.stripe_session_id) {
    updates.stripe_session_id = session.id
  }

  if (Object.keys(updates).length > 0) {
    const { data: actualizada, error: updateError } = await supabaseAdmin
      .from('reagendamientos')
      .update(updates)
      .eq('id', row.id)
      .select('*')
      .single()

    if (updateError) {
      throw new Error(`reagendamientos update: ${updateError.message}`)
    }
    row = actualizada as ReagendamientoRow
  }

  const fromEmail = process.env.RESEND_FROM_EMAIL || 'LATAM VISA <noreply@latamvisatravel.com>'
  const adminEmail = process.env.RESEND_ADMIN_EMAIL || 'future@latamvisas.com.au'

  // 1. Correo al cliente
  const correoCliente = construirCorreoClienteReagendamiento(row)
  const { error: clientMailError } = await resend.emails.send(
    {
      from: fromEmail,
      to: row.email,
      subject: correoCliente.asunto,
      html: correoCliente.html,
    },
    { idempotencyKey: `reagendamiento-cliente/${session.id}` },
  )
  if (clientMailError) {
    throw new Error(`Resend cliente: ${clientMailError.message}`)
  }

  // 2. Correo interno al admin
  const correoAdmin = construirCorreoAdminReagendamiento(row, {
    telefonoStripe: session.customer_details?.phone,
  })
  const { error: adminMailError } = await resend.emails.send(
    {
      from: fromEmail,
      to: adminEmail,
      subject: correoAdmin.asunto,
      html: correoAdmin.html,
    },
    { idempotencyKey: `reagendamiento-admin/${session.id}` },
  )
  if (adminMailError) {
    throw new Error(`Resend admin: ${adminMailError.message}`)
  }

  console.log(`[REAGENDAMIENTO] Pago confirmado y correos enviados: ${row.id} (${session.id})`)
}
