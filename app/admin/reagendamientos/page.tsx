import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { supabaseAdmin } from '@/lib/supabase/admin'
import type { ReagendamientoRow } from '@/lib/reagendamiento/schema'
import { ReagendamientosAdminClient } from './_components/ReagendamientosAdminClient'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export default async function AdminReagendamientosPage() {
  const { data, error } = await supabaseAdmin
    .from('reagendamientos')
    .select('*')
    .order('created_at', { ascending: false })

  const rows: ReagendamientoRow[] = (data || []).map((r: any) => ({
    ...r,
    monto_aud: Number(r.monto_aud),
    consulados: Array.isArray(r.consulados) ? r.consulados : [],
  }))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525252] hover:text-[#111111] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al panel
          </Link>
          <h1 className="font-[PPMonumentExtended] text-2xl sm:text-3xl text-[#0d2b0d]">
            Reagendamientos USA
          </h1>
          <p className="text-sm text-[#525252] font-funnel mt-1">
            Solicitudes de reagendamiento de cita B1/B2 en Australia.
          </p>
        </div>
        <Link
          href="/reagendamiento-usa"
          target="_blank"
          className="inline-flex items-center gap-2 rounded-xl bg-[#C8FF00] px-4 py-2.5 text-xs font-bold text-[#111111] hover:bg-[#b5eb00] transition-colors"
        >
          Ver página pública
        </Link>
      </div>

      {error ? (
        <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm text-[#B91C1C]">
          Error cargando reagendamientos: {error.message}
        </div>
      ) : (
        <ReagendamientosAdminClient initialRows={rows} />
      )}
    </div>
  )
}
