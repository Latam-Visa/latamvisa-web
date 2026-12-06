'use client'
import { motion } from 'framer-motion'
import type { Guia } from '@/lib/lab/guias'

const WHATSAPP = 'https://wa.me/61426779734'

const entrada = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' as const },
  transition: { duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
})

export default function ErroresYCierre({ guia }: { guia: Guia }) {
  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-6">
      <section className="pt-24">
        <h2 className="text-center font-monument text-2xl font-black text-white md:text-4xl">Errores que evitamos</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {guia.errores.map((e, i) => (
            <motion.div key={e} {...entrada(i * 0.06)} className="flex gap-4 rounded-2xl border-2 border-[#CBFD0E] bg-[#CBFD0E]/10 p-5">
              <span className="font-monument text-lg font-black text-[#CBFD0E]">!</span>
              <p className="font-funnel text-base leading-relaxed text-white">{e}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="pt-24">
        <h2 className="text-center font-monument text-2xl font-black text-white md:text-4xl">Cada fase en una línea</h2>
        <ol className="mt-10 space-y-3">
          {guia.fases.map((f, i) => (
            <motion.li key={f.id} {...entrada(i * 0.06)} className="flex items-start gap-4 rounded-2xl border border-white/15 bg-white/[0.07] p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#CBFD0E] font-monument text-sm font-black text-[#1B0B4A]">
                {i + 1}
              </span>
              <p className="font-funnel text-base leading-relaxed text-white/90">
                <span className="font-semibold text-white">{f.nombre}.</span> {f.resumen}
              </p>
            </motion.li>
          ))}
        </ol>
      </section>

      <motion.section {...entrada()} className="my-24 rounded-3xl border border-[#CBFD0E] bg-white/[0.08] p-8 text-center md:p-14">
        <h2 className="mx-auto max-w-2xl font-monument text-xl font-black leading-snug text-white md:text-3xl">
          ¿Quieres que te ayudemos a montar algo así?
        </h2>
        <p className="mx-auto mt-4 max-w-xl font-funnel text-base leading-relaxed text-white/80">
          Escríbenos por WhatsApp y lo conversamos sin compromiso.
        </p>
        <a
          href={WHATSAPP}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-block rounded-full bg-[#CBFD0E] px-8 py-4 font-monument text-xs font-bold tracking-wider text-[#1B0B4A] transition-colors duration-300 hover:bg-white"
        >
          ESCRIBIR POR WHATSAPP
        </a>
      </motion.section>
    </div>
  )
}
