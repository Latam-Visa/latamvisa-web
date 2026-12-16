'use client'
/// <reference types="react/canary" />

import { useMemo, useOptimistic, useState, useTransition } from 'react'
import Link from 'next/link'
import { Check, ChevronRight, ListTodo } from 'lucide-react'
import { AREAS, ETIQUETA_PRIORIDAD, PRIORIDADES, type Prioridad } from '@/lib/deadlines/routine'
import { formatEs, type Fecha } from '@/lib/deadlines/dates'
import { toggleTask } from '../actions'
import { MapaConceptual } from './MapaConceptual'
import { botonVidrio, botonVidrioActivo } from './Conceptual'
import { PuntoPrioridad, btnSecundario, foco, tarjeta, type Tarea } from './ui'

type Filtro = Prioridad | 'todas'
const ORDEN_PRIO: Record<string, number> = { alta: 0, media: 1, baja: 2 }
const SIN_RAMA = 'Sin rama'

function Anillo({ hechas, total, color }: { hechas: number; total: number; color: string }) {
  const r = 15
  const c = 2 * Math.PI * r
  const frac = total ? hechas / total : 0
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <circle cx="20" cy="20" r={r} fill="none" stroke="#0d2b0d" strokeOpacity="0.1" strokeWidth="4" />
      <circle
        cx="20" cy="20" r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
        strokeDasharray={`${c * frac} ${c}`} transform="rotate(-90 20 20)"
      />
      <text x="20" y="24" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0d2b0d">{total - hechas}</text>
    </svg>
  )
}

// Rama de la que cuelgan las líneas del árbol.
const hijo = 'relative before:absolute before:-left-4 before:top-6 before:w-4 before:border-t-2 before:border-[#2F4A00]/25'
const tronco = 'ml-5 pl-4 border-l-2 border-[#2F4A00]/25 space-y-3'

