'use client'
import { motion } from 'framer-motion'
import type { Fase, Paso } from '@/lib/lab/guias'

function Flecha() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="#CBFD0E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className="h-7 w-7 shrink-0 rotate-90 lg:rotate-0" aria-hidden="true">
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  )
}

export default function MapaFases({ fases, pasos }: { fases: Fase[]; pasos: Paso[] }) {
  return (
    <nav aria-label="Mapa de fases" className="mx-auto max-w-6xl px-6">
      <p className="mb-6 text-center font-monument text-[11px] font-bold tracking-[0.3em] text-white/60">EL MAPA</p>
      <ol className="flex flex-col items-stretch gap-2 lg:flex-row lg:items-center lg:gap-3">
        {fases.map((fase, i) => {
          const primero = pasos.find((p) => p.fase === fase.id)
          return (
            <li key={fase.id} className="flex flex-col items-center gap-2 lg:flex-1 lg:flex-row lg:gap-3">
              <motion.a
                href={primero ? `#paso-${primero.numero}` : '#'}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="group flex w-full flex-1 items-center gap-4 rounded-2xl border border-white/20 bg-white/[0.07] p-4 transition-colors hover:border-[#CBFD0E] hover:bg-white/[0.12] lg:h-full lg:flex-col lg:items-start lg:gap-3 lg:p-5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#CBFD0E] font-monument text-sm font-black text-[#1B0B4A]">
                  {i + 1}
                </span>
                <span className="font-funnel text-base font-semibold leading-snug text-white">{fase.nombre}</span>
              </motion.a>
              {i < fases.length - 1 && <Flecha />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
