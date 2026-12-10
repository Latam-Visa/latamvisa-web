"use client"

import { useEffect } from 'react'
import { useCarrito } from '../_components/Carrito'
import { trackMetaPurchaseOnce, type MetaPurchasePayload } from '@/lib/meta-pixel'

// El pago ya salió bien: vacía el carrito y registra Purchase verificado una sola vez.
export function VaciarCarrito({
  purchaseTracking,
}: {
  purchaseTracking: MetaPurchasePayload | null
}) {
  const { listo, vaciar } = useCarrito()
  // Espera a que el carrito se lea del navegador; si no, la lectura lo volvería a llenar.
  useEffect(() => { if (listo) vaciar() }, [listo, vaciar])
  useEffect(() => trackMetaPurchaseOnce(purchaseTracking), [purchaseTracking])
  return null
}
