import type { Fase, Paso } from '@/lib/lab/guias'
import PasoCard from './PasoCard'

function Conector() {
  return (
    <div className="flex flex-col items-center py-1" aria-hidden="true">
      <div className="h-8 w-px bg-[#CBFD0E]/60" />
      <svg viewBox="0 0 24 24" fill="none" stroke="#CBFD0E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  )
}

export default function LineaPasos({ fases, pasos }: { fases: Fase[]; pasos: Paso[] }) {
  return (
    <div className="mx-auto max-w-3xl px-5 sm:px-6">
      {pasos.map((paso, i) => {
        const nuevaFase = i === 0 || pasos[i - 1].fase !== paso.fase
        const idx = fases.findIndex((f) => f.id === paso.fase)
        return (
          <div key={paso.numero}>
            {i > 0 && <Conector />}
            {nuevaFase && (
              <div className="mb-4 mt-2 flex items-center gap-3">
                <span className="rounded-full border border-[#CBFD0E] px-3 py-1 font-monument text-[10px] font-bold tracking-widest text-[#CBFD0E]">
                  FASE {idx + 1}
                </span>
                <span className="font-monument text-sm font-black text-white md:text-base">{fases[idx].nombre.toUpperCase()}</span>
              </div>
            )}
            <PasoCard paso={paso} />
          </div>
        )
      })}
    </div>
  )
}
