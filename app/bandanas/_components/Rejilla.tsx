"use client"

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '@/lib/lenis'
import { precio, type Bandana } from '@/lib/bandanas/config'

/* Todos los diseños a la vista, en una rejilla de líneas finas (idea tomada de
   santalarch.com). Cada foto aparece como una rendija horizontal que se abre
   hacia arriba y abajo mientras se hace scroll, una columna después de otra. */
export function Rejilla({ productos }: { productos: Bandana[] }) {
  const celdas = useRef<(HTMLAnchorElement | null)[]>([])
  const total = String(productos.length).padStart(2, '0')

  useEffect(() => {
    const quieto = prefersReducedMotion()
    let cuadro = 0
    const calcular = () => {
      cuadro = 0
      const vh = window.innerHeight
      celdas.current.forEach((el, i) => {
        if (!el) return
        if (quieto) { el.style.setProperty('--r', '1'); return }
        const top = el.getBoundingClientRect().top
        const retraso = (i % 3) * 0.08 // las columnas se abren una tras otra
        const r = Math.min(1, Math.max(0, (vh * 0.95 - top) / (vh * 0.5) - retraso))
        el.style.setProperty('--r', r.toFixed(3))
      })
    }
    const pedir = () => { if (!cuadro) cuadro = requestAnimationFrame(calcular) }
    calcular()
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    return () => {
      if (cuadro) cancelAnimationFrame(cuadro)
      window.removeEventListener('scroll', pedir)
      window.removeEventListener('resize', pedir)
    }
  }, [productos.length])

  return (
    <div className="mx-auto w-full max-w-[1100px]">
      <div className="flex items-baseline justify-between border-b border-black/20 pb-3 text-[11px] uppercase tracking-[0.2em] text-black/60">
        <span>La colección</span>
        <span>{total} diseños</span>
      </div>
      <div className="grid grid-cols-2 gap-px bg-black/15 sm:grid-cols-3">
        {productos.map((p, i) => (
          <Link key={p.id} href={`/bandanas/${p.slug}`} ref={(el) => { celdas.current[i] = el }}
            aria-label={`${p.name}, ${precio(p.price_aud)}`}
            style={{ '--r': 1 } as React.CSSProperties}
            className="group relative block bg-white p-3 sm:p-5">
            <div className="flex items-baseline justify-between text-[10px] uppercase tracking-[0.2em] text-black/50">
              <span>{String(i + 1).padStart(2, '0')}</span>
              <span>/ {total}</span>
            </div>
            <div className="relative mt-3 aspect-square w-full overflow-hidden [clip-path:inset(calc((1_-_max(var(--r),0.012))*50%)_0)] sm:mt-4">
              {p.images[0] ? (
                <Image src={p.images[0]} alt="" fill unoptimized sizes="(min-width: 640px) 360px, 50vw"
                  className="object-contain transition-transform duration-500 ease-out [transform:scale(calc(1.18_-_0.18*var(--r)))] group-hover:scale-[1.06]" />
              ) : (
                <span className="flex h-full items-center justify-center text-xs text-black/40">Foto pronto</span>
              )}
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2 sm:mt-4">
              <p className="text-[12px] leading-tight sm:text-[15px]">{p.name}</p>
              <p className="whitespace-nowrap text-[11px] text-black/60 sm:text-[13px]">{precio(p.price_aud)}</p>
            </div>
            <span className="mt-2 inline-block h-[2px] w-0 bg-black transition-all duration-300 group-hover:w-full" />
          </Link>
        ))}
      </div>
    </div>
  )
}
