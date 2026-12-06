import { supabaseAdmin } from '@/lib/supabase/admin'
import GraciasClient, { type PurchaseTrackingData } from './GraciasClient'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

const STRIPE_SESSION_ID_RE = /^cs_(test|live)_[a-zA-Z0-9]+$/

function firstParam(value: string | string[] | undefined): string | null {
  if (typeof value === 'string') return value
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0]
  return null
}

async function obtenerMontoReagendamiento(
  sessionId: string | null,
): Promise<PurchaseTrackingData | null> {
  if (!sessionId || !STRIPE_SESSION_ID_RE.test(sessionId)) return null

  try {
    const { data, error } = await supabaseAdmin
      .from('reagendamientos')
      .select('monto_aud')
      .eq('stripe_session_id', sessionId)
      .maybeSingle()

    if (error || !data) return null
    const montoAud = Number(data.monto_aud)
    if (!Number.isFinite(montoAud) || montoAud <= 0) return null

    return { sessionId, value: montoAud }
  } catch (err) {
    console.error('[GRACIAS] Error leyendo monto de reagendamiento:', err)
    return null
  }
}

export default async function GraciasPage({
  searchParams,
}: {
  searchParams?: { tipo?: string | string[]; session_id?: string | string[] }
}) {
  const tipo = firstParam(searchParams?.tipo)
  const sessionId = firstParam(searchParams?.session_id)
  const esReagendamiento = tipo === 'reagendamiento'

  const purchaseTracking = esReagendamiento
    ? await obtenerMontoReagendamiento(sessionId)
    : null

  return (
    <GraciasClient
      esReagendamiento={esReagendamiento}
      purchaseTracking={purchaseTracking}
    />
  )
}
