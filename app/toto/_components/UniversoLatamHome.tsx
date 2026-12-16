'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react'
import { ESENCIA, NUNCA, PASOS, type Estado } from '@/lib/universo/data'
import { RAMAS_UNIVERSO, type RamaDetalle } from '@/lib/universo/ramas'

const WHATSAPP_UNIVERSO =
  'https://wa.me/61426779734?text=' +
  encodeURIComponent('Hola LATAM VISA, vengo del Universo LATAM y quiero conversar con ustedes.')

const ESTADO_BADGE: Record<Estado, string> = {
  activo: 'bg-[#C8FF00] text-[#0d2b0d] border-[#2F4A00]/30',
  prioridad: 'bg-[#2F4A00] text-[#C8FF00] border-[#2F4A00]',
  beta: 'bg-[#F2FBDD] text-[#2F4A00] border-[#C8FF00]',
  prueba: 'bg-[#FFFBEB] text-[#92400E] border-[#FCD34D]',
  construccion: 'bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE]',
  nueva: 'bg-white text-[#0d2b0d] border-[#0d2b0d]/25',
  idea: 'bg-[#F5F5F0] text-[#525252] border-[#D4D4D4]',
}

function useBrisbaneClock() {
  const [hora, setHora] = useState('')
  useEffect(() => {
    const actualizar = () => {
      try {
        setHora(
          new Intl.DateTimeFormat('en-AU', {
            timeZone: 'Australia/Brisbane',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
          }).format(new Date()),
        )
      } catch {
        setHora('')
      }
    }
    actualizar()
    const id = window.setInterval(actualizar, 1000)
    return () => window.clearInterval(id)
  }, [])
  return hora
}

type SlideItem =
  | { tipo: 'rama'; rama: RamaDetalle }
  | { tipo: 'cameo' }

