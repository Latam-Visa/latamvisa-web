import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RamaUniversoView } from '@/components/universo/RamaUniversoView'
import { obtenerRamaPorId } from '@/lib/universo/ramas'

export const metadata: Metadata = {
  title: 'LATAM Fit — Cuerpo y mente fuertes lejos de casa | Universo LATAM',
  description: 'Ejercicio, disciplina, comunidad y salud mental para latinos construyendo su vida en Australia.',
}

export default function FitPage() {
  const rama = obtenerRamaPorId('fit')
  if (!rama) notFound()
  return <RamaUniversoView rama={rama} />
}
