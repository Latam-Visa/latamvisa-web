'use client'

import { useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import { AREAS } from '@/lib/deadlines/routine'
import { formatEs, type Fecha } from '@/lib/deadlines/dates'
import { Conceptual, botonVidrio, botonVidrioActivo, vidrio, type ColumnaConceptual } from './Conceptual'
import { PuntoPrioridad, foco, type Tarea } from './ui'

const ORDEN: Record<string, number> = { alta: 0, media: 1, baja: 2 }

function Fila({ t, hoy, marcar }: { t: Tarea; hoy: Fecha; marcar: (t: Tarea) => void }) {
  const [notas, setNotas] = useState(false)
  const atrasada = !t.done && t.due_date < hoy
  return (
    <li className="flex items-start gap-2 py-1.5">
      <button
        type="button"
        role="checkbox"
        aria-checked={t.done}
        aria-label={`${t.done ? 'Desmarcar' : 'Marcar como hecha'}: ${t.title}`}
        onClick={() => marcar(t)}
        className={`shrink-0 w-9 h-9 rounded-xl border flex items-center justify-center ${foco} ${t.done ? 'bg-[#C8FF00] border-[#2F4A00]/40' : 'bg-white/70 border-[#0d2b0d]/20 hover:border-[#2F4A00]'}`}
      >
        {t.done && <Check className="w-4 h-4" strokeWidth={3} />}
      </button>
      <button type="button" onClick={() => setNotas((n) => !n)} aria-expanded={notas} className={`min-w-0 flex-1 text-left rounded-md pt-1 ${foco}`}>
        <span className={`block text-[13px] leading-snug break-words ${t.done ? 'line-through text-[#0d2b0d]/45' : ''}`}>
          {t.prioridad && <span className="inline-flex align-middle mr-1.5 -mt-0.5"><PuntoPrioridad prioridad={t.prioridad} /></span>}
          {t.title}
        </span>
        <span className={`block text-xs tabular-nums ${atrasada ? 'font-bold text-red-700' : 'text-[#0d2b0d]/55'}`}>
          {formatEs(t.due_date)}{atrasada && ' · atrasada'}
        </span>
        {t.notes && <span className={`block text-xs text-[#0d2b0d]/60 mt-0.5 break-words whitespace-pre-line ${notas ? '' : 'line-clamp-2'}`}>{t.notes}</span>}
      </button>
    </li>
  )
}

export function MapaConceptual({ tareas, hoy, marcar }: { tareas: Tarea[]; hoy: Fecha; marcar: (t: Tarea) => void }) {
  const [ocultarHechas, setOcultarHechas] = useState(false)
  const hechas = tareas.filter((t) => t.done).length
  const atrasadas = tareas.filter((t) => !t.done && t.due_date < hoy).length

  const columnas = useMemo<ColumnaConceptual[]>(
    () =>
      AREAS.map((a) => {
        const delArea = tareas.filter((t) => (a.ramas as string[]).includes(t.rama ?? ''))
        return {
          id: a.id,
          titulo: a.nombre,
          sub: `${delArea.filter((t) => t.done).length}/${delArea.length} hechas`,
          color: a.color,
          items: a.ramas
            .map((r) => ({ r, ts: tareas.filter((t) => t.rama === r) }))
            .filter((x) => x.ts.length > 0)
            .map(({ r, ts }) => {
              const pend = ts.filter((t) => !t.done).length
              const vis = ts
                .filter((t) => !ocultarHechas || !t.done)
                .sort((x, y) => Number(x.done) - Number(y.done) || (ORDEN[x.prioridad ?? ''] ?? 3) - (ORDEN[y.prioridad ?? ''] ?? 3) || x.due_date.localeCompare(y.due_date))
              return {
                id: r,
                titulo: r,
                sub: `${ts.length - pend}/${ts.length} hechas`,
                insignia: pend ? String(pend) : undefined,
                contenido: <ul className="divide-y divide-[#0d2b0d]/8">{vis.map((t) => <Fila key={t.id} t={t} hoy={hoy} marcar={marcar} />)}</ul>,
              }
            }),
        }
      }),
    [tareas, hoy, marcar, ocultarHechas],
  )

  return (
    <div className="space-y-3">
      <div className="flex">
        <button type="button" aria-pressed={ocultarHechas} onClick={() => setOcultarHechas((v) => !v)} className={ocultarHechas ? botonVidrioActivo : botonVidrio}>
          {ocultarHechas ? 'Mostrar hechas' : 'Ocultar hechas'}
        </button>
      </div>
      <Conceptual
        columnas={columnas}
        raiz={
          <div className={`rounded-[24px] px-5 py-4 text-center ${vidrio} !bg-[#2F4A00]/90 !border-white/20`}>
            <p className="font-monument text-base sm:text-lg leading-snug text-white">LATAM VISA</p>
            <p className="text-xs text-white/80 tabular-nums mt-1">
              {hechas} de {tareas.length} hechas{atrasadas > 0 && <> · <span className="font-bold text-[#C8FF00]">{atrasadas} atrasadas</span></>}
            </p>
          </div>
        }
      />
    </div>
  )
}
