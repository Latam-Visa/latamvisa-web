'use client'

import { useMemo, useState } from 'react'
import type { Fecha } from '@/lib/deadlines/dates'
import { botonVidrio, botonVidrioActivo } from './Conceptual'
import { Esencia } from './Esencia'
import { MapaConceptual } from './MapaConceptual'
import { UniversoConceptual, type TareaLigada } from './UniversoConceptual'
import type { Tarea } from './ui'

export function SeccionMapa({ tareas, hoy, marcar }: { tareas: Tarea[]; hoy: Fecha; marcar: (t: Tarea) => void }) {
  const [vista, setVista] = useState<'universo' | 'tareas'>('universo')
  const ligadas = useMemo<TareaLigada[]>(
    () =>
      tareas
        .filter((t) => !t.done && t.rama)
        .map((t) => ({ id: t.id, due_date: t.due_date, title: t.title, rama: t.rama as string, prioridad: t.prioridad })),
    [tareas],
  )
  return (
    <section aria-labelledby="mapa" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="mapa" className="font-monument text-lg uppercase">{vista === 'universo' ? 'Universo LATAM' : 'Tareas por rama'}</h2>
          <p className="text-sm text-[#0d2b0d]/65">{vista === 'universo' ? 'Vesmír LATAM · Mapa conceptual' : 'Todo lo pendiente, ordenado por área y rama'}</p>
        </div>
        <div className="flex gap-2" role="group" aria-label="Tipo de mapa">
          <button type="button" aria-pressed={vista === 'universo'} onClick={() => setVista('universo')} className={vista === 'universo' ? botonVidrioActivo : botonVidrio}>Universo</button>
          <button type="button" aria-pressed={vista === 'tareas'} onClick={() => setVista('tareas')} className={vista === 'tareas' ? botonVidrioActivo : botonVidrio}>Tareas</button>
        </div>
      </div>
      {vista === 'universo' ? <UniversoConceptual tareas={ligadas} /> : <MapaConceptual tareas={tareas} hoy={hoy} marcar={marcar} />}
      {vista === 'universo' && (
        <>
          <p className="text-sm font-semibold text-[#2F4A00]">“Tu pasaporte no te define; tu plan, tu claridad y tu historia sí.”</p>
          <Esencia />
        </>
      )}
    </section>
  )
}
