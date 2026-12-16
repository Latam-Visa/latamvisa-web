import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RamaUniversoView } from '@/components/universo/RamaUniversoView'
import { obtenerRamaPorId } from '@/lib/universo/ramas'

export const metadata: Metadata = {
  title: 'LATAM Aterriza — Primeros 90 días en Australia | Universo LATAM',
  description: 'Guía práctica y checklist de tus primeros 90 días en Australia: banco, TFN, celular, transporte y vivienda.',
}

export default function AterrizaPage() {
  const rama = obtenerRamaPorId('aterriza')
  if (!rama) notFound()
  return <RamaUniversoView rama={rama} />
}
