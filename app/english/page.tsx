import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RamaUniversoView } from '@/components/universo/RamaUniversoView'
import { obtenerRamaPorId } from '@/lib/universo/ramas'

export const metadata: Metadata = {
  title: 'LATAM English — Dominar el inglés en Australia | Universo LATAM',
  description: 'El inglés es el requisito número uno: rutas, práctica diaria y preparación real para abrir todas las puertas en Australia.',
}

export default function EnglishPage() {
  const rama = obtenerRamaPorId('english')
  if (!rama) notFound()
  return <RamaUniversoView rama={rama} />
}
