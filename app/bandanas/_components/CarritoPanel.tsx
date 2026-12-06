"use client"

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ShoppingBag, X } from 'lucide-react'
import { MAX_CANTIDAD, VENTA_ABIERTA, precio } from '@/lib/bandanas/config'
import { costoEnvio } from '@/lib/bandanas/envio'
import { startLenis, stopLenis } from '@/lib/lenis'
import { useCarrito } from './Carrito'

// Cajón lateral del carrito (blanco, como las páginas de producto).
export function CarritoPanel() {
  const { lineas, cantidad, subtotal, abierto, cerrar, cambiar, quitar } = useCarrito()
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  // Escape cierra; con el cajón abierto la página de atrás no se desplaza.
  useEffect(() => {
    if (!abierto) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar() }
    window.addEventListener('keydown', tecla)
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    stopLenis() // el scroll suave de la página no debe moverse detrás del cajón
    return () => { window.removeEventListener('keydown', tecla); document.body.style.overflow = antes; startLenis() }
  }, [abierto, cerrar])

  // Al volver con "atrás" desde Stripe el navegador restaura la página tal cual.
  useEffect(() => {
    const volver = () => setCargando(false)
    window.addEventListener('pageshow', volver)
    return () => window.removeEventListener('pageshow', volver)
  }, [])

  async function pagar() {
    setCargando(true)
    setError('')
    try {
      const r = await fetch('/api/bandanas/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: lineas.map((l) => ({ productId: l.productId, quantity: l.quantity })) }),
      })
      const data = await r.json()
      if (!r.ok || !data.url) throw new Error(data.error)
      window.location.href = data.url
    } catch (e) {
      setError((e as Error).message || 'No pudimos abrir el pago. Intenta de nuevo.')
      setCargando(false)
    }
  }

  const envio = costoEnvio(cantidad)
  const paso = 'h-9 w-9 text-lg disabled:opacity-30'
  return (
    <div className={`fixed inset-0 z-50 font-nosifer [font-synthesis:none] ${abierto ? '' : 'pointer-events-none invisible'} transition-[visibility] duration-300`} aria-hidden={!abierto}>
      <button aria-label="Cerrar el carrito" tabIndex={abierto ? 0 : -1} onClick={cerrar}
        className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${abierto ? 'opacity-100' : 'opacity-0'}`} />
      <aside role="dialog" aria-modal="true" aria-label="Tu carrito"
        className={`absolute right-0 top-0 flex h-full w-full max-w-[420px] flex-col bg-white text-[#111317] transition-transform duration-300 ease-out motion-reduce:transition-none ${abierto ? 'translate-x-0' : 'translate-x-full'}`}>
        <header className="flex items-center justify-between border-b border-[#E6E5DF] px-5 py-4">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em]">Tu carrito {cantidad > 0 && <span className="text-[#111317]/50">({cantidad})</span>}</h2>
          <button onClick={cerrar} aria-label="Cerrar" className="flex h-9 w-9 items-center justify-center hover:bg-[#F5F3EC]"><X className="h-5 w-5" /></button>
        </header>

        {lineas.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <ShoppingBag className="h-8 w-8 text-[#111317]/30" />
            <p className="mt-4 text-[15px] font-semibold">Tu carrito está vacío</p>
            <p className="mt-1 text-[13px] text-[#111317]/60">Agrega algo desde la tienda.</p>
            <Link href="/bandanas#disenos" onClick={cerrar} className="mt-6 border border-[#111317] px-5 py-3 text-[12px] font-semibold uppercase tracking-[0.14em] hover:bg-[#111317] hover:text-white">Ver los diseños</Link>
          </div>
        ) : (
          <>
            <ul data-lenis-prevent className="flex-1 divide-y divide-[#E6E5DF] overflow-y-auto px-5">
              {lineas.map((l) => (
                <li key={l.productId} className="flex gap-4 py-5">
                  <Link href={`/bandanas/${l.slug}`} onClick={cerrar} className="relative h-20 w-20 shrink-0 border border-[#E6E5DF] bg-[#F5F3EC]">
                    {l.image && <Image src={l.image} alt={l.name} fill unoptimized sizes="80px" className="object-contain" />}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/bandanas/${l.slug}`} onClick={cerrar} className="text-[14px] font-semibold leading-snug hover:underline">{l.name}</Link>
                      <button onClick={() => quitar(l.productId)} aria-label={`Quitar ${l.name}`} className="shrink-0 text-[12px] text-[#111317]/55 underline underline-offset-4 hover:text-[#111317]">Quitar</button>
                    </div>
                    <p className="mt-1 text-[13px] text-[#111317]/60">{precio(l.price)}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center border border-[#111317]">
                        <button className={paso} disabled={l.quantity <= 1} onClick={() => cambiar(l.productId, l.quantity - 1)} aria-label="Quitar una">−</button>
                        <span aria-live="polite" className="w-8 text-center text-[14px] font-semibold">{l.quantity}</span>
                        <button className={paso} disabled={l.quantity >= MAX_CANTIDAD} onClick={() => cambiar(l.productId, l.quantity + 1)} aria-label="Agregar una">+</button>
                      </div>
                      <p className="text-[14px] font-semibold">{precio(l.price * l.quantity)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <footer className="border-t border-[#E6E5DF] px-5 py-5">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] font-semibold uppercase tracking-[0.14em]">Subtotal</span>
                <span className="text-[15px] font-semibold">{precio(subtotal)}</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between text-[#111317]/70">
                <span className="text-[13px] uppercase tracking-[0.14em]">Envío (aprox.)</span>
                <span className="text-[14px]">{precio(envio)}</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between border-t border-[#E6E5DF] pt-2">
                <span className="text-[13px] font-semibold uppercase tracking-[0.14em]">Total</span>
                <span className="text-[18px] font-semibold">{precio(subtotal + envio)}</span>
              </div>
              <p className="mt-1 text-[12px] text-[#111317]/55">El envío depende del tamaño del pedido (sobre de Australia Post), solo dentro de Australia.</p>
              <button onClick={pagar} disabled={!VENTA_ABIERTA || cargando}
                className="mt-4 flex w-full items-center justify-between whitespace-nowrap bg-[#111317] px-5 py-4 text-[14px] font-semibold uppercase tracking-[0.1em] text-white disabled:bg-[#111317]/40">
                <span>{!VENTA_ABIERTA ? 'Preventa abre pronto' : cargando ? 'Abriendo pago…' : 'Ir a pagar'}</span>
                {VENTA_ABIERTA && <span>{precio(subtotal + envio)}</span>}
              </button>
              <p className="mt-3 text-[12px] text-[#111317]/55">Pago seguro con Stripe. Si no se produce tu pedido, te devolvemos el 100%.</p>
              {error && <p role="alert" className="mt-3 text-[13px] font-semibold text-red-700">{error}</p>}
            </footer>
          </>
        )}
      </aside>
    </div>
  )
}

// Ícono del encabezado: abre el carrito y muestra cuántas unidades hay.
export function CarritoBoton() {
  const { cantidad, abrir } = useCarrito()
  const [montado, setMontado] = useState(false)
  useEffect(() => setMontado(true), [])
  return (
    <button onClick={abrir} aria-label={`Abrir el carrito${montado && cantidad ? `, ${cantidad} producto(s)` : ''}`}
      className="relative flex h-10 w-10 items-center justify-center text-[#F5F1E6] hover:text-white">
      <ShoppingBag className="h-[18px] w-[18px]" />
      {montado && cantidad > 0 && (
        <span className="absolute right-0 top-0 flex h-[16px] min-w-[16px] items-center justify-center bg-[#C8FF00] px-1 text-[10px] font-bold leading-none text-black">{cantidad}</span>
      )}
    </button>
  )
}
