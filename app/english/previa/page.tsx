import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { puedeEntrar } from '@/lib/previa/acceso'
import { PreviaClient } from './_components/PreviaClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'La Previa | LATAM English',
  description: 'Ensaya en inglés el momento que te toca vivir.',
  robots: { index: false, follow: false },
}

export default function PreviaPage() {
  if (!puedeEntrar()) redirect('/admin/login')
  return <PreviaClient />
}
