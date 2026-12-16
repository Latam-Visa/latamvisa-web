'use client'

import { useMemo } from 'react'
import { ESTADOS, PASOS, type Estado, type Hijo, type RamaUniverso } from '@/lib/universo/data'
import { formatEs } from '@/lib/deadlines/dates'
import { Atomo, type NodoAtomo } from './Atomo'
import { PuntoPrioridad } from './ui'
import type { TareaLigada } from './UniversoClient'

const COLORES = ['#A3E635', '#5EEAD4', '#FDBA74', '#A78BFA', '#F9A8D4', '#7DD3FC']
const sinPrefijo = (n: string) => n.replace(/^LATAM /, '')
const punteado = (e: Estado) => e === 'nueva' || e === 'idea'

type Dato =
  | { tipo: 'paso'; es: string; cs: string; ramas: RamaUniverso[] }
  | { tipo: 'rama'; rama: RamaUniverso }
  | { tipo: 'hijo'; hijo: Hijo }

function Pildora({ estado }: { estado: Estado }) {
  return (
    <span className="inline-block rounded-full border border-[#2F4A00]/30 bg-white/70 text-[#2F4A00] text-[11px] font-bold uppercase tracking-wide leading-none px-2 py-1">
      {ESTADOS[estado].es} · {ESTADOS[estado].cs}
    </span>
  )
}

export function UniversoAtomo({ tareas }: { tareas: TareaLigada[] }) {
  const raiz = useMemo<NodoAtomo>(
    () => ({
      id: 'raiz',
      label: 'LATAM',
      sub: 'Universo',
      color: '#C8FF00',
      children: PASOS.map((p, i) => ({
        id: `paso-${p.n}`,
        label: `0${p.n} · ${p.es}`,
        sub: p.cs,
        color: COLORES[i % COLORES.length],
        dato: { tipo: 'paso', es: p.es, cs: p.cs, ramas: p.ramas } satisfies Dato,
        children: p.ramas.map((r) => {
          const pend = r.tareasDe ? tareas.filter((t) => t.rama === r.tareasDe).length : 0
          return {
            id: `rama-${r.id}`,
            label: sinPrefijo(r.nombre),
            color: COLORES[i % COLORES.length],
            dashed: punteado(r.estado),
            insignia: pend ? String(pend) : undefined,
            dato: { tipo: 'rama', rama: r } satisfies Dato,
            children: r.hijos?.map((h) => ({
              id: `hijo-${r.id}-${h.nombre}`,
              label: h.nombre,
              color: COLORES[i % COLORES.length],
              dashed: punteado(h.estado),
              dato: { tipo: 'hijo', hijo: h } satisfies Dato,
            })),
          }
        }),
      })),
    }),
    [tareas],
  )

  return (
    <Atomo
      raiz={raiz}
      etiquetaMapa="Mapa conceptual Universo LATAM"
      detalle={(nodo) => {
        const d = nodo.dato as Dato | undefined
        if (!d) return null
        if (d.tipo === 'paso')
          return (
            <div className="space-y-2 text-sm">
              <p className="text-[#0d2b0d]/70">{d.cs}</p>
              <ul className="list-disc pl-5 space-y-1">
                {d.ramas.map((r) => (
                  <li key={r.id}><span className="font-bold">{r.nombre}</span>: {ESTADOS[r.estado].es}</li>
                ))}
              </ul>
            </div>
          )
        if (d.tipo === 'hijo')
          return (
            <div className="space-y-2 text-sm">
              <Pildora estado={d.hijo.estado} />
              <p>{d.hijo.es}</p>
              <p className="text-xs text-[#0d2b0d]/65">{d.hijo.cs}</p>
            </div>
          )
        const pend = d.rama.tareasDe ? tareas.filter((t) => t.rama === d.rama.tareasDe) : []
        return (
          <div className="space-y-3 text-sm">
            <Pildora estado={d.rama.estado} />
            <p>{d.rama.es}</p>
            <p className="text-xs text-[#0d2b0d]/65">{d.rama.cs}</p>
            {pend.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#2F4A00] mb-1">Tareas pendientes ({d.rama.tareasDe})</p>
                <ul className="space-y-1.5">
                  {pend.slice(0, 6).map((t) => (
                    <li key={t.id} className="flex items-start gap-2 text-xs">
                      <span className="mt-1"><PuntoPrioridad prioridad={t.prioridad} /></span>
                      <span className="min-w-0 break-words"><span className="tabular-nums font-semibold text-[#2F4A00] mr-1">{formatEs(t.due_date)}</span>{t.title}</span>
                    </li>
                  ))}
                </ul>
                {pend.length > 6 && <p className="text-xs text-[#0d2b0d]/60 mt-1">y {pend.length - 6} más en el planner.</p>}
              </div>
            )}
          </div>
        )
      }}
    />
  )
}
