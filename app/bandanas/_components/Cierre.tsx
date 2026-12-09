"use client"

import { scrollToId } from '@/lib/lenis'

// Último tramo: vuelve a negro, con el lima de la marca.
export function Cierre() {
  return (
    <section aria-label="Más diseños pronto" className="bg-white px-5 py-[14vw] text-center sm:py-[8vw]">
      <p className="text-[9vw] leading-[1.05] text-black sm:text-[6vw]">MÁS DISEÑOS <span className="text-[#0A7A2F]">PRONTO</span></p>
      <p className="mx-auto mt-6 max-w-[520px] text-[12px] leading-relaxed text-black/65">
        Cada bandana es una edición limitada de LATAM VISA × NOCTIVE.
      </p>
      <button onClick={() => scrollToId('inicio')}
        className="mt-8 rounded-full border border-black px-6 py-3 text-[12px] uppercase tracking-[0.16em] text-black transition-colors hover:bg-[#D3FF24]">
        Volver arriba
      </button>
    </section>
  )
}