export function MapaClient({ hoy, tareas: tareasServidor }: { hoy: Fecha; tareas: Tarea[] }) {
  const [, startTransition] = useTransition()
  const [tareas, aplicar] = useOptimistic(tareasServidor, (ts: Tarea[], id: string) => ts.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
  const [error, setError] = useState('')
  const [abiertos, setAbiertos] = useState<Set<string>>(() => new Set(AREAS.map((a) => `a:${a.id}`)))
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [verHechas, setVerHechas] = useState(true)
  const [detalle, setDetalle] = useState<string | null>(null)
  const [vista, setVista] = useState<'mapa' | 'lista'>('mapa')

  const alternar = (k: string) =>
    setAbiertos((s) => {
      const n = new Set(s)
      n.has(k) ? n.delete(k) : n.add(k)
      return n
    })

  const marcar = (t: Tarea) => {
    setError('')
    startTransition(async () => {
      aplicar(t.id)
      const r = await toggleTask(t.id)
      if (!r.ok) setError(r.error)
    })
  }

  const visibles = (t: Tarea) => (filtro === 'todas' || t.prioridad === filtro) && (verHechas || !t.done)

  // Estructura: área → rama → tareas (ordenadas por prioridad y fecha).
  const arbol = useMemo(() => {
    const conocidas = new Set(AREAS.flatMap((a) => a.ramas as string[]))
    const grupos = AREAS.map((a) => ({ ...a, ramas: a.ramas as string[] }))
    if (tareas.some((t) => !t.rama || !conocidas.has(t.rama))) grupos.push({ id: 'otros', nombre: 'Otras', color: '#9CA3AF', ramas: [SIN_RAMA] })
    return grupos.map((a) => ({
      ...a,
      ramasConTareas: a.ramas
        .map((nombre) => {
          const todas = tareas.filter((t) => (a.id === 'otros' ? !t.rama || !conocidas.has(t.rama) : t.rama === nombre))
          return {
            nombre,
            todas,
            tareas: todas
              .filter(visibles)
              .sort((x, y) => (ORDEN_PRIO[x.prioridad ?? ''] ?? 3) - (ORDEN_PRIO[y.prioridad ?? ''] ?? 3) || x.due_date.localeCompare(y.due_date)),
          }
        })
        .filter((r) => r.todas.length > 0),
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tareas, filtro, verHechas])

  const total = tareas.length
  const hechas = tareas.filter((t) => t.done).length
  const atrasadas = tareas.filter((t) => !t.done && t.due_date < hoy).length
  const todasLasClaves = arbol.flatMap((a) => [`a:${a.id}`, ...a.ramasConTareas.map((r) => `r:${r.nombre}`)])

  return (
    <div className="max-w-[1240px] mx-auto w-full space-y-5 pb-16 font-funnel text-[#0d2b0d]">
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-monument text-2xl sm:text-3xl uppercase">Mapa</h1>
          <div className="flex gap-2">
            <Link href="/admin/deadlines" className={btnSecundario}>
              <ListTodo className="w-4 h-4" />
              Planner
            </Link>
            <Link href="/admin/deadlines/universo" className={btnSecundario}>Universo</Link>
          </div>
        </div>

        {/* Nodo central */}
        {vista === 'lista' && <div className="rounded-2xl bg-[#C8FF00] border-2 border-[#2F4A00] p-4 flex items-center gap-3">
          <Anillo hechas={hechas} total={total} color="#2F4A00" />
          <div className="min-w-0">
            <p className="font-monument text-base uppercase leading-tight">LATAM VISA</p>
            <p className="text-sm tabular-nums">
              {hechas} de {total} hechas{atrasadas > 0 && <> · <span className="font-bold text-red-700">{atrasadas} atrasadas</span></>}
            </p>
          </div>
        </div>}

        <div className="flex gap-2" role="group" aria-label="Tipo de vista">
          {(['mapa', 'lista'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)} className={vista === v ? botonVidrioActivo : botonVidrio}>
              {v === 'mapa' ? 'Mapa' : 'Lista'}
            </button>
          ))}
        </div>

        {/* Controles */}
        {vista === 'lista' && <div className="flex flex-wrap gap-2">
          {(['todas', ...PRIORIDADES] as Filtro[]).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filtro === f}
              onClick={() => setFiltro(f)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 min-h-[40px] text-sm font-semibold ${foco} ${
                filtro === f ? 'bg-[#C8FF00] border border-[#2F4A00]/40' : 'bg-white border border-[#0d2b0d]/15 hover:border-[#0d2b0d]/40'
              }`}
            >
              {f !== 'todas' && <PuntoPrioridad prioridad={f} />}
              {f === 'todas' ? 'Todas' : ETIQUETA_PRIORIDAD[f]}
            </button>
          ))}
          <button type="button" aria-pressed={!verHechas} onClick={() => setVerHechas((v) => !v)} className={btnSecundario}>
            {verHechas ? 'Ocultar hechas' : 'Mostrar hechas'}
          </button>
          <button type="button" onClick={() => setAbiertos(new Set(todasLasClaves))} className={btnSecundario}>Expandir todo</button>
          <button type="button" onClick={() => setAbiertos(new Set())} className={btnSecundario}>Contraer todo</button>
        </div>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </header>

      {vista === 'mapa' && <MapaConceptual tareas={tareas} hoy={hoy} marcar={marcar} />}

      {/* Árbol */}
      {vista === 'lista' && <div className={tronco}>
        {arbol.map((a) => {
          const claveA = `a:${a.id}`
          const abiertoA = abiertos.has(claveA)
          const delArea = a.ramasConTareas.flatMap((r) => r.todas)
          const hechasA = delArea.filter((t) => t.done).length
          if (delArea.length === 0) return null
          return (
            <section key={a.id} className={hijo} aria-label={a.nombre}>
              <button
                type="button"
                aria-expanded={abiertoA}
                onClick={() => alternar(claveA)}
                className={`w-full text-left flex items-center gap-3 rounded-2xl bg-white border-2 p-3 min-h-[56px] ${foco}`}
                style={{ borderColor: a.color }}
              >
                <Anillo hechas={hechasA} total={delArea.length} color={a.color} />
                <span className="flex-1 min-w-0">
                  <span className="block font-monument text-sm uppercase leading-tight">{a.nombre}</span>
                  <span className="block text-xs text-[#0d2b0d]/60 tabular-nums">{hechasA}/{delArea.length} hechas</span>
                </span>
                <ChevronRight className={`w-5 h-5 shrink-0 motion-safe:transition-transform ${abiertoA ? 'rotate-90' : ''}`} />
              </button>

              {abiertoA && (
                <div className={`${tronco} mt-3`}>
                  {a.ramasConTareas.map((r) => {
                    const claveR = `r:${r.nombre}`
                    const abiertoR = abiertos.has(claveR)
                    const hechasR = r.todas.filter((t) => t.done).length
                    return (
                      <div key={r.nombre} className={hijo}>
                        <button
                          type="button"
                          aria-expanded={abiertoR}
                          onClick={() => alternar(claveR)}
                          className={`w-full text-left flex items-center gap-3 rounded-xl bg-white border border-[#0d2b0d]/15 p-2.5 min-h-[48px] hover:border-[#0d2b0d]/40 ${foco}`}
                        >
                          <span aria-hidden className="w-2.5 h-8 rounded-full shrink-0" style={{ backgroundColor: a.color }} />
                          <span className="flex-1 min-w-0">
                            <span className="block text-sm font-bold leading-tight">{r.nombre}</span>
                            <span className="block text-xs text-[#0d2b0d]/60 tabular-nums">{hechasR}/{r.todas.length} hechas · {r.tareas.length} visibles</span>
                          </span>
                          <ChevronRight className={`w-4 h-4 shrink-0 motion-safe:transition-transform ${abiertoR ? 'rotate-90' : ''}`} />
                        </button>

                        {abiertoR && (
                          <ul className={`${tronco} mt-2 space-y-2`}>
                            {r.tareas.length === 0 && <li className="text-xs text-[#0d2b0d]/60">Nada con este filtro.</li>}
                            {r.tareas.map((t) => {
                              const atrasada = !t.done && t.due_date < hoy
                              const abierta = detalle === t.id
                              return (
                                <li key={t.id} className={`${hijo} before:top-5`}>
                                  <div className={`${tarjeta} p-2.5 flex items-start gap-2 ${atrasada ? 'border-red-300' : ''}`}>
                                    <button
                                      type="button"
                                      role="checkbox"
                                      aria-checked={t.done}
                                      aria-label={`${t.done ? 'Desmarcar' : 'Marcar como hecha'}: ${t.title}`}
                                      onClick={() => marcar(t)}
                                      className={`shrink-0 w-10 h-10 rounded-lg border flex items-center justify-center ${foco} ${
                                        t.done ? 'bg-[#C8FF00] border-[#2F4A00]/40' : 'bg-white border-[#0d2b0d]/25 hover:border-[#2F4A00]'
                                      }`}
                                    >
                                      {t.done && <Check className="w-5 h-5" strokeWidth={3} />}
                                    </button>
                                    <button
                                      type="button"
                                      aria-expanded={abierta}
                                      onClick={() => setDetalle(abierta ? null : t.id)}
                                      className={`min-w-0 flex-1 text-left rounded-md ${foco}`}
                                    >
                                      <span className={`block text-sm leading-snug break-words ${t.done ? 'line-through text-[#0d2b0d]/45' : ''}`}>
                                        {t.prioridad && <span className="inline-flex align-middle mr-1.5 -mt-0.5"><PuntoPrioridad prioridad={t.prioridad} /></span>}
                                        {t.title}
                                      </span>
                                      <span className={`block text-xs tabular-nums mt-0.5 ${atrasada ? 'font-bold text-red-700' : 'text-[#0d2b0d]/60'}`}>
                                        {formatEs(t.due_date)}{atrasada && ' · atrasada'}
                                      </span>
                                      {t.notes && (
                                        <span className={`block text-xs text-[#0d2b0d]/60 mt-1 break-words whitespace-pre-line ${abierta ? '' : 'line-clamp-2'}`}>{t.notes}</span>
                                      )}
                                    </button>
                                  </div>
                                </li>
                              )
                            })}
                          </ul>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          )
        })}
      </div>}
    </div>
  )
}
