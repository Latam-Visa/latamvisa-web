"use client"

import Image from 'next/image'
import { useRef } from 'react'
import { useProgreso } from './useProgreso'

const LINEAS = ['BANDANA', 'LATINA', 'PARA', 'PARCHAR']
// Cada línea cruza hacia un lado distinto; las fotos suben a distinta velocidad.
const DESPLAZA = [
  '[transform:translateX(calc((var(--p,0.5)_-_0.5)*-18vw))]',
  '[transform:translateX(calc((var(--p,0.5)_-_0.5)*18vw))]',
  '[transform:translateX(calc((var(--p,0.5)_-_0.5)*-18vw))]',
  '[transform:translateX(calc((var(--p,0.5)_-_0.5)*18vw))]',
]
const FLOTA = [
  'left-[6%] top-[8%] w-[22vw] max-w-[260px] -rotate-6 [transform:translateY(calc((var(--p,0.5)_-_0.5)*-160px))_rotate(-6deg)]',
  'right-[5%] top-[30%] w-[26vw] max-w-[300px] rotate-6 [transform:translateY(calc((var(--p,0.5)_-_0.5)*-260px))_rotate(6deg)]',
  'left-[14%] bottom-[6%] w-[20vw] max-w-[240px] rotate-3 [transform:translateY(calc((var(--p,0.5)_-_0.5)*-120px))_rotate(3deg)]',
]

export function TitularGigante({ fotos }: { fotos: string[] }) {
  const raiz = useRef<HTMLElement>(null)
  useProgreso(raiz)
  return (
    <section id="titular" ref={raiz} aria-label="Bandana latina para correr, tomar café y parchar"
      className="relative z-10 -mt-[7vw] overflow-hidden [border-radius:50%_50%_0_0/7vw_7vw_0_0] bg-white py-[16vw] text-[#0A0A0A] sm:py-[10vw]">
      <div aria-hidden="true" className="relative">
        {LINEAS.map((t, i) => (
          <p key={t} className={`whitespace-nowrap text-center text-[15vw] leading-[1.05] will-change-transform sm:text-[12vw] ${i === 1 ? 'text-[#0A7A2F]' : ''} ${DESPLAZA[i]}`}>
            {i === 3 ? <span className="bg-[#D3FF24] px-[2vw] text-[#0A0A0A]">{t}</span> : t}
          </p>
        ))}
      </div>
      {fotos.slice(0, 3).map((src, i) => (
        <div key={src + i} aria-hidden="true" className={`pointer-events-none absolute aspect-square will-change-transform ${FLOTA[i]}`}>
          <Image src={src} alt="" fill unoptimized sizes="26vw" className="rounded-[2vw] object-cover shadow-[0_18px_40px_rgba(0,0,0,0.25)]" />
        </div>
      ))}
    </section>
  )
}
