'use client'

export interface MetaPurchasePayload {
  sessionId: string
  value: number
  currency: string
  contentName: string
}

type FbqFn = (...args: unknown[]) => void

const DEFAULT_PURCHASE_STORAGE_PREFIX = 'meta_pixel_purchase:'
const LEGACY_REAGENDAMIENTO_PREFIX = 'meta_pixel_purchase_reagendamiento:'

// Respaldo en memoria si sessionStorage está bloqueado en el navegador.
const firedPurchaseSessionIds = new Set<string>()

function getFbq(): FbqFn | null {
  if (typeof window === 'undefined') return null
  const fn = (window as unknown as { fbq?: unknown }).fbq
  return typeof fn === 'function' ? (fn as FbqFn) : null
}

/**
 * Dispara un evento estándar de Meta Pixel de forma segura.
 * Si el script afterInteractive aún no cargó, reintenta brevemente.
 */
export function trackMetaEvent(
  eventName: string,
  params?: Record<string, unknown>,
): void {
  if (typeof window === 'undefined') return

  const dispatch = (): boolean => {
    const fbq = getFbq()
    if (!fbq) return false
    if (params) fbq('track', eventName, params)
    else fbq('track', eventName)
    return true
  }

  if (dispatch()) return

  let intentos = 0
  const timer = window.setInterval(() => {
    intentos += 1
    if (dispatch() || intentos >= 20) {
      window.clearInterval(timer)
    }
  }, 150)
}

/**
 * Dispara Meta Pixel `Purchase` una sola vez por `sessionId` verificado en servidor.
 * Devuelve una función de limpieza para usar dentro de `useEffect`.
 */
export function trackMetaPurchaseOnce(
  payload: MetaPurchasePayload | null | undefined,
): () => void {
  if (typeof window === 'undefined' || !payload) return () => {}

  const { sessionId, value, currency, contentName } = payload
  if (!sessionId || !Number.isFinite(value) || value <= 0) return () => {}

  if (firedPurchaseSessionIds.has(sessionId)) return () => {}

  const storageKey = `${DEFAULT_PURCHASE_STORAGE_PREFIX}${sessionId}`
  const legacyKey = `${LEGACY_REAGENDAMIENTO_PREFIX}${sessionId}`

  try {
    if (
      window.sessionStorage.getItem(storageKey) === '1' ||
      window.sessionStorage.getItem(legacyKey) === '1'
    ) {
      firedPurchaseSessionIds.add(sessionId)
      return () => {}
    }
  } catch {
    // Si sessionStorage está bloqueado, el Set en memoria evita duplicados en la sesión.
  }

  const intentarDisparar = (): boolean => {
    if (firedPurchaseSessionIds.has(sessionId)) return true
    const fbq = getFbq()
    if (!fbq) return false

    firedPurchaseSessionIds.add(sessionId)
    try {
      window.sessionStorage.setItem(storageKey, '1')
    } catch {
      // noop
    }

    fbq('track', 'Purchase', {
      value,
      currency: (currency || 'AUD').toUpperCase(),
      content_name: contentName,
    })
    return true
  }

  if (intentarDisparar()) return () => {}

  let intentos = 0
  const timer = window.setInterval(() => {
    intentos += 1
    if (intentarDisparar() || intentos >= 35) {
      window.clearInterval(timer)
    }
  }, 150)

  return () => window.clearInterval(timer)
}
