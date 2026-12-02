"use client"

import Image from 'next/image'
import { useState } from 'react'

// Galería con selector de vista y lupa al pasar el cursor (solo con mouse).
export function GaleriaVistas({ images, vistas, name }: { images: string[]; vistas: string[]; name: string }) {
  const [actual, setActual] = useState(0)
  const [origen, setOrigen] = useState('50% 50%')

  const mover = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setOrigen(`${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}% ${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
  }

  return (
    <div className="min-w-0">
      <div onMouseMove={mover}
        className="group relative aspect-square cursor-default overflow-hidden [@media(hover:hover)]:cursor-zoom-in">
        {images.map((src, i) => (
          <Image key={src} src={src} alt={`${name} — ${vistas[i] ?? `foto ${i + 1}`}`} fill unoptimized
            sizes="(min-width: 1024px) 60vw, 100vw" priority={i === 0}
            style={{ transformOrigin: origen }}
            className={`object-contain transition-[opacity,transform] duration-300 [@media(hover:hover)]:group-hover:scale-[2.2] ${i === actual ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />
        ))}
      </div>
      <div role="group" aria-label="Vistas del producto" className="flex gap-6 border-t border-black/15 px-4 pt-3 lg:px-0">
        {images.map((_, i) => (
          <button key={i} onClick={() => setActual(i)} aria-pressed={i === actual}
            className={`pb-2 text-[12px] font-bold uppercase tracking-[0.15em] ${i === actual ? 'border-b border-black text-black' : 'text-black/45'}`}>
            {vistas[i] ?? `Foto ${i + 1}`}
          </button>
        ))}
      </div>
      <p className="mt-2 hidden px-4 text-[11px] text-black/45 [@media(hover:hover)]:block lg:px-0">Pasa el cursor sobre la imagen para ver el detalle del estampado.</p>
    </div>
  )
}
