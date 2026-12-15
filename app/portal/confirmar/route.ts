import { NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { clientePortal } from '@/lib/portal/supabase'
import { rutaSegura } from '@/lib/portal/textos'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

// Enlace de recuperación de contraseña del portal de estudiantes (arma
// app/portal/acciones.ts). Con token_hash abre desde cualquier navegador.
export async function GET(req: Request) {
  const url = new URL(req.url)
  const ir = (ruta: string) => NextResponse.redirect(new URL(ruta, url.origin))
  const tokenHash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type') as EmailOtpType | null
  const next = rutaSegura(url.searchParams.get('next'), '/portal')
  if (!tokenHash || type !== 'recovery') return ir('/portal/recuperar?vencido=1')

  const supabase = clientePortal()
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
  if (error) {
    console.error('[PORTAL-ESTUDIO] confirmar falló', { code: error.code ?? null, status: error.status ?? null })
    const { data } = await supabase.auth.getUser()
    if (data.user) return ir(next)
    return ir('/portal/recuperar?vencido=1')
  }
  return ir(next)
}
