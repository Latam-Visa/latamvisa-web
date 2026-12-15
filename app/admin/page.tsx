import { supabaseAdmin } from '@/lib/supabase/admin'
import { AdminHomeHub } from './_components/AdminHomeHub'
import { deadlinesDesbloqueado } from '@/lib/deadlines/unlock'
import { formatEs, todayBrisbane } from '@/lib/deadlines/dates'

export const dynamic = 'force-dynamic'

export default async function AdminHomePage() {
  const [usaRes, canRes, japonRes, ukRes, schengenRes, ausRes, pendingIdeasRes, traduccionesRes, cotizacionesRes, cotizacionesEstudioRes, staffingGapsRes, reagendamientosRes, clientesWhatsappRes] = await Promise.all([
    supabaseAdmin.from('visa_applications_usa').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('visa_applications_canada').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('visa_applications_japon').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('visa_applications_uk').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('visa_applications_schengen').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('aplicaciones_turismo_australia').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('admin_tasks').select('id', { count: 'exact', head: true }).neq('status', 'hecho'),
    supabaseAdmin.from('lotes_traduccion').select('id', { count: 'exact', head: true }),
    supabaseAdmin
      .from('cotizaciones')
      .select('id', { count: 'exact', head: true })
      .eq('estado', 'pendiente')
      .gt('vence_el', new Date().toISOString()),
    // Estudio: contamos las que siguen en juego (borrador + enviada).
    supabaseAdmin
      .from('cotizaciones_estudio')
      .select('id', { count: 'exact', head: true })
      .in('estado', ['borrador', 'enviada']),
    // Staffing: turnos con cobertura incompleta en los próximos 14 días.
    supabaseAdmin
      .from('staffing_coverage')
      .select('need_id', { count: 'exact', head: true })
      .gt('missing', 0)
      .gte('shift_date', new Date().toISOString().slice(0, 10))
      .lte('shift_date', new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)),
    // Reagendamientos USA: activos (pagado o en_busqueda).
    supabaseAdmin
      .from('reagendamientos')
      .select('id', { count: 'exact', head: true })
      .in('estado', ['pagado', 'en_busqueda']),
    // Clientes WhatsApp: los que todavía no han recibido la propuesta.
    supabaseAdmin
      .from('clientes_whatsapp')
      .select('id', { count: 'exact', head: true })
      .is('contactado_at', null)
      .neq('resultado', 'Cerrado / no avanzó'),
  ])

  // Tarjeta de Deadlines: solo con la cookie de desbloqueo del dueño.
  let deadlines: { atrasadas: number; proximoHito: string | null } | null = null
  if (deadlinesDesbloqueado()) {
    const hoy = todayBrisbane()
    const [atrasadas, hito] = await Promise.all([
      supabaseAdmin.from('admin_deadlines').select('id', { count: 'exact', head: true }).lt('due_date', hoy).eq('done', false),
      supabaseAdmin
        .from('admin_deadlines')
        .select('due_date, title')
        .eq('slot', 'hito')
        .eq('done', false)
        .gte('due_date', hoy)
        .order('due_date')
        .limit(1)
        .maybeSingle(),
    ])
    deadlines = {
      atrasadas: atrasadas.count || 0,
      proximoHito: hito.data ? `${formatEs(hito.data.due_date)} ${hito.data.title}` : null,
    }
  }

  const solicitudesCount = [usaRes, canRes, japonRes, ukRes, schengenRes, ausRes].reduce((sum, r) => sum + (r.count || 0), 0)
  const ideasPendingCount = pendingIdeasRes.count || 0
  // Si la tabla todavía no existe (migración sin correr), la tarjeta se muestra
  // en cero en vez de tumbar el home entero.
  const traduccionesCount = traduccionesRes.count || 0

  return (
    <div className="relative">
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-[#FAFAF7] via-[#FAFAF7] to-[#E9F7D9] pointer-events-none" />

      <div className="flex flex-col gap-8 max-w-[1000px] mx-auto w-full pb-10">
        <div className="flex flex-col">
          <h1 className="text-3xl sm:text-4xl font-[PPMonumentExtended] text-[#0d2b0d]">Hola Latin@! 👋</h1>
        </div>

        <AdminHomeHub
          solicitudesCount={solicitudesCount}
          ideasPendingCount={ideasPendingCount}
          traduccionesCount={traduccionesCount}
          cotizacionesPendientesCount={cotizacionesRes.count || 0}
          cotizacionesEstudioCount={cotizacionesEstudioRes.count || 0}
          staffingGapsCount={staffingGapsRes.count || 0}
          reagendamientosCount={reagendamientosRes.count || 0}
          clientesWhatsappCount={clientesWhatsappRes.count || 0}
          deadlines={deadlines}
        />
      </div>
    </div>
  )
}
