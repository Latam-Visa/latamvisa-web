'use client'
import { motion } from 'framer-motion'
import type { Paso } from '@/lib/lab/guias'
import IconoPaso from './IconoPaso'

function Check() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="#CBFD0E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"
      className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="9" strokeWidth="1.5" />
      <path d="m8 12.3 2.8 2.8L16 9.5" />
    </svg>
  )
}

export default function PasoCard({ paso }: { paso: Paso }) {
  return (
    <motion.article
      id={`paso-${paso.numero}`}
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className="scroll-mt-24 rounded-3xl border border-white/15 bg-white/[0.07] p-6 md:p-9"
    >
      <header className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#CBFD0E] font-monument text-lg font-black text-[#1B0B4A]">
          {paso.numero}
        </span>
        <h3 className="flex-1 font-monument text-base font-black leading-snug text-white md:text-xl">{paso.titulo}</h3>
        <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 text-[#CBFD0E] sm:flex">
          <IconoPaso nombre={paso.icono} />
        </span>
      </header>

      <div className="mt-6 space-y-5 font-funnel text-base leading-relaxed text-white/85 md:text-[17px]">
        <div>
          <p className="mb-1 font-monument text-[10px] font-bold tracking-[0.25em] text-[#CBFD0E]">QUÉ HICIMOS</p>
          <p>{paso.queHicimos}</p>
        </div>
        {paso.porQueImporta && (
          <div>
            <p className="mb-1 font-monument text-[10px] font-bold tracking-[0.25em] text-[#CBFD0E]">POR QUÉ IMPORTA</p>
            <p>{paso.porQueImporta}</p>
          </div>
        )}
        {paso.checklist && (
          <ul className="space-y-2.5 pt-1">
            {paso.checklist.map((item) => (
              <li key={item} className="flex gap-3">
                <Check />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
        {paso.ojo && (
          <div className="rounded-2xl border-2 border-[#CBFD0E] bg-[#CBFD0E]/10 p-4 md:p-5">
            <p className="mb-1 font-monument text-[10px] font-bold tracking-[0.25em] text-[#CBFD0E]">OJO</p>
            <p className="text-white">{paso.ojo}</p>
          </div>
        )}
      </div>
    </motion.article>
  )
}
