"use client"

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '@/lib/lenis'
import { precio, type Bandana } from '@/lib/bandanas/config'

const PASO = 17 // grados entre un diseño y el siguiente
const UMBRAL_ARRASTRE = 6 // px; menos que esto cuenta como clic

// Diseños en abanico curvo: el del centro es el grande. Se arrastra, se usan las
// flechas del teclado o se toca un lado. Las transformaciones se escriben directo
// en cada tarjeta (sin re-render por fotograma).
export function Abanico({ productos }: { productos: Bandana[] }) {
  const caja = useRef<HTMLDivElement>(null)
  const tarjetas = useRef<(HTMLAnchorElement | null)[]>([])
  const estado = useRef({ pos: 0, meta: 0, ancho: 320, radio: 800, arrastrando: false, movido: 0, ultimoX: 0, velocidad: 0, cuadro: 0 })
  const [indice, setIndice] = useState(0)
  const [alto, setAlto] = useState(460)
  const n = productos.length

  const pintar = useCallback(() => {
    const e = estado.current
    tarjetas.current.forEach((el, i) => {
      if (!el) return
      const d = i - e.pos
      const lejos = Math.abs(d)
      const escala = 1 - Math.min(lejos, 1) * 0.18
      el.style.transformOrigin = `50% ${e.ancho / 2 + e.radio}px`
      el.style.transform = `rotate(${d * PASO}deg) scale(${escala})`
      el.style.opacity = String(Math.max(0, 1 - Math.max(0, lejos - 2) * 1.2))
      el.style.zIndex = String(100 - Math.round(lejos * 10))
      el.style.pointerEvents = lejos > 2.6 ? 'none' : 'auto'
    })
    const r = Math.max(0, Math.min(n - 1, Math.round(e.pos)))
    setIndice((antes) => (antes === r ? antes : r))
  }, [n])

  const animar = useCallback(() => {
    const e = estado.current
    if (e.cuadro) return
    const paso = () => {
      e.cuadro = 0
      if (e.arrastrando) return
      const falta = e.meta - e.pos
      if (Math.abs(falta) < 0.002 || prefersReducedMotion()) {
        e.pos = e.meta
        pintar()
        return
      }
      e.pos += falta * 0.14
      pintar()
      e.cuadro = requestAnimationFrame(paso)
    }
    e.cuadro = requestAnimationFrame(paso)
  }, [pintar])

  const ir = useCallback((i: number) => {
    estado.current.meta = Math.max(0, Math.min(n - 1, i))
    animar()
  }, [n, animar])

  // Medidas según el ancho disponible.
  useEffect(() => {
    const medir = () => {
      const w = caja.current?.clientWidth ?? 1000
      const ancho = Math.round(Math.min(360, w * 0.62))
      const radio = Math.round(ancho * 2.6)
      const e = estado.current
      e.ancho = ancho
      e.radio = radio
      const caida = radio * (1 - Math.cos((2 * PASO * Math.PI) / 180))
      setAlto(Math.round(ancho * 1.25 + caida))
      tarjetas.current.forEach((el) => { if (el) { el.style.width = `${ancho}px`; el.style.height = `${ancho}px`; el.style.marginLeft = `${-ancho / 2}px` } })
      pintar()
    }
    medir()
    const ojo = new ResizeObserver(medir)
    if (caja.current) ojo.observe(caja.current)
    return () => { ojo.disconnect(); if (estado.current.cuadro) cancelAnimationFrame(estado.current.cuadro) }
  }, [pintar, n])

  function abajo(ev: React.PointerEvent) {
    const e = estado.current
    e.arrastrando = true
    e.movido = 0
    e.ultimoX = ev.clientX
    e.velocidad = 0
  }
  function mueve(ev: React.PointerEvent) {
    const e = estado.current
    if (!e.arrastrando) return
    const dx = ev.clientX - e.ultimoX
    e.ultimoX = ev.clientX
    e.movido += Math.abs(dx)
    if (e.movido < UMBRAL_ARRASTRE) return
    // Un diseño de distancia ≈ 0.72 del ancho de la tarjeta.
    const delta = -dx / (e.ancho * 0.72)
    e.velocidad = delta
    e.pos = Math.max(-0.4, Math.min(n - 1 + 0.4, e.pos + delta))
    pintar()
  }
  function suelta() {
    const e = estado.current
    if (!e.arrastrando) return
    e.arrastrando = false
    e.meta = Math.max(0, Math.min(n - 1, Math.round(e.pos + e.velocidad * 6)))
    animar()
  }
  function teclas(ev: React.KeyboardEvent) {
    if (ev.key === 'ArrowRight') { ev.preventDefault(); ir(Math.round(estado.current.meta) + 1) }
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); ir(Math.round(estado.current.meta) - 1) }
  }
  // Un arrastre no debe abrir el producto; tocar un diseño de lado lo trae al centro.
  function clic(ev: React.MouseEvent, i: number) {
    const e = estado.current
    if (e.movido >= UMBRAL_ARRASTRE) { ev.preventDefault(); return }
    if (i !== Math.round(e.meta)) { ev.preventDefault(); ir(i) }
  }

  if (n === 0) return <p className="py-20 text-center text-sm uppercase tracking-[0.2em]">Los diseños llegan pronto</p>
  const actual = productos[indice] ?? productos[0]

  return (
    <div>
      <div ref={caja} role="group" aria-roledescription="carrusel" aria-label="Diseños de bandanas" tabIndex={0} onKeyDown={teclas}
        onPointerDown={abajo} onPointerMove={mueve} onPointerUp={suelta} onPointerCancel={suelta} onPointerLeave={suelta}
        style={{ height: alto }}
        className="relative mx-auto w-full max-w-[1100px] cursor-grab touch-pan-y select-none overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-black active:cursor-grabbing">
        {productos.map((p, i) => (
          <Link key={p.id} href={`/bandanas/${p.slug}`} draggable={false} onClick={(ev) => clic(ev, i)}
            ref={(el) => { tarjetas.current[i] = el }} aria-label={`${p.name}, ${precio(p.price_aud)}`}
            className="absolute left-1/2 top-0 block will-change-transform">
            <div className="relative h-full w-full overflow-hidden rounded-[4%] bg-[#E8E4DA] shadow-[0_20px_44px_rgba(0,0,0,0.22)]">
              {p.images[0] ? (
                <Image src={p.images[0]} alt="" fill unoptimized draggable={false} sizes="360px" className="object-contain" />
              ) : (
                <span className="flex h-full items-center justify-center text-xs text-black/40">Foto pronto</span>
              )}
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-2 text-center">
        <p aria-live="polite" className="text-[16px] leading-snug sm:text-[20px]">{actual.name}</p>
        <p className="mt-1 text-[14px]">{precio(actual.price_aud)}</p>
        <Link href={`/bandanas/${actual.slug}`}
          className="mt-4 inline-block rounded-full bg-black px-6 py-3 text-[12px] uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#C8FF00] hover:text-black">
          Ver bandana
        </Link>
        <p className="mt-6 text-[11px] uppercase tracking-[0.2em] text-black/55">
          <span className="hidden sm:inline">Click y arrastra para explorar</span>
          <span className="sm:hidden">Desliza para explorar</span>
        </p>
      </div>
    </div>
  )
}
