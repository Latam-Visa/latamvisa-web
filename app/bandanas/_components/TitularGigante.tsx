"use client"

import { useRef } from 'react'
import { useProgreso } from './useProgreso'

const LINEAS = ['LEJOS DE CASA', 'CORREMOS MÁS', 'LA FUERZA VIENE', 'DE ADENTRO']
const FRASE = 'Cruzamos mares con el corazón por delante. Cada kilómetro, cada caída y cada vuelta a empezar nos recuerda quiénes somos. Llévalo puesto: tu raíz por fuera, tu fuerza por dentro.'
// Cada línea cruza hacia un lado distinto; las fotos suben a distinta velocidad.
const DESPLAZA = [
  '[transform:translateX(calc((var(--p,0.5)_-_0.5)*-18vw))]',
  '[transform:translateX(calc((var(--p,0.5)_-_0.5)*18vw))]',
  '[transform:translateX(calc((var(--p,0.5)_-_0.5)*-18vw))]',
  '[transform:translateX(calc((var(--p,0.5)_-_0.5)*18vw))]',
]
// Rombo con las puntas en el borde del cuadro (la foto ya viene girada 45°).
const ROMBO = 'M50 1.6 L98.4 50 L50 98.4 L1.6 50 Z'
const FLOTA = [
  'left-[2%] top-[60%] w-[17vw] max-w-[240px] -rotate-6 [transform:translateY(calc((var(--p,0.5)_-_0.5)*-50px))_rotate(-6deg)]',
  'right-[2%] top-[58%] w-[17vw] max-w-[240px] rotate-6 [transform:translateY(calc((var(--p,0.5)_-_0.5)*-70px))_rotate(6deg)]',
  'left-[14%] bottom-[6%] w-[20vw] max-w-[240px] rotate-3 [transform:translateY(calc((var(--p,0.5)_-_0.5)*-120px))_rotate(3deg)]',
]

export function TitularGigante({ fotos }: { fotos: string[] }) {
  const raiz = useRef<HTMLElement>(null)
  useProgreso(raiz)
  return (
    <section id="titular" ref={raiz} aria-label="Lejos de casa corremos más: la fuerza viene de adentro"
      className="relative z-10 -mt-[7vw] overflow-hidden [border-radius:50%_50%_0_0/7vw_7vw_0_0] bg-white py-[14vw] text-[#0A0A0A] sm:py-[8vw]">
      <div aria-hidden="true" className="relative">
        {LINEAS.map((t, i) => (
          <p key={t} className={`whitespace-nowrap text-center text-[8vw] leading-[1.15] will-change-transform sm:text-[5.6vw] ${i === 1 ? 'text-[#0A7A2F]' : ''} ${DESPLAZA[i]}`}>
            {i === 3 ? <span className="bg-[#D3FF24] px-[1.5vw]">{t}</span> : t}
          </p>
        ))}
      </div>
      <p className="relative mx-auto mt-[6vw] max-w-[560px] px-6 text-center font-sans text-[15px] font-medium normal-case leading-relaxed text-[#0A0A0A]/80 sm:mt-[3vw] sm:text-[17px]">{FRASE}</p>
      {fotos.slice(0, 2).map((src, i) => (
        <div key={src + i} aria-hidden="true" className={`pointer-events-none absolute aspect-square will-change-transform ${FLOTA[i]}`}>
          <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible drop-shadow-[0_14px_24px_rgba(0,0,0,0.18)]">
            <defs><clipPath id={`rf-${i}`}><path d={ROMBO} /></clipPath></defs>
            <image href={src} x="-3" y="-3" width="106" height="106" preserveAspectRatio="xMidYMid slice" clipPath={`url(#rf-${i})`} />
            {/* borde fino con halo de neón y un rayo de luz que le da la vuelta */}
            <defs><filter id={`rg-${i}`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" /></filter></defs>
            <path d={ROMBO} fill="none" stroke="#D3FF24" strokeWidth="3" strokeLinejoin="round" opacity="0.85" filter={`url(#rg-${i})`} />
            <path d={ROMBO} fill="none" stroke="#0A0A0A" strokeWidth="0.7" strokeLinejoin="round" />
            <path d={ROMBO} pathLength="520" fill="none" stroke="#D3FF24" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="70 450" className="rayo" style={{ animationDelay: `${-i * 2.2}s` }} />
            <path d={ROMBO} pathLength="520" fill="none" stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="70 450" className="rayo" style={{ animationDelay: `${-i * 2.2}s` }} />
          </svg>
        </div>
      ))}
    </section>
  )
}
