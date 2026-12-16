import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { adminAutenticado, deadlinesDesbloqueado } from '@/lib/deadlines/unlock'
import { UnlockScreen } from '../_components/UnlockScreen'
import { UniversoClient, type TareaLigada } from '../_components/UniversoClient'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export const metadata: Metadata = { title: 'Universo LATAM | Admin', robots: { index: false, follow: false } }

export default async function UniversoPage() {
  // Mismos dos candados que /admin/deadlines.
  if (!adminAutenticado()) redirect('/admin/login')
  if (!deadlinesDesbloqueado()) return <UnlockScreen />

  const { data, error } = await supabaseAdmin
    .from('admin_deadlines')
    .select('id, due_date, title, rama, prioridad')
    .eq('category', 'latam')
    .eq('done', false)
    .not('rama', 'is', null)
    .order('due_date')
  if (error) console.error('[DEADLINES/UNIVERSO] Error cargando tareas:', error)

  return <UniversoClient tareas={(data || []) as TareaLigada[]} />
}
