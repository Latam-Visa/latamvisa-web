'use client'

import { useState } from 'react'
import { Check, Sparkles } from 'lucide-react'
import { ETIQUETA_PRIORIDAD } from '@/lib/deadlines/routine'
import { formatEs } from '@/lib/deadlines/dates'
import { btnSecundario, foco, type Tarea } from './ui'

// Texto listo para pegar en un chat de Claude: la tarea más una instrucción para armar el plan.
export function promptParaClaude(t: Tarea): string {
  return [
    'Necesito ayuda con esta tarea de LATAM VISA (de mi planner Deadlines):',
    '',
    `Tarea: ${t.title}`,
    t.rama ? `Rama: ${t.rama}` : null,
    t.prioridad ? `Prioridad: ${ETIQUETA_PRIORIDAD[t.prioridad]}` : null,
    `Fecha: ${formatEs(t.due_date)}`,
    t.notes ? `Notas: ${t.notes}` : null,
    '',
    'Con todo el contexto que ya tienes de este proyecto, arma un plan de acción corto y concreto para resolverla:',
    '1) Qué sabemos y qué falta verificar antes de actuar.',
    '2) Opciones, con tu recomendación.',
    '3) Pasos numerados, con tiempo estimado.',
    '4) Criterio de éxito.',
    '5) Qué decisión me falta tomar a mí.',
    '',
    'Español neutro colombiano, háblame de "tú". Si te falta información, dime exactamente qué necesitas.',
  ]
    .filter((l): l is string => l !== null)
    .join('\n')
}

async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = texto
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}

export function CopiarClaude({ tarea, variante = 'texto' }: { tarea: Tarea; variante?: 'texto' | 'icono' }) {
  const [estado, setEstado] = useState<'idle' | 'ok' | 'error'>('idle')
  const alClic = async () => {
    const ok = await copiar(promptParaClaude(tarea))
    setEstado(ok ? 'ok' : 'error')
    setTimeout(() => setEstado('idle'), 2200)
  }
  const etiqueta = estado === 'ok' ? 'Copiado' : estado === 'error' ? 'No se pudo copiar' : 'Copiar para Claude'
  if (variante === 'icono') {
    return (
      <button
        type="button"
        onClick={alClic}
        aria-label={`${etiqueta}: ${tarea.title}`}
        title={etiqueta}
        className={`shrink-0 w-11 h-11 rounded-xl border border-[#0d2b0d]/15 bg-white/70 text-[#2F4A00] hover:border-[#2F4A00] flex items-center justify-center ${foco}`}
      >
        {estado === 'ok' ? <Check className="w-5 h-5" strokeWidth={3} /> : <Sparkles className="w-5 h-5" />}
      </button>
    )
  }
  return (
    <button type="button" onClick={alClic} className={btnSecundario} aria-live="polite">
      {estado === 'ok' ? <Check className="w-4 h-4" strokeWidth={3} /> : <Sparkles className="w-4 h-4" />}
      {etiqueta}
    </button>
  )
}
