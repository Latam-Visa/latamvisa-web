'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, Circle } from 'lucide-react'
import type { Estado } from '@/lib/universo/data'
import { obtenerVecinosRama, type RamaDetalle } from '@/lib/universo/ramas'

const ESTADO_BADGE: Record<Estado, string> = {
  activo: 'bg-[#C8FF00] text-[#0d2b0d] border-[#2F4A00]/30',
  prioridad: 'bg-[#2F4A00] text-[#C8FF00] border-[#2F4A00]',
  beta: 'bg-[#F2FBDD] text-[#2F4A00] border-[#C8FF00]',
  prueba: 'bg-[#FFFBEB] text-[#92400E] border-[#FCD34D]',
  construccion: 'bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE]',
  nueva: 'bg-white text-[#0d2b0d] border-[#0d2b0d]/25',
  idea: 'bg-[#F5F5F0] text-[#525252] border-[#D4D4D4]',
}

export function RamaUniversoView({ rama }: { rama: RamaDetalle }) {
  const [marcados, setMarcados] = useState<Record<number, boolean>>({})
  const vecinos = obtenerVecinosRama(rama.id)

  const totalCheck = rama.checklist.length
  const completados = Object.values(marcados).filter(Boolean).length
  const progresoPct = totalCheck > 0 ? Math.round((completados / totalCheck) * 100) : 0

  const waHref = `https://wa.me/61426779734?text=${encodeURIComponent(rama.whatsappTexto)}`

  const toggleItem = (idx: number) => {
    setMarcados((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  return (
    <div className="min-h-screen bg-[#ECEEE8] text-[#0d2b0d] font-funnel selection:bg-[#C8FF00] selection:text-[#0d2b0d]">
      {/* Header editorial estilo josesentis.com */}
      <header className="sticky top-0 z-40 bg-[#ECEEE8]/90 backdrop-blur-md border-b border-[#0d2b0d]/10">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link
            href="/toto"
            className="inline-flex items-center gap-2 font-monument text-[11px] uppercase tracking-[0.12em] text-[#0d2b0d] hover:text-[#2F4A00]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>[ Universo LATAM ]</span>
          </Link>

          <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.16em] text-[#0d2b0d]/60">
            {rama.index}. · 0{rama.pasoNumero} {rama.pasoTitulo}
          </span>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C8FF00] px-4 py-2 font-monument text-[10px] font-bold uppercase tracking-[0.12em] text-[#0d2b0d] hover:bg-[#b8ef00] transition-colors"
          >
            Hablemos <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-5 sm:px-8 py-10 sm:py-16 space-y-10 sm:space-y-14">
        {/* Hero editorial de la rama */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#2F4A00]">
              RAMA {rama.index} / 12
            </span>
            <span className="text-[#0d2b0d]/30">·</span>
            <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#0d2b0d]/70">
              Pilar 0{rama.pasoNumero} · {rama.pasoTitulo}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] ${
                ESTADO_BADGE[rama.estado]
              }`}
            >
              {rama.estadoLabel}
            </span>
          </div>

          <h1
            className="font-black uppercase text-[#0d2b0d]"
            style={{
              fontFamily: 'var(--font-monument-black)',
              fontSize: 'clamp(2.2rem, 7vw, 5.2rem)',
              letterSpacing: '-0.04em',
              lineHeight: 0.94,
            }}
          >
            {rama.nombre}
          </h1>

          <p className="text-lg sm:text-xl text-[#0d2b0d]/85 max-w-2xl leading-relaxed">
            {rama.subtituloHero}
          </p>

          {/* Visual principal (foto real o lámina editorial) */}
          <div className="relative overflow-hidden rounded-2xl border border-[#0d2b0d]/12 aspect-[16/8] sm:aspect-[16/6.5]">
            {rama.imagen ? (
              <>
                <Image
                  src={rama.imagen}
                  alt={rama.nombre}
                  fill
                  priority
                  sizes="(max-width: 1200px) 100vw, 1200px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
                  <p className="text-sm sm:text-base text-white/90 max-w-xl font-medium">
                    {rama.tagline}
                  </p>
                  <span className="rounded-full bg-[#C8FF00] px-3 py-1 font-mono text-xs font-bold text-[#0d2b0d]">
                    {rama.index}.
                  </span>
                </div>
              </>
            ) : (
              <div
                className={`relative h-full w-full bg-gradient-to-br ${rama.acentoFondo} p-6 sm:p-10 flex flex-col justify-between`}
              >
                <div
                  className="absolute inset-0 opacity-[0.12]"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(200,255,0,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(200,255,0,0.4) 1px, transparent 1px)',
                    backgroundSize: '40px 40px',
                  }}
                />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#C8FF00]">
                    UNIVERSO LATAM · {rama.nombre.toUpperCase()}
                  </span>
                  <span className="font-monument text-5xl sm:text-7xl font-black text-white/10 select-none">
                    {rama.index}
                  </span>
                </div>
                <p className="relative z-10 text-base sm:text-xl text-white/90 max-w-2xl leading-relaxed">
                  {rama.tagline}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Qué incluye esta rama */}
        {rama.queIncluye.length > 0 && (
          <section className="space-y-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#2F4A00]">
              [ Qué trabajamos aquí ]
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {rama.queIncluye.map((bloque, i) => (
                <div
                  key={bloque.titulo}
                  className="rounded-2xl bg-[#FAFAF7] border border-[#0d2b0d]/12 p-5 sm:p-6 space-y-2.5"
                >
                  <span className="inline-flex items-center justify-center rounded-full bg-[#C8FF00] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0d2b0d]">
                    0{i + 1}
                  </span>
                  <h2 className="font-monument text-sm sm:text-base uppercase text-[#0d2b0d]">
                    {bloque.titulo}
                  </h2>
                  <p className="text-sm text-[#0d2b0d]/75 leading-relaxed">{bloque.detalle}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Checklist interactivo */}
        {rama.checklist.length > 0 && (
          <section className="rounded-2xl bg-[#FAFAF7] border border-[#0d2b0d]/12 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#2F4A00]">
                  [ Hoja de ruta práctica ]
                </p>
                <h2 className="font-monument text-lg sm:text-xl uppercase text-[#0d2b0d] mt-1">
                  {rama.checklistTitulo}
                </h2>
              </div>
              <span className="rounded-full bg-[#F2FBDD] border border-[#C8FF00] px-3 py-1 font-mono text-xs font-bold text-[#2F4A00] tabular-nums">
                {completados} / {totalCheck} ({progresoPct}%)
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-[#0d2b0d]/10 overflow-hidden">
              <div
                className="h-full bg-[#2F4A00] transition-all duration-300"
                style={{ width: `${progresoPct}%` }}
              />
            </div>

            <ul className="space-y-2.5">
              {rama.checklist.map((item, idx) => {
                const hecho = Boolean(marcados[idx])
                return (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => toggleItem(idx)}
                      className={`w-full text-left rounded-xl border p-3.5 sm:p-4 flex items-start gap-3 transition-colors ${
                        hecho
                          ? 'bg-[#F2FBDD]/75 border-[#C8FF00] text-[#0d2b0d]'
                          : 'bg-white border-[#0d2b0d]/10 text-[#0d2b0d] hover:border-[#2F4A00]/35'
                      }`}
                    >
                      {hecho ? (
                        <CheckCircle2 className="w-5 h-5 text-[#2F4A00] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#0d2b0d]/35 shrink-0 mt-0.5" />
                      )}
                      <span className={`text-sm leading-relaxed ${hecho ? 'line-through opacity-75' : ''}`}>
                        {item}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {/* Bloque extra (ej. Blog en LATAM Camello) */}
        {rama.extraBloque && (
          <section className="rounded-2xl bg-[#2F4A00] text-white p-6 sm:p-8 space-y-4">
            <span className="inline-flex rounded-full bg-[#C8FF00] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0d2b0d]">
              {rama.extraBloque.etiqueta}
            </span>
            <h2 className="font-monument text-xl sm:text-2xl uppercase text-white">
              {rama.extraBloque.titulo}
            </h2>
            <p className="text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed">
              {rama.extraBloque.descripcion}
            </p>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              {rama.extraBloque.items.map((txt, i) => (
                <li
                  key={i}
                  className="rounded-xl bg-white/10 border border-white/15 p-4 text-sm text-white/90 leading-snug"
                >
                  <span className="font-mono text-xs text-[#C8FF00] block mb-1">0{i + 1}</span>
                  {txt}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* CTA + Nota de honestidad */}
        <section className="rounded-2xl bg-white border border-[#0d2b0d]/12 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-monument text-lg sm:text-2xl uppercase text-[#0d2b0d]">
              ¿Quieres arrancar con {rama.nombre}?
            </h2>
            <p className="text-sm text-[#0d2b0d]/75 leading-relaxed">
              Escríbenos directo por WhatsApp y cuéntanos en qué etapa estás en Australia o desde Latinoamérica. Respondemos nosotros, sin bots.
            </p>
            {rama.notaHonesta && (
              <p className="text-xs text-[#0d2b0d]/60 pt-1">{rama.notaHonesta}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#C8FF00] px-5 py-3 font-monument text-xs font-bold uppercase tracking-[0.1em] text-[#0d2b0d] hover:bg-[#b8ef00] transition-colors"
            >
              Hablar por WhatsApp <ArrowUpRight className="w-4 h-4" />
            </a>
            <Link
              href="/toto"
              className="inline-flex items-center gap-2 rounded-full bg-[#FAFAF7] border border-[#0d2b0d]/15 px-5 py-3 font-monument text-xs font-bold uppercase tracking-[0.1em] text-[#0d2b0d] hover:border-[#0d2b0d]/40 transition-colors"
            >
              Ver todo el universo
            </Link>
          </div>
        </section>

        {/* Navegación anterior / siguiente rama (estilo case study de josesentis.com) */}
        {vecinos && (
          <nav
            aria-label="Otras ramas del Universo LATAM"
            className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#0d2b0d]/12"
          >
            <Link
              href={vecinos.anterior.href}
              className="group rounded-2xl bg-[#FAFAF7] border border-[#0d2b0d]/12 p-5 flex items-center justify-between gap-3 hover:bg-[#F2FBDD]/70 hover:border-[#C8FF00] transition-colors"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0d2b0d]/55">
                  ← Rama anterior · {vecinos.anterior.index}
                </p>
                <p className="font-monument text-sm sm:text-base uppercase text-[#0d2b0d] mt-1">
                  {vecinos.anterior.nombre}
                </p>
              </div>
              <ArrowLeft className="w-4 h-4 text-[#2F4A00] shrink-0" />
            </Link>

            <Link
              href={vecinos.siguiente.href}
              className="group rounded-2xl bg-[#FAFAF7] border border-[#0d2b0d]/12 p-5 flex items-center justify-between gap-3 sm:text-right hover:bg-[#F2FBDD]/70 hover:border-[#C8FF00] transition-colors"
            >
              <ArrowRight className="w-4 h-4 text-[#2F4A00] shrink-0 sm:order-2" />
              <div className="sm:ml-auto">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0d2b0d]/55">
                  Siguiente rama · {vecinos.siguiente.index} →
                </p>
                <p className="font-monument text-sm sm:text-base uppercase text-[#0d2b0d] mt-1">
                  {vecinos.siguiente.nombre}
                </p>
              </div>
            </Link>
          </nav>
        )}
      </main>
    </div>
  )
}
