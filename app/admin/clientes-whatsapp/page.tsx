import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { supabaseAdmin } from '@/lib/supabase/admin'
import type { ClienteWhatsapp } from '@/lib/clientes-whatsapp/schema'
import { ClientesWhatsappClient } from './_components/ClientesWhatsappClient'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export default async function ClientesWhatsappPage() {
  const { data, error } = await supabaseAdmin
    .from('clientes_whatsapp')
    .select('*')
    .order('ultimo_mensaje', { ascending: false, nullsFirst: false })

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 pb-24">
      <header className="pt-2">
        <Link href="/admin" className="inline-flex items-center gap-2 text-[12px] font-medium text-[#6B6D70] hover:text-[#0C0C0C]">
          <ArrowLeft className="h-3.5 w-3.5" /> Admin
        </Link>
        <p className="mt-6 text-[10px] font-medium uppercase tracking-[0.2em] text-[#6B6D70]">CRM · WhatsApp Business</p>
        <h1 className="mt-2 font-[PPMonumentExtended] text-[30px] leading-none text-[#0d2b0d] sm:text-[40px]">Clientes WhatsApp</h1>
        <p className="mt-3 max-w-[640px] text-sm text-[#6B6B6B]">
          Clientes y prospectos sacados de los chats, con en qué va cada uno y una propuesta lista para enviar por WhatsApp o por correo.
        </p>
      </header>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-[#FEF2F2] p-6 text-sm text-red-700">
          No se pudo cargar la tabla clientes_whatsapp. Revisa que la migración supabase_clientes_whatsapp.sql esté corrida en Supabase.
        </div>
      ) : (
        <ClientesWhatsappClient initialRows={(data || []) as ClienteWhatsapp[]} />
      )}
    </div>
  )
}
