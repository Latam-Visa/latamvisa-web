import Stripe from 'stripe'
import { supabaseAdmin } from '@/lib/supabase/admin'
import type { MetaPurchasePayload } from '@/lib/meta-pixel'

export const STRIPE_SESSION_ID_RE = /^cs_(test|live)_[a-zA-Z0-9]+$/

const DESTINO_CONTENT_NAMES: Record<string, string> = {
  'reagendamiento-usa': 'Reagendamiento cita Visa USA',
  usa: 'Visa Turismo USA',
  canada: 'Visa Turismo Canadá',
  australia: 'Visa Turismo Australia',
  uk: 'Visa Turismo Reino Unido',
  nz: 'Visa Turismo Nueva Zelanda',
  japon: 'Visa Turismo Japón',
}

export function esStripeSessionIdValido(sessionId: string | null | undefined): sessionId is string {
  return typeof sessionId === 'string' && STRIPE_SESSION_ID_RE.test(sessionId)
}

export function resolverContentNameDesdeMetadata(
  metadata?: Record<string, string | null | undefined> | null,
  fallback = 'Servicio LATAM VISA',
): string {
  if (!metadata) return fallback
  if (metadata.tipo === 'bandana') return 'Bandanas Noche Latina'
  const destino = typeof metadata.destino === 'string' ? metadata.destino.trim().toLowerCase() : ''
  if (destino && DESTINO_CONTENT_NAMES[destino]) {
    return DESTINO_CONTENT_NAMES[destino]
  }
  return fallback
}

export function construirPurchaseDesdeStripeSession(
  session: {
    id?: string | null
    payment_status?: string | null
    amount_total?: number | null
    currency?: string | null
    metadata?: Record<string, string> | null
  },
  fallbackContentName = 'Servicio LATAM VISA',
): MetaPurchasePayload | null {
  if (!esStripeSessionIdValido(session.id)) return null
  if (session.payment_status !== 'paid') return null
  if (typeof session.amount_total !== 'number' || !Number.isFinite(session.amount_total) || session.amount_total <= 0) {
    return null
  }

  const value = Math.round(session.amount_total) / 100
  if (!Number.isFinite(value) || value <= 0) return null

  return {
    sessionId: session.id,
    value,
    currency: (session.currency || 'aud').toUpperCase(),
    contentName: resolverContentNameDesdeMetadata(session.metadata, fallbackContentName),
  }
}

export async function obtenerPurchaseTrackingReagendamiento(
  sessionId: string | null,
): Promise<MetaPurchasePayload | null> {
  if (!esStripeSessionIdValido(sessionId)) return null

  try {
    const { data, error } = await supabaseAdmin
      .from('reagendamientos')
      .select('monto_aud')
      .eq('stripe_session_id', sessionId)
      .maybeSingle()

    if (!error && data) {
      const montoAud = Number(data.monto_aud)
      if (Number.isFinite(montoAud) && montoAud > 0) {
        return {
          sessionId,
          value: montoAud,
          currency: 'AUD',
          contentName: 'Reagendamiento cita Visa USA',
        }
      }
    }
  } catch (err) {
    console.error('[TRACKING] Error leyendo monto de reagendamiento:', err)
  }

  return null
}

export async function obtenerPurchaseTrackingStripe(
  sessionId: string | null,
  fallbackContentName = 'Servicio LATAM VISA',
): Promise<MetaPurchasePayload | null> {
  if (!esStripeSessionIdValido(sessionId)) return null
  const stripeSecret = process.env.STRIPE_SECRET_KEY
  if (!stripeSecret) return null

  try {
    const stripe = new Stripe(stripeSecret)
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    return construirPurchaseDesdeStripeSession(session, fallbackContentName)
  } catch (err) {
    console.error('[TRACKING] Error consultando Stripe Checkout Session:', err)
    return null
  }
}

export async function obtenerPurchaseTrackingBandanas(
  sessionId: string | null,
): Promise<MetaPurchasePayload | null> {
  if (!esStripeSessionIdValido(sessionId)) return null

  try {
    const { data, error } = await supabaseAdmin
      .from('bandana_orders')
      .select('amount_aud')
      .eq('stripe_session_id', sessionId)
      .maybeSingle()

    if (!error && data) {
      const amountAud = Number(data.amount_aud)
      if (Number.isFinite(amountAud) && amountAud > 0) {
        return {
          sessionId,
          value: amountAud,
          currency: 'AUD',
          contentName: 'Bandanas Noche Latina',
        }
      }
    }
  } catch (err) {
    console.error('[TRACKING] Error leyendo monto de bandana_orders:', err)
  }

  // Fallback si el usuario llega a /bandanas/gracias antes de que procese el webhook.
  const desdeStripe = await obtenerPurchaseTrackingStripe(sessionId, 'Bandanas Noche Latina')
  if (!desdeStripe || desdeStripe.contentName !== 'Bandanas Noche Latina') return null
  return desdeStripe
}
