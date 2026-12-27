'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Languages, Lightbulb, Loader2, Mic, RotateCcw, Send, Square, Volume2 } from 'lucide-react'
import { despertarVoz, escuchar, hablar, puedeOir } from '@/app/admin/asistente/_components/voz'
import { ESCENAS, MAX_TURNOS, NIVELES, type Nivel } from '@/lib/previa/escenas'
import type { Cierre, Turno } from '@/lib/previa/agente'

interface Linea {
  de: 'tu' | 'personaje'
  texto: string
  traduccion?: string
  ayuda?: string
}

const foco = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F4A00] focus-visible:ring-offset-2'
const neon = `inline-flex items-center justify-center gap-2 rounded-full bg-[#C8FF00] px-5 min-h-[48px] font-bold text-[#0d2b0d] hover:bg-[#b8ef00] disabled:opacity-50 ${foco}`
const claro = `inline-flex items-center justify-center gap-2 rounded-full border border-[#0d2b0d]/20 bg-white px-4 min-h-[44px] text-sm font-semibold text-[#0d2b0d] hover:border-[#0d2b0d]/50 disabled:opacity-50 ${foco}`
const titulo = { fontFamily: 'var(--font-monument-black)', letterSpacing: '-0.03em', lineHeight: 0.98 }

export function PreviaClient() {
  const [nivel, setNivel] = useState<Nivel>('defiendo')
  const [situacion, setSituacion] = useState('')
  const [escena, setEscena] = useState<string | null>(null)
  const [lineas, setLineas] = useState<Linea[]>([])
  const [pista, setPista] = useState('')
  const [verPista, setVerPista] = useState(false)
  const [traducidas, setTraducidas] = useState<Record<number, boolean>>({})
  const [texto, setTexto] = useState('')
  const [oyendo, setOyendo] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cierre, setCierre] = useState<Cierre | null>(null)
  const [hayMicro, setHayMicro] = useState(false)
  const pararOido = useRef<(() => void) | null>(null)
  const callar = useRef<(() => void) | null>(null)
  const pedido = useRef<AbortController | null>(null)
  const final = useRef<HTMLDivElement>(null)

  const silencio = () => {
    pararOido.current?.()
    callar.current?.()
    pararOido.current = callar.current = null
    setOyendo(false)
  }

  useEffect(() => {
    setHayMicro(puedeOir())
    return () => {
      pararOido.current?.()
      callar.current?.()
      pedido.current?.abort()
    }
  }, [])
  useEffect(() => {
    final.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [lineas, cargando, verPista])

  const decir = (t: string, velocidad = nivel === 'arrancando' ? 0.8 : 0.95) => {
    callar.current?.()
    callar.current = hablar(t, null, () => {}, { ingles: true, velocidad })
  }

  async function pedir<T>(accion: 'turno' | 'cierre', id: string, dialogo: Linea[]): Promise<T | null> {
    const control = new AbortController()
    pedido.current = control
    setCargando(true)
    setError(null)
    try {
      const res = await fetch('/english/previa/hablar', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ accion, escena: id, situacion: id === 'propia' ? situacion : undefined, nivel, dialogo: dialogo.map(({ de, texto }) => ({ de, texto: texto.slice(0, 600) })) }),
        signal: control.signal,
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      return d as T
    } catch (e) {
      if (!control.signal.aborted) setError(e instanceof Error && e.message ? e.message : 'Se cayó la conexión. Intenta otra vez.')
      return null
    } finally {
      if (pedido.current === control) setCargando(false)
    }
  }

  async function turno(id: string, dialogo: Linea[]): Promise<boolean> {
    const t = await pedir<Turno>('turno', id, dialogo)
    if (!t) return false
    setLineas([...dialogo.map((l, i) => (i === dialogo.length - 1 && l.de === 'tu' ? { ...l, ayuda: t.ayuda } : l)), { de: 'personaje', texto: t.personaje, traduccion: t.traduccion }])
    setPista(t.pista)
    setVerPista(false)
    decir(t.personaje)
    return true
  }

  function empezar(id: string) {
    despertarVoz()
    setEscena(id)
    setCierre(null)
    setError(null)
    setTexto('')
    setPista('')
    setVerPista(false)
    setTraducidas({})
    window.scrollTo(0, 0)
    const e = ESCENAS.find((x) => x.id === id)
    if (e) {
      setLineas([{ de: 'personaje', texto: e.apertura, traduccion: e.aperturaEs }])
      decir(e.apertura)
    } else {
      setLineas([])
      void turno(id, [])
    }
  }

  function salir() {
    silencio()
    pedido.current?.abort()
    setCargando(false)
    setEscena(null)
    setCierre(null)
    setLineas([])
    setError(null)
  }

  function microfono() {
    if (oyendo) {
      // Conserva lo que ya se alcanzó a oír.
      silencio()
      return
    }
    silencio()
    setError(null)
    setOyendo(true)
    const antes = texto.trim() ? `${texto.trim()} ` : ''
    pararOido.current = escuchar(
      (parcial) => setTexto((antes + parcial).slice(0, 600)),
      (f) => {
        setOyendo(false)
        pararOido.current = null
        if ('error' in f) setError(f.error === 'permiso' ? 'Dale permiso al micrófono en tu navegador, o escribe tu respuesta.' : 'No te alcancé a oír. Toca otra vez y habla con calma.')
      },
      'en-AU'
    )
  }

  async function enviar() {
    const dicho = texto.trim()
    if (!dicho || cargando || !escena) return
    silencio()
    despertarVoz()
    const antes = lineas
    const nuevas: Linea[] = [...lineas, { de: 'tu', texto: dicho }]
    setLineas(nuevas)
    setTexto('')
    if (!(await turno(escena, nuevas)) && !pedido.current?.signal.aborted) {
      // Si falla, la persona no pierde lo que dijo.
      setLineas(antes)
      setTexto(dicho)
    }
  }

  async function terminar() {
    if (!escena) return
    silencio()
    const c = await pedir<Cierre>('cierre', escena, lineas)
    if (c) {
      setCierre(c)
      window.scrollTo(0, 0)
    }
  }

  const dichas = lineas.filter((l) => l.de === 'tu').length
  const actual = ESCENAS.find((e) => e.id === escena)
  const personaje = actual?.personaje ?? 'Tu compañero virtual'
  const avisoError = error && (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      {error}
    </p>
  )

  return (
    <div className="min-h-screen bg-[#ECEEE8] font-funnel text-[#0d2b0d]">
      <header className="sticky top-0 z-40 border-b border-[#0d2b0d]/10 bg-[#ECEEE8]/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-5">
          {escena ? (
            <button type="button" onClick={salir} className={`inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold ${foco}`}>
              <ArrowLeft className="h-4 w-4" /> Cambiar escena
            </button>
          ) : (
            <Link href="/english" className={`inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold ${foco}`}>
              <ArrowLeft className="h-4 w-4" /> LATAM English
            </Link>
          )}
          {escena && !cierre && (
            <span className="text-sm tabular-nums text-[#0d2b0d]/70">
              {dichas} de {MAX_TURNOS}
            </span>
          )}
        </div>
      </header>

      {!escena && (
        <main className="mx-auto max-w-2xl space-y-9 px-5 py-9">
          <div className="space-y-4">
            <h1 className="uppercase" style={{ ...titulo, fontSize: 'clamp(2.8rem, 13vw, 5rem)' }}>
              La Previa
            </h1>
            <p className="text-xl leading-snug">Ensaya hoy, en inglés, lo que mañana te toca de verdad.</p>
            <p className="text-[#0d2b0d]/75">Aquí te puedes equivocar tranquilo. Hablas con un compañero virtual, él te responde, y al final te llevas tus propias frases mejoradas.</p>
          </div>

          <fieldset>
            <legend className="mb-3 font-semibold">¿Cómo está tu inglés hoy?</legend>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(NIVELES) as Nivel[]).map((n) => (
                <button key={n} type="button" aria-pressed={nivel === n} onClick={() => setNivel(n)} className={`min-h-[48px] rounded-xl border px-2 text-sm font-semibold ${foco} ${nivel === n ? 'border-[#2F4A00] bg-[#2F4A00] text-white' : 'border-[#0d2b0d]/20 bg-white'}`}>
                  {NIVELES[n].nombre}
                </button>
              ))}
            </div>
          </fieldset>

          <form
            className="space-y-3 rounded-2xl bg-[#2F4A00] p-5 text-white"
            onSubmit={(e) => {
              e.preventDefault()
              if (situacion.trim().length >= 8) empezar('propia')
            }}
          >
            <label htmlFor="situacion" className="block text-lg font-semibold">
              ¿Qué te toca hacer en inglés esta semana?
            </label>
            <textarea id="situacion" value={situacion} onChange={(e) => setSituacion(e.target.value)} maxLength={400} rows={3} placeholder="Ej: mañana tengo que llamar al banco porque me bloquearon la tarjeta" className={`w-full rounded-xl bg-white p-3 text-base text-[#0d2b0d] placeholder:text-[#0d2b0d]/55 ${foco}`} />
            <button type="submit" disabled={situacion.trim().length < 8} className={`${neon} w-full`}>
              Ensayar esto <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <section className="space-y-3">
            <h2 className="font-semibold">O arranca con una de estas</h2>
            <ul className="divide-y divide-[#0d2b0d]/10 overflow-hidden rounded-2xl border border-[#0d2b0d]/10 bg-white">
              {ESCENAS.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => empezar(e.id)} className={`flex w-full items-center justify-between gap-4 p-4 text-left hover:bg-[#F2FBDD] ${foco} focus-visible:ring-inset focus-visible:ring-offset-0`}>
                    <span>
                      <span className="block font-semibold">{e.titulo}</span>
                      <span className="mt-0.5 block text-sm text-[#0d2b0d]/70">{e.gancho}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#2F4A00]" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <p className="text-sm text-[#0d2b0d]/70">Es práctica de idioma, no asesoría legal, médica ni de visas. No escribas datos privados: puedes inventarlos.</p>
        </main>
      )}

      {escena && !cierre && (
        <main className="mx-auto flex h-[calc(100dvh-3.5rem-1px)] max-w-2xl flex-col">
          <div data-lenis-prevent className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-6" aria-live="polite">
            <h1 className="text-lg font-semibold">{actual?.titulo ?? situacion}</h1>
            {lineas.map((l, i) =>
              l.de === 'personaje' ? (
                <div key={i} className="max-w-[88%] space-y-2">
                  <p className="text-xs text-[#0d2b0d]/70">{personaje}</p>
                  <div className="rounded-2xl rounded-tl-sm border border-[#0d2b0d]/10 bg-white p-4">
                    <p lang="en" className="text-lg leading-snug">{l.texto}</p>
                    {traducidas[i] && <p className="mt-2 text-sm text-[#0d2b0d]/75">{l.traduccion}</p>}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <button type="button" onClick={() => decir(l.texto, 0.7)} className={`inline-flex min-h-[44px] items-center gap-1.5 px-2 text-sm font-semibold text-[#2F4A00] ${foco}`}>
                      <Volume2 className="h-4 w-4" /> Más lento
                    </button>
                    <button type="button" aria-pressed={!!traducidas[i]} onClick={() => setTraducidas((t) => ({ ...t, [i]: !t[i] }))} className={`inline-flex min-h-[44px] items-center gap-1.5 px-2 text-sm font-semibold text-[#2F4A00] ${foco}`}>
                      <Languages className="h-4 w-4" /> {traducidas[i] ? 'Ocultar' : 'En español'}
                    </button>
                  </div>
                </div>
              ) : (
                <div key={i} className="ml-auto max-w-[88%] space-y-2">
                  <p lang="en" className="rounded-2xl rounded-tr-sm bg-[#2F4A00] p-4 text-lg leading-snug text-white">{l.texto}</p>
                  {l.ayuda && <p className="rounded-xl bg-[#F2FBDD] px-4 py-3 text-sm">{l.ayuda}</p>}
                </div>
              )
            )}
            {cargando && (
              <p className="flex items-center gap-2 text-sm text-[#0d2b0d]/70">
                <Loader2 className="h-4 w-4 animate-spin" /> Un momento…
              </p>
            )}
            {avisoError}
            {error && lineas.length === 0 && (
              <button type="button" onClick={() => empezar(escena)} className={claro}>
                <RotateCcw className="h-4 w-4" /> Intentar otra vez
              </button>
            )}
            <div ref={final} />
          </div>

          <div className="shrink-0 space-y-3 border-t border-[#0d2b0d]/10 bg-[#ECEEE8] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            {verPista && pista && (
              <p className="rounded-xl bg-[#F2FBDD] px-4 py-3 text-sm">
                Puedes decir: <span lang="en" className="font-semibold">{pista}</span>
              </p>
            )}
            {dichas >= MAX_TURNOS ? (
              <button type="button" onClick={terminar} disabled={cargando} className={`${neon} w-full`}>
                Ver lo que me llevo <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <>
                <div className="flex items-end gap-2">
                  <label htmlFor="respuesta" className="sr-only">Tu respuesta en inglés</label>
                  <textarea id="respuesta" lang="en" rows={2} value={texto} onChange={(e) => setTexto(e.target.value)} readOnly={oyendo} maxLength={600} placeholder={oyendo ? 'Te escucho…' : hayMicro ? 'Toca el micrófono y habla' : 'Escribe en inglés'} className={`min-w-0 flex-1 resize-none rounded-xl border border-[#0d2b0d]/20 bg-white p-3 text-base placeholder:text-[#0d2b0d]/60 ${foco}`} />
                  {hayMicro && (
                    <button type="button" onClick={microfono} disabled={cargando || lineas.length === 0} aria-label={oyendo ? 'Parar de escuchar' : 'Hablar'} className={`${texto && !oyendo ? claro : neon} h-14 w-14 shrink-0 !px-0`}>
                      {oyendo ? <Square className="h-5 w-5 fill-current" /> : <Mic className="h-6 w-6" />}
                    </button>
                  )}
                  {(texto.trim() || !hayMicro) && !oyendo && (
                    <button type="button" onClick={enviar} disabled={cargando || !texto.trim() || lineas.length === 0} aria-label="Enviar" className={`${neon} h-14 w-14 shrink-0 !px-0`}>
                      <Send className="h-5 w-5" />
                    </button>
                  )}
                </div>
                <div className="flex justify-between gap-2">
                  <button type="button" onClick={() => setVerPista(true)} disabled={!pista || cargando} className={claro}>
                    <Lightbulb className="h-4 w-4" /> Me quedé en blanco
                  </button>
                  <button type="button" onClick={terminar} disabled={dichas === 0 || cargando} className={claro}>
                    Terminar
                  </button>
                </div>
              </>
            )}
          </div>
        </main>
      )}

      {cierre && escena && (
        <main className="mx-auto max-w-2xl space-y-8 px-5 py-9">
          <h1 className="uppercase" style={{ ...titulo, fontSize: 'clamp(2.2rem, 9vw, 3.6rem)' }}>
            Esto te llevas
          </h1>
          <p className="text-lg leading-snug">{cierre.logro}</p>
          {cierre.frases.length > 0 && (
            <ul className="space-y-3">
              {cierre.frases.slice(0, 3).map((f, i) => (
                <li key={i} className="space-y-2 rounded-2xl border border-[#0d2b0d]/10 bg-white p-5">
                  <p className="text-sm text-[#0d2b0d]/70">
                    Dijiste: <span lang="en">{f.dijiste}</span>
                  </p>
                  <p lang="en" className="text-xl font-semibold leading-snug">{f.mejor}</p>
                  <p className="text-sm">{f.porque}</p>
                  <button type="button" onClick={() => decir(f.mejor, 0.85)} className={`${claro} mt-1`}>
                    <Volume2 className="h-4 w-4" /> Oírla
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="rounded-2xl bg-[#2F4A00] p-5 text-white">
            <h2 className="font-semibold">Ahora, en la vida real</h2>
            <p className="mt-1">{cierre.reto}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => empezar(escena)} className={neon}>
              <RotateCcw className="h-4 w-4" /> Otra vez, ahora mejor
            </button>
            <button type="button" onClick={salir} className={`${claro} min-h-[48px]`}>
              Ensayar otra cosa
            </button>
          </div>
        </main>
      )}
    </div>
  )
}
