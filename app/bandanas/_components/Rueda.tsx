"use client"

import { useEffect, useRef } from 'react'
import { RUEDA, RUEDA_ENLACES, RUEDA_NOMBRES } from '@/lib/bandanas/config'
import { PALABRA, PALABRA_ALTO } from './palabra'

/* Portada: anillo de 6 rombos que "rodea" la palabra BANDANAS.
   Capas: 1) anillo completo detrás · 2) la palabra · 3) el mismo anillo
   recortado a la mitad izquierda, delante. Las dos copias giran a la vez, así
   que cada cuadro pasa por delante de las letras a la izquierda y por detrás a
   la derecha. */

const CUADROS = RUEDA.length // 6 rombos que cierran el círculo
const COLORES = ['#33503C', '#EFCBD6', '#6E8B63', '#3F5F8A', '#C9D8E6', '#A4473C']
const RADIO = 250 // del centro del anillo al centro de cada rombo
const MEDIA = 120 // media diagonal del rombo (punta a centro)
const ESQUINA = 7 // redondeo de las puntas
const VELOCIDAD = 4 // grados por segundo
const BRILLO_VELOCIDAD = 70 // unidades por segundo a las que el rayo de luz recorre las letras
const BRILLO_CICLO = 520 // largo de la rayita + el espacio hasta la siguiente
const FRENO = 0.6 // con el cursor encima, el giro baja a este porcentaje

// Rombo centrado en (0,0) con las puntas redondeadas: arriba/abajo apunta al centro del anillo.
function rombo() {
  const v = [[0, -MEDIA], [MEDIA, 0], [0, MEDIA], [-MEDIA, 0]]
  const lado = Math.hypot(MEDIA, MEDIA)
  const t = ESQUINA / lado
  const mezcla = (a: number[], b: number[], k: number) => `${(a[0] + (b[0] - a[0]) * k).toFixed(2)} ${(a[1] + (b[1] - a[1]) * k).toFixed(2)}`
  return v.map((p, i) => {
    const antes = v[(i + 3) % 4]
    const despues = v[(i + 1) % 4]
    return `${i === 0 ? 'M' : 'L'} ${mezcla(p, antes, t)} Q ${p[0]} ${p[1]} ${mezcla(p, despues, t)}`
  }).join(' ') + ' Z'
}
const FORMA = rombo()
const LADO_IMAGEN = MEDIA * 2 * 1.03 // la foto cuadrada cubre el rombo

