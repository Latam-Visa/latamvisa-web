"use client"

import Image from 'next/image'
import { useRef, useState } from 'react'
import { precio, type Bandana } from '@/lib/bandanas/config'
import type { Ficha, Zona } from '@/lib/bandanas/fichas'
import { AgregarAlCarrito } from './AgregarAlCarrito'

// 'rombo' = vista principal con zoom por zonas (rombo si hay foto, si no la plana).
type Modo = 'rombo' | 'plana' | 'lupa'
const LENTE = 200 // diámetro de la lupa en px

export function PanueloInteractivo({ p, f, rombo, plana }: { p: Bandana; f: Ficha; rombo: string | null; plana: string }) {
  const principal = rombo ?? plana
  const MODOS: { id: Modo; etiqueta: string }[] = [
    ...(rombo
      ? [{ id: 'rombo' as Modo, etiqueta: 'Vista Rombo' }, { id: 'plana' as Modo, etiqueta: 'Vista Plana 90×90' }]
      : [{ id: 'rombo' as Modo, etiqueta: 'Vista Plana 90×90' }]),
    { id: 'lupa', etiqueta: `Lupa ${f.aumento_lupa}×` },
  ]
  const [modo, setModo] = useState<Modo>('rombo')
  const [zonaId, setZonaId] = useState('completo')
  const [lente, setLente] = useState<{ x: number; y: number; fx: number; fy: number; w: number } | null>(null)
  const visor = useRef<HTMLDivElement>(null)
  const zona: Zona = f.zonas.find((z) => z.id === zonaId) ?? f.zonas[0]

  function elegirZona(id: string, subir = false) {
    setModo('rombo')
    setZonaId(id)
    if (subir) visor.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  function mover(e: React.PointerEvent<HTMLDivElement>) {
    if (modo !== 'lupa') return
    const r = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    setLente({ x, y, fx: Math.min(1, Math.max(0, x / r.width)), fy: Math.min(1, Math.max(0, y / r.height)), w: r.width })
  }

  const cm = lente ? { x: lente.fx * f.lado_cm, y: lente.fy * f.lado_cm } : null

  return (
    <>
      {/* ============ HERO ============ */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:px-10 lg:py-14">
          {/* ---- Visor ---- */}
          <div ref={visor} className="min-w-0 lg:sticky lg:top-6 lg:self-start">
            <div role="tablist" aria-label="Modo del visor" className="flex flex-wrap gap-x-6 gap-y-1 border-b border-[#E6E5DF]">
              {MODOS.map((m) => (
                <button key={m.id} role="tab" aria-selected={modo === m.id}
                  onClick={() => { setModo(m.id); if (m.id !== 'rombo') setZonaId('completo'); setLente(null) }}
                  className={`-mb-px border-b py-3 text-[12px] font-semibold uppercase tracking-[0.14em] transition-colors ${modo === m.id ? 'border-[#111317] text-[#111317]' : 'border-transparent text-[#111317]/45 hover:text-[#111317]'}`}>
                  {m.etiqueta}
                </button>
              ))}
            </div>

            <div onPointerMove={mover} onPointerLeave={() => setLente(null)}
              className={`relative mt-4 aspect-square w-full select-none overflow-hidden border border-[#E6E5DF] ${modo === 'rombo' ? 'bg-[#F5F3EC]' : 'bg-black'} ${modo === 'lupa' ? 'cursor-crosshair touch-none' : ''}`}>
              {modo === 'rombo' ? (
                <Image src={principal} alt={`${f.titulo} — ${rombo ? 'vista rombo' : 'vista plana 90×90 cm'}`} fill unoptimized priority sizes="(min-width: 1024px) 55vw, 100vw"
                  style={{ transformOrigin: zona.origen, transform: `scale(${zona.escala})` }}
                  className="object-contain transition-transform duration-700 ease-out motion-reduce:transition-none" />
              ) : (
                <Image src={plana} alt={`${f.titulo} — vista plana 90×90 cm`} fill unoptimized sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
              )}

              {modo === 'lupa' && lente && (
                <>
                  <div aria-hidden="true" className="pointer-events-none absolute rounded-full border border-white bg-no-repeat"
                    style={{
                      width: LENTE, height: LENTE, left: lente.x - LENTE / 2, top: lente.y - LENTE / 2,
                      backgroundColor: '#000', backgroundImage: `url(${plana})`,
                      backgroundSize: `${lente.w * f.aumento_lupa}px ${lente.w * f.aumento_lupa}px`,
                      backgroundPosition: `${LENTE / 2 - lente.fx * lente.w * f.aumento_lupa}px ${LENTE / 2 - lente.fy * lente.w * f.aumento_lupa}px`,
                    }} />
                  {cm && (
                    <p className="pointer-events-none absolute bottom-3 left-3 bg-white/90 px-2 py-1 text-[11px] font-semibold tabular-nums text-[#111317]">
                      x {cm.x.toFixed(1)} cm · y {cm.y.toFixed(1)} cm
                    </p>
                  )}
                </>
              )}
              {modo === 'lupa' && !lente && (
                <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">Mueve el cursor para inspeccionar</p>
              )}

              {modo === 'rombo' && zonaId !== 'completo' && (
                <button onClick={() => setZonaId('completo')}
                  className="absolute right-3 top-3 border border-[#111317] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#111317] hover:bg-[#111317] hover:text-white">
                  Ver pañuelo completo
                </button>
              )}
            </div>
            <p className="mt-3 text-[12px] text-[#111317]/55">{f.pie}</p>
          </div>

          {/* ---- Compra + inspector ---- */}
          <div className="min-w-0 lg:pt-2">
            <p className="text-[12px] tracking-[0.04em] text-[#111317]/55">{f.meta}</p>
            <h1 className="mt-3 text-[34px] font-semibold leading-[1.05] tracking-[-0.02em] text-[#111317] sm:text-[44px]">{f.titulo}</h1>
            <p className="mt-2 font-serif text-[18px] italic text-[#111317]/70">{f.subtitulo}</p>
            <p className="mt-5 text-[22px] font-semibold text-[#111317]">{precio(p.price_aud)}</p>
            <p className="mt-4 text-[14.5px] leading-[1.7] text-[#111317]/75">{f.descripcion}</p>

            <div className="mt-6 border-t border-[#E6E5DF] pt-2 text-[#111317]">
              <AgregarAlCarrito p={p} />
            </div>
            <dl className="mt-6 divide-y divide-[#E6E5DF] border-y border-[#E6E5DF] text-[13px]">
              <div className="py-3"><dt className="font-semibold uppercase tracking-[0.12em]">Envío</dt><dd className="mt-1 text-[#111317]/70">{f.envio}</dd></div>
              <div className="py-3"><dt className="font-semibold uppercase tracking-[0.12em]">Devoluciones</dt><dd className="mt-1 text-[#111317]/70">{f.devoluciones}</dd></div>
            </dl>

            <div className="mt-8">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#111317]/55">Detalles en los 4 Bordes</h2>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="border border-[#E6E5DF] p-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#111317]/55">Logo Oficial</p>
                  <p className="mt-1 text-[20px] font-bold italic">NOCTIVE</p>
                </div>
                <div className="border border-[#E6E5DF] p-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#111317]/55">Palabra Central</p>
                  <p className="mt-1 font-serif text-[20px]">LATAM</p>
                </div>
              </div>
            </div>

            <div className="mt-8">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#111317]/55">Inspeccionar Zonas</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {f.zonas.map((z) => (
                  <button key={z.id} onClick={() => elegirZona(z.id, true)} aria-pressed={modo === 'rombo' && zonaId === z.id}
                    className={`border px-3 py-2 text-[12.5px] font-semibold transition-colors ${modo === 'rombo' && zonaId === z.id ? 'border-[#111317] bg-[#111317] text-white' : 'border-[#E6E5DF] text-[#111317] hover:border-[#111317]'}`}>
                    {z.etiqueta}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 01 · DETALLES ============ */}
      <section className="border-t border-[#ECEBE6] bg-[#FAF9F7]">
        <div className="mx-auto max-w-[1240px] px-5 py-14 lg:px-10 lg:py-20">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#111317]/55">{f.seccion1.kicker}</p>
          <h2 className="mt-3 text-[28px] font-semibold tracking-[-0.02em] text-[#111317] sm:text-[36px]">{f.seccion1.titulo}</h2>
          <p className="mt-3 max-w-[620px] text-[14.5px] leading-[1.7] text-[#111317]/70">
            {f.seccion1.texto}
          </p>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {f.figuras.map((fig) => {
              const z = f.zonas.find((x) => x.id === fig.zona)!
              return (
                <li key={fig.fig}>
                  <button onClick={() => elegirZona(fig.zona, true)} className="group block w-full text-left">
                    <div className="relative aspect-square overflow-hidden border border-[#E6E5DF] bg-[#F5F3EC]">
                      <Image src={principal} alt={`${fig.fig} — ${fig.titulo}`} fill unoptimized sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 100vw"
                        style={{ transformOrigin: z.origen, transform: `scale(${z.escala})` }}
                        className="object-contain transition-opacity group-hover:opacity-90" />
                    </div>
                    <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#111317]/55">{fig.fig}</p>
                    <h3 className="mt-1 text-[15px] font-semibold text-[#111317]">{fig.titulo}</h3>
                    <p className="mt-2 text-[13.5px] leading-[1.65] text-[#111317]/70">{fig.texto}</p>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </section>
    </>
  )
}
