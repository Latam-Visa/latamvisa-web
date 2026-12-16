import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RamaUniversoView } from '@/components/universo/RamaUniversoView'
import { obtenerRamaPorId } from '@/lib/universo/ramas'

export const metadata: Metadata = {
  title: 'LATAM Study — Estudiar en Australia | Universo LATAM',
  description: 'Estudio en Australia con escuelas aliadas en Brisbane, Sydney y Melbourne. Cotizaciones claras con todo incluido.',
}

export default function StudyPage() {
  const rama = obtenerRamaPorId('study')
  if (!rama) notFound()
  return <RamaUniversoView rama={rama} />
}