function Cuadros({ id }: { id: string }) {
  return (
    <>
      {Array.from({ length: CUADROS }, (_, i) => {
        const n = i % RUEDA.length
        const foto = RUEDA[n]
        const enlace = RUEDA_ENLACES[n]
        const dibujo = (
          <>
            <path d={FORMA} fill={COLORES[n % COLORES.length]} />
            {foto && (
              <image href={foto} x={-LADO_IMAGEN / 2} y={-LADO_IMAGEN / 2} width={LADO_IMAGEN} height={LADO_IMAGEN}
                preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}-forma)`} />
            )}
            {/* mismo efecto que las letras: halo suave + rayo de luz que recorre el borde */}
            <path d={FORMA} fill="none" stroke="#D3FF24" strokeWidth="5" opacity="0.28" strokeLinejoin="round" />
            <path data-brillo d={FORMA} pathLength={BRILLO_CICLO} fill="none" stroke="#D3FF24" strokeWidth="5" opacity="0.55" strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray={`70 ${BRILLO_CICLO - 70}`} />
            <path data-brillo d={FORMA} pathLength={BRILLO_CICLO} fill="none" stroke="#D3FF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray={`70 ${BRILLO_CICLO - 70}`} />
          </>
        )
        return (
          <g key={i} transform={`rotate(${(i * 360) / CUADROS}) translate(0 ${-RADIO})`}>
            <g data-tile={i} transform={`rotate(${-(i * 360) / CUADROS})`}>
            <g data-escala={i} className="[transform-box:fill-box] origin-center transition-transform duration-300 ease-out motion-reduce:transition-none">
              {enlace ? (
                <a href={enlace} data-cuadro aria-label={`Ver ${RUEDA_NOMBRES[n]}`} className="cursor-pointer">{dibujo}</a>
              ) : dibujo}
            </g>
            </g>
          </g>
        )
      })}
    </>
  )
}

// Un mismo dibujo con dos encuadres: ancho (escritorio) y cuadrado (celular).
function Escena({ id, ancho, anchoPalabra, escala = 1, estirado = 1, className }: { id: string; ancho: number; anchoPalabra: number; escala?: number; estirado?: number; className: string }) {
  const cx = ancho / 2
  const cy = 390
  const caja = `0 0 ${ancho} 780`
  return (
    <div className={className}>
      <svg viewBox={caja} className="block w-full" aria-hidden="true">
        <defs><clipPath id={`${id}-forma`}><path d={FORMA} /></clipPath></defs>
        <g transform={`translate(${cx} ${cy}) scale(${escala})`}><g data-giro><Cuadros id={id} /></g></g>
      </svg>
      <svg viewBox={caja} className="pointer-events-none absolute inset-0 block w-full [shape-rendering:geometricPrecision]" aria-hidden="true">
        <defs>
          <filter id={`${id}-halo`} x="-5%" y="-40%" width="110%" height="180%"><feGaussianBlur stdDeviation="7" /></filter>
          <filter id={`${id}-destello`} x="-5%" y="-40%" width="110%" height="180%"><feGaussianBlur stdDeviation="1.8" /></filter>
        </defs>
        {/* "estirado" ensancha las letras sin alargarlas hacia arriba */}
        <g transform={`translate(${cx - anchoPalabra / 2} ${cy - 40 - (PALABRA_ALTO * (anchoPalabra / 1000) * estirado) / 2}) scale(${anchoPalabra / 1000} ${(anchoPalabra / 1000) * estirado})`}>
          <path d={PALABRA} fill="#FFFFFF" opacity="0.35" filter={`url(#${id}-halo)`} />
          <path d={PALABRA} fill="#0A0A0A" />
          {/* rayo de luz que rodea los bordes de las letras */}
          <path data-brillo d={PALABRA} fill="none" stroke="#D3FF24" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"
            strokeDasharray={`70 ${BRILLO_CICLO - 70}`} opacity="0.6" filter={`url(#${id}-destello)`} />
          <path data-brillo d={PALABRA} fill="none" stroke="#D3FF24" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round"
            strokeDasharray={`70 ${BRILLO_CICLO - 70}`} />
        </g>
      </svg>
      <svg viewBox={caja} className="pointer-events-none absolute inset-0 block w-full" aria-hidden="true">
        <defs><clipPath id={`${id}-frente`}><rect x="0" y="0" width={cx} height="780" /></clipPath></defs>
        <g clipPath={`url(#${id}-frente)`}>
          <g transform={`translate(${cx} ${cy}) scale(${escala})`}><g data-giro><Cuadros id={id} /></g></g>
        </g>
      </svg>
    </div>
  )
}

export function Rueda({ lema }: { lema: string }) {
  const raiz = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = raiz.current!
    const giros = Array.from(el.querySelectorAll<SVGGElement>('[data-giro]'))
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const base = quieto ? 0 : VELOCIDAD
    let objetivo = base // velocidad a la que vuelve tras soltar; baja un poco con el cursor encima
    let angulo = 0
    let velocidad = base
    let activo: string | null = null // rombo bajo el cursor
    let arrastre: number | null = null // ángulo del puntero mientras se arrastra
    let inicio: { x: number; y: number; id: number } | null = null // pulsación que aún no es arrastre
    let movido = false // hubo arrastre: el clic siguiente no debe abrir el enlace
    let antes = performance.now()
    let tAntes = antes
    let frame = 0
    let visible = true

    const rombos = Array.from(el.querySelectorAll<SVGGElement>('[data-tile]'))
    // Cada rombo contragira para quedar siempre derecho mientras el anillo da la vuelta.
    const destellos = Array.from(el.querySelectorAll<SVGPathElement>('[data-brillo]'))
    if (quieto) destellos.forEach((d) => d.setAttribute('visibility', 'hidden'))
    let fase = 0
    const pintar = () => {
      giros.forEach((g) => g.setAttribute('transform', `rotate(${angulo.toFixed(3)})`))
      rombos.forEach((t) => t.setAttribute('transform', `rotate(${(-(Number(t.dataset.tile) * 360) / CUADROS - angulo).toFixed(3)})`))
    }
    const paso = (t: number) => {
      const dt = Math.min(0.05, (t - antes) / 1000)
      antes = t
      if (!quieto) {
        fase = (fase + BRILLO_VELOCIDAD * dt) % BRILLO_CICLO
        destellos.forEach((d) => d.setAttribute('stroke-dashoffset', (-fase).toFixed(2)))
      }
      if (arrastre === null) {
        // inercia: tras soltar, vuelve poco a poco a la velocidad base
        velocidad += (objetivo - velocidad) * Math.min(1, dt * 2)
        angulo = (angulo + velocidad * dt) % 360
        pintar()
      }
      frame = visible ? requestAnimationFrame(paso) : 0
    }

    const anguloDe = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI
    }
    // El aumento se aplica a las dos copias del anillo (la de atrás y la de adelante) a la vez.
    const escalas = Array.from(el.querySelectorAll<SVGGElement>('[data-escala]'))
    const marcar = (idx: string | null) => {
      if (idx === activo) return
      activo = idx
      objetivo = idx === null ? base : base * FRENO
      escalas.forEach((g) => {
        g.classList.toggle('scale-[1.12]', g.dataset.escala === idx) // aumento del rombo
      })
    }
    const sobre = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || arrastre !== null) return
      const t = (e.target as Element).closest('[data-tile]') as SVGGElement | null
      marcar(t?.dataset.tile ?? null)
    }
    const empezar = (e: PointerEvent) => {
      marcar(null)
      arrastre = anguloDe(e)
      velocidad = 0
      tAntes = performance.now()
      el.setPointerCapture(e.pointerId)
    }
    const baja = (e: PointerEvent) => {
      movido = false
      const enlace = (e.target as Element).closest('a')
      // Los cuadros-enlace dejan arrastrar; los demás enlaces (botón) no.
      if (enlace && !enlace.hasAttribute('data-cuadro')) return
      if (enlace) { inicio = { x: e.clientX, y: e.clientY, id: e.pointerId }; return }
      empezar(e)
    }
    const mueve = (e: PointerEvent) => {
      sobre(e)
      if (inicio && arrastre === null) {
        if (Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < 6) return
        inicio = null
        movido = true
        empezar(e)
      }
      if (arrastre === null) return
      const a = anguloDe(e)
      const d = ((a - arrastre + 540) % 360) - 180
      const t = performance.now()
      velocidad = Math.max(-240, Math.min(240, d / Math.max(0.016, (t - tAntes) / 1000)))
      tAntes = t
      arrastre = a
      angulo = (angulo + d) % 360
      pintar()
    }
    const suelta = () => { arrastre = null; inicio = null }
    // Tras arrastrar, el clic que sigue no debe abrir el enlace del cuadro.
    const clic = (e: MouseEvent) => {
      if (movido && (e.target as Element).closest('[data-cuadro]')) { e.preventDefault(); e.stopPropagation() }
      movido = false
    }

    el.addEventListener('pointerdown', baja)
    el.addEventListener('pointermove', mueve)
    el.addEventListener('pointerup', suelta)
    el.addEventListener('pointercancel', suelta)
    el.addEventListener('click', clic, true)
    const fuera = () => marcar(null)
    el.addEventListener('pointerleave', fuera)
    // Fuera de pantalla no se anima (ahorra batería en el celular).
    const ojo = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !frame) { antes = performance.now(); frame = requestAnimationFrame(paso) }
    })
    ojo.observe(el)
    frame = requestAnimationFrame(paso)
    return () => {
      cancelAnimationFrame(frame)
      ojo.disconnect()
      el.removeEventListener('pointerdown', baja)
      el.removeEventListener('pointermove', mueve)
      el.removeEventListener('pointerup', suelta)
      el.removeEventListener('pointercancel', suelta)
      el.removeEventListener('click', clic, true)
      el.removeEventListener('pointerleave', fuera)
    }
  }, [])

  return (
    <div className="mx-auto w-full max-w-[1240px]">
      <div ref={raiz} className="relative w-full cursor-grab touch-pan-y select-none active:cursor-grabbing">
        <Escena id="ancha" ancho={1300} anchoPalabra={1240} estirado={1.7} className="relative hidden sm:block" />
        <Escena id="movil" ancho={730} anchoPalabra={724} escala={0.8} estirado={1.5} className="relative sm:hidden" />
      </div>
      <div className="flex flex-col items-center px-6 pt-3 text-center sm:pt-5">
        <p className="max-w-[320px] text-[14px] font-bold leading-tight text-black sm:max-w-none sm:text-[clamp(16px,1.9vw,22px)]">{lema}</p>
        <a href="#disenos" className="mt-4 rounded-full bg-[#1F1F1F] px-5 py-2.5 text-[12px] font-bold text-white transition-colors hover:bg-white hover:text-black sm:text-[14px]">
          Ver los diseños
        </a>
      </div>
    </div>
  )
}
