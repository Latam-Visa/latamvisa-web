"use client"

import { useEffect, type RefObject } from 'react'
import { prefersReducedMotion } from '@/lib/lenis'

/* Escribe dos variables CSS en el elemento mientras se hace scroll:
   --p  avance (0 al entrar por abajo, 1 al salir por arriba)
   --y  píxeles que el elemento ya subió por encima del borde superior (≥ 0)
   Con "reducir movimiento" quedan fijas (p = 0.5, y = 0). */
export function useProgreso(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (prefersReducedMotion()) {
      el.style.setProperty('--p', '0.5')
      el.style.setProperty('--y', '0')
      return
    }
    let cuadro = 0
    const calcular = () => {
      cuadro = 0
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      el.style.setProperty('--p', Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))).toFixed(4))
      el.style.setProperty('--y', String(Math.max(0, Math.round(-r.top))))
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
  }, [ref])
}
