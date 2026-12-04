"use client"

import { useState } from 'react'
import { ENVIO_AUD, MAX_CANTIDAD, precio, type Bandana } from '@/lib/bandanas/config'
import { useCarrito } from '../_components/Carrito'

// Cantidad + "Agregar al carrito". Al agregar se abre el cajón del carrito.
export function AgregarAlCarrito({ p }: { p: Bandana }) {
  const { agregar, abrir } = useCarrito()
  const [cantidad, setCantidad] = useState(1)
  const [error, setError] = useState('')

  function agregarYAbrir() {
    const r = agregar({ productId: p.id, slug: p.slug, name: p.name, price: Number(p.price_aud), image: p.images[0] ?? null }, cantidad)
    if (!r.ok) { setError(r.mensaje || 'No pudimos agregarlo.'); return }
    setError('')
    setCantidad(1)
    abrir()
  }

  const paso = 'h-12 w-12 text-xl disabled:opacity-30'
  return (
    <div className="mt-6">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-bold uppercase tracking-[0.15em]">Cantidad</span>
        <div className="flex items-center border border-black">
          <button className={paso} disabled={cantidad <= 1} onClick={() => setCantidad(cantidad - 1)} aria-label="Quitar una">−</button>
          <span aria-live="polite" className="w-10 text-center font-bold">{cantidad}</span>
          <button className={paso} disabled={cantidad >= MAX_CANTIDAD} onClick={() => setCantidad(cantidad + 1)} aria-label="Agregar una">+</button>
        </div>
      </div>
      <button onClick={agregarYAbrir}
        className="mt-5 flex w-full items-center justify-between bg-black px-6 py-4 text-[15px] font-bold uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#222]">
        <span>Agregar al carrito</span>
        <span>{precio(Number(p.price_aud) * cantidad)}</span>
      </button>
      <p className="mt-3 text-[12px] text-black/60">
        {ENVIO_AUD === null ? 'Envío aparte, solo dentro de Australia.' : `Envío ${ENVIO_AUD === 0 ? 'gratis' : precio(ENVIO_AUD)} (aparte), solo dentro de Australia.`} Pago seguro con Stripe.
      </p>
      {error && <p role="alert" className="mt-3 text-sm font-bold text-red-700">{error}</p>}
    </div>
  )
}
