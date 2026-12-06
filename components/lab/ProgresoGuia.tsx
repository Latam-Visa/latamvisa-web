'use client'
import { useEffect, useState } from 'react'
import { motion, useScroll, useSpring } from 'framer-motion'
import type { Fase, Paso } from '@/lib/lab/guias'

export default function ProgresoGuia({ fases, pasos }: { fases: Fase[]; pasos: Paso[] }) {
  const { scrollYProgress } = useScroll()
  const escala = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 })
  const [fase, setFase] = useState<number | null>(null)

  useEffect(() => {
    const actualizar = () => {
      const linea = window.innerHeight * 0.4
      let actual: number | null = null
      for (const p of pasos) {
        const el = document.getElementById(`paso-${p.numero}`)
        if (el && el.getBoundingClientRect().top <= linea) actual = fases.findIndex((f) => f.id === p.fase)
      }
      setFase(actual)
    }
    actualizar()
    window.addEventListener('scroll', actualizar, { passive: true })
    return () => window.removeEventListener('scroll', actualizar)
  }, [fases, pasos])

  return (
    <>
      <motion.div style={{ scaleX: escala }} className="fixed left-0 right-0 top-0 z-[60] h-1 origin-left bg-[#CBFD0E]" />
      {fase !== null && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4">
          <div className="rounded-full border border-[#CBFD0E]/50 bg-[#2A1566]/90 px-5 py-2 font-funnel text-sm font-semibold text-white backdrop-blur-md">
            <span className="text-[#CBFD0E]">Fase {fase + 1} de {fases.length}</span> · {fases[fase].nombre}
          </div>
        </div>
      )}
    </>
  )
}
