'use client'

import { useMemo } from 'react'
import { ESTADOS, PASOS, type Estado, type Hijo, type RamaUniverso } from '@/lib/universo/data'
import { formatEs } from '@/lib/deadlines/dates'
import { Conceptual, vidrio, type ColumnaConceptual, type ItemConceptual } from './Conceptual'
import { PuntoPrioridad } from './ui'
import type { Prioridad } from '@/lib/deadlines/routine'

export interface TareaLigada { id: string; due_date: string; title: string; rama: string; prioridad: Prioridad | null }

const COLORES = ['#84CC16', '#14B8A6', '#F59E0B', '#8B5CF6', '#EC4899', '#0EA5E9']
const punteado = (e: Estado) => e === 'nueva' || e === 'idea'

function Pastilla({ estado }: { estado: Estado }) {
  const fuerte = estado === 'activo' || estado === 'prioridad'
  return (
    <span className={`inline-block rounded-full text-[10.5px] font-bold uppercase tracking-wide leading-none px-2 py-1 border ${
      fuerte ? 'bg-[#2F4A00] text-white border-transparent' : 'bg-white/70 text-[#2F4A00] border-[#2F4A00]/30'
    }`}>
      {ESTADOS[estado].es}
    </span>
  )
}

export function UniversoConceptual({ tareas }: { tareas: TareaLigada[] }) {
  const columnas = useMemo<ColumnaConceptual[]>(() => {
    const hijo = (h: Hijo): ItemConceptual => ({
      id: h.nombre,
      titulo: h.nombre,
      punteado: punteado(h.estado),
      pastilla: <Pastilla estado={h.estado} />,
      contenido: (
        <div className="space-y-1">
          <p>{h.es}</p>
          <p className="text-xs text-[#0d2b0d]/60">{h.cs} · {ESTADOS[h.estado].cs}</p>
        </div>
      ),
    })
    const rama = (r: RamaUniverso): ItemConceptual => {
      const pend = r.tareasDe ? tareas.filter((t) => t.rama === r.tareasDe) : []
      return {
        id: r.id,
        titulo: r.nombre,
        sub: r.cs,
        insignia: pend.length ? String(pend.length) : undefined,
        punteado: punteado(r.estado),
        pastilla: <Pastilla estado={r.estado} />,
        hijos: r.hijos?.map(hijo),
        contenido: (
          <div className="space-y-3">
            <p>{r.es}</p>
            <p className="text-xs text-[#0d2b0d]/60">{ESTADOS[r.estado].cs}</p>
            {pend.length > 0 && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#2F4A00] mb-1">Tareas pendientes · {r.tareasDe}</p>
                <ul className="space-y-1.5">
                  {pend.slice(0, 5).map((t) => (
                    <li key={t.id} className="flex items-start gap-2 text-xs">
                      <span className="mt-1"><PuntoPrioridad prioridad={t.prioridad} /></span>
                      <span className="min-w-0 break-words"><span className="tabular-nums font-semibold text-[#2F4A00] mr-1">{formatEs(t.due_date)}</span>{t.title}</span>
                    </li>
                  ))}
                </ul>
                {pend.length > 5 && <p className="text-xs text-[#0d2b0d]/60 mt-1">y {pend.length - 5} más en el planner.</p>}
              </div>
            )}
            {r.hijos && <p className="text-xs text-[#0d2b0d]/60">Se despliega debajo: {r.hijos.map((h) => h.nombre).join(', ')}.</p>}
          </div>
        ),
      }
    }
    return PASOS.map((p, i) => ({
      id: `paso-${p.n}`,
      titulo: `0${p.n} · ${p.es}`,
      sub: p.cs,
      color: COLORES[i % COLORES.length],
      items: p.ramas.map(rama),
    }))
  }, [tareas])

  return (
    <Conceptual
      columnas={columnas}
      raiz={
        <div className={`rounded-[24px] px-5 py-4 text-center ${vidrio} !bg-[#2F4A00]/90 !border-white/20`}>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C8FF00]">Latinoamérica · El migrante latino</p>
          <p className="font-monument text-base sm:text-lg leading-snug text-white mt-1">Universo LATAM</p>
          <p className="text-xs text-white/75 mt-1">Sacarle todo el provecho al país, demostrando de qué estamos hechos.</p>
        </div>
      }
    />
  )
}
