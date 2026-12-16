'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { ESENCIA, NUNCA } from '@/lib/universo/data'
import { vidrio } from './Conceptual'
import { foco } from './ui'

export function Esencia() {
  const [abierto, setAbierto] = useState(false)
  const [sel, setSel] = useState<number | null>(null)
  return (
    <section className={`rounded-[22px] p-4 ${vidrio}`}>
      <button type="button" aria-expanded={abierto} onClick={() => setAbierto((v) => !v)} className={`w-full flex items-center justify-between gap-3 min-h-[44px] text-left rounded-lg ${foco}`}>
        <span className="font-monument text-sm uppercase tracking-wide">Nuestra esencia · 9 principios</span>
        <ChevronDown className={`w-5 h-5 shrink-0 motion-safe:transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </button>
      {abierto && (
        <div className="mt-3 space-y-4">
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
            {ESENCIA.map((e, i) => (
              <li key={e.titulo}>
                <button
                  type="button"
                  aria-expanded={sel === i}
                  onClick={() => setSel(sel === i ? null : i)}
                  className={`w-full text-left rounded-xl border p-3 min-h-[56px] ${sel === i ? 'border-[#2F4A00] bg-[#C8FF00]/25' : 'border-[#0d2b0d]/10 bg-white/60 hover:border-[#0d2b0d]/30'} ${foco}`}
                >
                  <span className="block text-sm font-bold"><span className="tabular-nums text-[#2F4A00] mr-1.5">{i + 1}.</span>{e.titulo}</span>
                  {sel === i && <span className="block text-xs text-[#0d2b0d]/75 mt-1">{e.texto}</span>}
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
  )
}
