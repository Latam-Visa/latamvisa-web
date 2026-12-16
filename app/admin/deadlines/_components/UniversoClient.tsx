'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown, ListTodo, Network } from 'lucide-react'
import { ESENCIA, ESTADOS, NUNCA, PASOS, type Estado, type RamaUniverso } from '@/lib/universo/data'
import { formatEs, type Fecha } from '@/lib/deadlines/dates'
import { UniversoConceptual } from './UniversoConceptual'
import { botonVidrio, botonVidrioActivo } from './Conceptual'
import { PuntoPrioridad, btnSecundario, foco, tarjeta } from './ui'
import type { Prioridad } from '@/lib/deadlines/routine'

export interface TareaLigada { id: string; due_date: Fecha; title: string; rama: string; prioridad: Prioridad | null }

// Estilos por estado: neón, contorno o verde oscuro. Nunca negro.
const ESTILO_ESTADO: Record<Estado, string> = {
  activo: 'bg-[#C8FF00] text-[#2F4A00] border-transparent',
  prioridad: 'bg-[#2F4A00] text-white border-transparent',
  beta: 'bg-white text-[#2F4A00] border-[#2F4A00]',
  prueba: 'bg-white text-[#2F4A00] border-[#2F4A00]',
  construccion: 'bg-[#C8FF00]/40 text-[#2F4A00] border-[#2F4A00]/30',
  nueva: 'bg-white text-[#0d2b0d]/70 border-[#0d2b0d]/30',
  idea: 'bg-white text-[#0d2b0d]/70 border-[#0d2b0d]/30',
}

function Pildora({ estado }: { estado: Estado }) {
  return (
    <span className={`inline-block rounded-full border text-[11px] font-bold uppercase tracking-wide leading-none px-2 py-1 ${ESTILO_ESTADO[estado]}`}>
      {ESTADOS[estado].es} <span className="font-medium opacity-70">· {ESTADOS[estado].cs}</span>
    </span>
  )
}

