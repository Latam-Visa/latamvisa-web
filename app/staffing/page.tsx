import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RamaUniversoView } from '@/components/universo/RamaUniversoView'
import { obtenerRamaPorId } from '@/lib/universo/ramas'

export const metadata: Metadata = {
  title: 'LATAM Staffing — Turnos en marcas y eventos | Universo LATAM',
  description: 'Conexión de talento latino con turnos en retail de lujo, hospitalidad y eventos en Australia.',
}

export default function StaffingPage() {
  const rama = obtenerRamaPorId('staffing')
  if (!rama) notFound()
  return <RamaUniversoView rama={rama} />
}
