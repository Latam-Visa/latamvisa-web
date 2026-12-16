import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { todayBrisbane } from '@/lib/deadlines/dates'
import { adminAutenticado, deadlinesDesbloqueado } from '@/lib/deadlines/unlock'
import { UnlockScreen } from '../_components/UnlockScreen'
import { MapaClient } from '../_components/MapaClient'
import type { Tarea } from '../_components/ui'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export const metadata: Metadata = { title: 'Mapa | Deadlines | Admin', robots: { index: false, follow: false } }

export default async function MapaPage() {
  // Mismos dos candados que /admin/deadlines.
  if (!adminAutenticado()) redirect('/admin/login')
  if (!deadlinesDesbloqueado()) return <UnlockScreen />

  const { data, error } = await supabaseAdmin
    .from('admin_deadlines')
    .select('id, due_date, slot, category, title, notes, done, rama, prioridad')
    .eq('category', 'latam')
    .order('due_date')
    .order('created_at')

  if (error) {
    console.error('[DEADLINES/MAPA] Error cargando datos:', error)
    return (
      <div className="max-w-[720px] mx-auto rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        No pudimos cargar el mapa. Recarga la página en un momento.
      </div>
    )
  }

  return <MapaClient hoy={todayBrisbane()} tareas={(data || []) as Tarea[]} />
}
