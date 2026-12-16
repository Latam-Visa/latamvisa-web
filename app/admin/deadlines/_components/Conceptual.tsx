'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { foco } from './ui'

// Mapa conceptual en árbol con paneles de vidrio (estilo Apple).
// Raíz arriba, una barra horizontal y una columna por rama principal.

export const vidrio =
  'bg-white/60 backdrop-blur-2xl backdrop-saturate-150 border border-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_10px_32px_-8px_rgba(13,43,13,0.14)]'
export const botonVidrio =
  'inline-flex items-center justify-center gap-1.5 rounded-full bg-white/65 backdrop-blur-xl border border-white/80 text-[#0d2b0d] font-semibold text-sm px-4 min-h-[40px] shadow-[inset_0_1px_0_#fff,0_4px_14px_-4px_rgba(13,43,13,0.18)] hover:bg-white/85 motion-safe:transition-colors ' + foco
export const botonVidrioActivo =
  'inline-flex items-center justify-center gap-1.5 rounded-full bg-[#C8FF00]/85 backdrop-blur-xl border border-[#2F4A00]/20 text-[#0d2b0d] font-bold text-sm px-4 min-h-[40px] shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_6px_16px_-4px_rgba(120,160,0,0.4)] ' + foco

const linea = 'bg-[#2F4A00]/25'

export interface ItemConceptual {
  id: string
  titulo: string
  sub?: string
  insignia?: string
  punteado?: boolean
  pastilla?: React.ReactNode
  contenido?: React.ReactNode
  hijos?: ItemConceptual[]
}
export interface ColumnaConceptual {
  id: string
  titulo: string
  sub?: string
  color: string
  items: ItemConceptual[]
}

function Tarjeta({ item, color, nivel }: { item: ItemConceptual; color: string; nivel: number }) {
  const [abierto, setAbierto] = useState(false)
  const hay = Boolean(item.contenido || item.hijos?.length)
  return (
    <div className="w-full flex flex-col items-center">
      <div className={`w-full rounded-[20px] ${vidrio} ${item.punteado ? 'border-dashed !border-[#0d2b0d]/30' : ''} ${nivel > 0 ? 'bg-white/50' : ''}`}>
        <button
          type="button"
          aria-expanded={hay ? abierto : undefined}
          onClick={() => hay && setAbierto((a) => !a)}
          className={`w-full text-left p-3.5 rounded-[20px] min-h-[56px] ${foco}`}
        >
          <span className="flex items-start gap-2.5">
            <span aria-hidden className="mt-1.5 w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
            <span className="min-w-0 flex-1">
              {item.pastilla && <span className="block mb-1.5">{item.pastilla}</span>}
              <span className="block text-[15px] font-bold leading-snug break-words">{item.titulo}</span>
              {item.sub && <span className="block text-xs text-[#0d2b0d]/60 mt-0.5 line-clamp-2">{item.sub}</span>}
            </span>
            {item.insignia && (
              <span className="shrink-0 rounded-full bg-[#C8FF00] border border-[#2F4A00]/20 text-[11px] font-bold tabular-nums leading-none px-2 py-1">{item.insignia}</span>
            )}
            {hay && <ChevronDown className={`w-4 h-4 mt-1 shrink-0 text-[#0d2b0d]/50 motion-safe:transition-transform ${abierto ? 'rotate-180' : ''}`} />}
          </span>
        </button>
        {abierto && item.contenido && <div className="px-3.5 pb-3.5 pt-0 text-sm border-t border-[#0d2b0d]/8 mt-0.5 pt-3">{item.contenido}</div>}
      </div>
      {abierto && item.hijos?.map((h) => (
        <div key={h.id} className="w-full flex flex-col items-center">
          <span aria-hidden className={`w-0.5 h-5 ${linea}`} />
          <Tarjeta item={h} color={color} nivel={nivel + 1} />
        </div>
      ))}
    </div>
  )
}

export function Conceptual({ raiz, columnas }: { raiz: React.ReactNode; columnas: ColumnaConceptual[] }) {
  const n = columnas.length
  const cols = n === 4 ? 'lg:grid-cols-4' : n === 6 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
  return (
    <div className="rounded-[28px] p-4 sm:p-6 bg-[radial-gradient(60%_50%_at_15%_0%,rgba(200,255,0,0.45),transparent),radial-gradient(55%_50%_at_90%_10%,rgba(125,211,252,0.50),transparent),radial-gradient(60%_60%_at_60%_100%,rgba(249,168,212,0.38),transparent),#F6F8F1] border border-white/80 shadow-[inset_0_1px_0_#fff]">
      <div className="flex flex-col items-center">
        <div className="w-full max-w-[560px]">{raiz}</div>
        <span aria-hidden className={`hidden lg:block w-0.5 h-6 ${linea}`} />
      </div>

      <div className={`grid grid-cols-1 ${cols} gap-x-5 gap-y-6 lg:gap-y-0`}>
        {columnas.map((c, i) => (
          <section key={c.id} aria-label={c.titulo} className="relative lg:pt-6 flex flex-col items-center max-lg:border-l-2 max-lg:border-[#2F4A00]/25 max-lg:pl-3 max-lg:ml-2">
            {/* Barra horizontal y bajada (solo escritorio) */}
            <span aria-hidden className={`hidden lg:block absolute top-0 left-1/2 -translate-x-1/2 w-0.5 h-6 ${linea}`} />
            <span
              aria-hidden
              className={`hidden lg:block absolute top-0 h-0.5 ${linea}`}
              style={{ left: i === 0 ? '50%' : '-0.625rem', right: i === n - 1 ? '50%' : '-0.625rem' }}
            />
            <div className="w-full rounded-[20px] p-3 text-center backdrop-blur-xl border border-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_8px_22px_-8px_rgba(120,160,0,0.45)]" style={{ background: `linear-gradient(180deg, rgba(200,255,0,0.85), rgba(200,255,0,0.55))` }}>
              <p className="font-monument text-[13px] leading-tight text-[#0d2b0d]">{c.titulo}</p>
              {c.sub && <p className="text-xs text-[#0d2b0d]/70 mt-0.5">{c.sub}</p>}
            </div>
            <div className="w-full flex flex-col items-center">
              {c.items.length === 0 && <p className="text-xs text-[#0d2b0d]/50 mt-4">Nada con este filtro.</p>}
              {c.items.map((it) => (
                <div key={it.id} className="w-full flex flex-col items-center">
                  <span aria-hidden className={`w-0.5 h-5 ${linea}`} />
                  <Tarjeta item={it} color={c.color} nivel={0} />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
