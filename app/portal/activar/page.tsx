import { redirect } from 'next/navigation'
import { esTokenInvitacion } from '@/lib/portal-estudio'
import { clientePorToken } from '@/lib/portal-estudio/servidor'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

// Link largo de la v1 (/portal/activar?token=…): se manda al link corto.
export default async function ActivarLegadoPage({ searchParams }: { searchParams: { token?: string } }) {
  const token = searchParams.token || ''
  if (esTokenInvitacion(token) && (await clientePorToken(token))) {
    const { data } = await supabaseAdmin.from('clientes_portal').select('codigo_invitacion').eq('invite_token', token).maybeSingle()
    if (data?.codigo_invitacion) redirect(`/i/${data.codigo_invitacion}`)
  }
  redirect('/i/INVALIDO')
}
