'use client'
import Link from 'next/link'
import { motion } from 'framer-motion'
import type { Guia } from '@/lib/lab/guias'

export function GuiaCard({ guia, indice }: { guia: Guia; indice: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: indice * 0.08, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link
        href={`/lab/${guia.slug}`}
        className="group flex h-full flex-col rounded-3xl border border-[#CBFD0E]/40 bg-white/[0.07] p-7 transition-colors duration-300 hover:border-[#CBFD0E] hover:bg-white/[0.11]"
      >
        <span className="w-fit rounded-full bg-[#CBFD0E] px-3 py-1 font-monument text-[10px] font-bold tracking-widest text-[#1B0B4A]">
          GUÍA
        </span>
        <h2 className="mt-6 font-monument text-xl font-black leading-snug text-white md:text-2xl">{guia.titulo}</h2>
        <p className="mt-4 flex-1 font-funnel text-base leading-relaxed text-white/75">{guia.subtitulo}</p>
        <div className="mt-6 flex items-center justify-between font-funnel text-sm text-white/70">
          <span>{guia.lectura} · {guia.nivel}</span>
          <span className="font-semibold text-[#CBFD0E] transition-transform duration-300 group-hover:translate-x-1">Leer guía →</span>
        </div>
      </Link>
    </motion.div>
  )
}

export function ProximamenteCard({ indice }: { indice: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: indice * 0.08, ease: [0.16, 1, 0.3, 1] }}
      className="flex h-full flex-col justify-between rounded-3xl border border-dashed border-white/25 bg-white/[0.03] p-7"
    >
      <span className="w-fit rounded-full border border-white/30 px-3 py-1 font-monument text-[10px] font-bold tracking-widest text-white/70">
        PRÓXIMAMENTE
      </span>
      <p className="mt-10 font-funnel text-base leading-relaxed text-white/60">
        Estamos preparando la siguiente guía. Vuelve pronto.
      </p>
    </motion.div>
  )
}
