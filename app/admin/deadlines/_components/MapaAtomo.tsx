'use client'

import { useMemo } from 'react'
import { Check } from 'lucide-react'
import { AREAS, ETIQUETA_PRIORIDAD } from '@/lib/deadlines/routine'
import { formatEs, type Fecha } from '@/lib/deadlines/dates'
import { Atomo, botonCristalNeon, type NodoAtomo } from './Atomo'
import { PuntoPrioridad, type Tarea } from './ui'

const ORDEN: Record<string, number> = { alta: 0, media: 1, baja: 2 }

type Dato = { tipo: 'area'; nombre: string } | { tipo: 'rama'; nombre: string } | { tipo: 'tarea'; tarea: Tarea }

export function MapaAtomo({ tareas, hoy, marcar }: { tareas: Tarea[]; hoy: Fecha; marcar: (t: Tarea) => void }) {
  const porId = useMemo(() => new Map(tareas.map((t) => [t.id, t])), [tareas])

  const raiz = useMemo<NodoAtomo>(() => {
    const hechas = tareas.filter((t) => t.done).length
    return {
      id: 'raiz',
      label: 'LATAM VISA',
      sub: `${hechas}/${tareas.length} hechas`,
      color: '#C8FF00',
      children: AREAS.map((a) => ({
        id: `a:${a.id}`,
        label: a.nombre,
        color: a.color,
        dato: { tipo: 'area', nombre: a.nombre } satisfies Dato,
        children: a.ramas
          .map((r) => ({ r, ts: tareas.filter((t) => t.rama === r) }))
          .filter((x) => x.ts.length > 0)
          .map(({ r, ts }) => {
            const pend = ts.filter((t) => !t.done).length
            return {
              id: `r:${r}`,
              label: r,
              color: a.color,
              insignia: pend ? String(pend) : undefined,
              dato: { tipo: 'rama', nombre: r } satisfies Dato,
              children: [...ts]
                .sort((x, y) => Number(x.done) - Number(y.done) || (ORDEN[x.prioridad ?? ''] ?? 3) - (ORDEN[y.prioridad ?? ''] ?? 3) || x.due_date.localeCompare(y.due_date))
                .map((t) => ({
                  id: t.id,
                  label: t.title,
                  color: a.color,
                  hecho: t.done,
                  dashed: !t.done && t.due_date < hoy,
                  dato: { tipo: 'tarea', tarea: t } satisfies Dato,
                })),
            }
          }),
      })),
    }
  }, [tareas, hoy])

  return (
    <Atomo
      raiz={raiz}
      etiquetaMapa="Mapa de tareas de LATAM VISA"
      detalle={(nodo) => {
        const d = nodo.dato as Dato | undefined
        if (!d) return null
        if (d.tipo === 'tarea') {
          const t = porId.get(d.tarea.id) ?? d.tarea
          const atrasada = !t.done && t.due_date < hoy
          return (
            <div className="space-y-2 text-sm">
              <p className="font-semibold leading-snug">
                {t.prioridad && <span className="inline-flex align-middle mr-1.5"><PuntoPrioridad prioridad={t.prioridad} /></span>}
                {t.title}
              </p>
              <p className={`text-xs tabular-nums ${atrasada ? 'font-bold text-red-700' : 'text-[#0d2b0d]/65'}`}>
                {formatEs(t.due_date)}{atrasada && ' · atrasada'}{t.rama && ` · ${t.rama}`}{t.prioridad && ` · prioridad ${ETIQUETA_PRIORIDAD[t.prioridad].toLowerCase()}`}
              </p>
              {t.notes && <p className="text-xs text-[#0d2b0d]/70 whitespace-pre-line break-words">{t.notes}</p>}
              <button type="button" onClick={() => marcar(t)} className={botonCristalNeon}>
                <Check className="w-4 h-4" strokeWidth={3} />
                {t.done ? 'Desmarcar' : 'Marcar como hecha'}
              </button>
            </div>
          )
        }
        const ts = d.tipo === 'rama' ? tareas.filter((t) => t.rama === d.nombre) : tareas.filter((t) => AREAS.find((a) => a.nombre === d.nombre)?.ramas.includes(t.rama as never))
        const pend = ts.filter((t) => !t.done)
        return (
          <div className="text-sm space-y-1">
            <p className="tabular-nums">{ts.length - pend.length} de {ts.length} hechas · {pend.length} pendientes</p>
            {pend.filter((t) => t.due_date < hoy).length > 0 && <p className="text-xs font-bold text-red-700">{pend.filter((t) => t.due_date < hoy).length} atrasadas</p>}
            <p className="text-xs text-[#0d2b0d]/65">{d.tipo === 'rama' ? 'Toca una tarea para ver su detalle.' : 'Toca una rama para ver sus tareas.'}</p>
          </div>
        )
      }}
    />
  )
}
