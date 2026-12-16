'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import { addDays, formatEs, type Fecha } from '@/lib/deadlines/dates'
import { vidrio } from './Conceptual'
import { CopiarClaude } from './CopiarClaude'
import { EtiquetaRama, PuntoPrioridad, foco, type Tarea } from './ui'

const ORDEN: Record<string, number> = { alta: 0, media: 1, baja: 2 }
const VISIBLES = 8

function cuando(fecha: Fecha, hoy: Fecha) {
  if (fecha < hoy) return { texto: `Atrasada · ${formatEs(fecha)}`, rojo: true }
  if (fecha === hoy) return { texto: 'Hoy', rojo: false }
  if (fecha === addDays(hoy, 1)) return { texto: 'Mañana', rojo: false }
  return { texto: formatEs(fecha), rojo: false }
}

// Lista numerada: se hace de arriba hacia abajo. Primero lo atrasado, luego por fecha y prioridad.
export function OrdenAtaque({ tareas, hoy, marcar }: { tareas: Tarea[]; hoy: Fecha; marcar: (t: Tarea) => void }) {
  const [todas, setTodas] = useState(false)
  const pendientes = tareas
    .filter((t) => !t.done)
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || (ORDEN[a.prioridad ?? ''] ?? 3) - (ORDEN[b.prioridad ?? ''] ?? 3))
  const lista = todas ? pendientes : pendientes.slice(0, VISIBLES)

  return (
    <section aria-labelledby="orden" className="space-y-3">
      <div>
        <h2 id="orden" className="font-monument text-lg uppercase">Orden de ataque</h2>
        <p className="text-sm text-[#0d2b0d]/65">Haz una por una, siguiendo los números. Lo atrasado va primero, luego por fecha y prioridad.</p>
      </div>
      {pendientes.length === 0 ? (
        <p className="text-sm text-[#2F4A00] font-semibold">No queda nada pendiente.</p>
      ) : (
        <ol className="grid gap-2 xl:grid-cols-2 min-[2000px]:grid-cols-3">
          {lista.map((t, i) => {
            const c = cuando(t.due_date, hoy)
            return (
              <li key={t.id} className={`rounded-[20px] p-3 flex items-center gap-3 ${vidrio} ${c.rojo ? '!border-red-300' : ''}`}>
                <span aria-hidden className="shrink-0 w-9 h-9 rounded-full bg-[#C8FF00] border border-[#2F4A00]/25 flex items-center justify-center font-bold tabular-nums text-sm">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold leading-snug break-words">
                    {t.prioridad && <span className="inline-flex align-middle mr-1.5 -mt-0.5"><PuntoPrioridad prioridad={t.prioridad} /></span>}
                    {t.title}
                  </span>
                  <span className="flex flex-wrap items-center gap-2 mt-1">
                    <span className={`text-xs tabular-nums ${c.rojo ? 'font-bold text-red-700' : 'text-[#0d2b0d]/60'}`}>{c.texto}</span>
                    <EtiquetaRama rama={t.rama} />
                  </span>
                </span>
                <CopiarClaude tarea={t} variante="icono" />
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={false}
                  aria-label={`Marcar como hecha: ${t.title}`}
                  onClick={() => marcar(t)}
                  className={`shrink-0 w-11 h-11 rounded-xl border bg-white/70 border-[#0d2b0d]/25 hover:border-[#2F4A00] hover:bg-[#C8FF00]/40 flex items-center justify-center ${foco}`}
                >
                  <Check className="w-5 h-5 text-[#0d2b0d]/30" strokeWidth={3} />
                </button>
              </li>
            )
          })}
        </ol>
      )}
      {pendientes.length > VISIBLES && (
        <button type="button" onClick={() => setTodas((v) => !v)} className={`text-sm font-semibold text-[#2F4A00] underline underline-offset-2 min-h-[40px] ${foco}`}>
          {todas ? 'Ver solo las primeras 8' : `Ver las ${pendientes.length - VISIBLES} restantes`}
        </button>
      )}
    </section>
  )
}
