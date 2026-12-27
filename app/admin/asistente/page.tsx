import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { adminAutenticado, deadlinesDesbloqueado } from '@/lib/deadlines/unlock'
import { NOMBRE_ASISTENTE } from '@/lib/asistente/agente'
import { borradoresPendientes, type Borrador } from '@/lib/asistente/herramientas'
import { AsistenteClient } from './_components/AsistenteClient'
import { Candado } from './_components/Candado'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export const metadata: Metadata = { title: `${NOMBRE_ASISTENTE} | Admin`, robots: { index: false, follow: false } }

export default async function AsistentePage() {
  // Candado 1: el admin normal. Candado 2: la contraseña de dueño.
  if (!adminAutenticado()) redirect('/admin/login')
  if (!deadlinesDesbloqueado()) return <Candado />

  let aviso: string | null = null
  let borradores: Borrador[] = []
  try {
    borradores = await borradoresPendientes()
  } catch {
    aviso = 'No se pudieron cargar los borradores. Revisa que esté corrida la migración supabase/asistente_voz.sql.'
  }
  return <AsistenteClient aviso={aviso} borradoresIniciales={borradores} />
}
