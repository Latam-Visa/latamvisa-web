import {
  obtenerPurchaseTrackingReagendamiento,
  obtenerPurchaseTrackingStripe,
} from '@/lib/stripe/purchase-tracking'
import GraciasClient from './GraciasClient'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

function firstParam(value: string | string[] | undefined): string | null {
  if (typeof value === 'string') return value
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0]
  return null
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
    ? await obtenerPurchaseTrackingReagendamiento(sessionId)
    : await obtenerPurchaseTrackingStripe(sessionId)

  return (
    <GraciasClient
      esReagendamiento={esReagendamiento}
      purchaseTracking={purchaseTracking}
    />
  )
}
