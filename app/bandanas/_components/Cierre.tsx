"use client"

import { scrollToId } from '@/lib/lenis'

// Último tramo: vuelve a negro, con el lima de la marca.
export function Cierre() {
  return (
    <section aria-label="Más diseños pronto" className="bg-[#00502A] px-5 py-[14vw] text-center sm:py-[8vw]">
      <p className="text-[9vw] leading-[1.05] text-[#C8FF00] sm:text-[6vw]">MÁS DISEÑOS PRONTO</p>
      <p className="mx-auto mt-6 max-w-[520px] text-[12px] leading-relaxed text-[#F5F1E6]/70">
        Cada bandana es una edición limitada de LATAM VISA × NOCTIVE.
      </p>
      <button onClick={() => scrollToId('inicio')}
        className="mt-8 rounded-full border border-[#F5F1E6]/60 px-6 py-3 text-[12px] uppercase tracking-[0.16em] text-[#F5F1E6] transition-colors hover:bg-[#C8FF00] hover:text-black">
        Volver arriba
      </button>
    </section>
  )
}