export function UniversoClient({ tareas }: { tareas: TareaLigada[] }) {
  const [filtro, setFiltro] = useState<Estado | 'todos'>('todos')
  const [paso, setPaso] = useState<number | null>(null)
  const [rama, setRama] = useState<string | null>(null)
  const [esencia, setEsencia] = useState<number | null>(null)
  const [verEsencia, setVerEsencia] = useState(false)
  const [vista, setVista] = useState<'mapa' | 'lista'>('mapa')

  const estadosUsados = (Object.keys(ESTADOS) as Estado[]).filter((e) => PASOS.some((p) => p.ramas.some((r) => r.estado === e)))
  const todas = PASOS.flatMap((p) => p.ramas)
  const pasoActivo = (n: number) => paso === null || paso === n
  const ramaVisible = (r: RamaUniverso) => filtro === 'todos' || r.estado === filtro || r.hijos?.some((h) => h.estado === filtro)
  const seleccionada = todas.find((r) => r.id === rama) || null
  const tareasDe = (r: RamaUniverso) => (r.tareasDe ? tareas.filter((t) => t.rama === r.tareasDe) : [])

  return (
    <div className="max-w-[1400px] mx-auto w-full space-y-6 pb-16 font-funnel text-[#0d2b0d]">
      <header className="space-y-3">
        <div>
          <h1 className="font-monument text-2xl sm:text-3xl uppercase">Universo LATAM</h1>
          <p className="text-sm text-[#0d2b0d]/70">Vesmír LATAM · Mapa conceptual</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/deadlines" className={btnSecundario}><ListTodo className="w-4 h-4" />Planner</Link>
          <Link href="/admin/deadlines/mapa" className={btnSecundario}><Network className="w-4 h-4" />Mapa de tareas</Link>
        </div>
        <p className="text-sm font-semibold text-[#2F4A00]">“Tu pasaporte no te define; tu plan, tu claridad y tu historia sí.”</p>
      </header>

      {/* Nodo raíz */}
      {vista === 'lista' && <section className="rounded-2xl bg-[#2F4A00] text-white p-5 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C8FF00]">Latinoamérica · El migrante latino</p>
        <p className="font-monument text-lg sm:text-2xl leading-snug mt-1">Sacarle todo el provecho al país, demostrando de qué estamos hechos.</p>
        <p className="text-sm text-white/80 mt-1">Vytěžit z nové země maximum a ukázat, co v nás Latinoameričanech je.</p>
      </section>}

      <div className="flex gap-2" role="group" aria-label="Tipo de vista">
        {(['mapa', 'lista'] as const).map((v) => (
          <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)} className={vista === v ? botonVidrioActivo : botonVidrio}>
            {v === 'mapa' ? 'Mapa' : 'Lista'}
          </button>
        ))}
      </div>

      {vista === 'mapa' && <UniversoConceptual tareas={tareas} />}

      {/* Filtros */}
      {vista === 'lista' && <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
        {(['todos', ...estadosUsados] as (Estado | 'todos')[]).map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={filtro === e}
            onClick={() => setFiltro(e)}
            className={`inline-flex items-center rounded-full px-3.5 min-h-[40px] text-sm font-semibold ${foco} ${
              filtro === e ? 'bg-[#C8FF00] border border-[#2F4A00]/40' : 'bg-white border border-[#0d2b0d]/15 hover:border-[#0d2b0d]/40'
            }`}
          >
            {e === 'todos' ? 'Todos' : ESTADOS[e].es}
          </button>
        ))}
      </div>}

      {/* Pasos y ramas */}
      {vista === 'lista' && <div className="grid grid-cols-1 lg:grid-cols-6 gap-x-3 gap-y-5">
        {PASOS.map((p) => {
          const ramas = p.ramas.filter(ramaVisible)
          const atenuado = !pasoActivo(p.n)
          return (
            <div key={p.n} className={`flex flex-col gap-3 motion-safe:transition-opacity ${atenuado ? 'opacity-40' : ''}`}>
              <button
                type="button"
                aria-pressed={paso === p.n}
                onClick={() => setPaso(paso === p.n ? null : p.n)}
                className={`rounded-2xl bg-[#C8FF00] p-3 text-center min-h-[64px] border-2 ${paso === p.n ? 'border-[#2F4A00]' : 'border-transparent'} ${foco}`}
              >
                <span className="block font-monument text-sm leading-tight">0{p.n} · {p.es}</span>
                <span className="block text-xs text-[#0d2b0d]/80">{p.cs}</span>
              </button>

              <div className="flex flex-col gap-3 pl-3 lg:pl-0 border-l-2 border-[#2F4A00]/25 lg:border-l-0 ml-2 lg:ml-0">
                {ramas.length === 0 && <p className="text-xs text-[#0d2b0d]/50">Nada con este filtro.</p>}
                {ramas.map((r) => {
                  const activa = rama === r.id
                  const pendientes = tareasDe(r).length
                  return (
                    <div key={r.id} className="space-y-2">
                      <button
                        type="button"
                        aria-expanded={activa}
                        onClick={() => setRama(activa ? null : r.id)}
                        className={`w-full text-left rounded-2xl bg-white p-3 border-2 ${r.estado === 'nueva' || r.estado === 'idea' ? 'border-dashed' : 'border-solid'} ${
                          activa ? 'border-[#2F4A00]' : 'border-[#0d2b0d]/15 hover:border-[#0d2b0d]/40'
                        } ${foco}`}
                      >
                        <Pildora estado={r.estado} />
                        <span className="flex items-center justify-between gap-2 mt-2">
                          <span className="font-monument text-sm leading-tight">{r.nombre}</span>
                          <ChevronDown className={`w-4 h-4 shrink-0 motion-safe:transition-transform ${activa ? 'rotate-180' : ''}`} />
                        </span>
                        <span className="block text-xs text-[#0d2b0d]/65 mt-1 line-clamp-2">{r.cs}</span>
                        {pendientes > 0 && <span className="block text-xs font-semibold text-[#2F4A00] mt-1.5 tabular-nums">{pendientes} tareas pendientes</span>}
                      </button>

                      {activa && (
                        <div className={`${tarjeta} p-3 space-y-3 text-sm`}>
                          <p>{r.es}</p>
                          {r.hijos?.map((h) => (
                            <div key={h.nombre} className="rounded-xl border-2 border-dashed border-[#0d2b0d]/25 p-2.5">
                              <Pildora estado={h.estado} />
                              <p className="font-bold mt-1.5">{h.nombre}</p>
                              <p className="text-xs text-[#0d2b0d]/70 mt-0.5">{h.es}</p>
                            </div>
                          ))}
                          {pendientes > 0 && (
                            <div>
                              <p className="text-xs font-bold uppercase tracking-wide text-[#2F4A00] mb-1">Tareas pendientes ({r.tareasDe})</p>
                              <ul className="space-y-1.5">
                                {tareasDe(r).slice(0, 5).map((t) => (
                                  <li key={t.id} className="flex items-start gap-2 text-xs">
                                    <span className="mt-1"><PuntoPrioridad prioridad={t.prioridad} /></span>
                                    <span className="min-w-0 break-words"><span className="tabular-nums font-semibold text-[#2F4A00] mr-1">{formatEs(t.due_date)}</span>{t.title}</span>
                                  </li>
                                ))}
                              </ul>
                              {pendientes > 5 && <p className="text-xs text-[#0d2b0d]/60 mt-1">y {pendientes - 5} más en el planner.</p>}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>}
      {seleccionada && <p className="sr-only" aria-live="polite">{seleccionada.nombre} abierta</p>}

      {/* Cierre */}
      <section className="rounded-2xl bg-[#C8FF00] p-4 text-center">
        <p className="font-monument text-sm sm:text-base leading-snug">LATAM te acompaña desde que sales de tu país hasta que triunfas afuera y vuelves con orgullo.</p>
        <p className="text-xs text-[#0d2b0d]/80 mt-1">LATAM tě provází od odchodu z domova až k úspěchu v zahraničí.</p>
      </section>

      {/* Esencia */}
      <section className={`${tarjeta} p-4`}>
        <button type="button" aria-expanded={verEsencia} onClick={() => setVerEsencia((v) => !v)} className={`w-full flex items-center justify-between gap-3 min-h-[44px] text-left rounded-lg ${foco}`}>
          <span className="font-monument text-sm uppercase tracking-wide">Nuestra esencia · 9 principios</span>
          <ChevronDown className={`w-5 h-5 shrink-0 motion-safe:transition-transform ${verEsencia ? 'rotate-180' : ''}`} />
        </button>
        {verEsencia && (
          <div className="mt-3 space-y-4">
            <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ESENCIA.map((e, i) => (
                <li key={e.titulo}>
                  <button
                    type="button"
                    aria-expanded={esencia === i}
                    onClick={() => setEsencia(esencia === i ? null : i)}
                    className={`w-full text-left rounded-xl border p-3 min-h-[56px] ${esencia === i ? 'border-[#2F4A00] bg-[#C8FF00]/25' : 'border-[#0d2b0d]/15 bg-white hover:border-[#0d2b0d]/40'} ${foco}`}
                  >
                    <span className="block text-sm font-bold"><span className="tabular-nums text-[#2F4A00] mr-1.5">{i + 1}.</span>{e.titulo}</span>
                    {esencia === i && <span className="block text-xs text-[#0d2b0d]/75 mt-1">{e.texto}</span>}
                  </button>
                </li>
              ))}
            </ol>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-red-700 mb-1">Lo que nunca seremos</p>
              <ul className="list-disc pl-5 text-sm space-y-1">{NUNCA.map((n) => <li key={n}>{n}</li>)}</ul>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
