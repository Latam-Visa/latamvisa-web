import { redirect } from 'next/navigation'
import { usuarioActual } from '@/lib/portal/supabase'
import { FormularioEntrarPortal } from '../_componentes/Formularios'
import { avisoError, tarjeta, titulo } from '@/app/(portal)/_componentes/ui'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export default async function LoginPortalPage({ searchParams }: { searchParams: { error?: string } }) {
  const { user } = await usuarioActual()
  if (user) redirect('/portal')
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className={`${titulo} text-xl sm:text-2xl`}>Entra a tu perfil</h1>
        <p className="text-base text-[#0d2b0d]/80">Aquí ves tu proceso, tus pagos y subes tus documentos.</p>
      </div>
      {searchParams.error && (
        <p role="alert" className={avisoError}>El enlace ya venció o ya se usó. Entra con tu correo y contraseña.</p>
      )}
      <div className={`${tarjeta} p-5`}><FormularioEntrarPortal /></div>
      <p className="text-center text-sm text-[#0d2b0d]/70">¿Todavía no tienes perfil? Usa el link que te mandamos por correo o WhatsApp.</p>
    </div>
  )
}
