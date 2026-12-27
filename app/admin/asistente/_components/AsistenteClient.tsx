'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type Anthropic from '@anthropic-ai/sdk'
import { Loader2, Mail, MessageCircle, Mic, Phone, PhoneOff, Send, Square, X } from 'lucide-react'
import { btnPrimario, btnSecundario, campo, foco, tarjeta } from '@/app/admin/deadlines/_components/ui'
import type { Borrador, NombreHerramienta } from '@/lib/asistente/herramientas'
import type { Accion } from '../hablar/route'
import { resolverBorrador, traerBorradores } from '../actions'
import { despertarVoz, escuchar, hablar, puedeOir, vocesEspanol } from './voz'

type Fase = 'colgada' | 'marcando' | 'oyendo' | 'pensando' | 'hablando' | 'pausa'

const TEXTO_FASE: Record<Fase, string> = {
  colgada: 'Tu mano derecha en LATAM VISA',
  marcando: 'Llamando…',
  oyendo: 'Te escucha',
  pensando: 'Revisando…',
  hablando: 'Hablando…',
  pausa: 'En pausa. Toca Hablar para seguir',
}

const ETIQUETAS: Record<NombreHerramienta, string> = {
  ver_pendientes: 'Revisó los pendientes',
  buscar_cliente: 'Buscó un cliente',
  listar_clientes: 'Miró la lista de clientes',
  crear_tarea: 'Creó una tarea',
  marcar_tarea_hecha: 'Marcó una tarea como hecha',
  mover_tarea: 'Movió una tarea de fecha',
  dejar_borrador: 'Dejó un borrador',
}

const CLAVE_VOZ = 'asistente_voz'
const CERRADA = 'Se cerró tu sesión. Recarga la página y entra de nuevo.'

async function pedir(init?: RequestInit) {
  const res = await fetch('/admin/asistente/hablar', init)
  // Si venció el candado 1, el middleware responde con la página de login.
  if (!res.headers.get('content-type')?.includes('json')) throw new Error(CERRADA)
  return { ok: res.ok, d: await res.json() }
}

