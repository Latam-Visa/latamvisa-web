"use client"

import { useState } from 'react'

// Botón discreto que copia el código HEX de un color.
export function CopiarHex({ hex }: { hex: string }) {
  const [ok, setOk] = useState(false)
  async function copiar() {
    try {
      await navigator.clipboard.writeText(hex)
      setOk(true)
      setTimeout(() => setOk(false), 1600)
    } catch { /* sin permiso: no hacemos nada */ }
  }
  return (
    <button onClick={copiar} aria-label={`Copiar ${hex}`} className="text-[12px] font-semibold tabular-nums text-[#111317] underline decoration-[#111317]/30 underline-offset-4 hover:decoration-[#111317]">
      {ok ? 'Copiado' : hex}
    </button>
  )
}
