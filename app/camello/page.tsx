import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RamaUniversoView } from '@/components/universo/RamaUniversoView'
import { obtenerRamaPorId } from '@/lib/universo/ramas'

export const metadata: Metadata = {
  title: 'LATAM Camello — De trabajo inicial a carrera real | Universo LATAM',
  description: 'Hoja de vida estilo australiano, entrevistas, LinkedIn y experiencias reales para dar el salto en tu carrera en Australia.',
}

export default function CamelloPage() {
  const rama = obtenerRamaPorId('camello')
  if (!rama) notFound()
  return <RamaUniversoView rama={rama} />
}