export function AsistenteClient({ aviso, borradoresIniciales }: { aviso: string | null; borradoresIniciales: Borrador[] }) {
  const [fase, setFase] = useState<Fase>('colgada')
  const [dicho, setDicho] = useState('') // lo que va diciendo Cristian
  const [respuesta, setRespuesta] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [escrito, setEscrito] = useState('')
  const [borradores, setBorradores] = useState(borradoresIniciales)
  const [acciones, setAcciones] = useState<Accion[]>([])
  const [voces, setVoces] = useState<string[]>([])
  const [voz, setVoz] = useState<string | null>(null)
  const [oye, setOye] = useState(true)

  const historial = useRef<Anthropic.MessageParam[]>([])
  const parar = useRef<() => void>(() => {}) // calla o deja de oír, lo que esté pasando
  const llamada = useRef(0) // cambia al colgar: lo que llegue tarde se ignora
  const silencios = useRef(0)
  const vozRef = useRef<string | null>(null)

  useEffect(() => {
    setOye(puedeOir())
    const cargar = () => setVoces(vocesEspanol().map((v) => v.name))
    cargar()
    window.speechSynthesis?.addEventListener?.('voiceschanged', cargar)
    try {
      vozRef.current = localStorage.getItem(CLAVE_VOZ)
    } catch {}
    setVoz(vozRef.current)
    return () => {
      llamada.current++
      parar.current()
      window.speechSynthesis?.removeEventListener?.('voiceschanged', cargar)
    }
  }, [])

  // Las tres se llaman en círculo: oír → pensar → hablar → oír.
  const ciclo = useRef({ oir: () => {}, pensar: (_: string) => {}, decir: (_: string) => {} })

  ciclo.current.oir = () => {
    if (!puedeOir()) return setFase('pausa')
    const mia = llamada.current
    setDicho('')
    setFase('oyendo')
    parar.current = escuchar(setDicho, (f) => {
      if (mia !== llamada.current) return
      if ('texto' in f) {
        silencios.current = 0
        return ciclo.current.pensar(f.texto)
      }
      if (f.error === 'silencio' && ++silencios.current < 3) return ciclo.current.oir()
      silencios.current = 0
      setFase('pausa')
      if (f.error === 'permiso') setError('El navegador no tiene permiso de usar el micrófono. Actívalo en los ajustes del sitio. Mientras tanto le puedes escribir.')
      if (f.error === 'falla') setError('No pude oírte. Toca Hablar para intentar otra vez, o escríbele.')
    })
  }

  ciclo.current.decir = (texto) => {
    const mia = llamada.current
    setRespuesta(texto)
    setFase('hablando')
    parar.current = hablar(texto, vozRef.current, () => {
      if (mia === llamada.current) ciclo.current.oir()
    })
  }

  ciclo.current.pensar = async (texto) => {
    const mia = llamada.current
    parar.current = () => {}
    setError(null)
    setDicho(texto)
    setFase('pensando')
    const mensajes: Anthropic.MessageParam[] = [...historial.current, { role: 'user', content: texto }]
    try {
      const { ok, d } = await pedir({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mensajes }) })
      const hechas: Accion[] = d.acciones ?? []
      if (hechas.length) setAcciones((p) => [...hechas].reverse().concat(p).slice(0, 15))
      if (hechas.some((a) => a.nombre === 'dejar_borrador' && a.ok)) traerBorradores().then(setBorradores).catch(() => {})
      if (mia !== llamada.current) return
      if (!ok) throw new Error(d.error)
      historial.current = [...mensajes, ...d.nuevos]
      ciclo.current.decir(d.texto)
    } catch (e) {
      if (mia !== llamada.current) return
      setError(e instanceof Error ? e.message : 'No hay conexión.')
      setFase('pausa')
    }
  }

  const llamar = useCallback(async () => {
    despertarVoz()
    const mia = ++llamada.current
    silencios.current = 0
    setError(null)
    setAcciones([])
    setRespuesta('')
    setDicho('')
    setFase('marcando')
    try {
      const { ok, d } = await pedir()
      if (mia !== llamada.current) return
      if (!ok) throw new Error(d.error)
      historial.current = [
        { role: 'user', content: '(Cristian acaba de llamar)' },
        { role: 'assistant', content: d.saludo },
      ]
      ciclo.current.decir(d.saludo)
    } catch (e) {
      if (mia !== llamada.current) return
      setError(e instanceof Error ? e.message : 'No se pudo llamar.')
      setFase('colgada')
    }
  }, [])

  const colgar = () => {
    llamada.current++
    parar.current()
    setFase('colgada')
    setDicho('')
  }

  // Interrumpirla, o retomar después de una pausa.
  const hablarYo = () => {
    parar.current()
    setError(null)
    ciclo.current.oir()
  }

  const enviarEscrito = (e: React.FormEvent) => {
    e.preventDefault()
    const t = escrito.trim()
    if (!t || fase === 'pensando') return
    parar.current()
    setEscrito('')
    ciclo.current.pensar(t)
  }

  const elegirVoz = (nombre: string) => {
    vozRef.current = nombre
    setVoz(nombre)
    try {
      localStorage.setItem(CLAVE_VOZ, nombre)
    } catch {}
    hablar('Quihubo Cristian, así sueno yo.', nombre, () => {})
  }

  const cerrarBorrador = (id: string, estado: 'abierto' | 'descartado') => {
    const antes = borradores
    setBorradores((p) => p.filter((b) => b.id !== id))
    resolverBorrador(id, estado).catch(() => setBorradores(antes))
  }

  const enLlamada = fase !== 'colgada' && fase !== 'marcando'
  const halo = fase === 'hablando' ? 'shadow-[0_0_0_14px_rgba(200,255,0,0.35)]' : fase === 'oyendo' ? 'shadow-[0_0_0_7px_rgba(200,255,0,0.3)]' : ''

  return (
    <div className="mx-auto w-full max-w-[560px] space-y-5 pb-16 font-funnel">
      {aviso && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{aviso}</p>}

      <section className={`${tarjeta} flex flex-col items-center px-6 py-9 text-center`}>
        <div className={`flex h-24 w-24 items-center justify-center rounded-full bg-[#C8FF00] font-[PPMonumentExtended] text-3xl text-[#0d2b0d] motion-safe:transition-shadow ${halo}`}>V</div>
        <h1 className="mt-5 font-[PPMonumentExtended] text-3xl text-[#0d2b0d]">Vale</h1>
        <p aria-live="polite" className="mt-2 text-sm text-[#0d2b0d]/70">{TEXTO_FASE[fase]}</p>

        {enLlamada && (
          <div className="mt-5 min-h-[72px] w-full space-y-2 text-base leading-relaxed">
            {respuesta && <p className="text-[#0d2b0d]">{respuesta}</p>}
            {dicho && <p className="text-[#0d2b0d]/60">Tú: {dicho}</p>}
          </div>
        )}

        {enLlamada ? (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {oye && (fase === 'hablando' || fase === 'pausa') && (
                <button onClick={hablarYo} className={`inline-flex h-14 items-center gap-2 rounded-full bg-[#C8FF00] px-7 font-bold text-[#0d2b0d] hover:bg-[#b8ef00] ${foco}`}>
                  {fase === 'hablando' ? <Square className="h-4 w-4" /> : <Mic className="h-5 w-5" />}
                  {fase === 'hablando' ? 'Interrumpir' : 'Hablar'}
                </button>
              )}
              <button onClick={colgar} className={`inline-flex h-14 items-center gap-2 rounded-full bg-red-600 px-7 font-bold text-white hover:bg-red-700 ${foco}`}>
                <PhoneOff className="h-5 w-5" /> Colgar
              </button>
            </div>
            <form onSubmit={enviarEscrito} className="mt-6 flex w-full gap-2">
              <input value={escrito} onChange={(e) => setEscrito(e.target.value)} maxLength={2000} aria-label="Escribirle a Vale" placeholder="O escríbele aquí" className={campo} />
              <button type="submit" aria-label="Enviar" disabled={!escrito.trim() || fase === 'pensando'} className={`${btnSecundario} min-h-[44px] px-4`}><Send className="h-4 w-4" /></button>
            </form>
          </>
        ) : (
          <button onClick={llamar} disabled={fase === 'marcando'} className={`mt-7 inline-flex h-14 items-center gap-2 rounded-full bg-[#C8FF00] px-9 text-base font-bold text-[#0d2b0d] hover:bg-[#b8ef00] disabled:opacity-60 ${foco}`}>
            {fase === 'marcando' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Phone className="h-5 w-5" />} Llamar
          </button>
        )}

        {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
        {!oye && <p className="mt-5 text-sm text-[#0d2b0d]/70">Este navegador no puede oírte. Ábrela en Safari o Chrome, o escríbele.</p>}

        {!enLlamada && voces.length > 1 && (
          <label className="mt-7 block w-full max-w-[300px] text-left text-xs font-semibold text-[#0d2b0d]">
            Su voz
            <select value={voz && voces.includes(voz) ? voz : voces[0]} onChange={(e) => elegirVoz(e.target.value)} className={`${campo} mt-1 font-normal`}>
              {voces.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
        )}
      </section>

      {borradores.length > 0 && (
        <section className={`${tarjeta} p-5`}>
          <h2 className="text-sm font-bold text-[#0d2b0d]">Borradores para revisar</h2>
          <ul className="mt-3 divide-y divide-[#0d2b0d]/10">
            {borradores.map((b) => (
              <li key={b.id} className="py-4 first:pt-0 last:pb-0">
                <p className="text-sm font-semibold text-[#0d2b0d]">{b.cliente}{b.asunto ? ` · ${b.asunto}` : ''}</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-[#0d2b0d]/80">{b.mensaje}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {b.enlace && (
                    <a href={b.enlace} target="_blank" rel="noopener noreferrer" onClick={() => cerrarBorrador(b.id, 'abierto')} className={btnPrimario}>
                      {b.canal === 'whatsapp' ? <MessageCircle className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
                      {b.canal === 'whatsapp' ? 'Abrir en WhatsApp' : 'Abrir en el correo'}
                    </a>
                  )}
                  <button onClick={() => cerrarBorrador(b.id, 'descartado')} className={btnSecundario}><X className="h-4 w-4" /> Descartar</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {acciones.length > 0 && (
        <section className={`${tarjeta} p-5`}>
          <h2 className="text-sm font-bold text-[#0d2b0d]">Lo que hizo en esta llamada</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {acciones.map((a, i) => (
              <li key={acciones.length - i} className={a.ok ? 'text-[#0d2b0d]/80' : 'text-red-700'}>
                {a.ok ? `${ETIQUETAS[a.nombre as NombreHerramienta] ?? a.nombre}${a.detalle ? `: ${a.detalle}` : ''}` : `No se pudo: ${a.detalle}`}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
