import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { cargarActividades, cargarProspectos } from '@/lib/sales/datos'
import { todayBrisbane } from '@/lib/deadlines/dates'
import { ProspeccionClient, type ResumenFila } from './_components/ProspeccionClient'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export default async function ProspeccionPage() {
  const datos = await Promise.all([
    cargarProspectos(),
    cargarActividades(),
    supabaseAdmin.from('sales_pipeline_summary').select('*'),
  ]).catch((e) => {
    console.error('[PROSPECCION] load:', e)
    return null
  })
  if (!datos || datos[2].error) {
    return (
      <div className="mx-auto w-full max-w-[1200px] rounded-xl border border-red-200 bg-[#FEF2F2] p-6 text-sm text-red-700">
        No se pudo cargar Prospección. Revisa las tablas sales_* en Supabase.
      </div>
    )
  }
  const [prospects, activities, resumen] = datos
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 pb-24">
      <header className="pt-2">
        <Link href="/admin" className="inline-flex items-center gap-2 text-[12px] font-medium text-[#6B6D70] hover:text-[#0C0C0C]">
          <ArrowLeft className="h-3.5 w-3.5" /> Admin
        </Link>
        <p className="mt-6 text-[10px] font-medium uppercase tracking-[0.2em] text-[#6B6D70]">Colette &amp; Louis</p>
        <h1 className="mt-2 text-[36px] font-semibold leading-none tracking-[-0.02em] text-[#0C0C0C] sm:text-[48px]">Prospección Colette</h1>
      </header>
      <ProspeccionClient
        prospects={prospects}
        activities={activities}
        resumen={(resumen.data || []) as ResumenFila[]}
        today={todayBrisbane()}
      />
    </div>
  )
}
