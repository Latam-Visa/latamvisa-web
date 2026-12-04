"use client"

import { useEffect } from 'react'
import { useCarrito } from '../_components/Carrito'

// El pago ya salió bien: el carrito queda vacío.
export function VaciarCarrito() {
  const { listo, vaciar } = useCarrito()
  // Espera a que el carrito se lea del navegador; si no, la lectura lo volvería a llenar.
  useEffect(() => { if (listo) vaciar() }, [listo, vaciar])
  return null
}