export function UniversoLatamHome() {
  const horaBne = useBrisbaneClock()
  const [sobreHero, setSobreHero] = useState(true)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [pasoFiltro, setPasoFiltro] = useState<number | 'todos'>('todos')
  const [slideActivo, setSlideActivo] = useState(0)

  const railRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ activo: boolean; startX: number; scrollLeft: number; movido: boolean }>({
    activo: false,
    startX: 0,
    scrollLeft: 0,
    movido: false,
  })

  useEffect(() => {
    const onScroll = () => {
      setSobreHero(window.scrollY < window.innerHeight * 0.78)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const slides: SlideItem[] = useMemo(() => {
    const filtradas =
      pasoFiltro === 'todos'
        ? RAMAS_UNIVERSO
        : RAMAS_UNIVERSO.filter((r) => r.pasoNumero === pasoFiltro)
    const lista: SlideItem[] = filtradas.map((rama) => ({ tipo: 'rama', rama }))
    // Cameo editorial al estilo josesentis.com ("[:)]") cuando se ven todas las ramas.
    if (pasoFiltro === 'todos' && lista.length > 5) {
      lista.splice(5, 0, { tipo: 'cameo' })
    }
    return lista
  }, [pasoFiltro])

  useEffect(() => {
    setSlideActivo(0)
    if (railRef.current) railRef.current.scrollTo({ left: 0, behavior: 'smooth' })
  }, [pasoFiltro])

  const desplazarRail = (direccion: -1 | 1) => {
    const el = railRef.current
    if (!el) return
    const paso = Math.max(320, el.clientWidth * 0.65)
    el.scrollBy({ left: direccion * paso, behavior: 'smooth' })
  }

  const onRailScroll = () => {
    const el = railRef.current
    if (!el || slides.length <= 1) return
    const maxScroll = el.scrollWidth - el.clientWidth
    if (maxScroll <= 0) {
      setSlideActivo(0)
      return
    }
    const progreso = Math.max(0, Math.min(1, el.scrollLeft / maxScroll))
    setSlideActivo(Math.round(progreso * (slides.length - 1)))
  }

  const onMouseDownRail = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = railRef.current
    if (!el) return
    dragRef.current = { activo: true, startX: e.pageX, scrollLeft: el.scrollLeft, movido: false }
  }

  const onMouseMoveRail = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragRef.current.activo || !railRef.current) return
    const dx = e.pageX - dragRef.current.startX
    if (Math.abs(dx) > 6) dragRef.current.movido = true
    railRef.current.scrollLeft = dragRef.current.scrollLeft - dx * 1.15
  }

  const onMouseUpRail = () => {
    dragRef.current.activo = false
    window.setTimeout(() => {
      dragRef.current.movido = false
    }, 50)
  }

  const irASeccion = (id: string) => {
    setMenuAbierto(false)
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const navTexto = sobreHero ? 'text-white/90 hover:text-[#C8FF00]' : 'text-[#0d2b0d]/85 hover:text-[#2F4A00]'

  return (
    <div className="min-h-screen bg-[#ECEEE8] text-[#0d2b0d] font-funnel selection:bg-[#C8FF00] selection:text-[#0d2b0d]">
      {/* ── HEADER EDITORIAL FIJO (inspirado en josesentis.com) ── */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          sobreHero
            ? 'bg-gradient-to-b from-black/55 to-transparent text-white'
            : 'bg-[#ECEEE8]/90 backdrop-blur-md border-b border-[#0d2b0d]/10 text-[#0d2b0d]'
        }`}
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 h-16 sm:h-20 grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-4">
          {/* Izquierda: bloque de identidad en 3 líneas micro-tipográficas */}
          <button
            type="button"
            onClick={() => irASeccion('universo')}
            className="text-left leading-tight group justify-self-start"
          >
            <div className="font-monument text-[10px] sm:text-[11px] uppercase tracking-[0.14em] font-bold">
              LATINOAMÉRICA <span className={sobreHero ? 'text-[#C8FF00]' : 'text-[#2F4A00]'}>· UL</span>
            </div>
            <div className={`text-[9px] sm:text-[10px] uppercase tracking-[0.18em] ${sobreHero ? 'text-white/65' : 'text-[#0d2b0d]/60'}`}>
              EL MIGRANTE LATINO
            </div>
            <div className={`hidden sm:block text-[9px] uppercase tracking-[0.18em] ${sobreHero ? 'text-white/45' : 'text-[#0d2b0d]/45'}`}>
              BRISBANE · AUSTRALIA
            </div>
          </button>

          {/* Centro: navegación con corchetes estilo Jose Sentis */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Navegación Universo LATAM">
            {[
              { id: 'ramas', label: 'Showcase' },
              { id: 'archivo', label: '12 Ramas' },
              { id: 'esencia', label: 'Esencia' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => irASeccion(item.id)}
                className={`font-monument text-[11px] uppercase tracking-[0.12em] transition-colors ${navTexto}`}
              >
                <span className="opacity-45 mr-1">[</span>
                <span>{item.label}</span>
                <span className="opacity-45 ml-1">]</span>
              </button>
            ))}
            <Link
              href="/"
              className={`font-monument text-[11px] uppercase tracking-[0.12em] transition-colors ${navTexto}`}
            >
              <span className="opacity-45 mr-1">[</span>
              <span>LATAM Visa</span>
              <span className="opacity-45 ml-1">]</span>
            </Link>
          </nav>

          {/* Derecha: reloj en vivo de Brisbane + CTA */}
          <div className="flex items-center justify-self-end gap-3 sm:gap-5">
            <div
              className={`hidden md:flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] tabular-nums ${
                sobreHero ? 'text-white/80' : 'text-[#0d2b0d]/70'
              }`}
            >
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C8FF00]" />
              <span>BNE {horaBne || '--:--:--'}</span>
            </div>
            <a
              href={WHATSAPP_UNIVERSO}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#C8FF00] px-4 py-2 font-monument text-[10px] font-bold uppercase tracking-[0.12em] text-[#0d2b0d] hover:bg-[#b8ef00] transition-colors"
            >
              Hablemos
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setMenuAbierto((v) => !v)}
              aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
              className={`lg:hidden inline-flex items-center justify-center rounded-full border p-2 transition-colors ${
                sobreHero
                  ? 'border-white/30 bg-white/10 text-white'
                  : 'border-[#0d2b0d]/20 bg-white text-[#0d2b0d]'
              }`}
            >
              {menuAbierto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Menú móvil desplegable */}
        {menuAbierto && (
          <div className="lg:hidden bg-[#FAFAF7] text-[#0d2b0d] border-b border-[#0d2b0d]/15 px-5 py-6 space-y-5">
            <div className="flex flex-col gap-3">
              {[
                { id: 'ramas', label: 'Showcase · 12 Ramas' },
                { id: 'archivo', label: 'Mapa por 6 Pilares' },
                { id: 'esencia', label: 'Esencia LATAM' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => irASeccion(item.id)}
                  className="text-left font-monument text-sm uppercase tracking-[0.08em] py-1.5 text-[#0d2b0d] hover:text-[#2F4A00]"
                >
                  [ {item.label} ]
                </button>
              ))}
              <Link
                href="/"
                onClick={() => setMenuAbierto(false)}
                className="font-monument text-sm uppercase tracking-[0.08em] py-1.5 text-[#0d2b0d] hover:text-[#2F4A00]"
              >
                [ Ir a LATAM Visa ]
              </Link>
            </div>
            <div className="pt-4 border-t border-[#0d2b0d]/10 flex items-center justify-between gap-3">
              <span className="font-mono text-xs text-[#0d2b0d]/65 tabular-nums">
                BNE {horaBne || '--:--'}
              </span>
              <a
                href={WHATSAPP_UNIVERSO}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C8FF00] px-4 py-2.5 font-monument text-[11px] font-bold uppercase tracking-[0.1em] text-[#0d2b0d]"
              >
                Hablemos <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </header>

      {/* ── SECCIÓN 1: HERO CINEMATOGRÁFICO TOTÓ LA MOMPOSINA ── */}
      <section id="universo" className="relative min-h-screen w-full overflow-hidden bg-[#0d2b0d]">
        <Image
          src="/toto-la-momposina.jpg"
          alt="Totó la Momposina — LATINOAMÉRICA"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_28%]"
        />
        <div className="absolute inset-0 bg-black/68" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b170b] via-black/40 to-black/60" />

        <div className="relative z-10 flex min-h-screen w-full flex-col items-center justify-center px-4 text-center">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#C8FF00]/45 bg-white/10 px-4 py-1.5 font-mono text-[10px] sm:text-xs uppercase tracking-[0.22em] text-[#C8FF00] backdrop-blur-sm"
          >
            Universo LATAM · 6 Pilares · 12 Ramas
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="w-full text-center font-black uppercase text-[#C8FF00]"
            style={{
              fontFamily: 'var(--font-monument-black)',
              fontSize: 'clamp(2.5rem, 12.2vw, 10.5rem)',
              letterSpacing: '-0.05em',
              lineHeight: 0.86,
            }}
          >
            LATINOAMÉRICA
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 max-w-xl text-sm sm:text-base md:text-lg text-white/85 leading-relaxed font-light"
          >
            Sacarle todo el provecho al país, demostrando de qué estamos hechos.
          </motion.p>
        </div>

        {/* Crédito editorial inferior izquierdo */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="absolute bottom-6 left-5 sm:bottom-8 sm:left-8 z-10 max-w-[220px] sm:max-w-[280px] text-left"
        >
          <p className="text-xs sm:text-sm leading-snug text-white/80">
            El puente entre tus raíces y el mundo
          </p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
            Totó la Momposina
          </p>
        </motion.div>

        {/* Botón explorar inferior derecho */}
        <motion.button
          type="button"
          onClick={() => irASeccion('ramas')}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="absolute bottom-6 right-5 sm:bottom-8 sm:right-8 z-10 inline-flex items-center gap-2 rounded-full bg-[#C8FF00] px-4 py-2.5 font-monument text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] text-[#0d2b0d] hover:bg-[#b8ef00] transition-colors"
        >
          Explorar 12 ramas
          <ArrowDown className="w-3.5 h-3.5" />
        </motion.button>
      </section>

      {/* ── SECCIÓN 2: SHOWCASE HORIZONTAL INTERACTIVO (estilo josesentis.com) ── */}
      <section id="ramas" className="py-16 sm:py-24 border-b border-[#0d2b0d]/10 bg-[#ECEEE8]">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 space-y-8">
          {/* Cabecera técnica + contador + flechas */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#2F4A00]">
                [ 01 — 12 · Showcase del Universo ]
              </p>
              <h2 className="font-monument text-2xl sm:text-4xl uppercase tracking-[-0.02em] leading-tight text-[#0d2b0d]">
                Todo el camino del migrante latino, en un solo ecosistema.
              </h2>
            </div>

            <div className="flex items-center gap-3 self-start lg:self-end">
              <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#0d2b0d]/65 tabular-nums mr-2">
                {String(slideActivo + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => desplazarRail(-1)}
                aria-label="Anterior rama"
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white border border-[#0d2b0d]/15 text-[#0d2b0d] hover:bg-[#C8FF00] hover:border-[#2F4A00]/30 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => desplazarRail(1)}
                aria-label="Siguiente rama"
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white border border-[#0d2b0d]/15 text-[#0d2b0d] hover:bg-[#C8FF00] hover:border-[#2F4A00]/30 transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filtros de los 6 Pilares */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPasoFiltro('todos')}
              className={`rounded-full px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.1em] border transition-colors ${
                pasoFiltro === 'todos'
                  ? 'bg-[#C8FF00] border-[#2F4A00]/35 text-[#0d2b0d] font-bold'
                  : 'bg-white border-[#0d2b0d]/15 text-[#0d2b0d]/80 hover:border-[#0d2b0d]/40'
              }`}
            >
              [ Todos · 12 ]
            </button>
            {PASOS.map((paso) => (
              <button
                key={paso.n}
                type="button"
                onClick={() => setPasoFiltro(paso.n)}
                className={`rounded-full px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.1em] border transition-colors ${
                  pasoFiltro === paso.n
                    ? 'bg-[#C8FF00] border-[#2F4A00]/35 text-[#0d2b0d] font-bold'
                    : 'bg-white border-[#0d2b0d]/15 text-[#0d2b0d]/80 hover:border-[#0d2b0d]/40'
                }`}
              >
                0{paso.n} · {paso.es}
              </button>
            ))}
          </div>
        </div>

        {/* Riel horizontal arrastrable */}
        <div
          ref={railRef}
          onScroll={onRailScroll}
          onMouseDown={onMouseDownRail}
          onMouseMove={onMouseMoveRail}
          onMouseUp={onMouseUpRail}
          onMouseLeave={onMouseUpRail}
          className="mt-8 flex gap-5 sm:gap-7 overflow-x-auto px-5 sm:px-8 pb-6 snap-x snap-mandatory cursor-grab active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((item) => {
            if (item.tipo === 'cameo') {
              return (
                <div
                  key="cameo-latam"
                  className="snap-start shrink-0 w-[84vw] sm:w-[440px] lg:w-[500px] flex flex-col justify-between rounded-2xl bg-[#2F4A00] text-white p-6 sm:p-8 border border-[#0d2b0d]/15"
                >
                  <div className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.18em] text-[#C8FF00]">
                    <span>[:)]</span>
                    <span>EL MIGRANTE LATINO</span>
                  </div>
                  <div className="my-8 space-y-4">
                    <p className="font-monument text-2xl sm:text-3xl uppercase leading-tight text-white">
                      No vinimos solo a sobrevivir. Vinimos a construir.
                    </p>
                    <p className="text-sm text-white/80 leading-relaxed">
                      Cada rama de este universo existe por una razón real: inglés, buen camello, plata ordenada, comunidad fuerte y la familia siempre cerca.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => irASeccion('esencia')}
                    className="self-start inline-flex items-center gap-2 rounded-full bg-[#C8FF00] px-5 py-2.5 font-monument text-[11px] font-bold uppercase tracking-[0.1em] text-[#0d2b0d] hover:bg-[#b8ef00] transition-colors"
                  >
                    Leer nuestra esencia <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              )
            }

            const { rama } = item
            return (
              <article
                key={rama.id}
                className="group snap-start shrink-0 w-[84vw] sm:w-[460px] lg:w-[540px] flex flex-col rounded-2xl bg-[#FAFAF7] border border-[#0d2b0d]/12 overflow-hidden shadow-[0_8px_30px_-18px_rgba(13,43,13,0.18)] transition-transform duration-300 hover:-translate-y-1"
              >
                {/* Barra técnica superior */}
                <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-2 border-b border-[#0d2b0d]/10 bg-white">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#0d2b0d]/65">
                    0{rama.pasoNumero} · {rama.pasoTitulo}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] ${
                      ESTADO_BADGE[rama.estado]
                    }`}
                  >
                    {rama.estadoLabel}
                  </span>
                </div>

                {/* Marco visual 16:10 (foto real o lámina editorial tipográfica) */}
                <Link
                  href={rama.href}
                  onClick={(e) => {
                    if (dragRef.current.movido) e.preventDefault()
                  }}
                  draggable={false}
                  className="relative aspect-[16/10] w-full overflow-hidden block"
                >
                  {rama.imagen ? (
                    <>
                      <Image
                        src={rama.imagen}
                        alt={rama.nombre}
                        fill
                        sizes="(max-width: 640px) 84vw, 540px"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                      <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                        <span className="font-monument text-2xl sm:text-3xl uppercase text-white drop-shadow">
                          {rama.nombre}
                        </span>
                        <span className="rounded-full bg-[#C8FF00] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#0d2b0d]">
                          {rama.index}.
                        </span>
                      </div>
                    </>
                  ) : (
                    <div
                      className={`relative h-full w-full bg-gradient-to-br ${rama.acentoFondo} p-6 flex flex-col justify-between`}
                    >
                      {/* Grilla editorial sutil */}
                      <div
                        className="absolute inset-0 opacity-[0.12]"
                        style={{
                          backgroundImage:
                            'linear-gradient(to right, rgba(200,255,0,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(200,255,0,0.4) 1px, transparent 1px)',
                          backgroundSize: '36px 36px',
                        }}
                      />
                      <div className="relative z-10 flex items-center justify-between">
                        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#C8FF00]">
                          UNIVERSO LATAM · {rama.index}
                        </span>
                        <span className="font-monument text-5xl sm:text-6xl font-black text-white/10 select-none">
                          {rama.index}
                        </span>
                      </div>
                      <div className="relative z-10 space-y-2">
                        <h3 className="font-monument text-2xl sm:text-3xl uppercase text-white tracking-tight">
                          {rama.nombre}
                        </h3>
                        <p className="text-xs sm:text-sm text-white/80 line-clamp-2 max-w-md">
                          {rama.tagline}
                        </p>
                      </div>
                    </div>
                  )}
                </Link>

                {/* Pie de tarjeta estilo josesentis.com */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4 bg-[#FAFAF7]">
                  <p className="text-sm text-[#0d2b0d]/80 leading-relaxed">{rama.descripcion}</p>
                  <div className="pt-3 border-t border-[#0d2b0d]/10 flex items-center justify-between gap-3">
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="font-mono text-xs font-bold text-[#2F4A00]">{rama.index}</span>
                      <span className="font-monument text-xs uppercase tracking-[0.06em] text-[#0d2b0d] truncate">
                        {rama.nombre}
                      </span>
                    </div>
                    <Link
                      href={rama.href}
                      onClick={(e) => {
                        if (dragRef.current.movido) e.preventDefault()
                      }}
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white border border-[#0d2b0d]/15 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#0d2b0d] group-hover:bg-[#C8FF00] group-hover:border-[#2F4A00]/30 transition-colors"
                    >
                      Explorar <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#0d2b0d]/50">
            Arrastra o desliza horizontalmente para recorrer las ramas · Haz clic en cualquiera para entrar
          </p>
        </div>
      </section>

      {/* ── SECCIÓN 3: ARCHIVO / MAPA COMPLETO DE LOS 6 PILARES (estilo /archive/ de josesentis.com) ── */}
      <section id="archivo" className="py-16 sm:py-24 bg-[#FAFAF7] border-b border-[#0d2b0d]/10">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#2F4A00]">
                [ Archivo Completo · Mapa Conceptual ]
              </p>
              <h2 className="font-monument text-2xl sm:text-4xl uppercase tracking-[-0.02em] text-[#0d2b0d]">
                Los 6 pilares y sus 12 ramas
              </h2>
            </div>
            <p className="text-sm text-[#0d2b0d]/70 max-w-md">
              Desde que planeas tu viaje hasta que construyes carrera, negocio, salud y vuelves a abrazar a tu familia.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {PASOS.map((paso) => {
              const ramasPaso = RAMAS_UNIVERSO.filter((r) => r.pasoNumero === paso.n)
              return (
                <div
                  key={paso.n}
                  className="rounded-2xl bg-white border border-[#0d2b0d]/12 overflow-hidden"
                >
                  {/* Encabezado del pilar en lima editorial */}
                  <div className="bg-[#C8FF00] px-5 py-3.5 flex items-center justify-between gap-2">
                    <h3 className="font-monument text-sm sm:text-base uppercase tracking-[0.04em] text-[#0d2b0d]">
                      0{paso.n} · {paso.es}
                    </h3>
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#2F4A00] font-bold">
                      {ramasPaso.length} ramas
                    </span>
                  </div>

                  {/* Filas de las ramas del pilar */}
                  <div className="divide-y divide-[#0d2b0d]/10">
                    {ramasPaso.map((rama) => (
                      <Link
                        key={rama.id}
                        href={rama.href}
                        className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 hover:bg-[#F2FBDD]/65 transition-colors"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#2F4A00]">
                              {rama.index}.
                            </span>
                            <span className="font-monument text-sm uppercase text-[#0d2b0d]">
                              {rama.nombre}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] ${
                                ESTADO_BADGE[rama.estado]
                              }`}
                            >
                              {rama.estadoLabel}
                            </span>
                          </div>
                          <p className="text-sm text-[#0d2b0d]/75 leading-snug">
                            {rama.descripcion}
                          </p>
                        </div>
                        <span className="self-start sm:self-center shrink-0 inline-flex items-center gap-1 rounded-full bg-[#FAFAF7] border border-[#0d2b0d]/15 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#0d2b0d] group-hover:bg-[#C8FF00] group-hover:border-[#2F4A00]/30 transition-colors">
                          Entrar <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Accesos rápidos complementarios ya activos */}
          <div className="rounded-2xl bg-[#ECEEE8] border border-[#0d2b0d]/10 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#2F4A00] font-bold">
                Servicios directos activos
              </p>
              <p className="text-sm text-[#0d2b0d]/80">
                Herramientas y accesos inmediatos dentro del ecosistema:
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Reagendar cita USA', href: '/reagendamiento-usa' },
                { label: 'Postales a casa', href: '/postcard' },
                { label: 'Portal de clientes', href: '/entrar' },
                { label: 'Asesor de vuelos', href: '/asesor-vuelos' },
              ].map((acc) => (
                <Link
                  key={acc.href}
                  href={acc.href}
                  className="inline-flex items-center gap-1 rounded-full bg-white border border-[#0d2b0d]/15 px-3.5 py-2 font-mono text-[11px] font-semibold text-[#0d2b0d] hover:bg-[#C8FF00] transition-colors"
                >
                  {acc.label} <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── SECCIÓN 4: MANIFIESTO · ESENCIA LATAM & LO QUE NUNCA SOMOS ── */}
      <section id="esencia" className="py-16 sm:py-24 bg-[#ECEEE8]">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 space-y-12">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#2F4A00]">
              [ Manifiesto · Misión y Esencia LATAM ]
            </p>
            <h2 className="font-monument text-2xl sm:text-4xl uppercase tracking-[-0.02em] text-[#0d2b0d]">
              Lo que creemos. Sin humo.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {ESENCIA.map((item, idx) => (
              <div
                key={item.titulo}
                className="rounded-2xl bg-[#FAFAF7] border border-[#0d2b0d]/12 p-5 sm:p-6 space-y-3 hover:border-[#2F4A00]/40 transition-colors"
              >
                <span className="inline-flex items-center justify-center rounded-full bg-[#C8FF00] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0d2b0d]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="font-monument text-sm sm:text-base uppercase leading-snug text-[#0d2b0d]">
                  {item.titulo}
                </h3>
                <p className="text-sm text-[#0d2b0d]/75 leading-relaxed">{item.texto}</p>
              </div>
            ))}
          </div>

          {/* Bloque de honestidad: Lo que NUNCA somos */}
          <div className="rounded-2xl bg-white border border-[#0d2b0d]/15 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-monument text-base sm:text-xl uppercase text-[#0d2b0d]">
                Lo que nunca vamos a ser
              </h3>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#2F4A00] font-bold">
                Honestidad ante todo
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {NUNCA.map((linea, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-[#FAFAF7] border border-[#0d2b0d]/10 px-4 py-3 text-sm text-[#0d2b0d]/85 flex items-start gap-2.5"
                >
                  <span className="font-mono text-xs font-bold text-red-700 mt-0.5">✕</span>
                  <span>{linea}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER EDITORIAL ── */}
      <footer className="bg-[#FAFAF7] border-t border-[#0d2b0d]/12 py-12">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <p className="font-monument text-xl sm:text-2xl uppercase text-[#0d2b0d]">
                LATINOAMÉRICA <span className="text-[#2F4A00]">· UNIVERSO LATAM</span>
              </p>
              <p className="text-sm text-[#0d2b0d]/70 max-w-lg">
                Consultora de viajes y educación en Brisbane, Australia. Construyendo herramientas reales para el migrante latino.
              </p>
            </div>
            <a
              href={WHATSAPP_UNIVERSO}
              target="_blank"
              rel="noopener noreferrer"
              className="self-start inline-flex items-center gap-2 rounded-full bg-[#C8FF00] px-5 py-3 font-monument text-xs font-bold uppercase tracking-[0.1em] text-[#0d2b0d] hover:bg-[#b8ef00] transition-colors"
            >
              Escribir por WhatsApp <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-6 border-t border-[#0d2b0d]/10">
            {RAMAS_UNIVERSO.map((r) => (
              <Link
                key={r.id}
                href={r.href}
                className="font-mono text-xs text-[#0d2b0d]/70 hover:text-[#2F4A00] hover:underline"
              >
                {r.index}. {r.nombre}
              </Link>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#0d2b0d]/55">
            <p>© {new Date().getFullYear()} LATAM VISA · Brisbane, Queensland, Australia</p>
            <p>Consultora de viajes y educación. No garantizamos aprobación de visas ni empleo.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
