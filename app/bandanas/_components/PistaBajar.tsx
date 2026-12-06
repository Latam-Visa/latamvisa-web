"use client"

import { ArrowDown } from 'lucide-react'
import { scrollToId } from '@/lib/lenis'

// "Baja para descubrir": lleva suavemente al titular.
export function PistaBajar() {
  return (
    <button onClick={() => scrollToId('titular')} aria-label="Bajar para descubrir las bandanas"
      className="group mx-auto mt-8 flex flex-col items-center gap-2 pb-10 text-[11px] uppercase tracking-[0.22em] text-[#F5F1E6]/70 transition-colors hover:text-[#C8FF00] sm:mt-12">
      <span>Baja para descubrir</span>
      <span className="flex h-10 w-6 items-start justify-center rounded-full border border-current pt-2">
        <ArrowDown className="h-3.5 w-3.5 animate-bounce motion-reduce:animate-none" />
      </span>
    </button>
  )
}
