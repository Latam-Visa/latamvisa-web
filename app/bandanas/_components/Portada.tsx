"use client"

import { useRef } from 'react'
import { useProgreso } from './useProgreso'

// La portada baja más despacio que el scroll, así la cúpula crema la va tapando.
export function Portada({ children }: { children: React.ReactNode }) {
  const raiz = useRef<HTMLDivElement>(null)
  useProgreso(raiz)
  return (
    <div ref={raiz}>
      <div className="[transform:translateY(calc(var(--y,0)*0.3px))] will-change-transform">{children}</div>
    </div>
  )
}
